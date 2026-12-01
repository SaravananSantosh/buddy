export type AssistantActionKind =
  | "play_local_music"
  | "pause_local_music"
  | "read_time"
  | "open_app"
  | "set_alarm"
  | "set_volume"
  | "read_notifications"
  | "unsupported";

export type ExecutionState = "ready" | "native_required" | "denied";

export type AssistantActionDefinition = {
  kind: AssistantActionKind;
  label: string;
  description: string;
  state: ExecutionState;
  requiresConfirmation: boolean;
  privacy: "on_device" | "native_bridge" | "unsupported";
};

export const ASSISTANT_ACTIONS: readonly AssistantActionDefinition[] = [
  {
    kind: "play_local_music",
    label: "Play local music",
    description: "Start playback using the phone's native media session.",
    state: "native_required",
    requiresConfirmation: false,
    privacy: "native_bridge",
  },
  {
    kind: "pause_local_music",
    label: "Pause local music",
    description: "Pause the active phone media session.",
    state: "native_required",
    requiresConfirmation: false,
    privacy: "native_bridge",
  },
  {
    kind: "read_time",
    label: "Read local time",
    description: "Read the device clock without a network request.",
    state: "ready",
    requiresConfirmation: false,
    privacy: "on_device",
  },
  {
    kind: "open_app",
    label: "Open an app",
    description: "Launch an installed app through an explicit Android intent.",
    state: "native_required",
    requiresConfirmation: false,
    privacy: "native_bridge",
  },
  {
    kind: "set_alarm",
    label: "Set an alarm",
    description: "Create an alarm using Android's alarm interface.",
    state: "native_required",
    requiresConfirmation: true,
    privacy: "native_bridge",
  },
  {
    kind: "set_volume",
    label: "Set phone volume",
    description: "Change the requested Android audio stream volume.",
    state: "native_required",
    requiresConfirmation: false,
    privacy: "native_bridge",
  },
  {
    kind: "read_notifications",
    label: "Read notifications",
    description: "Read notifications only after the user enables Android notification access.",
    state: "native_required",
    requiresConfirmation: true,
    privacy: "native_bridge",
  },
  {
    kind: "unsupported",
    label: "Unsupported request",
    description: "The request is outside Buddy's explicit allowlist.",
    state: "denied",
    requiresConfirmation: false,
    privacy: "unsupported",
  },
];

export function actionDefinition(kind: AssistantActionKind): AssistantActionDefinition {
  return ASSISTANT_ACTIONS.find((action) => action.kind === kind) ?? actionDefinition("unsupported");
}

export function assistantManifest() {
  return {
    version: 1,
    mode: "local-first" as const,
    audioPolicy: "microphone audio stays on device unless a future user-enabled provider is added" as const,
    wakeWord: "native_required" as const,
    actions: ASSISTANT_ACTIONS,
  };
}
