# Benchmarks

`server.mjs` is a fake Discord: enough of the HTTP API and the gateway for a real library to log in, and then a flood of one event. It
builds the bytes before anybody connects. Each library runs its ordinary client in a process of its own, over real sockets on loopback,
without compression or TLS, and measures itself between the first and the last event.

| Scenario | What happens |
|---|---|
| `message` | `MESSAGE_CREATE`, 1.5 KB. The handler reads the author's name and the text |
| `presence` | `PRESENCE_UPDATE`, 0.5 KB, for 900 members in turn. The bot has no handler for it |
| `rest` | The bot sends 3000 messages one after another |
| `start` | From the start of the process to the first message, with one server of 900 members |

You need Node 24, Go 1.27, .NET 10, Blood and Clang.

```sh
(cd bench/rivals/discordjs && npm ci)
(cd bench/rivals/discordgo && go build -o bin/client .)
(cd bench/rivals/discordnet && dotnet build -c Release -o bin/out)
blood build bench.main -o bench/bin/client
node bench/run.mjs
```

## Results

Medians of 5 rounds in which the libraries took turns, on an AMD Ryzen AI 9 HX 370 with Linux 7.0, 25 December 2026. discord.blood 0.2.0 on Blood 0.0.23,
discord.js 14.29.0 on Node 24.22.2, Discord.Net 3.20.2 on .NET 10, discordgo on Go 1.27.4.

| Time per event or request (processor time) | discord.blood | discord.js | discordgo | Discord.Net |
|---|---|---|---|---|
| `presence` | 105 ns (105) | 12,927 ns (18,303) | 11,753 ns (17,592) | 18,651 ns (24,743) |
| `message` | 1,507 ns (1,934) | 9,221 ns (13,279) | 22,466 ns (32,146) | 27,673 ns (34,629) |
| `message`, three fields with `run_envelopes` | 804 ns (1,170) | | | |
| `rest` | 48 µs (20) | 159 µs (208) | 84 µs (83) | 646 µs (745) |

| Peak memory | discord.blood | discord.js | discordgo | Discord.Net |
|---|---|---|---|---|
| `start` | 7 MB | 98 MB | 15 MB | 107 MB |
| `message` | 42 MB | 313 MB | 17 MB | 126 MB |

Version 0.1.0 took 91 ns, 1,418 ns and 643 ns for the first three rows, and 8 MB in `message`. Since 0.2.0 each server has its own queue, so
that a slow handler can't hold up other servers, and a flood waits in it.

## What to keep in mind

- Every library runs with its default settings. discord.js and Discord.Net then cache presences and discord.js the last messages, and
  that is part of what they are measured doing. discord.blood has no cache unless a bot adds one.
- discord.js waits for its own limit of 50 requests a second, and so does this library. Both have it lifted in `rest`.
- In `rest` the time includes the fake Discord's own work, so processor time is the fairer number.
- discord.blood's processor time comes from clock ticks of 10 ms, too coarse for `start`.
- A real bot receives far fewer events a second than this. The processor time and the memory are what it saves.
