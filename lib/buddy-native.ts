import { requireOptionalNativeModule } from "expo-modules-core";

type BuddyNativeEvents = {
  onBuddyCommand: (event: { command: string }) => void;
  onBuddyState: (event: { state: string }) => void;
};

type BuddyNativeModule = {
  startHandsFree: () => Promise<boolean>;
  stopHandsFree: () => Promise<boolean>;
  speak: (text: string) => Promise<boolean>;
  playMusic: (track?: string, playerHint?: string) => Promise<{ status: string; playerPackage?: string; track?: string }>;
  pauseMusic: () => Promise<{ status: string }>;
  addListener?: <K extends keyof BuddyNativeEvents>(eventName: K, listener: BuddyNativeEvents[K]) => { remove: () => void };
};

export const buddyNative = requireOptionalNativeModule<BuddyNativeModule>("BuddyNative");
