# Contributing

You need Blood 0.0.23 and Clang 16 or newer as `clang` on your `PATH`.

```sh
blood pkg fetch
blood check && blood lint && blood test
```

## Layout

| Folder | Namespace | What it holds |
|---|---|---|
| `discord/core` | `discord` | IDs, timestamps, errors and other types every part uses |
| `discord/model` | `discord` | Discord's objects. `model/generated` comes from Discord's OpenAPI file |
| `discord/rest` | `discord.rest` | One function per HTTP endpoint, rate limits and file uploads |
| `discord/gateway` | `discord.gateway` | Shards, events and compression |
| `discord/cache` | `discord.cache` | An optional store of guilds, channels, roles and members |
| `discord/interactions` | `discord.interactions` | Commands, components, modals and interactions over HTTP |
| `discord/voice` | `discord.voice` | Voice connections, a separate package |
| `tools/gen` | `gen` | Writes the generated code from `tools/gen/openapi.json` |
| `tools/docs` | `docs` | Copies the code of the README and the guides to where `blood check` sees it |
| `tools/drift` | `drift` | Compares the field and enum tables of Discord's documentation with our types |
| `bench` | | Benchmarks, also of other libraries |
| `website` | | The documentation site, made from `docs`, the README and the source. Its README says how to run it |

After a change to a guide, run `blood run tools/docs && blood check`. CI does the same. Delete
`examples/from_docs_tests.blood` before `blood lint`, which would complain about the guides' unused names.

Never edit a generated file. Change the generator and run it again; CI fails if the two differ.

## Rules

- **Protocol code does no I/O.** Shards, rate limits, voice and encryption are state machines: bytes, events and
  the time go in, actions come out. A thin layer does the sockets. That makes every reconnect and limit testable
  without a network.
- **I/O goes through a service.** A function that talks to Discord has `needs { discord.Rest }`, so a bot's tests
  can provide a stub.
- **Decode late.** The gateway reads an event's name and sequence number first, and parses the rest only if
  something wants it.
- **Unknown is normal.** Discord adds values without warning. An enum it can extend has an `Unknown` variant, a
  missing response field gets its default, and an unknown event is passed on as raw JSON.
- **Nothing from the network may trap.** Use `get`, `checked_*` and `?` on data from outside. A trap ends the bot.
- **The token never appears** in an error, a log line or `Show` output.
- **Hot paths don't allocate** without a reason, and a test holds them to it with `std.perf.heap_allocs()`.
- Names follow `blood guide naming`, style follows `blood guide style`. Comments say why, not what.
