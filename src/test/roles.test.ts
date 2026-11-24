import { describe, expect, it } from "vitest";
import { primaryRole, signupRole } from "@/lib/roles";

describe("Fursa roles", () => {
  it("permits worker registration", () => expect(signupRole("worker")).toBe("worker"));
  it("permits employer registration", () => expect(signupRole("employer")).toBe("employer"));
  it("never grants admin through registration", () => expect(signupRole("admin")).toBe("worker"));
  it("keeps admin a separate established role", () =>
    expect(primaryRole(["worker", "admin"])).toBe("admin"));
  it("does not grant a role to accounts without one", () => expect(primaryRole([])).toBeNull());
});
