# REST

`discord.rest` has one function for each endpoint of Discord's API, with the names from Discord's OpenAPI file:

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
