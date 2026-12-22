#!/usr/bin/env node
// Stops a production deploy from shipping without telemetry keys.
//
// Vite inlines VITE_* values at build time. A build that runs where the keys are
// missing (for example Cloudflare Workers Builds with no build variables) still
// succeeds, and the deployed bundle silently has Sentry and Amplitude turned off.
// Run after the build, this check fails that build so the working bundle stays live.
//
//   node scripts/verify-telemetry-env.mjs           warn locally, fail on deploy builders
//   node scripts/verify-telemetry-env.mjs --strict  fail whenever the bundle lacks a key
//
// Values are never printed, only variable names.
import fs from 'node:fs';
import path from 'node:path';
import { loadEnv } from 'vite';

const REQUIRED = ['VITE_AMPLITUDE_API_KEY', 'VITE_SENTRY_DSN'];
const RECOMMENDED = ['VITE_GA_MEASUREMENT_ID', 'VITE_META_PIXEL_ID', 'VITE_CF_BEACON_TOKEN'];
const TAG = '[telemetry-env]';

const rootDir = process.cwd();

// Cloudflare sets these on its own builders, where a successful build is deployed right away.
const isDeployBuilder = process.env.WORKERS_CI === '1' || process.env.CF_PAGES === '1';
const optedOut = process.env.SKIP_TELEMETRY_CHECK === '1';
const strict = !optedOut && (process.argv.includes('--strict') || isDeployBuilder);

// Same lookup Vite does for a production build: .env files first, process.env on top.
const env = loadEnv('production', rootDir, 'VITE_');
const valueOf = (name) => (typeof env[name] === 'string' ? env[name].trim() : '');

function findProblem() {
  const missing = REQUIRED.filter((name) => !valueOf(name));
  if (missing.length > 0) {
    return `Missing required build variables: ${missing.join(', ')}`;
  }

  const assetsDir = path.join(rootDir, 'dist', 'assets');
  const bundles = fs.existsSync(assetsDir)
    ? fs.readdirSync(assetsDir).filter((file) => file.endsWith('.js'))
    : [];
  if (bundles.length === 0) {
    return 'No built bundles in dist/assets. Run the build first.';
  }

  const notBaked = new Set(REQUIRED);
  for (const file of bundles) {
    const source = fs.readFileSync(path.join(assetsDir, file), 'utf8');
    for (const name of notBaked) {
      if (source.includes(valueOf(name))) notBaked.delete(name);
    }
    if (notBaked.size === 0) return null;
  }
  return `Set but not baked into dist/assets: ${[...notBaked].join(', ')}. Rebuild.`;
}

const problem = findProblem();

if (!problem) {
  const skipped = RECOMMENDED.filter((name) => !valueOf(name));
  const note = skipped.length > 0 ? ` Optional trackers not configured: ${skipped.join(', ')}` : '';
  console.log(`${TAG} OK. Sentry and Amplitude keys are baked into the bundle.${note}`);
  process.exit(0);
}

if (!strict) {
  console.warn(`${TAG} ${problem}`);
  console.warn(`${TAG} This bundle has no Sentry or Amplitude. Fine for local and CI builds.`);
  process.exit(0);
}

console.error(`${TAG} ${problem}`);
console.error(`${TAG} Stopped: deploying this bundle would turn off Sentry and Amplitude.`);
console.error(`${TAG} Local deploy: put the variables in .env (see .env.example).`);
console.error(`${TAG} Cloudflare: Worker > Settings > Build > Variables and secrets.`);
console.error(`${TAG} Deploying a fork without telemetry on purpose? Set SKIP_TELEMETRY_CHECK=1.`);
process.exit(1);
