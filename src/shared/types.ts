/**
 * Shared types for the features plugin
 */

/**
 * Free-form data kept on a feature, e.g. `{ module: "sales" }` to group features.
 *
 * Always a JSON object. It is stored as JSON text so the column works the same on
 * every database adapter better-auth supports; the plugin converts it both ways.
 */
export type FeatureMetadata = Record<string, unknown>;

export interface Feature {
  id: string;
  name: string;
  displayName: string;
  description: string | null;
  active: boolean;
  metadata: FeatureMetadata | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface FeatureFlag {
  id: string;
  userId?: string;
  organizationId?: string;
  featureId: string;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateFeatureInput {
  name: string;
  displayName: string;
  description?: string;
  active?: boolean;
  metadata?: FeatureMetadata | null;
}

export interface UpdateFeatureInput {
  displayName?: string;
  description?: string;
  active?: boolean;
  /** Replaces the whole object; `null` clears it. Leave out to keep it as it is. */
  metadata?: FeatureMetadata | null;
}

export type SetFeatureFlagInput =
  | {
      enabled: boolean;
      userId: string;
    }
  | {
      enabled: boolean;
      organizationId: string;
    };

export interface FeatureFlagWithDetails extends FeatureFlag {
  feature: Feature;
}
