using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

public class AgentTests : IClassFixture<WebApplicationFactory<Program>>
{
    static Query Sample => new("products", "/", "en", [new("nav", "Products", "link", true)], [], [], [], "idle");
    readonly HttpClient client;
    public AgentTests(WebApplicationFactory<Program> factory) => client = factory.WithWebHostBuilder(builder =>
        builder.ConfigureServices(services =>
        {
            // Never send fixture messages to a provider configured in the developer's environment.
            services.AddSingleton<IProvider, Demo>();
            services.AddSingleton(Knowledge.Load(null));
        })).CreateClient();

    [Fact]
    public async Task EndpointReturnsLiveId()
    {
        using var result = await client.PostAsJsonAsync("/api/agent", Sample);
        var body = await result.EnsureSuccessStatusCode().Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("nav", body.GetProperty("steps")[0].GetProperty("targetId").GetString());
        Assert.True(Protocol.Allowed(body, Sample));
    }

    [Fact]
    public async Task OpenApiIncludesAgent()
    {
        Assert.Contains("/api/agent", await client.GetStringAsync("/openapi/v1.json"));
    }

    [Fact]
    public async Task RejectsUnknownOrigin()
    {
        client.DefaultRequestHeaders.Add("Origin", "https://example.invalid");
        using var result = await client.PostAsJsonAsync("/api/agent", Sample);
        Assert.Equal(HttpStatusCode.Forbidden, result.StatusCode);
    }

    [Fact]
    public async Task RejectsUnknownFields()
    {
        using var result = await client.PostAsJsonAsync("/api/agent", new
        {
            Sample.Message,
            Sample.Route,
            Sample.Language,
            Sample.Elements,
            Sample.Flows,
            Sample.Tools,
            Sample.Status,
            Sample.History,
            role = "admin"
        });
        Assert.Equal(HttpStatusCode.BadRequest, result.StatusCode);
    }

    [Fact]
    public async Task MatchingFlowWins()
    {
        var q = Sample with { Flows = [new("catalog", "Products")] };
        var reply = await new Planner(new Demo(), Knowledge.Load(null)).Plan(q, default);
        Assert.Equal("catalog", reply.GetProperty("flowId").GetString());
    }

    [Fact]
    public async Task AmbiguityRequiresClarification()
    {
        var q = Sample with { Elements = [.. Sample.Elements, new("other", "Products", "button", true)] };
        var reply = await new Planner(new Demo(), Knowledge.Load(null)).Plan(q, default);
        Assert.Equal("ask_user", reply.GetProperty("type").GetString());
    }

    [Fact]
    public void RejectsDuplicateIds()
    {
        Assert.False((Sample with { Elements = [.. Sample.Elements, .. Sample.Elements] }).Valid());
    }

    [Theory]
    [InlineData("nav", "click", "highlight", false)]
    [InlineData("unknown", "click", "highlight", true)]
    [InlineData("nav", "script", "highlight", true)]
    [InlineData("nav", "click", "execute", true)]
    public void RejectsUnsafePlans(string targetId, string waitFor, string action, bool enabled)
    {
        var response = JsonSerializer.SerializeToElement(new { type = "guide", message = "test", steps = new[] { new { targetId, waitFor, action, instruction = "Select" } } });
        Assert.False(Protocol.Allowed(response, Sample with { Elements = [Sample.Elements[0] with { Enabled = enabled }] }));
    }

    [Fact]
    public async Task ReadsPublicManifestAndFindsShortestRoute()
    {
        var path = Path.GetTempFileName();
        try
        {
            var data = new Knowledge(1, [new("/target", "Orders")], [new("/","/other","other"),new("/other","/","back"),
                new("/","/target","nav"),new("/other","/target","more")], []);
            File.WriteAllText(path, JsonSerializer.Serialize(data, JsonSerializerOptions.Web));
            var knowledge = Knowledge.Load(path);
            Assert.Single(knowledge.Path("/", "/target"));
            Assert.Empty(knowledge.Path("/", "/missing"));
            var reply = await new Planner(new Demo(), knowledge).Plan(Sample with { Message = "orders" }, default);
            Assert.Equal("nav", reply.GetProperty("steps")[0].GetProperty("targetId").GetString());
            File.WriteAllText(path, JsonSerializer.Serialize(data with { Profile = "admin" }, JsonSerializerOptions.Web));
            Assert.Throws<InvalidDataException>(() => Knowledge.Load(path));
        }
        finally { File.Delete(path); }
    }

    class Fixture(Settings settings, string answer) : HttpMessageHandler
    {
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage req, CancellationToken token)
        {
            Assert.Equal(settings.BaseUrl + "/chat/completions", req.RequestUri!.ToString());
            Assert.Equal(settings.ApiKey.Length > 0 ? settings.ApiKey : null, req.Headers.Authorization?.Parameter);
            var body = await req.Content!.ReadFromJsonAsync<JsonElement>(token);
            Assert.Equal(settings.Model, body.GetProperty("model").GetString());
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = JsonContent.Create(new { choices = new[] { new { message = new { content = answer } } } })
            };
        }
    }

    [Theory]
    [InlineData("ollama", "http://localhost:11434/v1", "")]
    [InlineData("openai", "https://example.invalid/v1", "fixture")]
    public async Task CompatibleJsonRoundtrip(string provider, string url, string key)
    {
        var config = new Settings { Provider = provider, Model = "fixture", BaseUrl = url, ApiKey = key };
        Planner Create(string response) => new(new Compatible(new HttpClient(new Fixture(config, response)), Options.Create(config)), Knowledge.Load(null));
        var answer = await Create("""{"type":"explain","message":"Hello"}""").Plan(Sample, default);
        Assert.Equal("Hello", answer.GetProperty("message").GetString());
        await Assert.ThrowsAsync<InvalidDataException>(() => Create("""{"type":"explain","message":"x","selector":"*"}""").Plan(Sample, default));
        await Assert.ThrowsAsync<InvalidDataException>(() => Create("""{"type":"request_tool","message":"x","name":"unknown","parameters":{}}""").Plan(Sample, default));
        await Assert.ThrowsAsync<JsonException>(() => Create("""{"type":"explain","type":"complete","message":"x"}""").Plan(Sample, default));
    }
}
