import { createPgPool, ensurePlansTable, resolveDirectPostgresUrl } from './lib/db.js';
import { hasUpstashConfig, kvCommand } from './lib/upstash.js';
import { validateWeddingPlanPayload } from './lib/validatePlan.js';

const [legacyUsername, targetEmail] = process.argv.slice(2);

if (!legacyUsername || !targetEmail) {
  console.error('Usage: npm run migrate:kv -- <legacy-username> <target-user-email>');
  process.exit(1);
}

if (!hasUpstashConfig()) {
  console.error('Missing KV_REST_API_URL / KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_*).');
  process.exit(1);
}

const connectionString = resolveDirectPostgresUrl();
if (!connectionString) {
  console.error('Missing DATABASE_URL.');
  process.exit(1);
}

const raw = await kvCommand(['GET', `futura:plan:${legacyUsername.trim().toLowerCase()}`]);
if (typeof raw !== 'string' || !raw) {
  console.error(`No plan found in Upstash Redis for legacy username "${legacyUsername}".`);
  process.exit(1);
}

const parsed = JSON.parse(raw);
const validated = validateWeddingPlanPayload(parsed?.plan ?? parsed);
if (!validated) {
  console.error('Legacy plan payload failed validation.');
  process.exit(1);
}

const pool = createPgPool(connectionString);
try {
  await ensurePlansTable(pool);
  const { rows } = await pool.query(
    'SELECT id, email FROM "user" WHERE lower(email) = lower($1) LIMIT 1',
    [targetEmail.trim()]
  );
  const user = rows[0];
  if (!user) {
    console.error(
      `No registered user found in Postgres for email "${targetEmail}". Register that account first, then re-run this script.`
    );
    process.exit(1);
  }

  const updatedAt = parsed?.updatedAt || new Date().toISOString();
  await pool.query(
    `INSERT INTO wedding_plans (user_id, plan, updated_at)
     VALUES ($1, $2::jsonb, $3::timestamptz)
     ON CONFLICT (user_id)
     DO UPDATE SET plan = EXCLUDED.plan, updated_at = EXCLUDED.updated_at`,
    [user.id, JSON.stringify(validated), updatedAt]
  );

  console.log(`Migrated plan from Redis ("${legacyUsername}") to Postgres user ${user.id}.`);
} finally {
  await pool.end();
}
