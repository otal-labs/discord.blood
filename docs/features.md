---
title: Features
description: One struct and one file for each command, button, form, job or trigger, listed by a script.
---

# Features

A bot that does more than a few things is easier to keep as one struct for each: a command, a button, a form, a job. The struct is one use
of the feature, so its fields are what somebody chose or typed. What it does is a function beside it.

```blood
namespace hello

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
```

To add a feature to a bot:

1. Write its file, anywhere in the bot's folder.
2. Run `blood run list.blood`.

That's also what to do after renaming or deleting one.

## Setting it up

You need the `package.blood` of the first bot in the [README](../README.md) and two more files beside it. `main.blood` has nothing about the
single features:

```blood
namespace hello

pub fn main() needs { std.sys.Env } fails { discord.Error } {
    provide { http.Client.Host, discord.Settings.Of(discord.Config.from_env()), discord.Live } {
        discord.run_features(Features_for_bot)?
    }
}
```

The other is `list.blood`, the script that lists them. Keep it with the bot's code:

```sh
curl -O https://raw.githubusercontent.com/otal-labs/discord.blood/v0.3.0/examples/features/list.blood
```

It writes `features.blood` beside `main.blood`, with every feature in that folder and the ones below, in whatever namespaces they are.
That's where `Features_for_bot` comes from. Commit both files.

`run_features` registers the commands, asks Discord for the events and intents the features need, starts the jobs and passes everything that
happens to the feature it belongs to. It asks for nothing that no feature wants. [examples/features](../examples/features) is a whole bot.

### When something is wrong

| | |
|---|---|
| You forgot to run it after adding a feature | `blood test` fails. The test comes with `features.blood`, and its name is the command to run |
| You forgot after renaming or deleting one | `blood check` says that a name in `features.blood` is not bound. Run the script. It works even while the bot doesn't compile |
| You want to know in CI, without the bot's tests | `blood run list.blood -- --check` writes nothing, says what is new or gone, and fails |
| A feature or its function is `priv` | The script says which. The list is a file of its own and can't name them |
| You wrote something of your own into `features.blood` | The script stops instead of throwing it away. Move it to another file and delete `features.blood` |

These are errors when the bot is compiled:

- a feature without its function, or a function for an event that Discord doesn't have, or with another event's type
- two commands with one name, or two buttons whose custom IDs start the same
- a cron line that isn't one or never comes round

**An enum or features?** [An enum of commands](commands.md) with one handler is less to set up for a bot with a few small commands. Take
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

In a feature for reactions or events, make a helper function of your own `priv`. Any other function there counts as one for an event, so that a
misspelled event is an error and not something that never happens.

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
passes while the bot is down or the computer sleeps. When the system's clock is put right, the job goes by the new time, without running
again for a time it had already. If a bot runs as several processes, each of them runs the jobs.

## Messages

`text` and `.Trigger` answer people, never bots, in servers and in direct messages. `contexts: "Guild"` or `contexts: "BotDm"` leaves it at
one. In servers, what people write needs the intent Message Content, which has to be switched on in the Developer Portal. The bot asks for
it only if a feature of this kind works in servers.

`message.reply("...")` answers with a reference to the message.

## Reactions

A reaction that a bot added doesn't count, so the bot can add the first one itself. When one is taken back, Discord doesn't say whether it was
a bot's, so there only this bot's own don't count. The emoji is all that the feature picks by, so check `reaction.message_id` if only one message matters.
[examples/features/subscribe.blood](../examples/features/subscribe.blood) gives a role this way.

## Several features for one event

They run one after another, in the order of the list, so a slow one makes the others wait for that event. What fails in one doesn't touch the
next. Different events are handled at the same time, also those of one server, up to `Config.handlers` of them. For something that takes long,
do the quick part first, or give it to a job.

## Errors

A function that fails ends only itself. The log says which feature it was, and somebody who ran a command reads "Something went wrong". The
other features that wanted the same event still get it.

`fail .Refused { why: "..." }` is for what the user should read instead. After a command it's an answer only they see, after a message it's a
reply. It pings nobody, and a bot's message gets none, or two bots could answer each other forever. That also makes a check for several features a plain function:

```blood
fn need_moderator(ctx: discord.Context) needs { discord.Bot } fails { discord.Error } {
    let _ = ctx.need_guild()?
    ctx.need_permissions(discord.Permissions.MODERATE_MEMBERS)?
}
```

Call it with `need_moderator(ctx)?` as the first line.

With `log_channel` in the `Config`, unexpected errors are posted to that channel too, at most one a minute for each feature.

## Help

`ctx.show_help()` answers with the commands of the bot, so `/help` is a feature like any other:

```blood
/// Shows what this bot can do
@derive(discord.Feature)
struct Help {}

fn Help.run(help: Help, ctx: discord.Context) needs { discord.Bot, discord.Rest } fails { discord.Error } { ctx.show_help()? }
```

Only whoever asks sees the answer, and it has only the commands that their permissions and the kind of channel allow. An
age-restricted command is only there in age-restricted channels, and in direct messages. Things it doesn't know:

- **What a server has changed.** In its settings under Integrations, a server can give a command to other people or channels, or take it away.
  Discord tells a bot about that only on request, so `/help` may show a command that Discord then refuses, or leave out one that somebody was
  given.
- **Your own checks.** A command whose function fails with `Refused` for this user is still shown.
- **Threads.** Discord doesn't say whether a thread is in an age-restricted channel, so those commands are missing there.

## Testing

`discord.testing.feed` takes an event through all features, as the running bot does:

```blood
test "roll answers" {
    provide { discord.testing.Offline } {
        discord.testing.feed(discord.testing.command("roll", options: [("sides", .Integer(1))]), Features_for_bot)
        assert discord.testing.replies() == ["You rolled 1."]
    }
}
```

`discord.testing.click(Count { to: 4 })?` clicks a button, `discord.testing.modal("Feedback", [("text", "good")])?` submits a form, and
`discord.testing.run_job("Morning", Features_for_bot)?` runs a job now. If two jobs have one name, write the namespace too. [Testing](testing.md) has the rest.

## Running it

| | |
|---|---|
| `discord.run_features(Features_for_bot)` | Through the gateway |
| `discord.run_features_with_cache(Features_for_bot)` | With a [cache](cache.md) |
| `discord.serve_features(port, Features_for_bot)` | [Over HTTP](http.md). Discord sends no messages, reactions or members this way, and the log warns if a feature waits for some |

`Config` is the same as for `discord.run`. While you write the bot, `register_in` puts the commands into one server, where they show up at
once. `events` is only needed for what a handler waits for itself, such as `.MessageCreate` for `discord.wait_for_message`.

## Writing the list yourself

`features.blood` is ordinary code, and `list.blood` only saves you from typing it. To write it by hand, leave the script out:

```blood
namespace hello

@deriver(discord.features, attr_owner: discord.Feature, uses: [
    hello.Roll, hello.Roll.run,
])
trait Features {}

@derive(Features)
fn bot(call: discord.Call) {}
```

`uses` has each struct and then its functions. Without `attr_owner` the list can't see what `@discord.Feature(...)` says, and the bot refuses
to start.
