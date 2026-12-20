var app = WebApplication.CreateBuilder(args).Build();
app.MapGet("/", () => Results.File(Path.Join(AppContext.BaseDirectory, "index.html"), "text/html"));
app.MapGet("/agentify.min.js", () => Results.File(Path.Join(AppContext.BaseDirectory, "agentify.min.js"), "text/javascript"));
app.Run();
