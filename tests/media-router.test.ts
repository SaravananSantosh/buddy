import { describe, expect, it } from "vitest";

import { parseBuddyCommand } from "../lib/buddy-router";

describe("Buddy media routing", () => {
  it("extracts a track and player from a spoken playback request", () => {
    expect(parseBuddyCommand("play Die With A Smile in Oto Music")).toMatchObject({
      kind: "play_local_music",
      track: "Die With A Smile",
      player: "Oto Music",
    });
  });

  it("keeps generic play requests allowlist-compatible", () => {
    expect(parseBuddyCommand("play my music").kind).toBe("play_local_music");
  });
});
