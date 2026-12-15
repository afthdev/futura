import { Pool } from 'pg';

let sharedPool = null;

export function resolvePostgresUrl() {
  return (
    process.env.DATABASE_URL_POOLED ??
    process.env.DATABASE_URL ??
    process.env.POSTGRES_URL ??
    ''
  ).trim();
}

export function resolveDirectPostgresUrl() {
  return (
    process.env.DATABASE_URL_UNPOOLED ??
    process.env.DATABASE_URL ??
    process.env.POSTGRES_URL_NON_POOLING ??
    process.env.POSTGRES_URL ??
    ''
  ).trim();
}

export function hasPostgresConfig() {
  return Boolean(resolvePostgresUrl());
}

export function createPgPool(connectionString = resolvePostgresUrl()) {
  if (!connectionString) {
    throw new Error('PostgreSQL connection string (DATABASE_URL) is not configured.');
  }
  return new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 5_000,
  });
}

export function getPgPool() {
  if (!sharedPool) {
    sharedPool = createPgPool();
  }
  return sharedPool;
}

export async function closePgPool() {
  if (sharedPool) {
    const pool = sharedPool;
    sharedPool = null;
    await pool.end();
  }
}

export async function ensurePlansTable(pool = getPgPool()) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS wedding_plans (
      user_id TEXT PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
      plan JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}
