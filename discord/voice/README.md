# discord.voice

Voice for Discord bots: joins a call, plays Opus audio and receives everybody else's, end-to-end encrypted
with [DAVE](https://daveprotocol.com). It is a package of its own, so bots without voice don't pay for it.

```blood
fn play(move server: discord.voice.Server) needs { discord.voice.Host } fails { discord.voice.JoinError } {
    let call = discord.voice.join(move server)?
    loop {
        match call.next_event(std.sys.Clock.now() / 1_000_000 + 1_000) {
            .Some(.Connected) => call.play_file("song.opus") catch { std.sys.IoError { .. } | discord.voice.NotOggOpus {} => break },
            // Somebody else's sound comes as .Audio { user, opus }.
            .Some(.Finished) | .Some(.Closed(_)) => break,
            _ => if std.tasks.scope_cancelled() { break },
        }
    }
    call.leave()
}
```

`server` is a `discord.voice.Server`. Send the main gateway an Update Voice State with the channel, and wait
for its two answers: VOICE_STATE_UPDATE has the session ID, VOICE_SERVER_UPDATE the token and the endpoint.
If a second VOICE_SERVER_UPDATE comes, the call moved: leave, and join with the new one.

`next_event` does all the work, heartbeats and playback included. Give the call a task of its own and don't
block between events, or the audio stops. It returns soon after its task is cancelled, whatever the deadline: leave
the call then, as above.

## Audio

Discord takes Opus. `play_file` reads Ogg Opus files, `play_stream` with `feed` takes the same format from
anywhere, and `feed_packet` takes bare Opus packets. **This package does not encode**: turning MP3 or PCM into
Opus needs libopus, so convert first, for example with `ffmpeg -i song.mp3 -c:a libopus song.opus`.

Received audio is Opus too, one packet per `Audio` event.

## Encryption

Discord refuses voice clients that don't support DAVE. This package implements version 1, with its own MLS
(RFC 9420). Playback waits until the keys are there, and a call that Discord runs without end-to-end encryption
ends as `Unencrypted` before any audio flows. To stay in such calls, join with
`discord.voice.join(server, allow_unencrypted: true)`. `EncryptionChanged` always says how the call is encrypted,
with the voice privacy code that everybody in it sees.

It is tested against the MLS working group's vectors and against another DAVE implementation. Neither it nor
Blood's cryptography underneath has been audited.

## Not included

Video, encoding and decoding audio, pairwise verification codes, persistent identity keys, and choosing whose
audio to receive (Media Sink Wants).
