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
let channel = discord.cache.Cache.channel(guild_id, channel_id)
```

What you get is a copy, and stays as it was. A handler finds at least what its own event says.

Every part costs memory and is right only if its events arrive. A part whose events aren't in the list gets old without a warning.

## Permissions

An interaction brings its user, member and channel along, with their permissions already worked out. For a command, `ctx.need_permissions`
is enough, and needs no cache.

Elsewhere, such as for a message, `Cache.permissions` works them out:

```blood
let may = discord.cache.Cache.permissions(guild_id, user_id, .Some(channel_id))
```

It needs the channels, the roles and that member. So leave `members` on, and add `.GuildMemberAdd`, `.GuildMemberUpdate` and
`.GuildMemberRemove` to the events above. They need the privileged `GUILD_MEMBERS` intent. For a member the cache doesn't know the answer
is `.None`. With `members: false`, as above, that's everybody but the server's owner. In a large server Discord doesn't send all members at
the start, so somebody it hasn't named yet is unknown too. `gateway.Client.members` asks for them, and the cache keeps them if
`.GuildMembersChunk` is in the events.
