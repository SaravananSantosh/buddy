# Buddy

Buddy is a quiet, local-first personal assistant interface for Expo and React Native. It accepts natural-language commands, routes only a small typed allowlist of local actions, and explains clearly when a request is unsupported or a capability is not installed.

The current mobile slice supports play/pause local music intent validation and local time responses. The supplied native Android foundation also defines the future foreground-service and MediaStore boundaries; those OS-specific behaviors require a native device build and are not claimed by the Expo Web Preview.

The app includes an open-source customization sheet with local accent palettes, a direct link to the public GitHub source, and MIT license context. Palette preferences are stored on-device with no account or server dependency.

## Hands-free assistant foundation

Buddy now includes a shared assistant contract in `lib/assistant-contract.ts`, deterministic routing for open-app, alarm, volume, and notification requests, and a read-only `assistant.manifest` tRPC procedure for capability discovery. The manifest is local-first: it does not accept microphone audio, call a cloud model, or execute arbitrary commands.

Phone actions currently report `native_required` until an EAS development build includes the Android bridge. The remaining native work is a visible foreground service for wake-word listening, on-device speech recognition, Android text-to-speech, permission-gated media/app/alarm/volume/notification bridges, and battery-optimization guidance. The current Expo Web/preview APK must not be described as hands-free capable until those behaviors are verified on a physical Android device.

## Privacy boundary

Buddy is designed to fail closed. It does not unlock the device, execute arbitrary code, browse arbitrary sites, send messages, make purchases, or use a cloud model as a fallback. Voice input is surfaced as a local capability, but the included project intentionally does not ship an offline speech-model artifact. No transcript is fabricated and no network fallback is used.

## Development

Install dependencies with `pnpm install`, then run the Expo web surface with `pnpm dev:metro`. The managed Mobile Dev runtime also provides the starter API listener on port 3000. Useful checks are:

```bash
pnpm check
pnpm lint
pnpm db:push
```

## Credentials

Do not commit Expo, EAS, GitHub, Manus, database, or API credentials. Local environment files are ignored by Git. Use the authenticated CLI or your deployment provider's secret store, and put only non-sensitive public configuration in Expo's browser-safe runtime fields. If a credential is ever exposed, revoke and rotate it before pushing a replacement commit.

## License

This repository is published as open source. Add the license that matches how you want others to use Buddy before distributing a release build.
