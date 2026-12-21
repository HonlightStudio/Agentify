using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using System.Text.Json;

public class ConsoleTests
{
    [Fact]
    public void NoConsoleByDefaultAndRejectsShortKeys()
    {
        var config = new ConfigurationManager();
        var console = new DeveloperConsole(new Settings());
        Assert.Null(console.CreateHost(config, [], Knowledge.Load(null)));
        config["AGENTIFY_CONSOLE_TOKEN"] = "weak";
        Assert.Throws<InvalidOperationException>(() => console.CreateHost(config, [], Knowledge.Load(null)));
    }

    [Fact]
    public void RevisionGuardsUpdatesAndKeepsExistingRequestsStable()
    {
        var initial = new Settings { ApiKey = "test-key", Provider = "openai" };
        var console = new DeveloperConsole(initial);
        console.Apply(new(0, 9, 500));
        console.Apply(new(0, 10, 1024));
        console.Apply(new(1, 200, 4096));
        Assert.Equal(9, console.Current.TimeoutSeconds);
        Assert.Equal(500, console.Current.ContextChars);
        Assert.Equal(25, initial.TimeoutSeconds);
        Assert.Equal("test-key", console.Current.ApiKey);
    }

    [Fact]
    public async Task CapsHistoryAndNeverSerializesCustomerData()
    {
        var console = new DeveloperConsole(new Settings { ApiKey = "private-key", BaseUrl = "https://private-host" });
        var context = new DefaultHttpContext();
        context.Request.Method = "POST";
        context.Request.Path = "/api/agent";
        context.Request.QueryString = new QueryString("?private-user");
        context.Items[typeof(DeveloperConsole)] = "private-label";
        for (int i = 0; i < 501; i++)
            await console.Observe(context, _ => Task.CompletedTask);
        var json = JsonSerializer.SerializeToElement(console.Snapshot([], Knowledge.Load(null)));
        Assert.Equal(500, json.GetProperty("events").GetArrayLength());
        Assert.DoesNotContain("private-", json.GetRawText());
    }
}
