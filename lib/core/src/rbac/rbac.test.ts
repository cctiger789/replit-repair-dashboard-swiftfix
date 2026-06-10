import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hasMinimumRole, mapLegacyRole, DEFAULT_TENANT_ID } from "./tenant";
import { signJwt, verifyJwt } from "./jwt";
import { canAccessRoute } from "./rbac";

describe("RBAC", () => {
  it("enforces role hierarchy", () => {
    assert.equal(hasMinimumRole("OWNER", "ADMIN"), true);
    assert.equal(hasMinimumRole("TECH", "ADMIN"), false);
    assert.equal(hasMinimumRole("ADMIN", "OPS"), true);
  });

  it("maps legacy roles", () => {
    assert.equal(mapLegacyRole("admin"), "ADMIN");
    assert.equal(mapLegacyRole("technician"), "TECH");
  });

  it("signs and verifies JWT", () => {
    const token = signJwt({ sub: "1", tenantId: DEFAULT_TENANT_ID, tenantSlug: "swiftfix", role: "ADMIN", email: "a@b.com" });
    const payload = verifyJwt(token);
    assert.ok(payload);
    assert.equal(payload?.role, "ADMIN");
    assert.equal(payload?.tenantId, DEFAULT_TENANT_ID);
  });

  it("checks route permissions", () => {
    assert.equal(canAccessRoute("TECH", ["TECH", "ADMIN"]), true);
    assert.equal(canAccessRoute("SUPPORT", ["ADMIN"]), false);
  });
});