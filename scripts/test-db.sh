#!/usr/bin/env bash
# Applies the migrations to a throwaway Postgres database and runs the access-control tests.
# Usage: DATABASE_URL=postgres://postgres@localhost:5432/postgres scripts/test-db.sh
# Never point this at the real Supabase database: it creates a stand-in auth schema.
set -euo pipefail
: "${DATABASE_URL:?Set DATABASE_URL to a throwaway Postgres database}"
cd "$(dirname "$0")/.."
psql "$DATABASE_URL" -q -v ON_ERROR_STOP=1 -f supabase/tests/stub_auth.sql
for f in supabase/migrations/*.sql; do psql "$DATABASE_URL" -q -v ON_ERROR_STOP=1 -f "$f"; done
# Twice, to prove the migrations are safe to re-run.
for f in supabase/migrations/*.sql; do psql "$DATABASE_URL" -q -v ON_ERROR_STOP=1 -f "$f" 2>/dev/null; done
psql "$DATABASE_URL" -q -v ON_ERROR_STOP=1 -f supabase/tests/rls_test.sql >/dev/null
echo "Database tests passed"
