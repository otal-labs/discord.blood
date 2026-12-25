---
title: Errors
description: What can go wrong, what users see, and what goes to the log.
---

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

## Values that don't fit

Discord sometimes sends a value that its own documentation rules out, and a few come from users' own programs, such as the times in a
status. One of them never costs the bot the whole event or answer:

- The field gets its default: `.None`, 0, an empty text or an empty list.
- An item of a list that can't be read is left out, and so is an object in it whose own `id` can't be read.
- Only if the event's or answer's own `id` can't be read, or it isn't JSON, does it arrive as `Event.Unknown` or fail with `Decode`.

If more than a few kinds of values are wrong, the whole fields around them go, so that a message made to be slow to read isn't. Events
and requests over HTTP that had such values get a line in the log, with the fields' names but not what was in them. Answers of
`discord.rest` don't. To see the names yourself, use `discord.decode_json_noting`.

## What users see

If a handler for a command, click or form fails, the user gets "Something went wrong. Try again later.", and the error goes to the log.
The message never says more, because an error may hold things that aren't for users.

To tell them something, fail with `Refused`. It isn't logged, and pings nobody, whatever is in it:

```blood
fail .Refused { why: "There is no tag `$name`." }
```

If a handler returns without an answer, the log says so.

## The log

`discord.Live` writes to the error output: failed handlers, interactions without an answer, lost connections, and why a bot can't start.
For another log, list the layers of `discord.Live` yourself and put your own `std.Log` in place of `discord.LogToStderr`.

Tokens are never printed. An interaction's token is a `discord.Secret`, which shows as `hidden`.
