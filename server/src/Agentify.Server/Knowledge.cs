using System.Text.Json;
using System.Text.RegularExpressions;

public record Page(string Route, string Title);
public record Edge(string From, string To, string Id);
public record Finding(string Route, string Name, string? Description);
public record Knowledge(int Version, Page[] Pages, Edge[] Navigation, Finding[] Elements, string Profile = "public")
{
    public static Knowledge Load(string? path)
    {
        if (string.IsNullOrEmpty(path)) return new(1, [], [], []);
        using var file = File.OpenRead(path);
        if (file.Length > 16_777_216 || JsonSerializer.Deserialize<Knowledge>(file, JsonSerializerOptions.Web)
            is not { Version: 1, Profile: "public", Pages: not null, Navigation: not null, Elements: not null } data ||
            data.Pages.Any(p => p == null || !Query.Text(p.Route, 512) || p.Title == null) ||
            data.Elements.Any(e => e == null || !Query.Text(e.Route, 512) || e.Name == null) ||
            data.Navigation.Any(e => e == null || !Query.Text(e.From, 512) || !Query.Text(e.To, 512) || !Query.Text(e.Id, 256)))
            throw new InvalidDataException("Expected public v1 manifest with routes, elements and edges.");
        return data;
    }

    public Edge[] Path(string start, string end)
    {
        var links = Navigation.ToLookup(x => x.From);
        var visited = new HashSet<string> { start };
        Queue<(string, Edge[])> queue = new();
        queue.Enqueue((start, []));
        while (queue.TryDequeue(out var pair))
        {
            var (here, path) = pair;
            if (here == end) return path;
            if (path.Length == 8) continue;
            foreach (var edge in links[here])
                if (visited.Add(edge.To)) queue.Enqueue((edge.To, [.. path, edge]));
        }
        return [];
    }

    public static int Score(string request, string label)
    {
        if (string.IsNullOrWhiteSpace(label)) return 0;
        var words = Regex.Split(request.ToLowerInvariant(), @"[^\p{L}\p{N}]+").ToHashSet();
        var terms = Regex.Split(label.ToLowerInvariant(), @"[^\p{L}\p{N}]+")
            .Where(s => s.Length > 1 && s is not ("the" or "how" or "to" or "and" or "my" or "را")).ToArray();
        return terms.Length > 0 && terms.All(words.Contains) ? terms.Length : 0;
    }

    public static T? Unique<T>(IEnumerable<T> items, Func<T, int> rank) where T : class
    {
        var best = items.Select(i => (item: i, score: rank(i))).Where(p => p.score > 0)
            .OrderByDescending(p => p.score).Take(2).ToArray();
        return best.Length == 0 || best.Length == 2 && best[0].score == best[1].score ? null : best[0].item;
    }

    public Context Prepare(Query q)
    {
        var page = Unique(Pages, p => Math.Max(Score(q.Message, p.Title), Score(q.Message, p.Route)));
        var path = page == null ? [] : Path(q.Route, page.Route);
        var facts = Elements.Where(e => e.Route == q.Route || e.Route == page?.Route)
            .OrderByDescending(e => Score(q.Message, e.Name)).Take(8).ToArray();
        var elements = q.Elements.Where(e => e.Enabled).OrderByDescending(e => e.Id == path.FirstOrDefault()?.Id)
            .ThenByDescending(e => Score(q.Message, e.Name)).Take(32).ToArray();
        return new(q with { Elements = elements, History = q.History.TakeLast(4).ToArray() }, path, facts);
    }
}
public record Context(Query Request, Edge[] Path, Finding[] Facts);
