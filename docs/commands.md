---
title: Commands
description: Slash commands with options, choices, subcommands, menus, autocomplete and checks.
---

# Commands

Derive `discord.Commands` on an enum. Each variant is a command, its doc comment is the description, and its fields are the options.

```blood
@derive(discord.Commands)
enum Command {
    /// Rolls dice
    Roll {
        /// How many sides each has
        @discord.Commands(min: 2, max: 1000) sides: u64 = 6,
        /// How many to roll
        count: Option<u64>,
    },
}
```

`discord.run<Command>()` registers the commands and turns each interaction back into a `Command`. Names are the variant's or field's in
snake_case, so `BanMember` is `/ban_member`.

An option is optional if its type is an `Option` or if it has a default. Discord wants the optional ones last. A default has to be a
plain number, text or bool, and one the user could have given: inside `min` and `max`, for example.

A bot that has more than commands can give each one a struct of its own: see [Features](features.md). Everything about types and attributes
below holds there too.

## Types

| Field | What the user gives |
|---|---|
| `str` | Text |
| `i64`, `u64`, `i32`, `u32` | A whole number. Discord keeps it inside the type's range, and within 2^53 |
| `f64` | A number |
| `bool` | True or false |
| `discord.User` | Anybody |
| `discord.PrivateGuildMember` | Somebody in this server, with roles and permissions |
| `discord.GuildRole` | A role |
| `discord.Channel` | A channel. `channel.id()` is its ID, whatever its kind |
| `discord.Mentionable` | A user or a role |
| `discord.Attachment` | A file |
| An enum with `@derive(discord.Choice)` | One of up to 25 fixed values |

```blood
@derive(discord.Choice)
enum Color { Red, Green, @discord.Choice(name: "Light blue") Sky }
```

## Attributes

On a field, `@discord.Commands(...)` takes:

| | |
|---|---|
| `name: "..."` | Another name |
| `names: "de=wurf\|fr=lancer"`, `descriptions: "de=..."` | Other languages |
| `min: 1, max: 10` | For numbers. Whole numbers only, also on an `f64` |
| `min_length: 2, max_length: 100` | For text |
| `channels: "GuildText GuildVoice"` | Kinds of channels, named as in `discord.ChannelTypes` |
| `autocomplete: true` | The bot suggests values, see below |

On a variant it takes `name`, `names` and `descriptions` too, and:

| | |
|---|---|
| `permissions: "BAN_MEMBERS"` | Who sees the command at first. `"NONE"` is only admins. A server's admins can change it |
| `contexts: "Guild BotDm PrivateChannel"` | Where it works |
| `installs: "GuildInstall UserInstall"` | For which kinds of installation |
| `nsfw: true` | Only in channels with an age limit |
| `kind: .User`, `.Message`, `.EntryPoint` | Not a slash command, see below |

A wrong name, a missing description, a required option after an optional one, or anything else in this list that Discord doesn't allow is
a compile error at that field. So are more commands than Discord takes: 100 slash commands, 15 for users, 15 for messages and one entry
point. A command may have 8000 characters in its names, descriptions and values. The compiler counts those in the variant itself, and the
registration counts again with its subcommands and choices, before it sends anything.

## Subcommands

A variant that holds another enum with the derive is a command with subcommands. One more level makes groups.

```blood
@derive(discord.Commands)
enum Command {
    /// Texts to use again
    Tag(Tag),
}

@derive(discord.Commands)
enum Tag {
    /// Shows a tag
    Show {
        /// Its name
        name: str,
    },
    /// Lists all tags
    List,
}
```

That's `/tag show` and `/tag list`, and arrives as `.Tag(.Show { name })`. `permissions`, `contexts`, `installs` and `nsfw` belong on the
command and cover all of its subcommands. Discord has no such settings for a single one, so check inside the handler instead.

## In the menu of a user or message

```blood
@discord.Commands(kind: .Message, name: "Count words")
CountWords { message: discord.Message },
@discord.Commands(kind: .User)
ShowAvatar { who: discord.User },
```

They have no description. `kind: .EntryPoint` is the button that starts an Activity. With `launch: true` Discord starts it without
asking the bot.

## Answering

| | |
|---|---|
| `ctx.reply("text")` | Answers, fills in a deferred answer, or sends another message, whichever is due |
| `ctx.reply("text", ephemeral: true)` | Only the user sees it |
| `ctx.defer()` | Shows "thinking..." |
| `ctx.edit("text")` | Changes the answer |
| `ctx.follow_up("text")` | Sends another message and returns it |
| `ctx.delete_answer()` | Deletes the answer |
| `ctx.show_modal(id, modal)` | Opens a form |
| `ctx.launch_activity()` | Starts the app's Activity |

`reply` also takes `embeds`, `components`, `files` and `allowed_mentions`.

An answer pings the users it mentions, but no roles and not `@everyone`, because its text may be what somebody typed. To ping those too, say so:

```blood
let mentions = discord.MessageAllowedMentionsRequest { parse: .Some([.Users, .Roles, .Everyone]) }
ctx.reply("@everyone, it begins!", allowed_mentions: .Some(mentions))?
```

That goes for everything that `Context` sends and for `message.reply`. Requests through `discord.rest` go out as you write them, and without
`allowed_mentions` Discord pings everybody they mention.

Discord waits **3 seconds** for the first answer. If your work may take longer, call `ctx.defer()` first. After that you have **15
minutes** in all.

## Autocomplete

An option with `autocomplete: true` sends `Update.Typing` while the user types:

```blood
.Typing { ctx, typing } => ctx.suggest(matching_tags(typing.text))?,
```

A suggestion is a `discord.ChoiceDefinition`: what the user sees, and the value the option gets. Discord shows the first 25.

```blood
fn matching_tags(typed: str) -> Vec<discord.ChoiceDefinition> {
    [discord.ChoiceDefinition { name: tag.clone(), value: .Text(tag.clone()) } for tag in ["rules", "roles"] if tag.starts_with(typed)]
}
```

For a number, the value is `.Integer(5)` or `.Number(0.5)`.

`typing.command` is the command with its subcommand, such as `"tag show"`, and `typing.option` the option's name. Users can still send
text you didn't suggest.

## Checks

```blood
let guild = ctx.need_guild()?
ctx.need_permissions(discord.Permissions.BAN_MEMBERS)?
ctx.need_bot_permissions(discord.Permissions.BAN_MEMBERS)?
ctx.need_user([owner_id])?
ctx.cooldown("daily", 86400)?
```

Each one ends the handler and tells the user why. Cooldowns are kept in memory, so they start over with the bot, and a bot in several
processes has them in each.

## Registering

`discord.run` compares the commands with what Discord has, and changes them only if they differ. Commands that aren't in the enum are
removed. While you write the bot, set `register_in: .Some(guild_id)` in the `Config` to change only one server's.

With `register: false`, call `discord.register_commands<Command>(application_id)` yourself.
