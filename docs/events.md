# Events and intents

List the events you want in `Config.events`:

```blood
let config = discord.Config { events: [.MessageCreate, .GuildMemberAdd], ..discord.Config.from_env() }
```

They arrive as `Update.Event`:

```blood
.Event(.MessageCreate(event)) => if event.message.content == "!ping" {
    let _ = discord.rest.create_message(event.message.channel_id, discord.MessageCreateRequest { content: .Some("Pong!") })?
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

## Talking to the gateway

Add `discord.gateway.Client` to a handler's `needs`:

```blood
discord.gateway.Client.send(.UpdatePresence(discord.gateway.Presence { status: .Idle }))?
let members = discord.gateway.Client.members(discord.gateway.MemberQuery { guild_id })?
```

`Config.presence` is what the bot shows from the start.
