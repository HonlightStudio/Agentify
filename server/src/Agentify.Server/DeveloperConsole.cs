using System.Diagnostics;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading.RateLimiting;

public sealed class DeveloperConsole(Settings initial)
{
    public record Update(int Revision, int TimeoutSeconds, int ContextChars);
    record Entry(DateTimeOffset At, string Kind, int Status, double Ms, string Result);
    readonly Queue<Entry> events = new();
    readonly object gate = new();
    int revision;
    volatile Settings current = initial;
    public Settings Current => current;

    void Append(Entry item)
    {
        lock (gate)
        {
            if (events.Count == 500) events.Dequeue();
            events.Enqueue(item);
        }
    }

    public async Task Observe(HttpContext context, RequestDelegate next)
    {
        if (!string.Equals(context.Request.Path.Value?.TrimEnd('/'), "/api/agent", StringComparison.OrdinalIgnoreCase) ||
            !HttpMethods.IsPost(context.Request.Method))
        {
            await next(context);
            return;
        }
        var start = Stopwatch.GetTimestamp();
        var status = 500;
        try
        {
            await next(context);
            status = context.Response.StatusCode;
        }
        finally
        {
            var action = context.Items[typeof(DeveloperConsole)] as string;
            Append(new(DateTimeOffset.UtcNow, "request", status, Math.Round(Stopwatch.GetElapsedTime(start).TotalMilliseconds, 1),
                action is "guide" or "explain" or "ask_user" or "complete" or "start_flow" or "request_tool"
                    ? action : status switch {
                        400 => "invalid_request", 403 => "origin_denied", 413 => "too_large",
                        415 => "content_type", 429 => "rate_limit", 502 => "provider_error",
                        504 => "timeout", _ => "error"
                    }));
        }
    }

    public IResult Apply(Update edit)
    {
        lock (gate)
        {
            if (edit.Revision != revision) return Results.Conflict();
            if (edit.TimeoutSeconds is < 1 or > 120 || edit.ContextChars is < 256 or > 65536)
                return Results.BadRequest();
            var before = current;
            current = new Settings {
                Provider = before.Provider, ApiKey = before.ApiKey, Model = before.Model,
                BaseUrl = before.BaseUrl, RequestsPerMinute = before.RequestsPerMinute,
                TimeoutSeconds = edit.TimeoutSeconds, ContextChars = edit.ContextChars
            };
            revision++;
            Append(new(DateTimeOffset.UtcNow, "settings", 200, 0,
                $"timeout={edit.TimeoutSeconds}s context={edit.ContextChars}"));
            return Results.NoContent();
        }
    }

    public object Snapshot(string[] origins, Knowledge knowledge)
    {
        lock (gate)
            return new {
                revision, current.TimeoutSeconds, current.ContextChars, current.Provider,
                current.Model, current.RequestsPerMinute, origins, keyConfigured = current.ApiKey.Length > 0,
                pages = knowledge.Pages.Length, elements = knowledge.Elements.Length,
                links = knowledge.Navigation.Length, events = events.Reverse().ToArray(),
                now = DateTimeOffset.UtcNow
            };
    }

    public WebApplication? CreateHost(IConfiguration config, string[] origins, Knowledge knowledge)
    {
        // A separate loopback listener keeps the management surface off the public API.
        var key = config["AGENTIFY_CONSOLE_TOKEN"];
        if (string.IsNullOrEmpty(key)) return null;
        if (key.Length is < 43 or > 128 || key.Any(c => !char.IsAsciiLetterOrDigit(c) && c != '-' && c != '_'))
            throw new InvalidOperationException("Use a random 32-byte base64url console token without padding.");
        var port = config.GetValue("AGENTIFY_CONSOLE_PORT", 5081);
        if (port is < 1024 or > 65535) throw new InvalidOperationException("Invalid console port.");
        var expected = Encoding.ASCII.GetBytes("Bearer " + key);
        var builder = WebApplication.CreateSlimBuilder(new WebApplicationOptions { EnvironmentName = Environments.Production });
        builder.Configuration.Sources.Clear();
        builder.Logging.ClearProviders();
        builder.WebHost.ConfigureKestrel(o => {
            o.Listen(IPAddress.Loopback, port);
            o.Limits.MaxRequestBodySize = 1024;
            o.AddServerHeader = false;
        });
        builder.Services.ConfigureHttpJsonOptions(o => {
            o.SerializerOptions.UnmappedMemberHandling = Protocol.Strict.UnmappedMemberHandling;
            o.SerializerOptions.AllowDuplicateProperties = false;
        });
        builder.Services.Configure<RouteHandlerOptions>(o => o.ThrowOnBadRequest = false);
        var ui = builder.Build();
        var authority = $"127.0.0.1:{port}";
        var limiter = new FixedWindowRateLimiter(new FixedWindowRateLimiterOptions {
            Window = TimeSpan.FromMinutes(1), PermitLimit = 12
        });
        ui.Lifetime.ApplicationStopped.Register(limiter.Dispose);
        ui.Use(async (ctx, next) => {
            var req = ctx.Request;
            var headers = ctx.Response.Headers;
            headers.CacheControl = "no-store";
            headers.ContentSecurityPolicy = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
            headers["Referrer-Policy"] = "no-referrer";
            headers["X-Content-Type-Options"] = "nosniff";
            headers["Cross-Origin-Resource-Policy"] = "same-origin";
            if (req.Host.Value != authority ||
                (req.Headers.TryGetValue("Origin", out var origin) && origin != "http://" + authority) ||
                (req.Headers.TryGetValue("Sec-Fetch-Site", out var site) && site != "same-origin" && site != "none" && !HttpMethods.IsGet(req.Method)))
            {
                ctx.Response.StatusCode = 403;
                return;
            }
            if (req.Path.StartsWithSegments("/api"))
            {
                if (!CryptographicOperations.FixedTimeEquals(expected, Encoding.UTF8.GetBytes(req.Headers.Authorization.ToString())))
                {
                    using var lease = limiter.AttemptAcquire();
                    ctx.Response.StatusCode = lease.IsAcquired ? 401 : 429;
                    return;
                }
            }
            await next();
        });
        foreach (var (path, file, mime) in new[] {
            ("/","index.html","text/html"),("/panel.js","panel.js","text/javascript"),
            ("/panel.css","panel.css","text/css"),("/icon.svg","icon.svg","image/svg+xml")
        })
        {
            using var stream = typeof(DeveloperConsole).Assembly.GetManifestResourceStream("Agentify.Server.ConsoleUi." + file)
                ?? throw new InvalidOperationException("Missing console resource " + file);
            using var buffer = new MemoryStream();
            stream.CopyTo(buffer);
            var bytes = buffer.ToArray();
            ui.MapGet(path, () => Results.Bytes(bytes,mime + "; charset=utf-8"));
        }
        ui.MapGet("/api/state", () => Results.Json(Snapshot(origins, knowledge)));
        ui.MapPut("/api/settings", (Update update) => Apply(update));
        return ui;
    }
}
