# Cache

There is none unless you ask for it. To have one, provide `discord.cache.Cache.Memory`, list the events it needs, and call
`run_with_cache`:

```blood
let config = discord.Config {
    events: [.GuildCreate, .GuildUpdate, .GuildDelete, .ChannelCreate, .ChannelUpdate, .ChannelDelete, .GuildRoleCreate, .GuildRoleUpdate, .GuildRoleDelete],
    ..discord.Config.from_env()
}
let keep = discord.cache.Config { members: false, users: false, voice_states: false, emojis: false }
provide { http.Client.Host, discord.Settings.Of(move config), discord.Live, discord.cache.Cache.Memory(keep) } {
    discord.run_with_cache<Command>() { update => try on_update(update) }?
}
```

Then any handler that `needs { discord.cache.Cache }` can look things up:

```blood
let guild = discord.cache.Cache.guild(guild_id)
let may = discord.cache.Cache.permissions(guild_id, user_id, .Some(channel_id))
```

What you get is a copy, and stays as it was. A handler finds at least what its own event says.

Every part costs memory and is right only if its events arrive. A part whose events aren't in the list gets old without a warning. Members
need the privileged `GUILD_MEMBERS` intent. An interaction brings its user, member, channel and their permissions along, so commands
rarely need a cache.
