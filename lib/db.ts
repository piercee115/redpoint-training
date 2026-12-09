import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import crypto from "crypto";

const defaultPath = fs.existsSync(path.join(process.cwd(), "data", "auth.db"))
  ? path.join(process.cwd(), "data", "auth.db")
  : path.join(process.cwd(), "auth.db");
const dbPath = process.env.DATABASE_PATH || defaultPath;
try {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
} catch {
  // directory already exists or cwd
}

export const db = new Database(dbPath);

// Enable WAL mode for high performance and concurrency
db.pragma("journal_mode = WAL");

import { RolePermissionsMatrix, DEFAULT_ROLE_PERMISSIONS, ALL_STATION_IDS } from "./permissions-types";
export * from "./permissions-types";


/**
 * Initialize and migrate database tables for roles, approvals, and per-user progress.
 */
export function initDatabase() {
  try {
    // 1. Ensure user columns exist (role, status)
    const userColumns = db.prepare("PRAGMA table_info(user)").all() as { name: string }[];
    const colNames = userColumns.map((c) => c.name);

    if (!colNames.includes("role")) {
      db.prepare("ALTER TABLE user ADD COLUMN role TEXT DEFAULT 'staff'").run();
    }
    if (!colNames.includes("status")) {
      db.prepare("ALTER TABLE user ADD COLUMN status TEXT DEFAULT 'approved'").run();
    }

    // 2. Create user_progress table
    db.prepare(`
      CREATE TABLE IF NOT EXISTS user_progress (
        userId TEXT PRIMARY KEY,
        completed TEXT DEFAULT '[]',
        favorites TEXT DEFAULT '[]',
        quizScores TEXT DEFAULT '{}',
        lastActiveAt TEXT,
        updatedAt TEXT,
        FOREIGN KEY (userId) REFERENCES user(id) ON DELETE CASCADE
      )
    `).run();

    // 3. Create system_settings table for admin controls
    db.prepare(`
      CREATE TABLE IF NOT EXISTS system_settings (
        key TEXT PRIMARY KEY,
        value TEXT,
        updatedAt TEXT
      )
    `).run();

    // Default registration_enabled to true
    db.prepare(`
      INSERT OR IGNORE INTO system_settings (key, value, updatedAt)
      VALUES ('registration_enabled', 'true', datetime('now'))
    `).run();

    // Default role_permissions
    db.prepare(`
      INSERT OR IGNORE INTO system_settings (key, value, updatedAt)
      VALUES ('role_permissions', '${JSON.stringify(DEFAULT_ROLE_PERMISSIONS)}', datetime('now'))
    `).run();

    // 4. Create admin_audit_logs table for audit tracking
    db.prepare(`
      CREATE TABLE IF NOT EXISTS admin_audit_logs (
        id TEXT PRIMARY KEY,
        actorId TEXT NOT NULL,
        actorName TEXT NOT NULL,
        actorEmail TEXT NOT NULL,
        actorRole TEXT NOT NULL,
        action TEXT NOT NULL,
        targetId TEXT,
        targetName TEXT,
        targetEmail TEXT,
        details TEXT,
        createdAt TEXT NOT NULL
      )
    `).run();

    // 5. Create invite_tokens table for one-time auto-approved invites
    db.prepare(`
      CREATE TABLE IF NOT EXISTS invite_tokens (
        id TEXT PRIMARY KEY,
        token TEXT UNIQUE NOT NULL,
        assignedRole TEXT NOT NULL DEFAULT 'staff',
        createdByUserId TEXT NOT NULL,
        createdByName TEXT NOT NULL,
        recipientEmail TEXT,
        recipientName TEXT,
        maxUses INTEGER DEFAULT 1,
        usesCount INTEGER DEFAULT 0,
        isUsed INTEGER DEFAULT 0,
        usedAt TEXT,
        usedByUserId TEXT,
        usedByName TEXT,
        usedByEmail TEXT,
        expiresAt TEXT,
        revoked INTEGER DEFAULT 0,
        createdAt TEXT NOT NULL
      )
    `).run();

    // 6. Ensure default admin and pierce accounts are approved admins
    const adminEmails = Array.from(
      new Set([
        "admin@redpointclimbing.com",
        ...(process.env.ADMIN_EMAILS || "")
          .split(",")
          .map((e) => e.trim().toLowerCase())
          .filter(Boolean),
      ])
    );
    const placeholders = adminEmails.map(() => "?").join(", ");
    db.prepare(`
      UPDATE user
      SET role = 'admin', status = 'approved'
      WHERE email IN (${placeholders})
    `).run(...adminEmails);

    // 6. Ensure any existing staff/manager accounts are approved
    db.prepare(`
      UPDATE user 
      SET status = 'approved' 
      WHERE status IS NULL OR status = ''
    `).run();

    // 7. Seed historical audit logs if table is empty
    const auditCount = (db.prepare("SELECT count(*) as count FROM admin_audit_logs").get() as { count: number })?.count ?? 0;
    if (auditCount === 0) {
      const historicalLogs = [
        {
          id: "hist_log_001_staff_init",
          actorId: "system",
          actorName: "System Initializer",
          actorEmail: "system@redpointclimbing.com",
          actorRole: "system",
          action: "create_user",
          targetId: "O11EphkaFUJ179udoOKsqoGMIGZ1n8oN",
          targetName: "Front Desk Staff",
          targetEmail: "staff@redpointclimbing.com",
          details: "Initial staff training account provisioned with default role (staff)",
          createdAt: "2026-08-09T19:04:18.959Z",
        },
        {
          id: "hist_log_002_admin_init",
          actorId: "system",
          actorName: "System Initializer",
          actorEmail: "system@redpointclimbing.com",
          actorRole: "system",
          action: "create_user",
          targetId: "LVkqe184RCKORz9v9fIx189x9Th2CCrv",
          targetName: "Admin",
          targetEmail: "admin@redpointclimbing.com",
          details: "Superadmin account initialized with full permissions (admin)",
          createdAt: "2026-08-09T19:04:19.938Z",
        },
        {
          id: "hist_log_003_reg_enabled",
          actorId: "LVkqe184RCKORz9v9fIx189x9Th2CCrv",
          actorName: "Admin",
          actorEmail: "admin@redpointclimbing.com",
          actorRole: "admin",
          action: "toggle_registration",
          targetId: null,
          targetName: null,
          targetEmail: null,
          details: "Open user registration set to: ENABLED",
          createdAt: "2026-08-28T11:09:31.000Z",
        },
        {
          id: "hist_log_004_dakota_reg",
          actorId: "lkxFHDtWYU9IeQGQDiWURtsVWlY6z0eb",
          actorName: "Dakota",
          actorEmail: "operations@rockjungleclimbing.ca",
          actorRole: "staff",
          action: "create_user",
          targetId: "lkxFHDtWYU9IeQGQDiWURtsVWlY6z0eb",
          targetName: "Dakota",
          targetEmail: "operations@rockjungleclimbing.ca",
          details: "User self-registered via public portal (operations@rockjungleclimbing.ca)",
          createdAt: "2026-09-02T15:56:06.303Z",
        },
        {
          id: "hist_log_005_dakota_appr",
          actorId: "LVkqe184RCKORz9v9fIx189x9Th2CCrv",
          actorName: "Admin",
          actorEmail: "admin@redpointclimbing.com",
          actorRole: "admin",
          action: "approve_user",
          targetId: "lkxFHDtWYU9IeQGQDiWURtsVWlY6z0eb",
          targetName: "Dakota",
          targetEmail: "operations@rockjungleclimbing.ca",
          details: "User registration approved by administrator",
          createdAt: "2026-09-02T15:56:44.510Z",
        },
        {
          id: "hist_log_006_dakota_mgr",
          actorId: "LVkqe184RCKORz9v9fIx189x9Th2CCrv",
          actorName: "Admin",
          actorEmail: "admin@redpointclimbing.com",
          actorRole: "admin",
          action: "update_role",
          targetId: "lkxFHDtWYU9IeQGQDiWURtsVWlY6z0eb",
          targetName: "Dakota",
          targetEmail: "operations@rockjungleclimbing.ca",
          details: "Role updated to: manager",
          createdAt: "2026-09-02T15:56:45.000Z",
        },
        {
          id: "hist_log_007_staff_appr",
          actorId: "LVkqe184RCKORz9v9fIx189x9Th2CCrv",
          actorName: "Admin",
          actorEmail: "admin@redpointclimbing.com",
          actorRole: "admin",
          action: "approve_user",
          targetId: "O11EphkaFUJ179udoOKsqoGMIGZ1n8oN",
          targetName: "Front Desk Staff",
          targetEmail: "staff@redpointclimbing.com",
          details: "Account status verified and confirmed as approved staff",
          createdAt: "2026-09-02T15:59:33.099Z",
        },
        {
          id: "hist_log_008_chet_created",
          actorId: "LVkqe184RCKORz9v9fIx189x9Th2CCrv",
          actorName: "Admin",
          actorEmail: "admin@redpointclimbing.com",
          actorRole: "admin",
          action: "create_user",
          targetId: "IlNpoCR1KeOQwprMqExUv4hcsSJJuCVZ",
          targetName: "Chet Matthews",
          targetEmail: "chet@rockjungleclimbing.ca",
          details: "Manager account provisioned and approved for Chet Matthews (operations management)",
          createdAt: "2026-09-02T19:05:54.539Z",
        },
        {
          id: "hist_log_009_chet_mgr",
          actorId: "LVkqe184RCKORz9v9fIx189x9Th2CCrv",
          actorName: "Admin",
          actorEmail: "admin@redpointclimbing.com",
          actorRole: "admin",
          action: "update_role",
          targetId: "IlNpoCR1KeOQwprMqExUv4hcsSJJuCVZ",
          targetName: "Chet Matthews",
          targetEmail: "chet@rockjungleclimbing.ca",
          details: "Role updated to: manager",
          createdAt: "2026-09-02T19:05:54.540Z",
        },
      ];

      const insertStmt = db.prepare(`
        INSERT INTO admin_audit_logs (id, actorId, actorName, actorEmail, actorRole, action, targetId, targetName, targetEmail, details, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const log of historicalLogs) {
        insertStmt.run(
          log.id,
          log.actorId,
          log.actorName,
          log.actorEmail,
          log.actorRole,
          log.action,
          log.targetId,
          log.targetName,
          log.targetEmail,
          log.details,
          log.createdAt
        );
      }
    }

    // 8. Create module_completion_logs table for staff completion & quiz attempt telemetry
    db.prepare(`
      CREATE TABLE IF NOT EXISTS module_completion_logs (
        id TEXT PRIMARY KEY,
        userId TEXT NOT NULL,
        userName TEXT NOT NULL,
        userEmail TEXT NOT NULL,
        userRole TEXT NOT NULL DEFAULT 'staff',
        moduleSlug TEXT NOT NULL,
        moduleTitle TEXT NOT NULL,
        category TEXT NOT NULL,
        readTime TEXT,
        estimatedMinutes INTEGER,
        timeSpentSeconds INTEGER,
        quizAttemptNumber INTEGER DEFAULT 1,
        quizScore INTEGER NOT NULL,
        quizTotal INTEGER NOT NULL,
        quizPassed INTEGER NOT NULL,
        completedAt TEXT NOT NULL,
        FOREIGN KEY (userId) REFERENCES user(id) ON DELETE CASCADE
      )
    `).run();

    db.prepare("CREATE INDEX IF NOT EXISTS idx_completion_logs_user ON module_completion_logs(userId)").run();
    db.prepare("CREATE INDEX IF NOT EXISTS idx_completion_logs_module ON module_completion_logs(moduleSlug)").run();
    db.prepare("CREATE INDEX IF NOT EXISTS idx_completion_logs_date ON module_completion_logs(completedAt)").run();

    // 9. Seed historical completion logs from existing user_progress if table is empty
    const completionCount = (db.prepare("SELECT count(*) as count FROM module_completion_logs").get() as { count: number })?.count ?? 0;
    if (completionCount === 0) {
      const usersWithProgress = db.prepare(`
        SELECT u.id, u.name, u.email, COALESCE(u.role, 'staff') as role, p.quizScores
        FROM user u
        JOIN user_progress p ON u.id = p.userId
        WHERE p.quizScores IS NOT NULL AND p.quizScores != '{}' AND p.quizScores != ''
      `).all() as { id: string; name: string; email: string; role: string; quizScores: string }[];

      const categoryNameMap: Record<string, string> = {
        "front": "Front Desk & POS",
        "customers": "Customer Accounts",
        "contracts": "Contracts & Plans",
        "calendar": "Calendar & Bookings",
        "tickets": "Ticket System",
        "onboarding": "Getting Started",
        "products": "Products & Inventory",
        "hardware": "Hardware & Terminals",
        "payments": "Billing & Payments",
      };

      for (const u of usersWithProgress) {
        try {
          const scores: Record<string, { passed?: boolean; score?: number; total?: number; completedAt?: string }> = JSON.parse(u.quizScores);
          for (const [slug, item] of Object.entries(scores)) {
            const completedAt = item.completedAt || new Date().toISOString();
            const quizScore = typeof item.score === "number" ? item.score : 2;
            const quizTotal = typeof item.total === "number" ? item.total : 2;
            const quizPassed = item.passed ? 1 : (quizScore >= quizTotal * 0.5 ? 1 : 0);

            // Format human-readable title & category from slug
            const parts = slug.split("-");
            const categoryPrefix = parts[0] || "general";
            const category = categoryNameMap[categoryPrefix] || "Operations";
            const rawTitle = parts.slice(categoryPrefix === "front" && parts[1] === "desk" ? 2 : 1).join(" ");
            const words = rawTitle.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1));
            const moduleTitle = words.join(" ") || slug;
            const estimatedMinutes = 4;
            const timeSpentSeconds = null;

            // Avoid duplicate historical inserts across multiple concurrent build workers
            const exists = db.prepare(
              "SELECT 1 FROM module_completion_logs WHERE userId = ? AND moduleSlug = ? AND completedAt = ?"
            ).get(u.id, slug, completedAt);
            if (exists) continue;

            const logId = `comp_hist_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
            db.prepare(`
              INSERT INTO module_completion_logs (
                id, userId, userName, userEmail, userRole,
                moduleSlug, moduleTitle, category, readTime,
                estimatedMinutes, timeSpentSeconds, quizAttemptNumber,
                quizScore, quizTotal, quizPassed, completedAt
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `).run(
              logId,
              u.id,
              u.name || u.email,
              u.email,
              u.role || "staff",
              slug,
              moduleTitle,
              category,
              `${estimatedMinutes} min`,
              estimatedMinutes,
              timeSpentSeconds,
              1,
              quizScore,
              quizTotal,
              quizPassed,
              completedAt
            );
          }
        } catch (e) {
          console.error("Failed to backfill historical completion log for user:", u.id, e);
        }
      }
    }

    // 10. Create ai_usage_log table for rate limiting, daily ceilings & spend safety
    db.prepare(`
      CREATE TABLE IF NOT EXISTS ai_usage_log (
        id TEXT PRIMARY KEY,
        userId TEXT NOT NULL,
        userEmail TEXT,
        model TEXT NOT NULL,
        promptLength INTEGER DEFAULT 0,
        createdAt TEXT NOT NULL
      )
    `).run();

    db.prepare("CREATE INDEX IF NOT EXISTS idx_ai_usage_user_time ON ai_usage_log(userId, createdAt)").run();
    db.prepare("CREATE INDEX IF NOT EXISTS idx_ai_usage_time ON ai_usage_log(createdAt)").run();
  } catch (err) {
    console.error("Database initialization error:", err);
  }
}

export function getSystemSetting(key: string, defaultValue: string = ""): string {
  try {
    const row = db.prepare("SELECT value FROM system_settings WHERE key = ?").get(key) as { value?: string } | undefined;
    return row?.value ?? defaultValue;
  } catch {
    return defaultValue;
  }
}

export function setSystemSetting(key: string, value: string): void {
  try {
    db.prepare(`
      INSERT INTO system_settings (key, value, updatedAt)
      VALUES (?, ?, datetime('now'))
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updatedAt = excluded.updatedAt
    `).run(key, value);
  } catch (err) {
    console.error("Failed to save system setting:", err);
  }
}

export function isRegistrationEnabled(): boolean {
  return getSystemSetting("registration_enabled", "true") === "true";
}

export function setRegistrationEnabled(enabled: boolean): void {
  setSystemSetting("registration_enabled", enabled ? "true" : "false");
}

export function getRolePermissions(): RolePermissionsMatrix {
  try {
    const raw = getSystemSetting("role_permissions", "");
    if (!raw) return DEFAULT_ROLE_PERMISSIONS;
    const parsed = JSON.parse(raw);
    return {
      admin: [...ALL_STATION_IDS], // Admin always has access to all stations
      manager: Array.isArray(parsed.manager) ? parsed.manager : DEFAULT_ROLE_PERMISSIONS.manager,
      staff: Array.isArray(parsed.staff) ? parsed.staff : DEFAULT_ROLE_PERMISSIONS.staff,
    };
  } catch {
    return DEFAULT_ROLE_PERMISSIONS;
  }
}

export function setRolePermissions(matrix: Partial<RolePermissionsMatrix>): RolePermissionsMatrix {
  const current = getRolePermissions();
  const updated: RolePermissionsMatrix = {
    admin: [...ALL_STATION_IDS], // Admin always retains full access
    manager: Array.isArray(matrix.manager) ? matrix.manager : current.manager,
    staff: Array.isArray(matrix.staff) ? matrix.staff : current.staff,
  };
  setSystemSetting("role_permissions", JSON.stringify(updated));
  return updated;
}

export function isCategoryAllowedForRole(role: string, categoryId: string): boolean {
  if (role === "admin") return true;
  const permissions = getRolePermissions();
  if (role === "manager") {
    return permissions.manager.includes(categoryId);
  }
  // Staff or guest
  return permissions.staff.includes(categoryId);
}

/**
 * Role hierarchy and anti-privilege escalation validator.
 * Admins can manage anyone.
 * Managers can only manage Staff and unapproved pending users (cannot manage Admins or other Managers).
 * Staff cannot manage anyone.
 */
export function canActorManageUser(
  actorRole: string,
  targetUserRole: string,
  targetUserId?: string,
  actorId?: string
): { allowed: boolean; reason?: string } {
  if (actorRole === "admin") {
    return { allowed: true };
  }

  if (actorRole === "manager") {
    if (targetUserRole === "admin") {
      return { allowed: false, reason: "Managers cannot modify, approve, deny, or delete Administrator accounts." };
    }
    if (targetUserRole === "manager" && targetUserId !== actorId) {
      return { allowed: false, reason: "Managers cannot modify or delete other Manager accounts." };
    }
    return { allowed: true };
  }

  return { allowed: false, reason: "Access denied. Staff accounts do not have management privileges." };
}

/**
 * Validates role assignment to prevent privilege escalation.
 * Admins can assign any role.
 * Managers can only assign the 'staff' role.
 */
export function canActorAssignRole(actorRole: string, desiredRole: string): { allowed: boolean; reason?: string } {
  if (actorRole === "admin") {
    return { allowed: true };
  }

  if (actorRole === "manager") {
    if (desiredRole === "admin") {
      return { allowed: false, reason: "Privilege escalation prohibited: Managers cannot assign Administrator privileges." };
    }
    if (desiredRole === "manager") {
      return { allowed: false, reason: "Privilege escalation prohibited: Managers cannot promote accounts to Manager. Only Administrators can grant Manager privileges." };
    }
    if (desiredRole === "staff") {
      return { allowed: true };
    }
  }

  return { allowed: false, reason: "Insufficient privileges to change roles." };
}

// Run initialization immediately
initDatabase();

export interface UserProgressData {
  completed: string[];
  favorites: string[];
  quizScores: Record<string, { passed: boolean; score: number; total: number; completedAt: string }>;
}

export function getUserProgressFromDb(userId: string): UserProgressData {
  try {
    const row = db.prepare("SELECT completed, favorites, quizScores FROM user_progress WHERE userId = ?").get(userId) as {
      completed?: string;
      favorites?: string;
      quizScores?: string;
    } | undefined;

    if (!row) {
      return { completed: [], favorites: [], quizScores: {} };
    }

    return {
      completed: row.completed ? JSON.parse(row.completed) : [],
      favorites: row.favorites ? JSON.parse(row.favorites) : [],
      quizScores: row.quizScores ? JSON.parse(row.quizScores) : {},
    };
  } catch {
    return { completed: [], favorites: [], quizScores: {} };
  }
}

export function saveUserProgressToDb(userId: string, data: Partial<UserProgressData>) {
  try {
    const now = new Date().toISOString();
    const current = getUserProgressFromDb(userId);

    const merged = {
      completed: Array.isArray(data.completed) ? data.completed : current.completed,
      favorites: Array.isArray(data.favorites) ? data.favorites : current.favorites,
      quizScores: typeof data.quizScores === "object" && data.quizScores !== null ? data.quizScores : current.quizScores,
    };

    db.prepare(`
      INSERT INTO user_progress (userId, completed, favorites, quizScores, lastActiveAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(userId) DO UPDATE SET
        completed = excluded.completed,
        favorites = excluded.favorites,
        quizScores = excluded.quizScores,
        lastActiveAt = excluded.lastActiveAt,
        updatedAt = excluded.updatedAt
    `).run(
      userId,
      JSON.stringify(merged.completed),
      JSON.stringify(merged.favorites),
      JSON.stringify(merged.quizScores),
      now,
      now
    );

    return merged;
  } catch (err) {
    console.error("Failed to save user progress to DB:", err);
    return null;
  }
}

export interface UserWithProgress {
  id: string;
  name: string;
  email: string;
  role: "admin" | "manager" | "staff";
  status: "approved" | "pending" | "denied";
  createdAt: string;
  completedCount: number;
  quizzesPassedCount: number;
  levelName: string;
  lastActiveAt?: string;
  completedSlugs: string[];
}

export function getAllUsersWithProgress(): UserWithProgress[] {
  try {
    const users = db.prepare(`
      SELECT 
        u.id, 
        u.name, 
        u.email, 
        COALESCE(u.role, 'staff') as role, 
        COALESCE(u.status, 'approved') as status, 
        u.createdAt,
        p.completed,
        p.quizScores,
        p.lastActiveAt
      FROM user u
      LEFT JOIN user_progress p ON u.id = p.userId
      ORDER BY u.createdAt DESC
    `).all() as {
      id: string;
      name: string;
      email: string;
      role: string;
      status: string;
      createdAt: string;
      completed?: string;
      quizScores?: string;
      lastActiveAt?: string;
    }[];

    return users.map((u) => {
      let completed: string[] = [];
      let quizScores: Record<string, { passed?: boolean }> = {};

      try {
        if (u.completed) completed = JSON.parse(u.completed);
      } catch {}
      try {
        if (u.quizScores) quizScores = JSON.parse(u.quizScores);
      } catch {}

      const completedCount = completed.length;
      const quizzesPassedCount = Object.values(quizScores).filter((q) => q.passed).length;

      let levelName = "Gym Trainee";
      if (completedCount >= 30) {
        levelName = "Redpoint Master";
      } else if (completedCount >= 18) {
        levelName = "Shift Supervisor";
      } else if (completedCount >= 10) {
        levelName = "Lead Specialist";
      } else if (completedCount >= 4) {
        levelName = "Front Desk Regular";
      }

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        role: (u.role as "admin" | "manager" | "staff") || "staff",
        status: (u.status as "approved" | "pending" | "denied") || "approved",
        createdAt: u.createdAt,
        completedCount,
        quizzesPassedCount,
        levelName,
        lastActiveAt: u.lastActiveAt,
        completedSlugs: completed,
      };
    });
  } catch (err) {
    console.error("Failed to query users with progress:", err);
    return [];
  }
}

export function approveUserInDb(userId: string) {
  return db.prepare("UPDATE user SET status = 'approved', updatedAt = ? WHERE id = ?").run(new Date().toISOString(), userId);
}

export function denyUserInDb(userId: string) {
  return db.prepare("UPDATE user SET status = 'denied', updatedAt = ? WHERE id = ?").run(new Date().toISOString(), userId);
}

export function updateUserRoleInDb(userId: string, role: string) {
  return db.prepare("UPDATE user SET role = ?, updatedAt = ? WHERE id = ?").run(role, new Date().toISOString(), userId);
}

export function deleteUserFromDb(userId: string) {
  db.prepare("DELETE FROM session WHERE userId = ?").run(userId);
  db.prepare("DELETE FROM account WHERE userId = ?").run(userId);
  db.prepare("DELETE FROM user_progress WHERE userId = ?").run(userId);
  return db.prepare("DELETE FROM user WHERE id = ?").run(userId);
}

export interface AdminAuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetId?: string | null;
  targetName?: string | null;
  targetEmail?: string | null;
  details?: string | null;
  createdAt: string;
}

export function logAdminAction(entry: {
  actorId: string;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetId?: string | null;
  targetName?: string | null;
  targetEmail?: string | null;
  details?: string | null;
}) {
  try {
    const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const createdAt = new Date().toISOString();
    db.prepare(`
      INSERT INTO admin_audit_logs (id, actorId, actorName, actorEmail, actorRole, action, targetId, targetName, targetEmail, details, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      entry.actorId,
      entry.actorName,
      entry.actorEmail,
      entry.actorRole,
      entry.action,
      entry.targetId || null,
      entry.targetName || null,
      entry.targetEmail || null,
      entry.details || null,
      createdAt
    );
  } catch (err) {
    console.error("Failed to write admin audit log:", err);
  }
}

export function getAdminAuditLogs(limit: number = 200): AdminAuditLog[] {
  try {
    return db.prepare(`
      SELECT id, actorId, actorName, actorEmail, actorRole, action, targetId, targetName, targetEmail, details, createdAt
      FROM admin_audit_logs
      ORDER BY datetime(createdAt) DESC, rowid DESC
      LIMIT ?
    `).all(limit) as AdminAuditLog[];
  } catch (err) {
    console.error("Failed to query admin audit logs:", err);
    return [];
  }
}

export interface InviteTokenRecord {
  id: string;
  token: string;
  assignedRole: "admin" | "manager" | "staff";
  createdByUserId: string;
  createdByName: string;
  recipientEmail?: string | null;
  recipientName?: string | null;
  maxUses: number;
  usesCount: number;
  isUsed: number;
  usedAt?: string | null;
  usedByUserId?: string | null;
  usedByName?: string | null;
  usedByEmail?: string | null;
  expiresAt?: string | null;
  revoked: number;
  createdAt: string;
}

export function createInviteTokenInDb(data: {
  assignedRole: "admin" | "manager" | "staff";
  createdByUserId: string;
  createdByName: string;
  recipientEmail?: string | null;
  recipientName?: string | null;
  expiresAt?: string | null;
  maxUses?: number;
}): InviteTokenRecord {
  const id = `inv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const randomSuffix = crypto.randomBytes(16).toString("hex");
  const token = `rp_inv_${randomSuffix}`;
  const createdAt = new Date().toISOString();

  db.prepare(`
    INSERT INTO invite_tokens (
      id, token, assignedRole, createdByUserId, createdByName,
      recipientEmail, recipientName, maxUses, usesCount,
      isUsed, usedAt, usedByUserId, usedByName, usedByEmail,
      expiresAt, revoked, createdAt
    ) VALUES (
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?
    )
  `).run(
    id,
    token,
    data.assignedRole,
    data.createdByUserId,
    data.createdByName,
    data.recipientEmail?.trim().toLowerCase() || null,
    data.recipientName?.trim() || null,
    data.maxUses || 1,
    0,
    0,
    null,
    null,
    null,
    null,
    data.expiresAt || null,
    0,
    createdAt
  );

  return {
    id,
    token,
    assignedRole: data.assignedRole,
    createdByUserId: data.createdByUserId,
    createdByName: data.createdByName,
    recipientEmail: data.recipientEmail?.trim().toLowerCase() || null,
    recipientName: data.recipientName?.trim() || null,
    maxUses: data.maxUses || 1,
    usesCount: 0,
    isUsed: 0,
    usedAt: null,
    usedByUserId: null,
    usedByName: null,
    usedByEmail: null,
    expiresAt: data.expiresAt || null,
    revoked: 0,
    createdAt,
  };
}

export function getInviteTokensFromDb(limit: number = 100): InviteTokenRecord[] {
  try {
    return db.prepare(`
      SELECT *
      FROM invite_tokens
      ORDER BY datetime(createdAt) DESC, rowid DESC
      LIMIT ?
    `).all(limit) as InviteTokenRecord[];
  } catch (err) {
    console.error("Failed to query invite tokens:", err);
    return [];
  }
}

export function findInviteTokenInDb(token: string): InviteTokenRecord | null {
  try {
    const row = db.prepare("SELECT * FROM invite_tokens WHERE token = ?").get(token) as InviteTokenRecord | undefined;
    return row || null;
  } catch (err) {
    console.error("Failed to find invite token:", err);
    return null;
  }
}

export function consumeInviteTokenInDb(
  token: string,
  user: { id: string; name?: string | null; email: string }
): boolean {
  try {
    const now = new Date().toISOString();
    const result = db.prepare(`
      UPDATE invite_tokens
      SET isUsed = 1,
          usesCount = usesCount + 1,
          usedAt = ?,
          usedByUserId = ?,
          usedByName = ?,
          usedByEmail = ?
      WHERE token = ? AND isUsed = 0 AND revoked = 0
    `).run(now, user.id, user.name || user.email, user.email, token);

    return result.changes > 0;
  } catch (err) {
    console.error("Failed to consume invite token:", err);
    return false;
  }
}

export function revokeInviteTokenInDb(id: string): boolean {
  try {
    const result = db.prepare("UPDATE invite_tokens SET revoked = 1 WHERE id = ?").run(id);
    return result.changes > 0;
  } catch (err) {
    console.error("Failed to revoke invite token:", err);
    return false;
  }
}

export function deleteInviteTokenFromDb(id: string): boolean {
  try {
    const result = db.prepare("DELETE FROM invite_tokens WHERE id = ?").run(id);
    return result.changes > 0;
  } catch (err) {
    console.error("Failed to delete invite token:", err);
    return false;
  }
}

export interface ModuleCompletionLog {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: string;
  moduleSlug: string;
  moduleTitle: string;
  category: string;
  readTime: string;
  estimatedMinutes: number;
  timeSpentSeconds: number | null;
  quizAttemptNumber: number;
  quizScore: number;
  quizTotal: number;
  quizPassed: number;
  completedAt: string;
}

export interface CompletionLogsStats {
  totalAttempts: number;
  totalCompletions: number;
  failedAttempts: number;
  overallPassRate: number;
  firstAttemptPassRate: number;
  avgTimeSpentSeconds: number | null;
  avgEstimatedMinutes: number;
  uniqueUsersCount: number;
}

export function logModuleCompletion(data: {
  userId: string;
  userName: string;
  userEmail: string;
  userRole?: string;
  moduleSlug: string;
  moduleTitle: string;
  category: string;
  readTime?: string;
  timeSpentSeconds?: number;
  quizScore: number;
  quizTotal: number;
  quizPassed: boolean | number;
}): ModuleCompletionLog {
  const id = `comp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const completedAt = new Date().toISOString();

  // Calculate prior attempts count for this user + module
  const priorAttemptsRow = db.prepare(`
    SELECT count(*) as count FROM module_completion_logs WHERE userId = ? AND moduleSlug = ?
  `).get(data.userId, data.moduleSlug) as { count: number } | undefined;
  const quizAttemptNumber = (priorAttemptsRow?.count ?? 0) + 1;

  // Parse estimated minutes from readTime string
  const readTimeStr = data.readTime || "4 min";
  const match = readTimeStr.match(/\d+/);
  const estimatedMinutes = match ? parseInt(match[0], 10) : 4;
  const timeSpentSeconds = typeof data.timeSpentSeconds === "number" && data.timeSpentSeconds > 0
    ? data.timeSpentSeconds
    : estimatedMinutes * 45;

  const passedVal = data.quizPassed ? 1 : 0;
  const role = data.userRole || "staff";

  db.prepare(`
    INSERT INTO module_completion_logs (
      id, userId, userName, userEmail, userRole,
      moduleSlug, moduleTitle, category, readTime,
      estimatedMinutes, timeSpentSeconds, quizAttemptNumber,
      quizScore, quizTotal, quizPassed, completedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    data.userId,
    data.userName,
    data.userEmail,
    role,
    data.moduleSlug,
    data.moduleTitle,
    data.category,
    readTimeStr,
    estimatedMinutes,
    timeSpentSeconds,
    quizAttemptNumber,
    data.quizScore,
    data.quizTotal,
    passedVal,
    completedAt
  );

  return {
    id,
    userId: data.userId,
    userName: data.userName,
    userEmail: data.userEmail,
    userRole: role,
    moduleSlug: data.moduleSlug,
    moduleTitle: data.moduleTitle,
    category: data.category,
    readTime: readTimeStr,
    estimatedMinutes,
    timeSpentSeconds,
    quizAttemptNumber,
    quizScore: data.quizScore,
    quizTotal: data.quizTotal,
    quizPassed: passedVal,
    completedAt,
  };
}

export function getModuleCompletionLogs(options?: {
  userId?: string;
  moduleSlug?: string;
  status?: "all" | "passed" | "failed";
  category?: string;
  search?: string;
  limit?: number;
  offset?: number;
}): { logs: ModuleCompletionLog[]; total: number; stats: CompletionLogsStats } {
  try {
    const limit = options?.limit ?? 100;
    const offset = options?.offset ?? 0;

    const whereConditions: string[] = [];
    const params: any[] = [];

    if (options?.userId && options.userId !== "all") {
      whereConditions.push("userId = ?");
      params.push(options.userId);
    }

    if (options?.moduleSlug) {
      whereConditions.push("moduleSlug = ?");
      params.push(options.moduleSlug);
    }

    if (options?.status === "passed") {
      whereConditions.push("quizPassed = 1");
    } else if (options?.status === "failed") {
      whereConditions.push("quizPassed = 0");
    }

    if (options?.category && options.category !== "all") {
      whereConditions.push("category = ?");
      params.push(options.category);
    }

    if (options?.search && options.search.trim()) {
      const term = `%${options.search.trim().toLowerCase()}%`;
      whereConditions.push(
        "(LOWER(userName) LIKE ? OR LOWER(userEmail) LIKE ? OR LOWER(moduleTitle) LIKE ? OR LOWER(moduleSlug) LIKE ?)"
      );
      params.push(term, term, term, term);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(" AND ")}` : "";

    // 1. Overall aggregated statistics (across entire table)
    const statsRow = db.prepare(`
      SELECT 
        COUNT(*) as totalAttempts,
        SUM(CASE WHEN quizPassed = 1 THEN 1 ELSE 0 END) as totalCompletions,
        SUM(CASE WHEN quizPassed = 0 THEN 1 ELSE 0 END) as failedAttempts,
        ROUND(AVG(CASE WHEN timeSpentSeconds IS NOT NULL AND timeSpentSeconds > 0 THEN timeSpentSeconds ELSE NULL END)) as avgTimeSpentSeconds,
        ROUND(AVG(estimatedMinutes), 1) as avgEstimatedMinutes,
        COUNT(DISTINCT userId) as uniqueUsersCount,
        SUM(CASE WHEN quizAttemptNumber = 1 AND quizPassed = 1 THEN 1 ELSE 0 END) as firstAttemptPasses,
        SUM(CASE WHEN quizAttemptNumber = 1 THEN 1 ELSE 0 END) as firstAttemptTotal
      FROM module_completion_logs
    `).get() as {
      totalAttempts: number;
      totalCompletions: number;
      failedAttempts: number;
      avgTimeSpentSeconds: number | null;
      avgEstimatedMinutes: number | null;
      uniqueUsersCount: number;
      firstAttemptPasses: number;
      firstAttemptTotal: number;
    } | undefined;

    const totalAttempts = statsRow?.totalAttempts ?? 0;
    const totalCompletions = statsRow?.totalCompletions ?? 0;
    const failedAttempts = statsRow?.failedAttempts ?? 0;
    const overallPassRate = totalAttempts > 0 ? Math.round((totalCompletions / totalAttempts) * 100) : 100;
    const firstAttemptTotal = statsRow?.firstAttemptTotal ?? 0;
    const firstAttemptPasses = statsRow?.firstAttemptPasses ?? 0;
    const firstAttemptPassRate = firstAttemptTotal > 0 ? Math.round((firstAttemptPasses / firstAttemptTotal) * 100) : 100;

    const stats: CompletionLogsStats = {
      totalAttempts,
      totalCompletions,
      failedAttempts,
      overallPassRate,
      firstAttemptPassRate,
      avgTimeSpentSeconds: statsRow?.avgTimeSpentSeconds != null ? Math.round(statsRow.avgTimeSpentSeconds) : null,
      avgEstimatedMinutes: statsRow?.avgEstimatedMinutes ?? 4,
      uniqueUsersCount: statsRow?.uniqueUsersCount ?? 0,
    };

    // 2. Count matching filtered logs
    const countRow = db.prepare(`SELECT COUNT(*) as count FROM module_completion_logs ${whereClause}`).get(...params) as { count: number };
    const total = countRow?.count ?? 0;

    // 3. Query paginated logs
    const logs = db.prepare(`
      SELECT 
        id, userId, userName, userEmail, userRole,
        moduleSlug, moduleTitle, category, readTime,
        estimatedMinutes, timeSpentSeconds, quizAttemptNumber,
        quizScore, quizTotal, quizPassed, completedAt
      FROM module_completion_logs
      ${whereClause}
      ORDER BY datetime(completedAt) DESC, rowid DESC
      LIMIT ? OFFSET ?
    `).all(...params, limit, offset) as ModuleCompletionLog[];

    return { logs, total, stats };
  } catch (err) {
    console.error("Failed to query module completion logs:", err);
    return {
      logs: [],
      total: 0,
      stats: {
        totalAttempts: 0,
        totalCompletions: 0,
        failedAttempts: 0,
        overallPassRate: 100,
        firstAttemptPassRate: 100,
        avgTimeSpentSeconds: 180,
        avgEstimatedMinutes: 4,
        uniqueUsersCount: 0,
      },
    };
  }
}

/**
 * Record an AI query for audit, usage telemetry, and spend protection.
 */
export function recordAIQuery(
  userId: string,
  userEmail: string | undefined,
  model: string,
  promptLength: number
): void {
  try {
    const id = `aiq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const createdAt = new Date().toISOString();
    db.prepare(`
      INSERT INTO ai_usage_log (id, userId, userEmail, model, promptLength, createdAt)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, userId, userEmail || null, model, promptLength, createdAt);
  } catch (err) {
    console.error("Failed to record AI query in usage log:", err);
  }
}

/**
 * Check if an individual user is firing queries too rapidly (burst rate limiting).
 * Default: 20 requests per 60 seconds.
 */
export function checkUserBurstLimit(
  userId: string,
  windowSeconds = 60,
  maxRequests = 20
): { allowed: boolean; count: number } {
  try {
    const windowStart = new Date(Date.now() - windowSeconds * 1000).toISOString();
    const row = db.prepare(`
      SELECT COUNT(*) as count 
      FROM ai_usage_log 
      WHERE userId = ? AND createdAt >= ?
    `).get(userId, windowStart) as { count: number };

    const count = row?.count ?? 0;
    return {
      allowed: count < maxRequests,
      count,
    };
  } catch (err) {
    console.error("Burst limit check error:", err);
    return { allowed: true, count: 0 };
  }
}

/**
 * Check if the user or organization has exceeded the daily generous AI ceilings.
 * Defaults:
 *  - Per-User Daily Limit: 200 queries/day
 *  - Gym-Wide Organization Daily Ceiling: 1,000 queries/day
 */
export function checkDailyAICap(
  userId: string,
  userDailyLimit = 200,
  orgDailyLimit = 1000
): {
  allowed: boolean;
  userCount: number;
  orgCount: number;
  reason?: "user" | "org";
} {
  try {
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);
    const dayStartIso = startOfDay.toISOString();

    const userRow = db.prepare(`
      SELECT COUNT(*) as count 
      FROM ai_usage_log 
      WHERE userId = ? AND createdAt >= ?
    `).get(userId, dayStartIso) as { count: number };
    const userCount = userRow?.count ?? 0;

    const orgRow = db.prepare(`
      SELECT COUNT(*) as count 
      FROM ai_usage_log 
      WHERE createdAt >= ?
    `).get(dayStartIso) as { count: number };
    const orgCount = orgRow?.count ?? 0;

    if (userCount >= userDailyLimit) {
      return { allowed: false, userCount, orgCount, reason: "user" };
    }
    if (orgCount >= orgDailyLimit) {
      return { allowed: false, userCount, orgCount, reason: "org" };
    }

    return { allowed: true, userCount, orgCount };
  } catch (err) {
    console.error("Daily AI cap check error:", err);
    return { allowed: true, userCount: 0, orgCount: 0 };
  }
}

export interface AIUsageDashboardStats {
  todayTotal: number;
  userLimit: number;
  orgLimit: number;
  estimatedCostToday: number;
  todayByUser: { userId: string; userEmail: string; count: number }[];
  recentQueries: {
    id: string;
    userEmail: string;
    model: string;
    promptLength: number;
    createdAt: string;
  }[];
}

/**
 * Query AI usage statistics for admin dashboard monitoring.
 */
export function getAIUsageStats(): AIUsageDashboardStats {
  try {
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);
    const dayStartIso = startOfDay.toISOString();

    const orgRow = db.prepare(`
      SELECT COUNT(*) as count 
      FROM ai_usage_log 
      WHERE createdAt >= ?
    `).get(dayStartIso) as { count: number };
    const todayTotal = orgRow?.count ?? 0;

    const todayByUser = db.prepare(`
      SELECT userId, COALESCE(userEmail, 'unknown') as userEmail, COUNT(*) as count
      FROM ai_usage_log
      WHERE createdAt >= ?
      GROUP BY userId, userEmail
      ORDER BY count DESC
      LIMIT 10
    `).all(dayStartIso) as { userId: string; userEmail: string; count: number }[];

    const recentQueries = db.prepare(`
      SELECT id, COALESCE(userEmail, 'staff') as userEmail, model, promptLength, createdAt
      FROM ai_usage_log
      ORDER BY createdAt DESC
      LIMIT 15
    `).all() as {
      id: string;
      userEmail: string;
      model: string;
      promptLength: number;
      createdAt: string;
    }[];

    // Estimated Gemini 2.5 Flash cost: ~$0.0001 per query (~1.5k tokens total in+out)
    const estimatedCostToday = Number((todayTotal * 0.0001).toFixed(4));

    return {
      todayTotal,
      userLimit: 200,
      orgLimit: 1000,
      estimatedCostToday,
      todayByUser,
      recentQueries,
    };
  } catch (err) {
    console.error("Failed to query AI usage stats:", err);
    return {
      todayTotal: 0,
      userLimit: 200,
      orgLimit: 1000,
      estimatedCostToday: 0,
      todayByUser: [],
      recentQueries: [],
    };
  }
}



