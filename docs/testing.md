---
title: Testing
description: Tests of a bot without a token or a network.
---

# Testing

A bot's handler can be tested without a token or a network. Make an event with `discord.testing`, pass it to `discord.handle`, and look at
what the bot sent:

```blood
test "roll answers" {
    provide { discord.testing.Offline } {
        discord.handle<Command>(discord.testing.command("roll", options: [("sides", .Integer(1))])) { update => try on_update(update) }
        assert discord.testing.replies() == ["You rolled 1."]
    }
}
```

| | |
|---|---|
| `testing.command("tag show", options: [...])` | A command, also with subcommands. `permissions` is what the user may do |
| `testing.click(Click.Tea { cups: 1 })` | A button, or a select menu with `values: [...]` |
| `testing.menu_command("Quote", .Message, message_id, resolved: ...)` | A command in the menu of a user or message |
| `testing.typing("tag", "name", "ru")` | Somebody who has typed "ru" into an option with `autocomplete` |
| `testing.modal(id, [("name", "alice")])` | A submitted form |
| `testing.message("hi")` | A message in a server |
| `testing.replies()` | The texts the bot sent |

For any other event, build the `discord.Event` yourself.

A bot made of [features](features.md) gets the same events with `discord.testing.feed(event, Features_for_bot)` instead of `discord.handle`.

Users, roles and channels in options are IDs, and the objects come beside them, as Discord sends them:

```blood
let resolved = discord.ResolvedData {}
resolved.users.insert("5", discord.User { id: discord.Snowflake.new(5), username: "bob", ..std.Default.default() })
let event = discord.testing.command("since", options: [("who", .Text("5"))], resolved: resolved)
```

`discord.RestStub.requests()` has every request with its route, path and body. A request gets `{}` as its answer, from which any object can
be read. For another, say so first:

```blood
discord.RestStub.reply("GET /guilds/{guild_id}", 200, "{\"name\":\"Acme\"}")
discord.RestStub.reply("POST /channels/{channel_id}/messages", 403, "{\"code\":50013}")
```

Time stands still in these tests. `std.sys.Clock.TestControl.advance(std.time.seconds(5))` moves it.

[examples/moderation_tests.blood](../examples/moderation_tests.blood) tests a whole command.
