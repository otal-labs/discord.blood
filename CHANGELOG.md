# Changelog

Until 1.0, a new minor version may change the API. Each version names the Blood version it needs.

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
