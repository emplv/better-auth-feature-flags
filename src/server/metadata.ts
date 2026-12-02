import type { Feature, FeatureMetadata } from "../shared/types.js";

/**
 * A feature's `metadata` is declared as a string column and holds JSON text.
 *
 * better-auth's own `"json"` field type is not stored the same way by every
 * adapter: the Prisma adapter turns the value into a JSON string before Prisma
 * sees it, so a Prisma `Json` column would hold a string, not an object. Text
 * works on every adapter, and the plugin converts it both ways, the way
 * better-auth's organization plugin handles `organization.metadata`.
 *
 * The endpoints convert, not a field `transform` on the schema: a transform
 * runs inside the adapter factory, so a host that wraps the adapter (to log
 * writes as events, say) would see an object on the way in and text in the
 * column. Converting in the endpoints keeps everything below them on the text
 * the database holds.
 */

/** True for a plain JSON object: not null, not an array, not a class instance. */
export function isFeatureMetadata(value: unknown): value is FeatureMetadata {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/** The text to store: JSON for an object, `null` to clear the column. */
export function serializeFeatureMetadata(
  metadata: FeatureMetadata | null
): string | null {
  return metadata === null ? null : JSON.stringify(metadata);
}

/**
 * The stored value as an object. Text that is not a JSON object reads as `null`,
 * so one bad row cannot fail a whole feature list. An object passes through, for
 * an adapter that already hands back parsed JSON.
 */
export function parseFeatureMetadata(stored: unknown): FeatureMetadata | null {
  if (isFeatureMetadata(stored)) {
    return stored;
  }
  if (typeof stored !== "string" || stored === "") {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(stored);
    return isFeatureMetadata(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** A feature row as the API returns it: a copy with `metadata` parsed. */
export function toFeature(row: Record<string, unknown>): Feature {
  return { ...row, metadata: parseFeatureMetadata(row.metadata) } as Feature;
}
