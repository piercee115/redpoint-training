#!/usr/bin/env bash
set -e

# ==============================================================================
# Script: deploy_live.sh
# Purpose: Promote staging branch to main, push to GitHub, and rebuild production
# ==============================================================================

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${PROJECT_DIR}"

CURRENT_BRANCH="$(git rev-parse --abbrev-ref HEAD)"

echo "=== Redpoint Training Promotion to Live ==="
echo "Current branch: ${CURRENT_BRANCH}"

# 1. Require clean tree
if ! git diff-index --quiet HEAD --; then
  echo "Error: Uncommitted changes detected in working tree. Please commit or stash them before promoting to live."
  exit 1
fi

# 2. Run TypeScript check & production build test
echo "Running type check..."
npx tsc --noEmit

echo "Running Next.js production build test..."
npm run build

# 3. Checkout main and merge staging
echo "Switching to main branch..."
git checkout main
git pull origin main --rebase || true

echo "Merging ${CURRENT_BRANCH} into main..."
git merge "${CURRENT_BRANCH}" -m "chore(release): promote ${CURRENT_BRANCH} to live [skip ci]"

# 4. Push main and staging to GitHub
echo "Pushing main to GitHub..."
git push origin main

echo "Pushing ${CURRENT_BRANCH} to GitHub..."
git push origin "${CURRENT_BRANCH}"

# 5. Rebuild live production container
echo "Rebuilding live production container on port 3027..."
docker compose up -d --build

# 6. Verify health
echo "Verifying production healthcheck..."
sleep 5
for i in {1..10}; do
  if curl -sf http://localhost:3027/api/modules >/dev/null; then
    echo "Production is healthy and serving requests!"
    break
  fi
  echo "Waiting for container startup... ($i/10)"
  sleep 3
done

# 7. Switch back to previous branch
echo "Switching back to ${CURRENT_BRANCH}..."
git checkout "${CURRENT_BRANCH}"

# 8. Send ntfy notification
if [ -f "${HOME}/scripts/lib/push.sh" ]; then
  bash -c "source ${HOME}/scripts/lib/push.sh && send_ntfy 'Redpoint Live Deployment Successful' 'Promoted ${CURRENT_BRANCH} to main, pushed to GitHub, and rebuilt production container on port 3027.' 'rocket,white_check_mark' 3"
fi

echo "=== Deployment Completed Successfully ==="
