import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  isFeatureMetadata,
  parseFeatureMetadata,
  serializeFeatureMetadata,
  toFeature,
} from "../src/server/metadata.ts";

describe("isFeatureMetadata", () => {
  it("accepts a plain object", () => {
    assert.equal(isFeatureMetadata({ module: "sales" }), true);
    assert.equal(isFeatureMetadata({}), true);
  });

  it("rejects null, arrays and scalars", () => {
    for (const value of [null, undefined, [], ["a"], "x", 1, true]) {
      assert.equal(isFeatureMetadata(value), false, String(value));
    }
  });

  it("rejects class instances such as a Date", () => {
    assert.equal(isFeatureMetadata(new Date()), false);
  });
});

describe("serializeFeatureMetadata", () => {
  it("stores an object as JSON text", () => {
    assert.equal(serializeFeatureMetadata({ module: "sales" }), '{"module":"sales"}');
  });

  it("stores null as null, to clear the column", () => {
    assert.equal(serializeFeatureMetadata(null), null);
  });
});

describe("parseFeatureMetadata", () => {
  it("reads JSON text back into an object", () => {
    assert.deepEqual(parseFeatureMetadata('{"module":"sales","order":2}'), { module: "sales", order: 2 });
  });

  it("reads a missing value as null", () => {
    assert.equal(parseFeatureMetadata(null), null);
    assert.equal(parseFeatureMetadata(undefined), null);
    assert.equal(parseFeatureMetadata(""), null);
  });

  it("passes an object through, for adapters that hand back parsed JSON", () => {
    assert.deepEqual(parseFeatureMetadata({ module: "sales" }), { module: "sales" });
  });

  it("reads text that is not a JSON object as null", () => {
    for (const stored of ["not json", "[1,2]", '"text"', "42", "null"]) {
      assert.equal(parseFeatureMetadata(stored), null, stored);
    }
  });
});

describe("toFeature", () => {
  it("returns the row with its metadata parsed", () => {
    const row = { id: "f1", name: "crm", metadata: '{"module":"sales"}' };
    assert.deepEqual(toFeature(row), { id: "f1", name: "crm", metadata: { module: "sales" } });
  });

  it("gives a row without the column a null metadata", () => {
    assert.deepEqual(toFeature({ id: "f1" }), { id: "f1", metadata: null });
  });

  it("does not change the row it was given", () => {
    const row = { id: "f1", metadata: '{"module":"sales"}' };
    toFeature(row);
    assert.equal(row.metadata, '{"module":"sales"}');
  });
});
