import { describe, expect, it } from "vitest";
import { profileInitials } from "#/stores/profile-store";

describe("profileInitials", () => {
  it("takes the first letter of the first two name parts", () => {
    expect(profileInitials("Somchai Jaidee")).toBe("SJ");
    expect(profileInitials("สมชาย ใจดี")).toBe("สใ");
  });

  it("falls back to the email when there is no name", () => {
    expect(profileInitials("", "you@example.com")).toBe("YE");
  });

  it("collapses an address with no separators to a single letter", () => {
    expect(profileInitials("", "somchai@example.com")).toBe("SE");
    expect(profileInitials("", "@panuphan")).toBe("P");
  });

  it("signs as the product when nothing is set", () => {
    expect(profileInitials("", "")).toBe("P");
    expect(profileInitials("   ", "   ")).toBe("P");
  });
});
