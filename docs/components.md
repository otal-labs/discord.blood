---
title: Components
description: Buttons, menus, forms and layouts, and waiting for a click.
---

# Components

`discord.ui` has a short function for each component. Pass them to `reply`, `edit` or `follow_up`.

```blood
ctx.reply("Tea?", components: [discord.ui.row([
    discord.ui.button(Click.Tea { cups: 1 }, "Yes")?,
    discord.ui.button("no", "No", style: .Secondary)?,
    discord.ui.link("https://example.com", "What is tea?"),
])])?
```

## IDs that carry state

A button sends back its custom ID, up to 100 characters. Derive `discord.CustomId` on an enum, and the ID holds typed values:

```blood
@derive(discord.CustomId)
enum Click {
    Tea { cups: u64 },
    Page { number: u64, @discord.CustomId(max_length: 40) search: str },
    Drink,
    Feedback,
}
```

Fields can be `u64`, `i64`, `bool`, `discord.Snowflake`, and one `str` at the end with a `max_length`. The compiler adds up the longest
values and refuses an ID that might not fit.

When somebody clicks, read it back:

```blood
.Component(ctx) => match ctx.id<Click>() {
    .Some(.Tea { cups }) => ctx.edit("$cups cups")?,
    .Some(.Page { number, search }) => ctx.edit("Page $number of the results for $search")?,
    .Some(_) => ctx.defer_update()?,
    // From an older version of the bot.
    .None => ctx.reply("This button is too old.", ephemeral: true)?,
},
```

Because the state is in the message, this works after a restart. Everybody who sees the button can click it, so check who did.
Renaming a variant breaks the buttons that are already out there.

A plain `str` is an ID too, as `"no"` above.

## Select menus

```blood
let menu = discord.ui.select(Click.Drink, .Text([
    discord.ui.choice("tea", "Tea"),
    discord.ui.choice("coffee", "Coffee", "Freshly ground"),
]), placeholder: "Pick up to two", max: 2)?
```

Instead of `.Text(...)` it can offer `.Users`, `.Roles`, `.Mentionables` or `.Channels([...])`. `ctx.picked()` is what was chosen: your
values, or IDs as text.

## Layouts

A message can be made of components alone: `ui.text`, `ui.section` with a `ui.thumbnail` or button beside it, `ui.gallery`, `ui.file`,
`ui.separator`, and `ui.container` around them. Discord doesn't allow text or embeds beside these. If you pass text anyway, it becomes the
first component. A message that was sent this way can't be changed back.

## Forms

```blood
ctx.show_modal(Click.Feedback, discord.ui.Modal {
    title: "Feedback",
    fields: [
        discord.ui.field("Your name", discord.ui.text_input("name")),
        discord.ui.field("Anything else?", discord.ui.text_input("text", long: true, required: false)),
    ],
})?
```

Besides `text_input` there are `picker` (a select menu), `upload`, `checkbox`, `checkboxes`, `radio` and `color`. `ui.note` is plain text.

The form has to be the first answer to a command or click. It comes back as `Update.Modal(ctx)`, where `ctx.input_text("name")` is one
value and `ctx.input_values("files")` several.

## Waiting for a click

For a short question, a handler can wait:

```blood
let clicked = discord.wait_for_click(message_id: .Some(message_id), user_id: .Some(ctx.user().id), seconds: 30) { _ => true }
match clicked {
    .Some(click) => click.edit("Done.")?,
    .None => ctx.edit("Too late.")?,
}
```

`wait_for_modal`, `wait_for_message` and `wait_for_reaction` work the same way. The function at the end decides whether an event is the
right one. What it accepts doesn't reach the bot's handler.

A handler that waits makes room for another, up to `Config.waiting_handlers` (96 unless you change it). Past that, waiting ones count as
running, and with `Config.handlers` of them the bot takes nothing new until one is done. A waiting handler is also lost when the bot
restarts. For questions that can stay open for hours, use IDs with state instead.
