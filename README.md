# discord.blood

**[Documentation](https://otal-labs.github.io/discord.blood/)** · [Getting started](https://otal-labs.github.io/discord.blood/docs/getting-started/) · [Changelog](https://otal-labs.github.io/discord.blood/changelog/)

A Discord bot library written in [Blood](https://github.com/anomalyco/blood). It has:

- every HTTP endpoint in Discord's documentation, except the deprecated ones
- every documented gateway event, with sharding
- slash commands, components, forms, and interactions over HTTP
- voice: it plays and receives Opus audio. It has no video and doesn't convert other formats

What it does for you:

- A command is a variant of an enum, or in a larger bot a struct of its own. The compiler refuses one that Discord would refuse.
- Rate limits, reconnects and resumes are handled for you.
- A bot's tests run without a token or a network.
- Bots that don't need a cache don't pay for one.

## Before you use it

Blood is pre-alpha and changes without backward compatibility. This library needs exactly version 0.0.28.

Blood's TLS and cryptography have not been audited, and neither has this library's voice encryption. Don't use it where a leaked token
or a listened-in call would do real harm.

The tests run against Discord's documentation, its OpenAPI file and local servers. Commands, components and voice have not yet run
against Discord itself.

## Your first bot

You need [Blood 0.0.28](https://github.com/anomalyco/blood/releases) and Clang 16 or newer as `clang` on your `PATH`.

Make a folder with two files. `package.blood`:

```blood
Package {
    name: "hello",
    entry: "hello.main",
    toolchain: "0.0.28",
    caps: [.Clock, .Env, .Fs, .Net, .Process, .Random, .Scheduler, .Stdio],
    deps: [
        Dep {
            name: "discord",
            source: .Git { url: "https://github.com/otal-labs/discord.blood", tag: "v0.4.0", path: "discord" },
            caps: [.Clock, .Env, .Fs, .Net, .Process, .Random, .Scheduler, .Stdio],
        },
        Dep { name: "http", source: .Blood, caps: [.Clock, .Fs, .Net, .Process, .Random, .Scheduler] },
    ],
    grants: [
        Grant { source: .Blood, via: ["http", "schedule"], caps: [.Clock] },
        Grant { source: .Blood, via: ["http", "tls"], caps: [.Fs] },
        Grant { source: .Blood, via: ["http", "tls.io"], caps: [.Fs, .Net] },
    ],
}
```

`main.blood`:

```blood
namespace hello

@derive(discord.Commands)
enum Command {
    /// Rolls a die
    Roll {
        /// How many sides
        @discord.Commands(min: 2) sides: u64 = 6,
    },
    /// Shows when somebody joined Discord
    Since {
        /// Whose account
        who: discord.User,
    },
}

fn on_command(ctx: discord.Context, command: Command) needs { discord.Rest, std.sys.Clock } fails { discord.Error } {
    match command {
        .Roll { sides } => ctx.reply("You rolled ${std.sys.Clock.now() / 1000 % sides + 1}.")?,
        .Since { who } => ctx.reply("${who.username} joined <t:${who.id.created_at_ms() / 1000}:D>.", ephemeral: true)?,
    }
}

pub fn main() needs { std.sys.Env } fails { discord.Error } {
    provide { http.Client.Host, discord.Settings.Of(discord.Config.from_env()), discord.Live } {
        discord.run<Command>() { update =>
            match update {
                .Command { ctx, command } => try on_command(ctx, command),
                _ => .Ok(()),
            }
        }?
    }
}
```

Create an application in the [Developer Portal](https://discord.com/developers/applications), copy its bot token, and add the bot to a
server with the scopes `bot` and `applications.commands`. Then:

```sh
blood pkg lock
blood build -o ./hello
DISCORD_TOKEN=your-token ./hello
```

Type `/roll` in the server. Ctrl-C stops the bot once its handlers have finished.

When the bot outgrows one enum, give each thing it does a struct and a file of its own. Buttons, forms, jobs and answers to messages work the
same way, and the library asks Discord for what they need:

```blood
/// Every weekday at nine, in UTC.
@derive(discord.Feature)
@discord.Feature(job: "0 9 * * mon-fri")
struct Morning {}

fn Morning.run(morning: Morning, due: discord.Timestamp) needs { discord.Rest } fails { discord.Error } {
    let lobby = discord.Snowflake.new(1100000000000000000)
    let _ = discord.rest.create_message(lobby, discord.MessageCreateRequest { content: .Some("Good morning!") })?
}
```

Adding one is a new file and `blood run list.blood`. [Features](docs/features.md) has the rest.

The `caps` say what the bot may touch. Blood asks for them again for the packages that `http` uses, which are the three `grants`.

## Speed

Every library got the same bytes from the same fake Discord on one computer. Lower is better.

| | discord.blood | discord.js | discordgo | Discord.Net |
|---|---|---|---|---|
| An event the bot has no handler for | **0.11 µs** | 12.9 µs | 11.8 µs | 18.7 µs |
| A message, reading three fields of it | **0.80 µs** | | | |
| A message, with all of its fields | **1.5 µs** | 9.2 µs | 22.5 µs | 27.7 µs |
| Processor time to send a message | **20 µs** | 208 µs | 83 µs | 745 µs |
| Processor time to start | **under 10 ms** | 337 ms | 17 ms | 418 ms |
| Memory, with a server of 900 members | **7 MB** | 98 MB | 15 MB | 107 MB |
| Memory, after a flood of messages | 42 MB | 313 MB | **17 MB** | 126 MB |

An event without a handler is over 100 times faster than in the others, because it is never parsed. The others parse it, and by default keep
what it says in their cache; a bot that turns on this library's cache gives up part of that lead. Reading a whole message is 6 to 18 times
faster. In a flood, events wait in memory so that one slow server can't hold up the others. How long Discord takes to answer is the same for everybody, and it's far more than any of this.

[bench](bench) says how this was measured and how to repeat it.

## Guides

| | |
|---|---|
| [Commands](docs/commands.md) | Options, choices, subcommands, menus, autocomplete, permissions |
| [Features](docs/features.md) | One struct for each command, button, form, job or trigger |
| [Components](docs/components.md) | Buttons, menus, forms, layouts, waiting for a click |
| [Events and intents](docs/events.md) | Messages, members and everything else the gateway sends |
| [Interactions over HTTP](docs/http.md) | A bot without a gateway connection, and webhook events |
| [REST](docs/rest.md) | Every endpoint, files, paging, rate limits |
| [Cache](docs/cache.md) | Guilds, channels, roles and members in memory |
| [Sharding](docs/sharding.md) | Large bots |
| [Voice](docs/voice.md) | Playing and receiving audio |
| [Errors](docs/errors.md) | What can go wrong, and what users see |
| [Testing](docs/testing.md) | Tests without Discord |
| [Coming from another library](docs/migrating.md) | discord.js and Discord.Net side by side |

[examples](examples) has a complete bot for each of the larger topics. Run one from this repository with
`DISCORD_TOKEN=... blood run examples.components.main`.

## License

[MIT](LICENSE)
