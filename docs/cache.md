---
title: Cache
description: Keeping guilds, channels, roles and members in memory, and asking what a member may do.
---

# Cache

There is none unless you ask for it. To have one, say what it keeps, provide `discord.cache.Cache.Memory`, and call `run_with_cache`:

```blood
let keep = discord.cache.Config { members: false, users: false, voice_states: false, emojis: false }
let config = discord.Config { cache: .Some(keep), ..discord.Config.from_env() }
provide { http.Client.Host, discord.Settings.Of(move config), discord.Live, discord.cache.Cache.Memory(keep) } {
    discord.run_with_cache<Command>() { update => try on_update(update) }?
}
```

The events for the cache come by themselves, and your handler doesn't see them. List in `events` only what the handler wants.

Then any handler that `needs { discord.cache.Cache }` can look things up:

```blood
let guild = discord.cache.Cache.guild(guild_id)
let channel = discord.cache.Cache.channel(guild_id, channel_id)
```

What you get is a copy, and stays as it was. A handler finds at least what its own event says.

Every part costs memory, so leave out what you don't need.

## Permissions

An interaction brings its user, member and channel along, with their permissions already worked out. For a command, `ctx.need_permissions`
is enough, and needs no cache.

Elsewhere, such as for a message, `Cache.permissions` works them out:

```blood
let may = discord.cache.Cache.permissions(guild_id, user_id, .Some(channel_id))
```

It needs the channels, the roles and that member. So leave `members` on, and add the privileged intent that keeps them right, which nothing
asks for by itself: `more_intents: discord.gateway.Intents.GUILD_MEMBERS`. For a member the cache doesn't know the answer is `.None`. With
`members: false`, as above, that's everybody but the server's owner. In a large server Discord doesn't send all members at the start, so
somebody it hasn't named yet is unknown too. `gateway.Client.members` asks for them, and the cache keeps them.

## With `gateway.run`

Pass every event to `Cache.update` yourself, first thing in the handler, and add `keep.events()` to the events you ask for.
