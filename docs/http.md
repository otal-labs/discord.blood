---
title: Interactions over HTTP
description: A bot without a gateway connection, and webhook events.
---

# Interactions over HTTP

A bot that only has commands and components needs no gateway connection. Discord can send each interaction to your server.

```blood
pub fn main() needs { std.sys.Env } fails { discord.Error } {
    let public_key = std.sys.Env.var("DISCORD_PUBLIC_KEY") ?? ""
    provide { http.Client.Host, discord.Settings.Of(discord.Config.from_env()), discord.LiveHttp, discord.interactions.Endpoint(public_key) } {
        discord.serve<Command>(8080) { update => try on_update(update) }?
    }
}
```

The handler is the same as for `discord.run`. The public key is on the app's page in the Developer Portal.

`serve` listens on this machine only. Put a proxy or tunnel with HTTPS in front, or set `public: true` in the `Config`. Then enter
`https://your-host/interactions` as the Interactions Endpoint URL. Discord checks it at once, so the bot has to be running.

Every request is checked for Discord's signature, and refused if it's more than 5 minutes old. The machine's clock has to be right.

There are no gateway events this way: no messages, no reactions, and `wait_for_message` never gets one. `wait_for_click` and
`wait_for_modal` work, as long as the same process gets the click.

## Webhook events

Enter `https://your-host/events` as the Webhook Events URL to hear when somebody adds the app or buys something. Entitlements arrive as
the same `Event` as from the gateway. The others are `Event.Unknown`:

```blood
.Event(.Unknown { name, data }) => if name == "APPLICATION_AUTHORIZED" {
    let added: Option<discord.ApplicationAuthorized> = try data.decode()
    if added is .Some(app) { std.sys.Stdio.eprintln("${app.user.username} added the app") }
},
```

## In an app of your own

`discord.interactions.Endpoint` is an ordinary `http.App`. To add routes, wrap it in a layer that `needs { http.App }`.
