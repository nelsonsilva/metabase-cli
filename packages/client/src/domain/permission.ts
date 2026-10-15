import { z } from "zod";

import { NonBlankText } from "./text";

export const ViewDataPermission = z.enum([
  "unrestricted",
  "legacy-no-self-service",
  "blocked",
  "sandboxed",
  "impersonated",
]);
export type ViewDataPermission = z.infer<typeof ViewDataPermission>;

export const CreateQueriesPermission = z.enum(["query-builder-and-native", "query-builder", "no"]);
export type CreateQueriesPermission = z.infer<typeof CreateQueriesPermission>;

export const DownloadPermission = z.enum(["full", "limited"]);
export type DownloadPermission = z.infer<typeof DownloadPermission>;

export const DataModelPermission = z.literal("all");
export type DataModelPermission = z.infer<typeof DataModelPermission>;

export const YesNoPermission = z.enum(["yes", "no"]);
export type YesNoPermission = z.infer<typeof YesNoPermission>;

// One value for the whole database, or one per schema (the empty string names the schema-less
// case), or one per table id under a schema; a schema whose tables all agree is collapsed to the
// value.
function granular<T extends z.ZodType>(value: T) {
  const perTable = z.record(z.string(), value);
  const perSchema = z.record(z.string(), z.union([value, perTable]));
  return z.union([value, perSchema]);
}

// Metabase leaves a permission out at its least permissive value (`blocked`, `no`, no download,
// no data-model access) at every level, so an absent key is that value, never an unknown.
export const DatabasePermissions = z
  .object({
    "view-data": granular(ViewDataPermission).optional(),
    "create-queries": granular(CreateQueriesPermission).optional(),
    download: z
      .object({ schemas: granular(DownloadPermission) })
      .loose()
      .optional(),
    "data-model": z
      .object({ schemas: granular(DataModelPermission) })
      .loose()
      .optional(),
    details: YesNoPermission.optional(),
    transforms: YesNoPermission.optional(),
  })
  .loose();
export type DatabasePermissions = z.infer<typeof DatabasePermissions>;

// `groups` is keyed by group id then database id, both as JSON keys; `revision` is the latest
// permissions revision, `0` before the first change on a fresh server.
export const PermissionsGraph = z
  .object({
    revision: z.number().int().nonnegative(),
    groups: z.record(z.string(), z.record(z.string(), DatabasePermissions)),
  })
  .loose();
export type PermissionsGraph = z.infer<typeof PermissionsGraph>;

export const PermissionGroup = z
  .object({
    id: z.number().int(),
    name: z.string(),
    // A string rather than an enum: the set of built-in groups grew across releases (tenant groups,
    // data analysts). `admin` marks the Administrators group whatever it is named.
    magic_group_type: z.string().nullable(),
    member_count: z.number().int().nonnegative(),
  })
  .loose();
export type PermissionGroup = z.infer<typeof PermissionGroup>;

export const PermissionGroupCompact = PermissionGroup.pick({
  id: true,
  name: true,
  magic_group_type: true,
  member_count: true,
}).strip();
export type PermissionGroupCompact = z.infer<typeof PermissionGroupCompact>;

// What creating or renaming a group answers: the group without `member_count`, which only the
// listing counts.
export const SavedPermissionGroup = PermissionGroup.omit({ member_count: true });
export type SavedPermissionGroup = z.infer<typeof SavedPermissionGroup>;

export const SavedPermissionGroupCompact = SavedPermissionGroup.pick({
  id: true,
  name: true,
  magic_group_type: true,
}).strip();
export type SavedPermissionGroupCompact = z.infer<typeof SavedPermissionGroupCompact>;

// The server also takes `is_tenant_group` on create, but a tenant group needs the Tenants feature,
// which no rule here gates, so the body is the name alone and any other key is refused.
export const PermissionGroupCreateInput = z.object({ name: NonBlankText }).strict();
export type PermissionGroupCreateInput = z.infer<typeof PermissionGroupCreateInput>;

export const PermissionGroupUpdateInput = PermissionGroupCreateInput;
export type PermissionGroupUpdateInput = PermissionGroupCreateInput;

// A row and column security policy (a "sandbox", GTAP on the server): the group and table it
// restricts, the card whose results replace the table for that group (`null` filters the table
// itself), and how user attributes map onto the card's variables or the table's columns.
export const Sandbox = z
  .object({
    id: z.number().int(),
    group_id: z.number().int(),
    table_id: z.number().int(),
    card_id: z.number().int().nullable(),
    attribute_remappings: z.record(z.string(), z.unknown()).nullable(),
  })
  .loose();
export type Sandbox = z.infer<typeof Sandbox>;

export const SandboxCompact = Sandbox.pick({
  id: true,
  group_id: true,
  table_id: true,
  card_id: true,
  attribute_remappings: true,
}).strip();
export type SandboxCompact = z.infer<typeof SandboxCompact>;

// A row and column security policy as a graph update creates or changes it: with an `id` it updates
// that policy, without one it creates a policy for the group and table.
export const SandboxInput = z
  .object({
    id: z.number().int().optional(),
    group_id: z.number().int(),
    table_id: z.number().int(),
    card_id: z.number().int().nullable(),
    attribute_remappings: z.record(z.string(), z.unknown()),
  })
  .strict();
export type SandboxInput = z.infer<typeof SandboxInput>;

// Only the groups and databases named in `groups` change; `revision` must be the latest the server
// holds, or it rejects the update. The server reads `revision` as optional and also takes `force`,
// which skips that check, and `impersonations`; both are left out, so an update never overwrites a
// change made since the graph was read, and any other key is refused.
export const PermissionsGraphUpdateInput = z
  .object({
    revision: z.number().int().nonnegative(),
    groups: z.record(z.string(), z.record(z.string(), DatabasePermissions)),
    sandboxes: z.array(SandboxInput).optional(),
  })
  .strict();
export type PermissionsGraphUpdateInput = z.infer<typeof PermissionsGraphUpdateInput>;

// The answer to an update that skips returning the graph: the revision the update created.
export const PermissionsGraphRevision = z
  .object({ revision: z.number().int().nonnegative() })
  .loose();
export type PermissionsGraphRevision = z.infer<typeof PermissionsGraphRevision>;
