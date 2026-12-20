using System.Text.Json;
using System.Text.Json.Serialization;

public record Element(string Id, string Name, string Role, bool Enabled, string? Description = null);
public record Flow(string Id, string Title, string? Description = null);
public record Tool(string Name, string Description, JsonElement Parameters);
public record Turn(string Role, string Content);

public record Query(string Message, string Route, string Language, Element[] Elements,
    Flow[] Flows, Tool[] Tools, Turn[] History, string Status)
{
    public static bool Text(string? s, int max = 128) => !string.IsNullOrWhiteSpace(s) && s.Length <= max;
    public bool Valid() => Text(Message, 2000) && Text(Route, 512) && Route.StartsWith('/')
        && !Route.Contains('?') && Text(Language, 32) && Status is { Length: <= 128 }
        && Elements is { Length: <= 200 } && Elements.All(e => e != null && Text(e.Id, 256)
            && e.Name is { Length: <= 256 } && Text(e.Role) && e.Description?.Length is not > 512)
        && Elements.DistinctBy(e => e.Id).Count() == Elements.Length
        && Flows is { Length: <= 64 } && Flows.All(f => f != null && Text(f.Id) && Text(f.Title, 256) && f.Description?.Length is not > 512)
        && Flows.DistinctBy(f => f.Id).Count() == Flows.Length
        && Tools is { Length: <= 24 } && Tools.All(t => t != null && Text(t.Name) && Text(t.Description, 512) && t.Parameters.ValueKind == JsonValueKind.Object)
        && Tools.DistinctBy(t => t.Name).Count() == Tools.Length
        && History is { Length: <= 32 } && History.All(h => h != null && h.Role is "user" or "assistant" && Text(h.Content, 4000));
}

public static class Protocol
{
    public static readonly JsonSerializerOptions Strict = new(JsonSerializerDefaults.Web)
    {
        UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow,
        PropertyNameCaseInsensitive = false,
        AllowDuplicateProperties = false,
        MaxDepth = 16
    };

    static bool Shape(JsonElement obj, params string[] keys) => obj.ValueKind == JsonValueKind.Object
        && obj.GetPropertyCount() == keys.Length && keys.All(k => obj.TryGetProperty(k, out _));

    static string? Field(JsonElement obj, string key) =>
        obj.ValueKind == JsonValueKind.Object && obj.TryGetProperty(key, out var v)
        && v.ValueKind == JsonValueKind.String ? v.GetString() : null;

    public static bool Allowed(JsonElement reply, Query q)
    {
        if (!Query.Text(Field(reply, "message"), 2000)) return false;
        return Field(reply, "type") switch
        {
            "ask_user" or "explain" or "complete" => Shape(reply, "type", "message"),
            "start_flow" => Shape(reply, "type", "message", "flowId") && q.Flows.Any(f => f.Id == Field(reply, "flowId")),
            "request_tool" => Shape(reply, "type", "message", "name", "parameters")
                && q.Tools.Any(t => t.Name == Field(reply, "name")) && reply.GetProperty("parameters").ValueKind == JsonValueKind.Object,
            "guide" => Shape(reply, "type", "message", "steps") && reply.GetProperty("steps") is { ValueKind: JsonValueKind.Array } steps
                && steps.GetArrayLength() is > 0 and <= 8 && steps.EnumerateArray().All(s =>
                    Shape(s, "action", "targetId", "instruction", "waitFor")
                    && Field(s, "action") is "highlight" or "spotlight" or "scroll_to" or "show_tooltip"
                        or "wait_for_click" or "wait_for_change" or "wait_for_navigation" or "wait_for_element"
                    && Field(s, "waitFor") is "click" or "change" or "navigation" or "element"
                    && Query.Text(Field(s, "instruction"), 500)
                    && q.Elements.Any(e => e.Enabled && e.Id == Field(s, "targetId"))),
            _ => false
        };
    }
}
