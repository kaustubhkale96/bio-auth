/**
 * Seed script - populates the database with a realistic mix of sessions.
 * Run: pnpm seed
 */
import { execSync } from 'child_process';

const API = process.env.API_URL ?? 'http://localhost:3001';

async function isApiUp(): Promise<boolean> {
  try {
    const res = await fetch(`${API}/healthz`);
    return res.ok;
  } catch {
    return false;
  }
}

async function runSimulator(profile: string, count: number): Promise<void> {
  const cmd = `node scripts/bot-simulator.js --profile=${profile} --count=${count} --api=${API}`;
  console.log(`Running: ${cmd}`);
  execSync(cmd, { stdio: 'inherit' });
}

async function main(): Promise<void> {
  console.log('\nBehaveBio Seed Script\n');

  const up = await isApiUp();
  if (!up) {
    console.error(`API not reachable at ${API}. Start it with: pnpm --filter @behave-bio/api dev`);
    process.exit(1);
  }

  console.log('Seeding with 60% human, 20% suspicious, 20% bot mix...\n');

  // Human-ish sessions should score <= 30.
  await runSimulator('human-ish', 6);

  // Hybrid sessions should score 31-60, or "Suspicious".
  await runSimulator('hybrid', 2);

  // Clean/noisy bot sessions should score > 60.
  await runSimulator('clean-bot', 1);
  await runSimulator('noisy-bot', 1);

  console.log('\nSeed complete. Open http://localhost:3000 to explore the dashboard.\n');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
