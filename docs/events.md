---
title: Events and intents
description: Messages, members and everything else the gateway sends.
---

# Events and intents

List the events you want in `Config.events`:

```blood
let config = discord.Config { events: [.MessageCreate, .GuildMemberAdd], ..discord.Config.from_env() }
```

They arrive as `Update.Event`:

```blood
.Event(.MessageCreate(message)) => if message.content == "!ping" {
    let _ = discord.rest.create_message(message.channel_id, discord.MessageCreateRequest { content: .Some("Pong!") })?
},
.Event(.GuildMemberAdd(event)) => std.sys.Stdio.eprintln("${event.member.user.username} joined server ${event.guild_id}"),
```

The list also chooses the bot's intents, so Discord doesn't send what you didn't ask for. Some intents bring other events along. Those are
dropped before their data is read.

Three intents are privileged: `GUILD_MEMBERS`, `GUILD_PRESENCES` and `MESSAGE_CONTENT`. Switch them on in the Developer Portal, or the bot
stops with "a privileged intent isn't switched on". `MESSAGE_CONTENT` belongs to no event. Without it, `content` is empty in messages that
don't mention the bot. Ask for it yourself:

```blood
more_intents: discord.gateway.Intents.MESSAGE_CONTENT,
```

An event this version doesn't know, or can't read, is `Event.Unknown { name, data }` with its JSON.

## Order

Handlers run at the same time, so two messages from one channel may be handled together. If you need each server's events one after
another, use `discord.gateway.run`, which keeps their order and gives you the bare events.

There, a handler that takes long holds back its own server and one of `Config.workers`, and nobody else: other servers go to the other
workers, and heartbeats and the answers to `Client.members` always get through. While all workers are stuck, events wait.

At most 64 MB of events wait for all servers together, or 256 MB while a handler waits for `Client.members`. When that is full:

- A server with more than 8 MB waiting for more than 10 seconds loses them, with a warning in the log, and goes on with the newest,
  because an old click is worth nothing any more. `discord.cache` misses what was dropped until Discord sends that server again.
- If there is no such server, the shards stop reading until there is room, and nothing is lost.

A shard's `Ready` is always handled before anything that came after it.

## Only a few fields of very many events

`run` decodes every event it hands you, with all of its fields. A bot that looks at a word or two in millions of messages can skip that:
`discord.gateway.run_envelopes` hands over each event undecoded, and you read it as a struct with just the fields you need.

```blood
@derive(std.Json)
struct Written { content: str = "", channel_id: discord.Snowflake }

pub fn main() needs { std.sys.Env } fails { discord.Error, discord.gateway.RunError, std.sys.IoError } {
    let config = discord.Config {
        events: [.MessageCreate],
        more_intents: discord.gateway.Intents.MESSAGE_CONTENT,
        ..discord.Config.from_env()
    }
    provide { http.Client.Host, discord.Settings.Of(move config), discord.Live } {
        let _ = discord.gateway.run_envelopes() { event =>
            if event.kind != .MessageCreate { return }
            let .Ok(written) = (try event.decode<Written>()) else { return }
            if written.content == "!ping" {
                let sent = try discord.rest.create_message(written.channel_id, discord.MessageCreateRequest { content: .Some("Pong!") })
                if sent is .Err(error) { std.Log.error("$error") }
            }
        }?
    }
}
```

`event.kind` says what happened, and `event.raw()` is its whole JSON. This is only the gateway: it doesn't register commands, `ctx` and
`wait_for_click` don't exist here, and what the handler fails with is yours to deal with. Like `gateway.run`, it keeps each server's
events in order.

## Restarting without losing events

`gateway.run` and `run_envelopes` return the sessions if you end them with `discord.gateway.Client.stop(true)`. Give them to the next start as
`Config.sessions` within a few minutes, and Discord sends what happened in between. `discord.run` doesn't return them.

## Talking to the gateway

Add `discord.gateway.Client` to a handler's `needs`:

```blood
discord.gateway.Client.send(.UpdatePresence(discord.gateway.Presence { status: .Idle }))?
let members = discord.gateway.Client.members(discord.gateway.MemberQuery { guild_id })?
```

`Config.presence` is what the bot shows from the start.
