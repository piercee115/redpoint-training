export type UserRole = "admin" | "manager" | "staff";

export interface RolePermissionsMatrix {
  admin: string[];
  manager: string[];
  staff: string[];
}

export const ALL_STATION_IDS = [
  "front-desk",
  "customers",
  "contracts",
  "calendar",
  "products",
  "tickets",
  "hardware",
  "payments",
  "onboarding",
];

export const DEFAULT_ROLE_PERMISSIONS: RolePermissionsMatrix = {
  admin: [...ALL_STATION_IDS],
  manager: [...ALL_STATION_IDS],
  staff: ["front-desk", "customers", "contracts", "calendar", "tickets", "onboarding"],
};

/**
 * Validates whether an actor with `actorRole` is authorized to manage (edit, approve, deny, delete)
 * a target user with `targetRole`.
 *
 * Rules:
 * - Admin (Level 3): Can manage anyone.
 * - Manager (Level 2): Can manage Staff only. Cannot manage Admins or other Managers.
 * - Staff (Level 1): Cannot manage any users.
 */
export function canActorManageUser(
  actorRole: string | undefined,
  targetRole: string | undefined,
  targetUserId?: string,
  actorId?: string
): boolean {
  if (!actorRole) return false;
  if (actorRole === "admin") return true;

  if (actorRole === "manager") {
    // If target is self, allow non-destructive actions if needed
    if (targetUserId && actorId && targetUserId === actorId) {
      return true;
    }
    // Cannot manage admins or other managers
    if (targetRole === "admin" || targetRole === "manager") {
      return false;
    }
    return targetRole === "staff" || !targetRole;
  }

  return false;
}

/**
 * Validates whether an actor with `actorRole` can assign `desiredRole` to a user.
 *
 * Rules:
 * - Admin: Can assign admin, manager, or staff.
 * - Manager: Can ONLY assign staff. Cannot promote to manager or admin.
 * - Staff: Cannot assign any roles.
 */
export function canActorAssignRole(
  actorRole: string | undefined,
  desiredRole: string | undefined
): boolean {
  if (!actorRole || !desiredRole) return false;
  if (actorRole === "admin") return true;

  if (actorRole === "manager") {
    return desiredRole === "staff";
  }

  return false;
}
