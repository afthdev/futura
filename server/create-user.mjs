import crypto from 'node:crypto';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import {
  hashPassword,
  normalizeUsername,
  validatePasswordStrength,
  validateUsername,
} from './auth.mjs';
import { openDatabase } from './db.mjs';

async function main() {
  const rl = readline.createInterface({ input, output });
  try {
    const rawUser =
      process.argv[2] ||
      process.env.FUTURA_USER ||
      (await rl.question('Username (3-32 chars, letters/numbers/._-): '));
    const rawPass =
      process.argv[3] ||
      process.env.FUTURA_PASSWORD ||
      (await rl.question('Strong password (min 12 chars): '));

    if (!validateUsername(rawUser)) {
      console.error('Error: Invalid username format.');
      process.exitCode = 1;
      return;
    }
    const pwErr = validatePasswordStrength(rawPass);
    if (pwErr) {
      console.error(`Error: ${pwErr}`);
      process.exitCode = 1;
      return;
    }

    const db = openDatabase();
    const username = normalizeUsername(rawUser);
    const passwordHash = hashPassword(rawPass);
    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);

    if (existing) {
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, existing.id);
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(existing.id);
      console.log(`Updated password for user "${username}".`);
    } else {
      const id = `usr-${crypto.randomUUID()}`;
      db.prepare('INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, ?)').run(
        id,
        username,
        passwordHash,
        new Date().toISOString()
      );
      console.log(`Created user "${username}".`);
    }
    db.close();
  } finally {
    rl.close();
  }
}

main();
