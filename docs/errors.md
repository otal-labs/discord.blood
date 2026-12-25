# Errors

Everything that talks to Discord fails with `discord.Error`:

| | |
|---|---|
| `Api(error)` | Discord said no. `error.code` is [Discord's code](https://docs.discord.com/developers/topics/opcodes-and-status-codes), `error.fields` says which field is wrong |
| `Unauthorized` | Discord doesn't accept the token |
| `Transport` | No answer came. For a change, it's unknown whether Discord made it |
| `Decode` | The answer isn't what this version expects |
| `Invalid` | Discord would refuse this, so it wasn't sent |
| `RateLimited { route, retry_after_ms }` | Discord refused a request 5 times with a 429, although it waited each time, or the bot asked the gateway for all members of a server too soon |
| `Refused { why }` | The bot itself says no |
| `CannotRun` | The bot can't start or go on |
| `Cancelled` | The task was cancelled |

```blood
discord.rest.delete_message(channel_id, message_id) catch {
    // Somebody was faster.
    discord.Error.Api(error) if error.code == 10008 => (),
    _ => ?
}
```

## What users see

If a handler for a command, click or form fails, the user gets "Something went wrong. Try again later.", and the error goes to the log.
The message never says more, because an error may hold things that aren't for users.

To tell them something, fail with `Refused`. It isn't logged:

```blood
fail .Refused { why: "There is no tag `$name`." }
```

If a handler returns without an answer, the log says so.

## The log

`discord.Live` writes to the error output: failed handlers, interactions without an answer, lost connections, and why a bot can't start.
For another log, list the layers of `discord.Live` yourself and put your own `std.Log` in place of `discord.LogToStderr`.

Tokens are never printed. An interaction's token is a `discord.Secret`, which shows as `hidden`.
