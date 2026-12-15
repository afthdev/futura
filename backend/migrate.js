import { getMigrations } from 'better-auth/db/migration';
import { createBetterAuth } from './lib/betterAuth.js';
import { createPgPool, ensurePlansTable, resolveDirectPostgresUrl } from './lib/db.js';

const connectionString = resolveDirectPostgresUrl();
if (!connectionString) {
  console.error(
    'Missing DATABASE_URL (or DATABASE_URL_UNPOOLED). Set it in backend/.env before running migrations.'
  );
  process.exit(1);
}

const pool = createPgPool(connectionString);

try {
  const auth = createBetterAuth({
    database: pool,
    mode: 'postgres',
    useUpstashSecondary: false,
  });

  const { toBeCreated, toBeAdded, runMigrations } = await getMigrations(auth.options);
  if (toBeCreated.length > 0 || toBeAdded.length > 0) {
    console.log(
      `Applying Better Auth migrations (${toBeCreated.length} tables to create, ${toBeAdded.length} tables to alter)...`
    );
    await runMigrations();
  } else {
    console.log('Better Auth schema is already up to date.');
  }

  await ensurePlansTable(pool);
  console.log('Ensured wedding_plans table exists.');
  console.log('Database migrations completed successfully.');
} finally {
  await pool.end();
}
