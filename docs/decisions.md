# Decisions

Choices behind the first version, why, and how to change each.

| Choice | Why | To change it |
|---|---|---|
| Endpoints and types are generated from Discord's OpenAPI file | It's the only way to prove that nothing is missing | `tools/gen` |
| Every ID is one `Snowflake` type, not one type per kind of object | Discord's file doesn't say what an ID belongs to | Name the kinds in the generator |
| A script in the bot's folder lists its features | A derive in Blood sees only what it's given by name. The list has to be written while the bot doesn't compile, when neither its own code nor the library's runs, but a script does | `examples/features/list.blood`, and nothing at all once Blood can enumerate a program's types |
| Commands can be an enum or features | An enum is shorter for a small bot. Its derive also makes the subcommands of a feature | Drop `discord.run` in favour of `run_features` |
| Voice is a package of its own | It needs UDP and encryption that most bots don't | Move the folder into `discord` |
| Voice plays Opus only | Encoding other audio needs libopus, a C dependency | Add an optional package around libopus |
| DAVE and MLS are written in Blood instead of binding Discord's C++ library | No C dependency, and tested against the RFC's vectors and a second implementation | Bind `libdave` behind the same functions |
| The cache is off unless a bot asks for it | Most bots need little of it, and it's the largest cost in other libraries | `discord/cache` |
| Benchmarks use a fake Discord on this computer | Discord's own answer time would hide every difference | `bench/server.mjs` |
| The speed goal was 100 times faster than other libraries. It holds for events without a handler, not for messages a bot reads in full | Parsing has a floor, and most bots ignore most events | `discord/gateway/shard.blood`, `tools/gen` |
| A call without end-to-end encryption ends unless the bot allows it | Nobody should be listened to without knowing | `join(allow_unencrypted: true)` |
| The copyright holder is OTAL Software Limited | The repository belongs to otal-labs | `LICENSE` |

## Not tested against the real Discord

That needs a bot token, a test server and a voice channel. The unauthenticated endpoints and the TLS connection to the
gateway were tried. Everything else ran against Discord's documentation, its OpenAPI file, a local gateway and recorded data.
