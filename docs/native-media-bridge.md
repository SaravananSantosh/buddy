# Native media bridge

Buddy's Android bridge supports commands such as `play Die With A Smile in Oto Music`.

The implementation uses Android MediaStore to find a local audio track by title or filename, then sends an `ACTION_VIEW` intent to the detected player. It supports known package candidates for Oto/Otto Music and also searches installed launcher labels containing `oto` or `otto`. If a track cannot be found, Buddy launches the player and dispatches Android media play/pause key events as a fallback.

Package candidates used by the bridge:

- Oto Music: `com.oto.musicoffline` — https://apkpure.com/oto-music/com.oto.musicoffline
- Otto Music listing: `com.zerotoinfinity.otto` — https://www.appbrain.com/app/otto-music/com.zerotoinfinity.otto

The phone must grant audio-library access before Buddy can search MediaStore. The bridge never downloads music, uses a cloud model, or executes arbitrary shell commands. Physical-device verification is still required because player intent handling varies by installed app version.
