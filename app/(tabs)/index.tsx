import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

import { BuddyMark } from "@/components/buddy-mark";
import { buddyNative } from "@/lib/buddy-native";
import {
  iconForIntent,
  parseBuddyCommand,
  replyForIntent,
  type BuddyIntent,
} from "@/lib/buddy-router";

type Message = {
  id: string;
  role: "assistant" | "user";
  text: string;
  detail?: string;
  intent?: BuddyIntent;
  allowed?: boolean;
  state?: "ready" | "native_required" | "denied";
};

const COLORS = {
  background: "#101820",
  surface: "#17232A",
  elevated: "#1D2C33",
  line: "#2A3B41",
  text: "#F3F8F6",
  muted: "#8DA0A1",
  dim: "#607479",
  mint: "#8BE9D0",
  mintDark: "#1D4A46",
  amber: "#FFBD73",
  amberDark: "#4C3926",
  danger: "#F28C8C",
};

const QUICK_COMMANDS = ["Play my music", "Pause music", "What is the time?"];

const ACCENT_OPTIONS = [
  { name: "quiet", label: "Quiet mint", color: "#8BE9D0", deep: "#1D4A46" },
  { name: "amber", label: "Linux amber", color: "#FFBD73", deep: "#4C3926" },
  { name: "violet", label: "Community violet", color: "#B8A1FF", deep: "#3A315E" },
] as const;

type AccentName = (typeof ACCENT_OPTIONS)[number]["name"];
const ACCENT_STORAGE_KEY = "buddy.accent";

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  return (
    <View style={[styles.messageRow, isUser && styles.messageRowUser]}>
      {!isUser && <BuddyMark size={28} muted />}
      <View style={[styles.messageBubble, isUser ? styles.userBubble : styles.assistantBubble]}>
        <Text style={[styles.messageText, isUser && styles.userMessageText]}>{message.text}</Text>
        {message.detail ? (
          <Text style={[styles.messageDetail, isUser && styles.userMessageDetail]}>{message.detail}</Text>
        ) : null}
        {message.intent ? (
          <View style={styles.actionMeta}>
            <MaterialIcons
              name={iconForIntent(message.intent.kind)}
              size={14}
              color={message.state === "ready" ? COLORS.mint : message.allowed ? COLORS.amber : COLORS.danger}
            />
            <Text style={[styles.actionMetaText, { color: message.state === "ready" ? COLORS.mint : message.allowed ? COLORS.amber : COLORS.danger }]}>
              {message.intent.label} · {message.state === "ready" ? "ready" : message.allowed ? "native bridge needed" : "denied"}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function CapabilityRow({
  icon,
  label,
  value,
  warning = false,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  value: string;
  warning?: boolean;
}) {
  return (
    <View style={styles.capabilityRow}>
      <View style={[styles.capabilityIcon, warning && styles.capabilityIconWarning]}>
        <MaterialIcons name={icon} size={16} color={warning ? COLORS.amber : COLORS.mint} />
      </View>
      <Text style={styles.capabilityLabel}>{label}</Text>
      <Text style={[styles.capabilityValue, warning && styles.capabilityValueWarning]}>{value}</Text>
    </View>
  );
}

export default function HomeScreen() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Hi, I'm Buddy. What should we make easier?",
      detail: "I can handle a small set of local actions, and I will tell you when something is outside the boundary.",
    },
  ]);
  const [command, setCommand] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [notice, setNotice] = useState("Ready on this device");
  const [accentName, setAccentName] = useState<AccentName>("quiet");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const accent = ACCENT_OPTIONS.find((option) => option.name === accentName) ?? ACCENT_OPTIONS[0];

  useEffect(() => {
    AsyncStorage.getItem(ACCENT_STORAGE_KEY)
      .then((savedAccent) => {
        if (ACCENT_OPTIONS.some((option) => option.name === savedAccent)) {
          setAccentName(savedAccent as AccentName);
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(ACCENT_STORAGE_KEY, accentName).catch(() => undefined);
  }, [accentName]);

  const submitCommand = useCallback((value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;

    const intent = parseBuddyCommand(trimmed);
    const reply = replyForIntent(intent);

    setMessages((current) => {
      const messageId = `${current.length}`;
      return [
        ...current,
        { id: `${messageId}-user`, role: "user", text: trimmed },
        {
          id: `${messageId}-assistant`,
          role: "assistant",
          text: reply.text,
          detail: reply.detail,
          intent,
          allowed: reply.allowed,
          state: reply.state,
        },
      ];
    });
    setCommand("");
    setNotice(reply.allowed ? "Validated locally" : "No action taken");
    if (buddyNative && intent.kind === "play_local_music") {
      void buddyNative.playMusic(intent.track, intent.player).then((result) => {
        setNotice(result.status === "track_opened" ? "Track opened in music player" : `Media ${result.status}`);
      }).catch(() => setNotice("Media bridge unavailable"));
    } else if (buddyNative && intent.kind === "pause_local_music") {
      void buddyNative.pauseMusic().then(() => setNotice("Pause sent to active media player")).catch(() => setNotice("Media bridge unavailable"));
    }
    if (reply.allowed && buddyNative && reply.state === "ready") {
      void buddyNative.speak(reply.text);
    }
  }, []);

  useEffect(() => {
    if (!buddyNative?.addListener) return undefined;
    const commandSubscription = buddyNative.addListener("onBuddyCommand", ({ command: nativeCommand }) => {
      submitCommand(nativeCommand);
    });
    const stateSubscription = buddyNative.addListener("onBuddyState", ({ state }) => {
      setIsListening(state === "listening");
      setNotice(state === "listening" ? "Listening for Hey Buddy" : `Hands-free ${state}`);
    });
    return () => {
      commandSubscription?.remove();
      stateSubscription?.remove();
    };
  }, [submitCommand]);

  const handleVoice = async () => {
    if (buddyNative) {
      if (isListening) {
        await buddyNative.stopHandsFree();
        setIsListening(false);
        setNotice("Hands-free stopped");
      } else {
        await buddyNative.startHandsFree();
        setIsListening(true);
        setNotice("Listening for Hey Buddy");
      }
      return;
    }
    if (isListening) {
      setIsListening(false);
      setNotice("Voice capture stopped · offline speech model not installed");
      return;
    }
    setIsListening(true);
    setNotice("Listening locally · offline speech model not installed");
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.keyboardLayer}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.header}>
            <View style={styles.brandLockup}>
              <BuddyMark size={42} color={accent.color} />
              <View>
                <Text style={styles.wordmark}>buddy</Text>
                <Text style={styles.eyebrow}>PRIVATE LOCAL ASSISTANT</Text>
              </View>
            </View>
            <View style={styles.headerActions}>
              <View style={[styles.readyPill, { backgroundColor: accent.deep }]}>
                <View style={[styles.readyDot, { backgroundColor: accent.color }]} />
                <Text style={[styles.readyText, { color: accent.color }]}>ON DEVICE</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open Buddy customization"
                onPress={() => setSettingsOpen(true)}
                style={({ pressed }) => [styles.settingsButton, pressed && styles.pressed]}
              >
                <MaterialIcons name="tune" size={19} color={accent.color} />
              </Pressable>
            </View>
          </View>

          <ScrollView
            style={styles.conversation}
            contentContainerStyle={styles.conversationContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.introBlock}>
              <Text style={styles.kicker}>QUIET SIGNAL / 01</Text>
              <Text style={styles.headline}>{"Make the small things\nfeel lighter."}</Text>
              <Text style={styles.introCopy}>
                A focused command line for the actions that stay close to home.
              </Text>
            </View>

            <View style={styles.privacyCard}>
              <View style={styles.privacyHeader}>
                <View style={styles.privacyTitleGroup}>
                  <View style={styles.lockBadge}>
                    <MaterialIcons name="lock-outline" size={16} color={COLORS.mint} />
                  </View>
                  <Text style={styles.privacyTitle}>LOCAL BOUNDARY</Text>
                </View>
                <Text style={styles.privacyState}>ACTIVE</Text>
              </View>
              <Text style={styles.privacyCopy}>
                Commands are checked against a small allowlist. No cloud model, unlock, or arbitrary execution.
              </Text>
              <View style={styles.capabilityList}>
                <CapabilityRow icon="tune" label="Routing" value="Allowlisted" />
                <CapabilityRow icon="music-note" label="Media" value="Local only" />
                <CapabilityRow
                  icon="mic-none"
                  label="Hands-free bridge"
                  value={buddyNative ? "Native ready" : "Native build pending"}
                  warning={!buddyNative}
                />
              </View>
            </View>

            <View style={styles.conversationHeader}>
              <Text style={styles.sectionLabel}>CONVERSATION</Text>
              <Text style={styles.conversationStatus}>{notice}</Text>
            </View>
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}

            <View style={styles.quickSection}>
              <Text style={styles.sectionLabel}>TRY A LOCAL COMMAND</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRow}>
                {QUICK_COMMANDS.map((item) => (
                  <Pressable
                    key={item}
                    accessibilityRole="button"
                    onPress={() => submitCommand(item)}
                    style={({ pressed }) => [styles.quickChip, pressed && styles.pressed]}
                  >
                    <Text style={styles.quickChipText}>{item}</Text>
                    <MaterialIcons name="arrow-upward" size={14} color={accent.color} />
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </ScrollView>

          <View style={styles.composerDock}>
            <View style={[styles.composer, isListening && styles.composerListening]}>
              <TextInput
                value={command}
                onChangeText={setCommand}
                onSubmitEditing={() => submitCommand(command)}
                returnKeyType="send"
                placeholder="Ask Buddy something local"
                placeholderTextColor={COLORS.dim}
                selectionColor={accent.color}
                style={styles.input}
                multiline={false}
                accessibilityLabel="Command input"
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isListening ? "Stop local voice capture" : "Start local voice capture"}
                onPress={handleVoice}
                style={({ pressed }) => [styles.iconButton, isListening && [styles.iconButtonActive, { backgroundColor: accent.color }], pressed && styles.pressed]}
              >
                <MaterialIcons name={isListening ? "mic" : "mic-none"} size={21} color={isListening ? COLORS.background : COLORS.mint} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Send command"
                onPress={() => submitCommand(command)}
                style={({ pressed }) => [styles.sendButton, { backgroundColor: accent.color }, pressed && styles.pressed]}
              >
                <MaterialIcons name="arrow-upward" size={20} color={COLORS.background} />
              </Pressable>
            </View>
            <Text style={styles.composerHint}>
              {isListening ? "Local capture is active · tap the mic to stop" : "Only supported local actions will run"}
            </Text>
          </View>
        </KeyboardAvoidingView>
        <Modal
          visible={settingsOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setSettingsOpen(false)}
        >
          <View style={styles.modalBackdrop}>
            <Pressable style={styles.modalDismiss} onPress={() => setSettingsOpen(false)} />
            <View style={styles.settingsSheet}>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeader}>
                <View>
                  <Text style={styles.sheetKicker}>OPEN SOURCE EDITION</Text>
                  <Text style={styles.sheetTitle}>Make Buddy yours.</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close customization"
                  onPress={() => setSettingsOpen(false)}
                  style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
                >
                  <MaterialIcons name="close" size={19} color={COLORS.muted} />
                </Pressable>
              </View>
              <Text style={styles.sheetCopy}>
                This app is yours to inspect, remix, and share. Preferences stay on this device.
              </Text>

              <Text style={styles.sheetSectionLabel}>SIGNAL COLOR</Text>
              <View style={styles.accentOptions}>
                {ACCENT_OPTIONS.map((option) => {
                  const selected = option.name === accentName;
                  return (
                    <Pressable
                      key={option.name}
                      accessibilityRole="button"
                      accessibilityLabel={`Use ${option.label}`}
                      onPress={() => setAccentName(option.name)}
                      style={({ pressed }) => [
                        styles.accentOption,
                        selected && { borderColor: option.color, backgroundColor: option.deep },
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={[styles.accentSwatch, { backgroundColor: option.color }]} />
                      <Text style={[styles.accentLabel, selected && { color: option.color }]}>{option.label}</Text>
                      {selected ? <MaterialIcons name="check" size={16} color={option.color} /> : null}
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.openSourceCard}>
                <View style={styles.openSourceIcon}>
                  <MaterialIcons name="code" size={18} color={accent.color} />
                </View>
                <View style={styles.openSourceText}>
                  <Text style={styles.openSourceTitle}>Read the source</Text>
                  <Text style={styles.openSourceDetail}>MIT licensed · community-friendly</Text>
                </View>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel="Open Buddy on GitHub"
                  onPress={() => Linking.openURL("https://github.com/SaravananSantosh/buddy").catch(() => undefined)}
                  style={({ pressed }) => [styles.githubButton, pressed && styles.pressed]}
                >
                  <MaterialIcons name="open-in-new" size={17} color={COLORS.background} />
                </Pressable>
              </View>
              <Text style={styles.sheetFootnote}>No account. No telemetry. No cloud fallback.</Text>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  safeArea: { flex: 1 },
  keyboardLayer: { flex: 1 },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 18,
  },
  brandLockup: { alignItems: "center", flexDirection: "row", gap: 11 },
  wordmark: { color: COLORS.text, fontSize: 21, fontWeight: "700", letterSpacing: -0.6 },
  eyebrow: { color: COLORS.muted, fontSize: 9, fontWeight: "700", letterSpacing: 1.5, marginTop: 2 },
  readyPill: {
    alignItems: "center",
    backgroundColor: COLORS.mintDark,
    borderRadius: 20,
    flexDirection: "row",
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  readyDot: { backgroundColor: COLORS.mint, borderRadius: 4, height: 7, width: 7 },
  readyText: { color: COLORS.mint, fontSize: 9, fontWeight: "800", letterSpacing: 1.1 },
  conversation: { flex: 1 },
  conversationContent: { paddingHorizontal: 22, paddingBottom: 16 },
  introBlock: { paddingTop: 12, paddingBottom: 22 },
  kicker: { color: COLORS.mint, fontSize: 10, fontWeight: "800", letterSpacing: 2.2, marginBottom: 12 },
  headline: { color: COLORS.text, fontSize: 34, fontWeight: "700", letterSpacing: -1.2, lineHeight: 38 },
  introCopy: { color: COLORS.muted, fontSize: 15, lineHeight: 22, marginTop: 13, maxWidth: 315 },
  privacyCard: { backgroundColor: COLORS.surface, borderColor: COLORS.line, borderRadius: 18, borderWidth: 1, marginBottom: 25, padding: 16 },
  privacyHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  privacyTitleGroup: { alignItems: "center", flexDirection: "row", gap: 9 },
  lockBadge: { alignItems: "center", backgroundColor: COLORS.mintDark, borderRadius: 8, height: 28, justifyContent: "center", width: 28 },
  privacyTitle: { color: COLORS.text, fontSize: 11, fontWeight: "800", letterSpacing: 1.4 },
  privacyState: { color: COLORS.mint, fontSize: 10, fontWeight: "800", letterSpacing: 1.1 },
  privacyCopy: { color: COLORS.muted, fontSize: 13, lineHeight: 19, marginTop: 13 },
  capabilityList: { borderTopColor: COLORS.line, borderTopWidth: 1, marginTop: 14, paddingTop: 7 },
  capabilityRow: { alignItems: "center", flexDirection: "row", minHeight: 32 },
  capabilityIcon: { alignItems: "center", backgroundColor: COLORS.mintDark, borderRadius: 6, height: 23, justifyContent: "center", marginRight: 9, width: 23 },
  capabilityIconWarning: { backgroundColor: COLORS.amberDark },
  capabilityLabel: { color: COLORS.muted, flex: 1, fontSize: 12 },
  capabilityValue: { color: COLORS.mint, fontSize: 11, fontWeight: "700" },
  capabilityValueWarning: { color: COLORS.amber },
  conversationHeader: { alignItems: "baseline", flexDirection: "row", justifyContent: "space-between", marginBottom: 13 },
  sectionLabel: { color: COLORS.dim, fontSize: 10, fontWeight: "800", letterSpacing: 1.6 },
  conversationStatus: { color: COLORS.muted, fontSize: 11 },
  messageRow: { alignItems: "flex-start", flexDirection: "row", gap: 9, marginBottom: 14 },
  messageRowUser: { justifyContent: "flex-end" },
  messageBubble: { borderRadius: 17, maxWidth: "88%", paddingHorizontal: 15, paddingVertical: 13 },
  assistantBubble: { backgroundColor: COLORS.surface, borderBottomLeftRadius: 5, borderColor: COLORS.line, borderWidth: 1 },
  userBubble: { backgroundColor: COLORS.mint, borderBottomRightRadius: 5 },
  messageText: { color: COLORS.text, fontSize: 15, lineHeight: 21 },
  userMessageText: { color: COLORS.background, fontWeight: "600" },
  messageDetail: { color: COLORS.muted, fontSize: 12, lineHeight: 18, marginTop: 7 },
  userMessageDetail: { color: "#33645B" },
  actionMeta: { alignItems: "center", borderTopColor: COLORS.line, borderTopWidth: 1, flexDirection: "row", gap: 5, marginTop: 10, paddingTop: 9 },
  actionMetaText: { fontSize: 10, fontWeight: "800", letterSpacing: 0.4 },
  quickSection: { marginTop: 11, paddingBottom: 8 },
  quickRow: { gap: 8, paddingTop: 12 },
  quickChip: { alignItems: "center", backgroundColor: COLORS.elevated, borderColor: COLORS.line, borderRadius: 14, borderWidth: 1, flexDirection: "row", gap: 7, paddingHorizontal: 13, paddingVertical: 10 },
  quickChipText: { color: COLORS.text, fontSize: 12, fontWeight: "600" },
  composerDock: { borderTopColor: COLORS.line, borderTopWidth: 1, paddingHorizontal: 18, paddingTop: 13, paddingBottom: Platform.OS === "ios" ? 5 : 10 },
  composer: { alignItems: "center", backgroundColor: COLORS.surface, borderColor: COLORS.line, borderRadius: 17, borderWidth: 1, flexDirection: "row", minHeight: 56, paddingLeft: 15, paddingRight: 7 },
  composerListening: { borderColor: COLORS.mint, shadowColor: COLORS.mint, shadowOpacity: 0.28, shadowRadius: 9, shadowOffset: { width: 0, height: 0 } },
  input: { color: COLORS.text, flex: 1, fontSize: 15, height: 52 },
  iconButton: { alignItems: "center", borderRadius: 14, height: 40, justifyContent: "center", width: 40 },
  iconButtonActive: { backgroundColor: COLORS.mint },
  sendButton: { alignItems: "center", backgroundColor: COLORS.mint, borderRadius: 13, height: 40, justifyContent: "center", marginLeft: 5, width: 40 },
  pressed: { opacity: 0.68 },
  composerHint: { color: COLORS.dim, fontSize: 10, marginTop: 8, paddingLeft: 4 },
  headerActions: { alignItems: "center", flexDirection: "row", gap: 8 },
  settingsButton: { alignItems: "center", borderColor: COLORS.line, borderRadius: 13, borderWidth: 1, height: 36, justifyContent: "center", width: 36 },
  modalBackdrop: { backgroundColor: "rgba(5, 11, 14, 0.78)", flex: 1, justifyContent: "flex-end" },
  modalDismiss: { flex: 1 },
  settingsSheet: { backgroundColor: COLORS.surface, borderColor: COLORS.line, borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, paddingHorizontal: 22, paddingTop: 10, paddingBottom: Platform.OS === "ios" ? 28 : 20 },
  sheetHandle: { alignSelf: "center", backgroundColor: COLORS.line, borderRadius: 3, height: 4, marginBottom: 22, width: 42 },
  sheetHeader: { alignItems: "flex-start", flexDirection: "row", justifyContent: "space-between" },
  sheetKicker: { color: COLORS.mint, fontSize: 10, fontWeight: "800", letterSpacing: 1.7, marginBottom: 7 },
  sheetTitle: { color: COLORS.text, fontSize: 26, fontWeight: "700", letterSpacing: -0.7 },
  closeButton: { alignItems: "center", borderColor: COLORS.line, borderRadius: 14, borderWidth: 1, height: 36, justifyContent: "center", width: 36 },
  sheetCopy: { color: COLORS.muted, fontSize: 14, lineHeight: 20, marginTop: 12, maxWidth: 330 },
  sheetSectionLabel: { color: COLORS.dim, fontSize: 10, fontWeight: "800", letterSpacing: 1.5, marginTop: 25 },
  accentOptions: { gap: 8, marginTop: 11 },
  accentOption: { alignItems: "center", borderColor: COLORS.line, borderRadius: 13, borderWidth: 1, flexDirection: "row", minHeight: 45, paddingHorizontal: 12 },
  accentSwatch: { borderRadius: 8, height: 18, marginRight: 10, width: 18 },
  accentLabel: { color: COLORS.text, flex: 1, fontSize: 13, fontWeight: "600" },
  openSourceCard: { alignItems: "center", backgroundColor: COLORS.elevated, borderColor: COLORS.line, borderRadius: 15, borderWidth: 1, flexDirection: "row", marginTop: 22, padding: 12 },
  openSourceIcon: { alignItems: "center", backgroundColor: COLORS.mintDark, borderRadius: 10, height: 36, justifyContent: "center", marginRight: 11, width: 36 },
  openSourceText: { flex: 1 },
  openSourceTitle: { color: COLORS.text, fontSize: 13, fontWeight: "700" },
  openSourceDetail: { color: COLORS.muted, fontSize: 11, marginTop: 3 },
  githubButton: { alignItems: "center", backgroundColor: COLORS.mint, borderRadius: 11, height: 34, justifyContent: "center", width: 34 },
  sheetFootnote: { color: COLORS.dim, fontSize: 10, letterSpacing: 0.2, marginTop: 14, textAlign: "center" },
});
