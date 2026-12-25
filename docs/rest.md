# REST

`discord.rest` has a function for each endpoint of Discord's API. Most come from Discord's OpenAPI file and have its names. The
[last section](#endpoints-that-arent-in-discords-file) has the others.

```blood
let channel = discord.rest.get_channel(channel_id)?
let message = discord.rest.create_message(channel_id, discord.MessageCreateRequest { content: .Some("hi") })?
discord.rest.ban_user_from_guild(guild_id, user_id, .{}, reason: .Some("Spam"))?
```

`blood map --sig discord/rest` lists them. `reason` is what the audit log shows. In an edit, `.None` leaves a field as it is and
`.Some(.Null)` clears it.

A function that uses them has `needs { discord.Rest } fails { discord.Error }`.

## Files

```blood
let plan = discord.rest.File { name: "plan.txt", data: std.bytes.of_str("..."), content_type: "text/plain" }
discord.rest.create_message(channel_id, body, files: [plan])?
ctx.reply("Here it is.", files: [plan])?
```

An embed or component refers to it as `attachment://plan.txt`.

## Rate limits

Requests wait their turn: for the limit of their route, for the 50 a second a bot may send in all, and after a 429 for as long as Discord
says. You don't have to do anything, but a request can take a while. Different channels and servers don't wait for each other. A request
that gets a 429 for the fifth time fails with `RateLimited`.

Limits are counted in one process. Bots in several processes share Discord's limits without knowing of each other, and find out from 429s.

A request is sent again after a lost connection or an error on Discord's side, up to 4 times in all, if doing it twice does no harm. So a
`create_message` that failed on the way is not repeated, and the error is `Transport`.

After Discord has refused the token, nothing more is sent with it. Discord blocks addresses that keep trying.

## Without a bot

`discord.Rest.Live(discord.rest.Config { auth: .Bot(token) })` works in any program, together with `http.Client.Host`.

## Endpoints that aren't in Discord's file

These are only in Discord's documentation, so they are written by hand:

| Function | Endpoint |
|---|---|
| `list_skus` | `GET /applications/{application_id}/skus` |
| `update_application_identity_profile` | `PATCH /applications/{application_id}/users/{user_id}/identities/{provider_issued_user_id}/profile` |
| `get_application_identity_profile` | `GET` of the same path |
| `list_user_application_identities` | `GET /users/{user_id}/application-identities/{application_id}` |
| `list_application_identities` | `GET /applications/{application_id}/application-identities/{provider_type}/{provider_issued_user_id}` |
| `delete_application_identity` | `POST /users/{user_id}/application-identities/{application_id}/{provider_type}/{provider_issued_user_id}/delete` |
| `exchange_oauth2_code`, `refresh_oauth2_token`, `create_client_credentials_token`, `exchange_device_code` | `POST /oauth2/token` |
| `revoke_oauth2_token` | `POST /oauth2/token/revoke` |
| `authorize_device` | `POST /oauth2/device/authorize` |
| `exchange_child_token` | `POST /partner-sdk/child-token` |

These are left out on purpose:

| Endpoint | Why |
|---|---|
| `PUT /applications/{application_id}/guilds/{guild_id}/commands/permissions` | Discord has disabled it. Use `set_guild_application_command_permissions` |
| `PATCH /guilds/{guild_id}/members/@me/nick` | Deprecated. Use `update_my_guild_member` |
| `POST /oauth2/token/rpc` | Only for games that Discord has approved |

For an endpoint that's newer than this version, build a `discord.rest.Request` and pass it to `discord.Rest.execute`.
