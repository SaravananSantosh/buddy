import { describe, expect, it } from "vitest";

import { actionDefinition, assistantManifest } from "../lib/assistant-contract";

describe("Buddy assistant contract", () => {
  it("marks time as ready on device", () => {
    expect(actionDefinition("read_time")).toMatchObject({
      state: "ready",
      privacy: "on_device",
    });
  });

  it("requires the native bridge for phone actions", () => {
    expect(actionDefinition("open_app")).toMatchObject({
      state: "native_required",
      privacy: "native_bridge",
    });
  });

  it("publishes a closed action manifest", () => {
    const manifest = assistantManifest();
    expect(manifest.mode).toBe("local-first");
    expect(manifest.actions.some((action) => action.kind === "unsupported")).toBe(true);
    expect(manifest.audioPolicy).toContain("stays on device");
  });
});
