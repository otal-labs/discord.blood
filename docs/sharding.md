# Sharding

Discord splits large bots over several connections, the shards. Each gets the events of some of the servers. `discord.run` asks Discord how
many the bot should have and runs all of them, so there is nothing to do for most bots. Discord requires more than one from 2500 servers.

Shards connect in the order and at the speed Discord allows. After a lost connection a shard resumes and gets the events it missed.

## Several processes

Give each process a part of the shards, and all of them the same `shard_count`:

```blood
let first = discord.Config { shard_count: .Some(32), first_shard: 0, end_shard: .Some(16), ..discord.Config.from_env() }
let second = discord.Config { shard_count: .Some(32), first_shard: 16, ..discord.Config.from_env() }
```

They don't know of each other. Start them one after another, or they connect faster than Discord allows. Cooldowns, the cache and rate
limits are each process's own. Let only one register the commands, and set `register: false` in the others.

## Threads

Each shard has a thread, and so has each handler: `Config.handlers` (32 at first) that run, and `Config.waiting_handlers` (96) more so that
others can wait for a click. If the shards and running handlers are more than the system allows, the bot says so when it starts. Handlers that wait for Discord or a database use no processor time, so more of them than processors is fine.

If all handlers are busy, events wait, up to [the limits](events.md#order) of 8 MB for a server and 64 MB for all. Heartbeats go on.
