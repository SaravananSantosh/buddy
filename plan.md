# Buddy Mobile Implementation Plan

## Product scope
Buddy is a private, on-device-first personal assistant with a calm conversational interface. Users can enter natural-language commands, receive clear responses, and route supported media/device actions locally. The first supported intents mirror the supplied Android foundation: play local music, pause local music, read the local time, and fail closed for everything else. The app must make the privacy boundary visible: no cloud model, no unlock, no arbitrary commands, and no unnecessary data transmission.

The managed Mobile Dev starter is used as the supported runtime: Expo Router, React Native, TypeScript, NativeWind-compatible components, and the platform-managed Metro/API listeners. This port preserves the supplied Kotlin behavior at the UI and routing boundary; the Android-only foreground service and MediaStore executor remain native-release inputs and are represented in the UI as local action status rather than being falsely claimed as available in Expo Web.

## Implementation approach

- Build the main experience as a single portrait, one-handed home screen under `app/(tabs)/index.tsx`.
- Keep command interpretation in `lib/buddy-router.ts` as a small deterministic parser with a closed allowlist. UI code receives typed intents and never executes arbitrary text.
- Keep all conversation state local to the screen. No OAuth, server calls, database writes, analytics, remote URL, or cloud LLM path is introduced.
- Add an open-source customization sheet with locally persisted accent palettes, a direct GitHub source link, and MIT license context so the app communicates that it is inspectable and remixable like a small community tool.
- Surface the selected Voice Input power-up as a local microphone affordance and transparent capability state. Because the supplied source intentionally has no speech model artifact, the UI says when offline voice recognition is not installed instead of fabricating a transcript.
- Represent media actions as local validation/execution feedback cards. The experience is ready for a native executor bridge without changing the command contract.
- Use a small component for the Buddy mark, update launcher/splash assets with the same identity, and register the route manifest required by Webdev.

## Design direction

### Candidate styles

- Quiet Signal — probability 0.07: a restrained dark command-center interface with soft mint light and generous breathing room.
- Paper Lantern — probability 0.04: a warm notebook-like assistant with cream surfaces and amber highlights.
- Signal Garden — probability 0.06: an organic-tech interface with botanical green and electric lavender accents.

### Chosen style: Quiet Signal

**Design Movement:** private command-center minimalism with the calm tactility of a bedside device.

**Core Principles:** low cognitive load, explicit trust boundaries, luminous focus states, and generous vertical rhythm.

**Color Philosophy:** deep blue-black surfaces make the app feel contained and private; mint is reserved for readiness, allowed actions, and the Buddy signal; warm amber is used only for attention and capability gaps.

**Layout Paradigm:** a top-weighted status rail leads into a conversational field, with a bottom command dock that stays reachable for one-handed use. Avoid dense dashboard grids; use stacked, editorial cards with clear pauses between moments.

**Signature Elements:** a concentric mint Buddy mark, thin hairline separators, and soft mint action halos against charcoal cards.

**Interaction Philosophy:** every command produces an understandable result. Supported actions are confirmed, unavailable capabilities explain why, and unsupported requests are denied without embarrassment or hidden side effects.

**Animation:** use restrained opacity/scale feedback only: the Buddy mark can gently breathe, pressed controls dim briefly, and listening state adds a soft halo. No looping decorative motion that competes with the conversation.

**Typography System:** Manrope-like geometric sans treatment using the platform sans fallback, with compact uppercase tracking for metadata, large high-contrast conversational headlines, and 14–16px body copy for comfortable reading.

**Brand Essence:** a quiet local assistant for people who want useful automation without surrendering the boundary of their device. Personality: calm, candid, protective.

**Brand Voice:** headlines are direct and warm; CTAs describe the action instead of overselling it. Example lines: “What should we make easier?” and “Validated locally. Nothing else was attempted.”

**Wordmark & Logo:** lowercase `buddy` paired with a small concentric signal mark; the mark is the primary identity so the launcher remains recognizable without baked-in rounded corners.

**Signature Brand Color:** Quiet Mint `#8BE9D0`.

## Project structure

- `app/_layout.tsx` — Expo providers, safe area, status bar, and route shell.
- `app/(tabs)/_layout.tsx` — single-screen tab shell with the native tab chrome hidden.
- `app/(tabs)/index.tsx` — Buddy conversation screen, composer, quick commands, local status, and interaction state.
- `components/buddy-mark.tsx` — reusable concentric signal mark used in the header and empty state.
- `lib/buddy-router.ts` — typed allowlist, parser, and human-readable response metadata.
- `assets/images/*` — Quiet Signal launcher, adaptive icon, splash, and favicon assets.
- `public/manus-routes.json` — complete route declaration for the Expo web surface.
- `plan.md` / `TODO.md` — implementation decisions and outcome criteria.

## Runtime and delivery

No application backend is needed for this local-first slice, but the fixed Mobile Dev runtime remains available for the starter. Metro and API listeners will be declared through Webdev configuration, with `pnpm db:push` run only if the starter schema is required by the platform workflow. Validation uses TypeScript diagnostics, the existing check scripts, route-manifest HTTP inspection, and source-level tracing. Android-only microphone/foreground-service/MediaStore behavior remains explicitly unverified until a native device build is produced.
