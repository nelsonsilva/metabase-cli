import {
  type PermissionGroup,
  PermissionGroupCompact,
  PermissionsGraphRevision,
  type Sandbox,
  SandboxCompact,
  type SavedPermissionGroup,
  SavedPermissionGroupCompact,
} from "@metabase/client/domain/permission";

import type { ResourceView } from "../view";

export const permissionGroupView: ResourceView<PermissionGroup> = {
  compactPick: PermissionGroupCompact,
  tableColumns: [
    { key: "id", label: "ID" },
    { key: "name", label: "Name" },
    { key: "magic_group_type", label: "Built-in" },
    { key: "member_count", label: "Members" },
  ],
};

export const savedPermissionGroupView: ResourceView<SavedPermissionGroup> = {
  compactPick: SavedPermissionGroupCompact,
  tableColumns: [
    { key: "id", label: "ID" },
    { key: "name", label: "Name" },
    { key: "magic_group_type", label: "Built-in" },
  ],
};

export const permissionsGraphRevisionView: ResourceView<PermissionsGraphRevision> = {
  compactPick: PermissionsGraphRevision.pick({ revision: true }).strip(),
  tableColumns: [{ key: "revision", label: "Revision" }],
};

export const sandboxView: ResourceView<Sandbox> = {
  compactPick: SandboxCompact,
  tableColumns: [
    { key: "id", label: "ID" },
    { key: "group_id", label: "Group" },
    { key: "table_id", label: "Table" },
    { key: "card_id", label: "Card" },
  ],
};
