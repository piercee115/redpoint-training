"use client";

import { useState, useEffect, useCallback } from "react";
import { RolePermissionsMatrix, DEFAULT_ROLE_PERMISSIONS, ALL_STATION_IDS } from "./permissions-types";

let cachedPermissions: RolePermissionsMatrix | null = null;
const listeners = new Set<(p: RolePermissionsMatrix) => void>();

export function useRolePermissions() {
  const [permissions, setPermissions] = useState<RolePermissionsMatrix>(
    cachedPermissions || DEFAULT_ROLE_PERMISSIONS
  );
  const [isLoading, setIsLoading] = useState(!cachedPermissions);

  const fetchPermissions = useCallback(async () => {
    try {
      const res = await fetch("/api/permissions");
      if (res.ok) {
        const data = await res.json();
        if (data.permissions) {
          cachedPermissions = data.permissions;
          setPermissions(data.permissions);
          listeners.forEach((l) => l(data.permissions));
        }
      }
    } catch (err) {
      console.error("Failed to load permissions:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const handleUpdate = (updated: RolePermissionsMatrix) => {
      setPermissions(updated);
    };
    listeners.add(handleUpdate);

    if (!cachedPermissions) {
      fetchPermissions();
    } else {
      setIsLoading(false);
    }

    return () => {
      listeners.delete(handleUpdate);
    };
  }, [fetchPermissions]);

  const canAccessStation = useCallback(
    (role: string | undefined, categoryId: string): boolean => {
      if (!role || role === "staff") {
        return permissions.staff.includes(categoryId);
      }
      if (role === "admin") {
        return true;
      }
      if (role === "manager") {
        return permissions.manager.includes(categoryId);
      }
      return permissions.staff.includes(categoryId);
    },
    [permissions]
  );

  const updateCachedPermissions = (updated: RolePermissionsMatrix) => {
    cachedPermissions = updated;
    setPermissions(updated);
    listeners.forEach((l) => l(updated));
  };

  return {
    permissions,
    isLoading,
    canAccessStation,
    refreshPermissions: fetchPermissions,
    updateCachedPermissions,
    allStationIds: ALL_STATION_IDS,
  };
}
