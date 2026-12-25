---
title: Voice
description: Playing and receiving audio.
---

# Voice

Voice is a package of its own, `discord.voice`. Add it beside `discord`:

```blood
Dep {
    name: "discord.voice",
    source: .Git { url: "https://github.com/otal-labs/discord.blood", tag: "v0.2.0", path: "discord/voice" },
    caps: [.Clock, .Env, .Fs, .Net, .Process, .Random, .Scheduler, .Stdio],
},
```

The bot needs two events in its `Config`: `events: [.VoiceStateUpdate, .VoiceServerUpdate]`. Then `discord.enter_voice` moves it into a
channel and returns what `discord.voice.join` takes. [examples/voice.blood](../examples/voice.blood) is a bot that plays a file.

[The package's README](../discord/voice/README.md) describes playing, receiving and encryption. In short:

- It plays Opus, in Ogg files or as bare packets. It doesn't convert other formats: `ffmpeg -i song.mp3 -c:a libopus song.opus`.
- Calls are end-to-end encrypted. A call that isn't ends before any audio flows, unless you join with `allow_unencrypted: true`.
- Neither the encryption nor Blood's cryptography below it has been audited, and it hasn't run against Discord yet.

Give a call a thread of its own, such as the handler that started it, and call `next_event` in a loop. A handler that plays music keeps
its thread for as long as it plays.
