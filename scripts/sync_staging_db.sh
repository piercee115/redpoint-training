#!/usr/bin/env bash
set -e

# ==============================================================================
# Script: sync_staging_db.sh
# Purpose: Safely snapshot production SQLite database into staging database
# ==============================================================================

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROD_DB="${PROJECT_DIR}/data/auth.db"
STAGING_DB="${PROJECT_DIR}/data/staging-auth.db"

echo "=== Staging Database Sync ==="
echo "Source (Production): ${PROD_DB}"
echo "Target (Staging):    ${STAGING_DB}"

if [ ! -f "${PROD_DB}" ]; then
  echo "Error: Production database does not exist at ${PROD_DB}!"
  exit 1
fi

mkdir -p "${PROJECT_DIR}/data"

# Perform online non-blocking SQLite backup
if command -v sqlite3 >/dev/null 2>&1; then
  echo "Performing safe online SQLite backup..."
  sqlite3 "${PROD_DB}" ".backup '${STAGING_DB}'"
else
  echo "sqlite3 CLI not found, falling back to file copy..."
  cp "${PROD_DB}" "${STAGING_DB}"
fi

# Clean up any stale staging WAL/SHM files
rm -f "${STAGING_DB}-wal" "${STAGING_DB}-shm"

chmod 664 "${STAGING_DB}"
echo "Successfully synchronized staging database! (${STAGING_DB})"
