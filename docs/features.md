# Features

A bot that does more than a few things is easier to keep as one struct for each: a command, a button, a form, a job. The struct is one use
of the feature, so its fields are what somebody chose or typed. What it does is a function beside it.

```blood
/// Rolls a die
@derive(discord.Feature)
@discord.Feature(cooldown: 3)
struct Roll {
    /// How many sides
    @discord.Feature(min: 2) sides: u64 = 6,
}

fn Roll.run(roll: Roll, ctx: discord.Context) needs { std.sys.Clock, discord.Rest } fails { discord.Error } {
    ctx.reply("You rolled ${std.sys.Clock.now() / 1000 % roll.sides + 1}.")?
}

@deriver(discord.features, attr_owner: discord.Feature, uses: [
    Roll, Roll.run,
    discord.Help, discord.Help.run,
])
trait Bot {}

@derive(Bot)
fn features(call: discord.Call) {}

pub fn main() needs { std.sys.Env } fails { discord.Error } {
    provide { http.Client.Host, discord.Settings.Of(discord.Config.from_env()), discord.Live } {
        discord.run_features() { call => Bot_for_features(call) }?
    }
}
```

`run_features` registers the commands, asks Discord for the events and intents the features need, starts the jobs and passes everything that
happens to the feature it belongs to. It asks for nothing that no feature wants.

[examples/features](../examples/features) is a whole bot with one file per feature.

## The list

Blood shows a derive only what it's given by name, so the bot names its features once, in `uses`: each struct and then its functions. That
is the one line a new feature costs outside of its own file. The rest around it stays as it is: `Bot` and `features` can have any names, and
the derive writes a function with both, here `Bot_for_features`.

What the list doesn't make sense of is an error when the bot is compiled:

- a feature without its function, or a function that nothing would call
- two commands with one name, or two buttons whose custom IDs start the same
- a function for an event that Discord doesn't have, or with another event's type
- a cron line that isn't one or never comes round

A feature that isn't in the list at all is something the compiler can't see. One test finds it:

```blood
test "every feature is in the list" {
    provide { std.sys.Host } { assert discord.testing.unlisted_features("src")? == [] }
}
```

It reads the `.blood` files in the folder and its subfolders, here `src`, and returns the structs and functions that are missing.

**An enum or features?** [An enum of commands](commands.md) with one handler is less to write for a bot with a few small commands. Take
features once the bot has jobs, triggers or buttons, or more than one file. A program uses one or the other.

## What a feature can be

`@discord.Feature(...)` on the struct says it. Without it, the feature is a slash command. Every function gets the struct first, and
`fails { discord.Error }`.

| Attribute | It is | Functions |
|---|---|---|
| none | A slash command. The doc comment is its description, the fields are its options | `run(roll: Roll, ctx: discord.Context)`, and `suggest(typing: discord.Typing, ctx: discord.Context)` for options with `autocomplete` |
| `kind: .User`, `kind: .Message` | A command in the menu of a user or message, which is its one field | `run`, the same |
| `kind: .Component` | A button or select menu. The fields travel in its custom ID | `run`, the same |
| `form: "Title"` | A form. The fields are its inputs | `run`, the same |
| `job: "0 9 * * *"` | Something that runs by the clock | `run(job: Daily, due: discord.Timestamp)` |
| `text: "!ping"` | An answer to messages with exactly this text | `run(ping: Ping, message: discord.Message)` |
| `kind: .Trigger` | An answer to messages that its own function picks | `matches(shout: Shout, message: discord.Message) -> bool`, which can't fail, and `run` as for `text` |
| `reaction: "⭐"` | An answer to reactions. A server's own emoji is `"name:id"` | `added(star: Star, reaction: discord.MessageReactionAdd)`, `removed(star: Star, reaction: discord.MessageReactionRemove)`, or one of them |
| `kind: .Events` | Anything else that happens | One for each event, named after it in `discord.Event`: `guild_member_add(welcome: Welcome, joined: discord.GuildMemberAdd)`. `unknown(added: Added, event: discord.Event)` gets those without a type, such as the webhook events of a bot over HTTP |

Slash and menu commands take every attribute from [Commands](commands.md), on the struct and on its fields: `permissions`, `contexts`,
`names`, `min`, `channels` and so on. It's `@discord.Feature` here instead of `@discord.Commands`.

Two more:

- `cooldown: 10`, on a command, component or form, makes each user wait 10 seconds between two uses. All buttons of a struct share it.
- `disabled: true`, on anything, switches the feature off. A command disappears from Discord, a job doesn't run, and whoever clicks an old
  button reads that it's switched off.

## Subcommands

A command with subcommands has one field, an enum with `@derive(discord.Commands)`:

```blood
@derive(discord.Commands)
enum TagCommand {
    /// Shows a tag
    Show {
        /// Its name
        name: str,
    },
    /// Lists all tags
    List,
}

/// Keeps texts for later
@derive(discord.Feature)
struct Tag { @discord.Feature(subcommands: true) command: TagCommand }

fn Tag.run(tag: Tag, ctx: discord.Context) needs { discord.Rest } fails { discord.Error } {
    match tag.command {
        .Show { name } => ctx.reply("The tag $name")?,
        .List => ctx.reply("No tags yet")?,
    }
}
```

## Buttons and menus

The struct is the ID, as an enum with [`discord.CustomId`](components.md) is elsewhere. Its fields can be `u64`, `i64`, `bool`,
`discord.Snowflake`, and a `str` with a `max_length` as the last one. The compiler makes sure that it all fits into Discord's 100
characters.

```blood
@derive(discord.Feature)
@discord.Feature(kind: .Component)
struct Count { to: u64 }

fn Count.run(count: Count, ctx: discord.Context) needs { discord.Rest } fails { discord.Error } {
    ctx.edit("Clicked ${count.to} times.", components: [discord.ui.row([discord.ui.button(Count { to: count.to + 1 }, "Again")?])])?
}
```

A select menu is the same with `discord.ui.select`, and `ctx.picked()` has what was picked. The custom ID starts with the struct's name, so
messages with old buttons stop working when it changes. Keep the old one with `name: "Count"`.

## Forms

Each field is an input, and its doc comment is the label above it.

| Field | Input |
|---|---|
| `str` | Text. `long: true` gives it several lines, and `min_length`, `max_length` and `placeholder` work too |
| An enum with `@derive(discord.Choice)` | One of its choices |
| `bool` | A checkbox |
| `Option` of text or a choice | The same, and it may stay empty |

```blood
@derive(discord.Feature)
@discord.Feature(form: "Tell us")
struct Feedback {
    /// What do you think?
    @discord.Feature(long: true, max_length: 1000) text: str,
    /// Your name
    name: Option<str>,
}

fn Feedback.run(form: Feedback, ctx: discord.Context) needs { discord.Rest } fails { discord.Error } {
    ctx.reply("Thanks, ${form.name ?? "whoever you are"}.", ephemeral: true)?
}

/// Asks what you think
@derive(discord.Feature)
struct Ask {}

fn Ask.run(ask: Ask, ctx: discord.Context) needs { discord.Rest } fails { discord.Error } { ctx.show_form<Feedback>()? }
```

A form can't carry anything else yet. If it has to know what it's about, show your own with `ctx.show_modal` and wait for it in the same
handler with `discord.wait_for_modal`.

## Jobs

```blood
@derive(discord.Feature)
@discord.Feature(job: "0 9 * * mon-fri")
struct Morning {}

fn Morning.run(morning: Morning, due: discord.Timestamp) needs { discord.Rest } fails { discord.Error } {
    let lobby = discord.Snowflake.new(1100000000000000000)
    let _ = discord.rest.create_message(lobby, discord.MessageCreateRequest { content: .Some("Good morning!") })?
}
```

The five fields are minute, hour, day of the month, month and weekday, in UTC. Each is `*`, a number, a range `1-5`, a step `*/15` or a list
of these, and months and weekdays also have names. If both the day and the weekday are given, either one is enough.

A job has a thread of its own and never runs twice at once. A time that comes round while it still runs is skipped, and so is one that
passes while the bot is down. If a bot runs as several processes, each of them runs the jobs.

## Messages

`text` and `.Trigger` answer people, never bots, in servers and in direct messages. `contexts: "Guild"` or `contexts: "BotDm"` leaves it at
one. In servers, what people write needs the intent Message Content, which has to be switched on in the Developer Portal. The bot asks for
it only if a feature of this kind works in servers.

`message.reply("...")` answers with a reference to the message.

## Reactions

A reaction that a bot added doesn't count, so the bot can add the first one itself. When one is taken back, Discord doesn't say whether it was
a bot's. The emoji is all that the feature picks by, so check `reaction.message_id` if only one message matters.
[examples/features/subscribe.blood](../examples/features/subscribe.blood) gives a role this way.

## Errors

A function that fails ends only itself. The log says which feature it was, and somebody who ran a command reads "Something went wrong". The
other features that wanted the same event still get it.

`fail .Refused { why: "..." }` is for what the user should read instead. After a command it's an answer only they see, after a message it's a
reply. That also makes a check for several features a plain function:

```blood
fn need_moderator(ctx: discord.Context) needs { discord.Bot } fails { discord.Error } {
    let _ = ctx.need_guild()?
    ctx.need_permissions(discord.Permissions.MODERATE_MEMBERS)?
}
```

Call it with `need_moderator(ctx)?` as the first line.

With `log_channel` in the `Config`, unexpected errors are posted to that channel too, at most one a minute for each feature.

## Help

`discord.Help, discord.Help.run` in the list is a ready `/help`. It shows the commands that whoever asks may use in that place, going by
their permissions. Discord also lets a server change who may use a command. That takes a request to find out, so `/help` doesn't know of it.

## Testing

`discord.testing.feed` takes an event through all features, as the running bot does:

```blood
test "roll answers" {
    provide { discord.testing.Offline } {
        discord.testing.feed(discord.testing.command("roll", options: [("sides", .Integer(1))])) { call => Bot_for_features(call) }
        assert discord.testing.replies() == ["You rolled 1."]
    }
}
```

`discord.testing.click(Count { to: 4 })?` clicks a button, `discord.testing.modal("Feedback", [("text", "good")])?` submits a form, and
`discord.testing.run_job("Morning") { call => Bot_for_features(call) }?` runs a job now. [Testing](testing.md) has the rest.

## Running it

| | |
|---|---|
| `discord.run_features()` | Through the gateway |
| `discord.run_features_with_cache()` | With a [cache](cache.md) |
| `discord.serve_features(port)` | [Over HTTP](http.md). Discord sends no messages, reactions or members this way, and the log warns if a feature waits for some |

`Config` is the same as for `discord.run`. While you write the bot, `register_in` puts the commands into one server, where they show up at
once. `events` is only needed for what a handler waits for itself, such as `.MessageCreate` for `discord.wait_for_message`.
