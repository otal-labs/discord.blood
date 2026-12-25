---
title: Coming from another library
description: discord.js and Discord.Net side by side with discord.blood.
---

# Coming from another library

| | discord.js | Discord.Net | discord.blood |
|---|---|---|---|
| Start | `client.login(token)` | `LoginAsync`, `StartAsync` | `discord.run<Command>() { update => ... }` |
| Define a command | `SlashCommandBuilder` | `[SlashCommand("roll", "...")]` | A variant of an enum with `@derive(discord.Commands)` |
| Register commands | `rest.put(Routes.applicationCommands(...))` | `RegisterCommandsGloballyAsync` | Done by `run` |
| Read an option | `interaction.options.getInteger("sides")` | A parameter | A field: `.Roll { sides }` |
| Answer | `interaction.reply("hi")` | `RespondAsync("hi")` | `ctx.reply("hi")?` |
| Only for the user | `flags: MessageFlags.Ephemeral` | `ephemeral: true` | `ephemeral: true` |
| Answer later | `deferReply`, `editReply` | `DeferAsync`, `FollowupAsync` | `ctx.defer()?`, `ctx.reply("...")?` |
| One more message | `interaction.followUp` | `FollowupAsync` | `ctx.reply` again, or `ctx.follow_up` |
| Change a clicked message | `interaction.update` | `UpdateAsync` | `ctx.edit` |
| Form | `interaction.showModal` | `RespondWithModalAsync` | `ctx.show_modal` |
| Button | `new ButtonBuilder()` | `ComponentBuilder.WithButton` | `discord.ui.button(id, "Label")?` |
| State in an ID | Text you split yourself | `[ComponentInteraction("vote:*")]` | `@derive(discord.CustomId)` |
| Wait for a click | `awaitMessageComponent` | `InteractionUtility.WaitForInteractionAsync` | `discord.wait_for_click` |
| One class per command | A folder that `client.commands` is filled from | `InteractionModuleBase`, found by `AddModulesAsync` | [A struct per feature](features.md), found by `blood run list.blood` |
| A check for several commands | A function of your own | `[RequireContext]`, `PreconditionAttribute` | A function that fails with `.Refused`, called with `?` |
| A cooldown | A `Collection` of your own | Your own `PreconditionAttribute` | `cooldown: 10`, or `ctx.cooldown` |
| A job by the clock | `node-cron` | A timer of your own | `@discord.Feature(job: "0 9 * * *")` |
| Permissions | `setDefaultMemberPermissions` | `[DefaultMemberPermissions]` | `@discord.Commands(permissions: "...")` |
| Events | `client.on(Events.MessageCreate, ...)` | `client.MessageReceived += ...` | `events: [.MessageCreate]` and `.Event(.MessageCreate(event))` |
| Intents | `intents: [...]` | `GatewayIntents` | Chosen from `events`, plus `more_intents` |
| Cache | On, with limits | On | Off, `run_with_cache` turns it on |
| Shards | `ShardingManager` | `DiscordShardedClient` | Done by `run` |
| Error in a handler | An unhandled rejection | A failed result | The user and the log hear of it |

What differs most:

- **There is one handler, or a struct for each feature.** The handler of `discord.run` gets an `Update` and matches on it. With
  [features](features.md) each struct has its own functions, as a module or command class has. Blood has no reflection, so they aren't found when
  the bot starts. A script finds them in the source: add a file, then run `blood run list.blood`.
- **Objects don't have methods that send requests.** It's `discord.rest.delete_message(channel_id, message_id)?` instead of
  `message.delete()`. A function's `needs { discord.Rest }` says that it talks to Discord.
- **Handlers run on threads, not on an event loop.** Waiting is fine, up to `Config.handlers` of them at once.
- **A failure is part of a function's type.** `?` passes it on, and nothing is thrown past you.
