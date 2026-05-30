/**
 * CLI tool for generating signed JWT tokens in production environments.
 *
 * Usage:
 *   JWT_SECRET=<secret> npx ts-node scripts/generate-token.ts \
 *     --userId=1 \
 *     --email=admin@example.com \
 *     --roles=ADMIN \
 *     --expiresIn=15m
 *
 * Or compile and run:
 *   node -e "
 *     const jwt = require('jsonwebtoken');
 *     const payload = { sub: 1, email: 'admin@example.com', roles: ['ADMIN'] };
 *     console.log(jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '15m' }));
 *   "
 *
 * This script intentionally has no HTTP surface area. Run it locally or in a
 * one-off CI/CD job, passing JWT_SECRET as a build secret.
 */

import * as jwt from 'jsonwebtoken';

function parseArgs(): Record<string, string> {
  const args: Record<string, string> = {};
  for (const arg of process.argv.slice(2)) {
    const [key, value] = arg.replace(/^--/, '').split('=');
    if (key && value !== undefined) args[key] = value;
  }
  return args;
}

function main() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    console.error('ERROR: JWT_SECRET env var is required and must be ≥ 32 characters.');
    process.exit(1);
  }

  const args = parseArgs();

  const userId = parseInt(args['userId'] ?? '0', 10);
  const email = args['email'] ?? '';
  const rolesRaw = args['roles'] ?? 'USER';
  const expiresIn = args['expiresIn'] ?? '15m';

  if (!userId || !email) {
    console.error('ERROR: --userId and --email are required.');
    console.error('Example: JWT_SECRET=xxx npx ts-node scripts/generate-token.ts --userId=1 --email=admin@example.com --roles=ADMIN --expiresIn=15m');
    process.exit(1);
  }

  const roles = rolesRaw.split(',').map((r) => r.trim().toUpperCase());

  const payload = {
    sub: userId,
    email,
    roles,
  };

  const token = jwt.sign(payload, secret, { expiresIn } as jwt.SignOptions);

  console.log('\n✅ Generated JWT Token');
  console.log('─'.repeat(60));
  console.log(token);
  console.log('─'.repeat(60));
  console.log(`\nPayload: ${JSON.stringify(payload, null, 2)}`);
  console.log(`Expires: ${expiresIn}`);
  console.log('\nUsage:');
  console.log(`  Authorization: Bearer ${token.slice(0, 30)}...`);
}

main();
