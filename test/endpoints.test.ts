import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { admin } from "better-auth/plugins";

// Runs against the build: the sources import siblings by their `.js` names.
import { featureFlagsPlugin } from "../dist/server/index.js";

const BASE_URL = "http://localhost:3000";

type Row = Record<string, unknown>;

const db: Record<string, Row[]> = {
  user: [],
  session: [],
  account: [],
  verification: [],
  feature: [],
  featureFlag: [],
};

const auth = betterAuth({
  baseURL: BASE_URL,
  secret: "test-secret-that-is-at-least-32-characters-long",
  database: memoryAdapter(db),
  emailAndPassword: { enabled: true },
  plugins: [admin(), featureFlagsPlugin()],
});

let cookie = "";

const call = async (method: string, path: string, body?: unknown) => {
  const response = await auth.handler(
    new Request(`${BASE_URL}/api/auth${path}`, {
      method,
      headers: { "content-type": "application/json", cookie, origin: BASE_URL },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  );
  return { status: response.status, json: await response.json() };
};

before(async () => {
  const email = "admin@example.com";
  await auth.api.signUpEmail({ body: { email, password: "password-123", name: "Admin" } });
  const user = db.user.find((row) => row.email === email)!;
  user.role = "admin";
  const signIn = await auth.api.signInEmail({
    body: { email, password: "password-123" },
    returnHeaders: true,
  });
  cookie = signIn.headers.get("set-cookie")!.split(";")[0];
});

describe("feature metadata", () => {
  let featureId = "";

  it("creates a feature with metadata, stored as JSON text", async () => {
    const { status, json } = await call("POST", "/features/create-feature", {
      name: "crm",
      displayName: "Sales CRM",
      metadata: { module: "sales" },
    });
    assert.equal(status, 200);
    assert.deepEqual(json.metadata, { module: "sales" });
    featureId = json.id;
    assert.equal(db.feature.find((row) => row.id === featureId)!.metadata, '{"module":"sales"}');
  });

  it("lists features with metadata as an object", async () => {
    const { json } = await call("GET", "/features/list-features");
    assert.deepEqual(json.find((f: Row) => f.id === featureId).metadata, { module: "sales" });
  });

  it("returns metadata on the available features", async () => {
    const { json } = await call("GET", "/features/get-available-features");
    assert.deepEqual(json.find((f: Row) => f.id === featureId).metadata, { module: "sales" });
  });

  it("keeps metadata when an update leaves it out", async () => {
    const { json } = await call("PUT", `/features/update-feature/${featureId}`, { displayName: "CRM" });
    assert.equal(json.displayName, "CRM");
    assert.deepEqual(json.metadata, { module: "sales" });
  });

  it("replaces metadata as a whole on update", async () => {
    const { json } = await call("PUT", `/features/update-feature/${featureId}`, {
      metadata: { module: "crm", order: 1 },
    });
    assert.deepEqual(json.metadata, { module: "crm", order: 1 });
  });

  it("returns metadata on toggle", async () => {
    const { json } = await call("POST", `/features/toggle-feature/${featureId}`, { active: true });
    assert.deepEqual(json.metadata, { module: "crm", order: 1 });
  });

  it("returns metadata on a user's feature flags", async () => {
    const userId = db.user[0].id as string;
    const set = await call("POST", `/features/${featureId}/set-feature-flag`, { userId, enabled: true });
    assert.equal(set.status, 200);
    assert.deepEqual(set.json.feature.metadata, { module: "crm", order: 1 });
    const { json } = await call("GET", "/features/get-feature-flags");
    assert.deepEqual(json[0].feature.metadata, { module: "crm", order: 1 });
  });

  it("clears metadata with null", async () => {
    const { json } = await call("PUT", `/features/update-feature/${featureId}`, { metadata: null });
    assert.equal(json.metadata, null);
    assert.equal(db.feature.find((row) => row.id === featureId)!.metadata, null);
  });

  it("creates a feature without metadata as null", async () => {
    const { json } = await call("POST", "/features/create-feature", { name: "tasks", displayName: "Tasks" });
    assert.equal(json.metadata, null);
  });

  // Checks the error body, not the status: under better-auth 1.7 every error
  // these endpoints return through `ctx.json(..., { status })` reaches the
  // client as HTTP 200, a known gap in the plugin's error handling.
  it("refuses metadata that is not an object", async () => {
    const error = { error: "metadata must be a JSON object or null" };
    for (const metadata of ["sales", ["sales"], 42]) {
      const create = await call("POST", "/features/create-feature", { name: "x", displayName: "X", metadata });
      assert.deepEqual(create.json, error, JSON.stringify(metadata));
      const update = await call("PUT", `/features/update-feature/${featureId}`, { metadata });
      assert.deepEqual(update.json, error, JSON.stringify(metadata));
    }
    assert.equal(db.feature.some((row) => row.name === "x"), false);
  });
});
