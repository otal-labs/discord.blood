using System.Diagnostics;
using Discord;
using Discord.Net.Rest;
using Discord.WebSocket;

var port = Environment.GetEnvironmentVariable("PORT");
var client = new DiscordSocketClient(new DiscordSocketConfig
{
    GatewayIntents = GatewayIntents.Guilds | GatewayIntents.GuildMessages | GatewayIntents.GuildPresences | GatewayIntents.MessageContent,
    GatewayHost = $"ws://127.0.0.1:{port}/",
    RestClientProvider = _ => DefaultRestClientProvider.Instance($"http://127.0.0.1:{port}/api/v10/"),
});
var process = Process.GetCurrentProcess();
var clock = new Stopwatch();
var cpu = TimeSpan.Zero;
var seen = 0;
client.MessageReceived += message => { _ = Handle(message); return Task.CompletedTask; };
async Task Handle(SocketMessage message)
{
    if (message.Content == "!start")
    {
        process.Refresh(); cpu = process.TotalProcessorTime; clock.Start();
        if (Environment.GetEnvironmentVariable("SCENARIO") != "rest") return;
        for (var count = int.Parse(Environment.GetEnvironmentVariable("COUNT")!); seen < count; seen++) await message.Channel.SendMessageAsync("Pong!");
    }
    else if (message.Content != "!done") { if (message.Author.Username.Length > 0 && message.Content.Length > 0) seen++; return; }
    process.Refresh();
    var used = process.TotalProcessorTime - cpu;
    var peak = File.ReadLines("/proc/self/status").First(l => l.StartsWith("VmHWM")).Split(' ', StringSplitOptions.RemoveEmptyEntries)[1];
    Console.WriteLine(FormattableString.Invariant($"{{\"wall_ms\":{clock.Elapsed.TotalMilliseconds},\"cpu_ms\":{used.TotalMilliseconds},\"total_cpu_ms\":{process.TotalProcessorTime.TotalMilliseconds},\"peak_kb\":{peak},\"seen\":{seen}}}"));
    Environment.Exit(0);
}
if (Environment.GetEnvironmentVariable("DEBUG") is not null) client.Log += m => { Console.Error.WriteLine(m); return Task.CompletedTask; };
await client.LoginAsync(TokenType.Bot, "MTEw.bench.token", validateToken: false);
await client.StartAsync();
await Task.Delay(Timeout.Infinite);
