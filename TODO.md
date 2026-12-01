# Buddy delivery outcomes

## 1. Calm local-first assistant home screen
- [x] Provide a portrait, one-handed Buddy interface for sending commands and viewing responses.
- [x] Use the approved Quiet Signal direction: restrained dark command-center aesthetic, soft luminous mint accents, generous breathing room, Manrope-like geometric sans treatment, and a lowercase buddy wordmark paired with a concentric signal mark.
- [x] Make the privacy boundary visible in the product surface: no cloud model, no unlock, no arbitrary commands, and no unnecessary data transmission.

## 2. Natural-language command routing
- [x] Accept natural-language command input and recognize the supported intents `play/start ... music/song/audio`, `pause/stop ... music/song/audio`, and `what/tell ... time`.
- [x] Restrict execution to a typed, deterministic closed allowlist; unsupported, empty, or overlong input must fail closed and must not execute arbitrary commands.
- [x] Return clear conversational feedback for successful validation, unavailable capabilities, errors, and unsupported requests.

## 3. Local media and time actions
- [x] Surface local media controls for common playback actions, including play local music and pause local music.
- [x] Provide the local time when requested using the device's local clock.
- [x] Keep media/action feedback transparent: a supported command confirms what was validated and states when no other action was attempted.

## 4. Voice input capability boundary
- [x] Provide an optional microphone affordance for the selected Voice Input power-up.
- [x] Keep voice interaction privacy-conscious and local-first; when the supplied project has no installed offline speech model, explain that the model is pending instead of fabricating a transcript or using a network fallback.

## 5. Supported mobile project and delivery setup
- [x] Use the managed Expo/React Native/TypeScript Mobile Dev starter rather than attempting to run the supplied native Gradle project in this environment.
- [x] Keep the route manifest synchronized at `GET /manus-routes.json`.
- [x] Provide distinct Buddy launcher, adaptive icon, splash, monochrome, and favicon assets without baked-in rounded corners, and carry the identity through `app.config.ts`.
- [x] Leave native-only locked-screen microphone, foreground-service, MediaStore, signed release, and physical Motorola G35 verification explicitly unclaimed until a native build/device check is performed.

## 6. Hands-free assistant foundation
- [x] Define a shared local-first assistant manifest with explicit action safety, privacy mode, confirmation requirements, and `ready` / `native_required` / `denied` execution states.
- [x] Expand deterministic routing for open-app, alarm, volume, and notification requests without executing arbitrary text or claiming native completion.
- [x] Expose the read-only assistant manifest through the existing tRPC API without accepting microphone audio or adding a cloud-model fallback.
- [ ] Add an Android native foreground service for wake-word listening, with a visible notification and battery-optimization guidance.
- [ ] Add on-device speech recognition and Android text-to-speech, retaining push-to-talk as a fallback.
- [ ] Add permission-gated Android bridges for media, app launch, alarms, volume, and notification reading, with confirmation for sensitive actions.
- [ ] Produce and verify an EAS development build on a physical Android device; Expo Web and the current APK do not verify these native behaviors.

## 7. Open-source customization
- [x] Provide a local customization sheet with selectable Quiet mint, Linux amber, and Community violet accent palettes.
- [x] Persist the selected palette locally on-device without an account or server dependency.
- [x] Link users to the public GitHub source and surface the MIT-licensed, community-friendly project identity inside the app.
