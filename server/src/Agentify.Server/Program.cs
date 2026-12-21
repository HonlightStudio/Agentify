using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);
var config = builder.Configuration;
var origins = (config["AGENTIFY_ALLOWED_ORIGINS"] ?? "http://localhost:5173,http://127.0.0.1:5173")
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
var settings = new Settings();
config.GetSection("Agent").Bind(settings);
settings.Provider = config["AGENTIFY_AI_PROVIDER"]?.ToLowerInvariant() is { Length: > 0 } name ? name : "demo";
settings.BaseUrl = config["AGENTIFY_AI_BASE_URL"] is { Length: > 0 } url ? url :
    settings.Provider == "ollama" ? "http://localhost:11434/v1" : "https://api.openai.com/v1";
settings.ApiKey = config["AGENTIFY_AI_API_KEY"] ?? "";
settings.Model = config["AGENTIFY_AI_MODEL"] ?? "";
if (settings.Provider is not ("demo" or "openai" or "ollama")
    || settings.Provider != "demo" && (!Query.Text(settings.Model) || !Uri.TryCreate(settings.BaseUrl, UriKind.Absolute, out var uri)
    || !(uri.Scheme == "https" || uri.Scheme == "http" && (uri.IsLoopback || settings.Provider == "ollama" && settings.ApiKey.Length == 0)))
    || settings.RequestsPerMinute < 1 || settings.TimeoutSeconds is < 1 or > 120 || settings.ContextChars < 256)
    throw new InvalidOperationException("Invalid agent settings. Check model, endpoint, provider and budgets.");
builder.WebHost.ConfigureKestrel(o => o.Limits.MaxRequestBodySize = 65536);
var console = new DeveloperConsole(settings);
builder.Services.AddScoped<IOptions<Settings>>(_ => Options.Create(console.Current));
builder.Services.AddSingleton(Knowledge.Load(config["AGENTIFY_MANIFEST"]));
builder.Services.AddHttpClient<Compatible>(c => c.MaxResponseContentBufferSize = 65536)
    .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false, UseCookies = false })
    .RemoveAllLoggers();
builder.Services.AddTransient<IProvider>(sp => settings.Provider == "demo" ? new Demo() : sp.GetRequiredService<Compatible>());
builder.Services.AddTransient<Planner>();
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.WithOrigins(origins).WithMethods("POST").WithHeaders("Content-Type")));
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    o.AddFixedWindowLimiter("budget", limit =>
    {
        limit.Window = TimeSpan.FromMinutes(1);
        limit.PermitLimit = settings.RequestsPerMinute;
    });
});
builder.Services.AddOpenApi();
builder.Services.ConfigureHttpJsonOptions(o =>
{
    o.SerializerOptions.UnmappedMemberHandling = Protocol.Strict.UnmappedMemberHandling;
    o.SerializerOptions.AllowDuplicateProperties = false;
    o.SerializerOptions.PropertyNameCaseInsensitive = false;
    o.SerializerOptions.MaxDepth = 16;
});
builder.Services.Configure<RouteHandlerOptions>(o => o.ThrowOnBadRequest = false);
var app = builder.Build();
await using var admin = console.CreateHost(config, origins, app.Services.GetRequiredService<Knowledge>());
if (admin != null)
{
    await admin.StartAsync();
    app.Use(console.Observe);
}
app.UseCors();
app.UseRateLimiter();
app.Use(async (ctx, next) =>
{
    ctx.Response.Headers.CacheControl = "no-store";
    if (ctx.Request.Headers.TryGetValue("Origin", out var origin) && !origins.Contains(origin.ToString(), StringComparer.OrdinalIgnoreCase))
    {
        ctx.Response.StatusCode = 403;
        return;
    }
    await next();
});
app.MapOpenApi();
app.MapGet("/health", () => new { status = "ok", provider = settings.Provider });
app.MapPost("/api/agent", async (Query q, Planner planner, HttpContext ctx, IOptions<Settings> options, CancellationToken aborted) =>
{
    if (!q.Valid()) return Results.BadRequest();
    using var timeout = CancellationTokenSource.CreateLinkedTokenSource(aborted);
    timeout.CancelAfter(TimeSpan.FromSeconds(options.Value.TimeoutSeconds));
    try
    {
        var plan = await planner.Plan(q, timeout.Token);
        if (admin != null) ctx.Items[typeof(DeveloperConsole)] = plan.GetProperty("type").GetString();
        return Results.Ok(plan);
    }
    catch (OperationCanceledException) { return Results.StatusCode(504); }
    catch (Exception e) when (e is JsonException or InvalidDataException or HttpRequestException or IOException)
    {
        app.Logger.LogWarning("Agent request failed ({Category})", e.GetType().Name);
        return Results.StatusCode(502);
    }
}).RequireRateLimiting("budget").Produces<JsonElement>().Produces(400).Produces(403).Produces(429).Produces(502).Produces(504);
app.Run();

public partial class Program { }
