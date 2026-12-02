import { describe, expect, it } from "vitest";

import { primary, secondary } from "./landing";

// Landing motion FRD, FR-6: buttons and button-styled links give a short press.
describe("landing buttons", () => {
  it("carry the press response", () => {
    expect(primary.split(" ")).toContain("mk-press");
    expect(secondary.split(" ")).toContain("mk-press");
  });
});
