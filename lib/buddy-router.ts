import { actionDefinition, type AssistantActionKind, type ExecutionState } from "./assistant-contract";

export type BuddyIntentKind = AssistantActionKind;

export type BuddyIntent = {
  kind: BuddyIntentKind;
  raw: string;
  label: string;
  track?: string;
  player?: string;
};

export type BuddyReply = {
  text: string;
  detail: string;
  allowed: boolean;
  state: ExecutionState;
};

const PLAY_PATTERN = /\b(play|start)\b.*\b(music|song|audio)\b/i;
const PAUSE_PATTERN = /\b(pause|stop)\b.*\b(music|song|audio)\b/i;
const TIME_PATTERN = /\b(what|tell|show).{0,24}\b(time|clock)\b/i;
const OPEN_APP_PATTERN = /\b(open|launch|start)\s+(?<app>[a-z0-9][a-z0-9 ._-]{1,48})$/i;
const ALARM_PATTERN = /\b(set|create)\b.{0,24}\balarm\b/i;
const VOLUME_PATTERN = /\b(turn|set|lower|raise|increase|decrease).{0,24}\b(volume|sound)\b/i;
const NOTIFICATION_PATTERN = /\b(read|show|check).{0,24}\b(notifications?|messages?)\b/i;
const DETAILED_PLAY_PATTERN = /\b(?:play|start)\s+(?<track>.+?)\s+(?:in|on|using)\s+(?<player>.+)$/i;

/**
 * Deterministic parser inspired by the supplied Kotlin foundation.
 * Raw text becomes a typed intent; it never becomes an executable action.
 */
export function parseBuddyCommand(text: string): BuddyIntent {
  const raw = text.trim();
  const normalized = raw.toLowerCase();

  if (normalized.length < 1 || normalized.length > 160) {
    return { kind: "unsupported", raw, label: "Unsupported request" };
  }

  const detailedPlayMatch = raw.match(DETAILED_PLAY_PATTERN);
  if (detailedPlayMatch?.groups?.track && detailedPlayMatch.groups.player) {
    const track = detailedPlayMatch.groups.track.trim().replace(/^['"]|['"]$/g, "");
    const player = detailedPlayMatch.groups.player.trim();
    return {
      kind: "play_local_music",
      raw,
      label: `Play ${track} in ${player}`,
      track,
      player,
    };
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

  if (ALARM_PATTERN.test(raw)) {
    return { kind: "set_alarm", raw, label: "Set an alarm" };
  }

  if (VOLUME_PATTERN.test(raw)) {
    return { kind: "set_volume", raw, label: "Set phone volume" };
  }

  if (NOTIFICATION_PATTERN.test(raw)) {
    return { kind: "read_notifications", raw, label: "Read notifications" };
  }

  const openAppMatch = raw.match(OPEN_APP_PATTERN);
  if (openAppMatch?.groups?.app) {
    return { kind: "open_app", raw, label: `Open ${openAppMatch.groups.app.trim()}` };
  }

  return { kind: "unsupported", raw, label: "Unsupported request" };
}

export function replyForIntent(intent: BuddyIntent, now = new Date()): BuddyReply {
  const definition = actionDefinition(intent.kind);

  switch (intent.kind) {
    case "play_local_music":
      return {
        text: intent.track
          ? `I’ll ask the Android media bridge to play ${intent.track}${intent.player ? ` in ${intent.player}` : ""}.`
          : "I’ll ask the Android media bridge to play your local music.",
        detail: "Playback stays on-device and uses the installed music player.",
        allowed: true,
        state: definition.state,
      };
    case "pause_local_music":
      return {
        text: "I’ll send a pause command to the active Android media player.",
        detail: "The media command stays on-device.",
        allowed: true,
        state: definition.state,
      };
    case "read_time":
      return {
        text: `It is ${new Intl.DateTimeFormat(undefined, {
          hour: "numeric",
          minute: "2-digit",
        }).format(now)} on your device.`,
        detail: "Read from the local clock.",
        allowed: true,
        state: definition.state,
      };
    case "open_app":
    case "set_alarm":
    case "set_volume":
    case "read_notifications":
      return {
        text: `${definition.label} is allowlisted, but the Android native bridge is not installed in this build.`,
        detail: "Nothing was executed or sent anywhere.",
        allowed: true,
        state: definition.state,
      };
    default:
      return {
        text: "I can't do that yet. Buddy only runs a small set of local, allowlisted actions.",
        detail: "Nothing was executed or sent anywhere.",
        allowed: false,
        state: definition.state,
      };
  }
}

export function iconForIntent(
  kind: BuddyIntentKind,
): "play-arrow" | "pause" | "schedule" | "open-in-new" | "alarm" | "volume-up" | "notifications" | "block" {
  switch (kind) {
    case "play_local_music":
      return "play-arrow";
    case "pause_local_music":
      return "pause";
    case "read_time":
      return "schedule";
    case "open_app":
      return "open-in-new";
    case "set_alarm":
      return "alarm";
    case "set_volume":
      return "volume-up";
    case "read_notifications":
      return "notifications";
    default:
      return "block";
  }
}
