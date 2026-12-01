# Buddy delivery outcomes

## 1. Calm local-first assistant home screen
- [ ] Provide a portrait, one-handed Buddy interface for sending commands and viewing responses.
- [ ] Use the approved Quiet Signal direction: restrained dark command-center aesthetic, soft luminous mint accents, generous breathing room, Manrope-like geometric sans treatment, and a lowercase buddy wordmark paired with a concentric signal mark.
- [ ] Make the privacy boundary visible in the product surface: no cloud model, no unlock, no arbitrary commands, and no unnecessary data transmission.

## 2. Natural-language command routing
- [ ] Accept natural-language command input and recognize the supported intents `play/start ... music/song/audio`, `pause/stop ... music/song/audio`, and `what/tell ... time`.
- [ ] Restrict execution to a typed, deterministic closed allowlist; unsupported, empty, or overlong input must fail closed and must not execute arbitrary commands.
- [ ] Return clear conversational feedback for successful validation, unavailable capabilities, errors, and unsupported requests.

## 3. Local media and time actions
- [ ] Surface local media controls for common playback actions, including play local music and pause local music.
- [ ] Provide the local time when requested using the device's local clock.
- [ ] Keep media/action feedback transparent: a supported command confirms what was validated and states when no other action was attempted.

## 4. Voice input capability boundary
- [ ] Provide an optional microphone affordance for the selected Voice Input power-up.
- [ ] Keep voice interaction privacy-conscious and local-first; when the supplied project has no installed offline speech model, explain that the model is pending instead of fabricating a transcript or using a network fallback.

## 5. Supported mobile project and delivery setup
- [ ] Use the managed Expo/React Native/TypeScript Mobile Dev starter rather than attempting to run the supplied native Gradle project in this environment.
- [ ] Keep the route manifest synchronized at `GET /manus-routes.json`.
- [ ] Provide distinct Buddy launcher, adaptive icon, splash, monochrome, and favicon assets without baked-in rounded corners, and carry the identity through `app.config.ts`.
- [ ] Leave native-only locked-screen microphone, foreground-service, MediaStore, signed release, and physical Motorola G35 verification explicitly unclaimed until a native build/device check is performed.
