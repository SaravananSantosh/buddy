export type BuddyIntentKind =
  | "play_local_music"
  | "pause_local_music"
  | "read_time"
  | "unsupported";

export type BuddyIntent = {
  kind: BuddyIntentKind;
  raw: string;
  label: string;
};

export type BuddyReply = {
  text: string;
  detail: string;
  allowed: boolean;
};

const PLAY_PATTERN = /\b(play|start)\b.*\b(music|song|audio)\b/i;
const PAUSE_PATTERN = /\b(pause|stop)\b.*\b(music|song|audio)\b/i;
const TIME_PATTERN = /\b(what|tell|show).{0,24}\b(time|clock)\b/i;

/**
 * Small, deterministic parser inspired by the supplied Kotlin foundation.
 * The UI receives a typed intent; raw text never becomes an executable action.
 */
export function parseBuddyCommand(text: string): BuddyIntent {
  const raw = text.trim();
  const normalized = raw.toLowerCase();

  if (normalized.length < 1 || normalized.length > 160) {
    return { kind: "unsupported", raw, label: "Unsupported request" };
  }

  if (PLAY_PATTERN.test(raw)) {
    return { kind: "play_local_music", raw, label: "Play local music" };
  }

  if (PAUSE_PATTERN.test(raw)) {
    return { kind: "pause_local_music", raw, label: "Pause local music" };
  }

  if (TIME_PATTERN.test(raw)) {
    return { kind: "read_time", raw, label: "Read local time" };
  }

  return { kind: "unsupported", raw, label: "Unsupported request" };
}

export function replyForIntent(intent: BuddyIntent, now = new Date()): BuddyReply {
  switch (intent.kind) {
    case "play_local_music":
      return {
        text: "Validated locally. I can start a local music track when a native media source is available.",
        detail: "No other action was attempted.",
        allowed: true,
      };
    case "pause_local_music":
      return {
        text: "Validated locally. Local music is ready to pause.",
        detail: "Only the allowlisted media action was considered.",
        allowed: true,
      };
    case "read_time":
      return {
        text: `It is ${new Intl.DateTimeFormat(undefined, {
          hour: "numeric",
          minute: "2-digit",
        }).format(now)} on your device.`,
        detail: "Read from the local clock.",
        allowed: true,
      };
    default:
      return {
        text: "I can't do that yet. Buddy only runs a small set of local, allowlisted actions.",
        detail: "Nothing was executed or sent anywhere.",
        allowed: false,
      };
  }
}

export function iconForIntent(kind: BuddyIntentKind): "play-arrow" | "pause" | "schedule" | "block" {
  switch (kind) {
    case "play_local_music":
      return "play-arrow";
    case "pause_local_music":
      return "pause";
    case "read_time":
      return "schedule";
    default:
      return "block";
  }
}
