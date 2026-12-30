# Changelog

Until 1.0, a new minor version may change the API. Each version names the Blood version it needs.

## 0.4.0, Blood 0.0.28

- Needs Blood 0.0.28 instead of 0.0.23.
- TLS is a layer now, as Blood wants it. `discord.Live` brings Blood's own, so a bot's `main` stays as it was. For another, list the layers of
  `discord.Live` yourself and put yours in place of `tls.Unaudited`.
- In a bot's `package.blood`, each `Grant` needs a `source: .Blood`.

## 0.3.0, Blood 0.0.23

One struct for each thing a bot does. [docs/features.md](docs/features.md) is the guide, and [examples/features](examples/features) a bot.

**Added**

- `@derive(discord.Feature)` makes a struct a command, a button, a form, a job, or an answer to messages, reactions or events. `blood run list.blood`
  finds them and writes the bot's list, which runs with `discord.run_features`, `run_features_with_cache` or `serve_features`. Events and
  intents follow from it. The compiler refuses two commands with one name, custom IDs that collide, bad cron lines and functions that nothing would call.
- For these: cooldowns, switching one off, `ctx.show_help` for a `/help`, and `Config.log_channel` for unexpected errors.
- `discord.Cron` reads cron lines, and `Message.reply` answers a message.
- `discord.testing` has `feed`, `run_job`, `menu_command` and `typing`.

**Changed**

- What the library sends pings the users it mentions, but no roles and not `@everyone`, unless `allowed_mentions` says so. That goes for
  `ctx.reply`, `edit`, `follow_up` and `message.reply`. The text of a `Refused` pings nobody. A bot that repeated what somebody typed
  could ping the whole server.
- `interactions.Source` has one more operation, `want`, and its `listen` gets the events to hand on. `interactions.prepare` gets the commands.
  That only matters to code that calls or replaces them itself.

## 0.2.0, Blood 0.0.23

A round of bug hunting on 0.1.0. If you use 0.1.0, update: a user could hide a message from a bot with one odd value, and one slow server
could stop the others.

**Changed**

- `discord.run_with_cache` needs `Config.cache`, which also brings the events the cache depends on.
- `interactions.Endpoint` needs `std.Log`.
- `Bot.watch`, `Queue` and `Cache` have changed for those who write their own layers.
- `discord.Error.RateLimited` also comes when `Client.members` asks too soon.

**Fixed**

- A value that doesn't fit is given up alone, instead of the event, the message or the server it came in.
- A slow handler holds back only its own server.
- Clicks reach the handlers that wait for them however busy the bot is, and two answers at once both arrive.
- Stopping or cancelling a bot takes effect at once, also while it connects or waits for a rate limit.
- `Client.members` returns everybody or fails, and works inside a handler.
- Voice calls survive a silent server, dropped connections and lost handshake messages, and don't reconnect in a tight loop.
- `ctx.edit` drops old files. Commands are counted the way Discord counts them.
- A message whose connection timed out before anything was sent goes again.

**Added**

- Media channels, and about 20 documented fields and values that Discord's OpenAPI file leaves out. CI compares the types with the
  documentation's tables.
- `Client.stop(true)` returns the sessions under `discord.Live`, and `Config.sessions` takes them back.

## 0.1.0, Blood 0.0.23

The first version.
