/**
 * Vercel Ignored Build Step Filter
 * 
 * Exit code 0: SKIP / CANCEL build (no CPU minutes charged)
 * Exit code 1: PROCEED with build (changes detected in frontend paths)
 */

const { execSync } = require('child_process');

console.log('=======================================================');
console.log('🔍 Alchm.kitchen Vercel Build Step Filter');
console.log('=======================================================');

const commitMsg = process.env.VERCEL_GIT_COMMIT_MESSAGE || (() => {
  try {
    return execSync('git log -1 --pretty=%B', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return '';
  }
})();

const commitRef = process.env.VERCEL_GIT_COMMIT_REF || (() => {
  try {
    return execSync('git rev-parse --abbrev-ref HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'unknown';
  }
})();

const prevSha = process.env.VERCEL_GIT_PREVIOUS_SHA || '';
const currSha = process.env.VERCEL_GIT_COMMIT_SHA || (() => {
  try {
    return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return '';
  }
})();

const vercelEnv = process.env.VERCEL_ENV || 'development';

console.log(`📌 Branch: ${commitRef}`);
console.log(`📌 Environment: ${vercelEnv}`);
console.log(`📌 Current SHA: ${currSha || 'unknown'}`);
console.log(`📌 Previous Deployed SHA: ${prevSha || 'none'}`);

// 1. Check for explicit skip directives
if (/\[(skip[ -]vercel|skip[ -]ci|no[ -]build|skip[ -]build)\]/i.test(commitMsg)) {
  console.log(`⏩ [SKIP] Explicit skip directive detected in commit message: "${commitMsg}"`);
  console.log('🛑 Cancelling Vercel build (0 CPU minutes used).');
  process.exit(0);
}

// 1b. Skip automatic Preview builds unless explicitly requested via [deploy-preview] / [build-preview]
// (82% of historical Vercel builds were unvisited preview builds on agent/feature branches)
if (
  vercelEnv === 'preview' &&
  process.env.FORCE_PREVIEW_BUILD !== 'true' &&
  !/\[(deploy[ -]preview|build[ -]preview|force[ -]build)\]/i.test(commitMsg)
) {
  console.log(`⏩ [SKIP] Preview build skipped by default on branch "${commitRef}".`);
  console.log('   (Add [deploy-preview] to the commit message or set FORCE_PREVIEW_BUILD=true to build a preview)');
  console.log('🛑 Cancelling Vercel build (0 CPU minutes used).');
  process.exit(0);
}

// 2. Frontend-critical paths
const FRONTEND_PATHS = [
  'src',
  'public',
  'next.config.js',
  'package.json',
  'bun.lock',
  'vercel.json',
  'tailwind.config.js',
  'postcss.config.mjs',
  'tsconfig.json',
  '.vercelignore',
  'components.json',
  'scripts/check-route-sizes.cjs',
  'scripts/check-version.cjs',
  'scripts/vercel-ignore-build-step.cjs',
  // Read at build or run time from outside src/, by the files named:
  'database/init', // src/services/migrationStatusService.ts, traced in next.config.js
  'backend/alchm_kitchen/data/json', // api/cuisines/signatures, api/sauces/lineage
  '.lint-debt-baseline.json', // src/services/admin/codeHealthRatchets.ts (imported)
  '.bare-json-casts-baseline.json',
  '.route-validation-baseline.json',
  '.scripts-typecheck-baseline.json',
];

// 3. Determine git diff target: only the last successful deployment will do.
// Without it, build. Diffing HEAD^ instead would skip changes that merged
// earlier and never reached production (a failed or superseded build, or more
// commits than Vercel's ten-deep clone holds).
let diffTarget = '';

const resolveCommit = (rev) =>
  execSync(`git rev-parse --verify ${rev}^{commit}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();

if (/^[0-9a-f]{7,40}$/i.test(prevSha)) {
  try {
    const previous = resolveCommit(prevSha);
    const current = resolveCommit(currSha || 'HEAD');
    // Redeploying the commit that is already live is deliberate (changed
    // environment variables, for one), and its diff is empty.
    if (previous === current) {
      console.log('🔁 [BUILD] Redeploy of the last successful deployment; building.');
      process.exit(1);
    }
    console.log(`🔎 Evaluating diff against previous deployment (${prevSha})...`);
    diffTarget = `${previous} ${current}`;
  } catch {
    // previous SHA not available in shallow history
  }
}

if (!diffTarget) {
  console.log('⚠️ [FALLBACK] The previous deployment SHA is missing or not in this clone.');
  console.log('✅ Defaulting to proceed with build safely.');
  process.exit(1);
}

// 4. Check for changes in frontend paths
try {
  const pathArgs = FRONTEND_PATHS.join(' ');
  // --no-renames: a rename must list the removed path too, or moving a runtime
  // file into a test folder would read as a test-only change.
  const diffOutput = execSync(`git diff --name-only --no-renames ${diffTarget} -- ${pathArgs}`, {
    stdio: ['ignore', 'pipe', 'ignore'],
  }).toString().trim();

  if (diffOutput.length === 0) {
    console.log('🛑 [SKIP] No changes detected in frontend paths:');
    try {
      const allChanged = execSync(`git diff --name-only ${diffTarget}`, {
        stdio: ['ignore', 'pipe', 'ignore'],
      }).toString().trim().split('\n').slice(0, 15);
      allChanged.forEach(file => console.log(`   - ${file}`));
    } catch {
      /* ignore diff logging failure */
    }
    console.log('🛑 Cancelling Vercel build (0 CPU minutes used).');
    process.exit(0);
  }

  // 5. Exclude non-runtime files that do not affect the production bundle
  const NON_RUNTIME_PATTERN = /(\/__tests__\/|\.(test|spec)\.[jt]sx?$|\.mdx?$|\.d\.ts$)/i;
  const rawFiles = diffOutput.split('\n').map(f => f.trim()).filter(Boolean);
  const runtimeFiles = rawFiles.filter(f => !NON_RUNTIME_PATTERN.test(f));

  if (runtimeFiles.length === 0) {
    console.log('🛑 [SKIP] Changes are strictly limited to tests, markdown docs, or type declarations:');
    rawFiles.slice(0, 15).forEach(file => console.log(`   - ${file}`));
    console.log('🛑 Cancelling Vercel build (0 CPU minutes used).');
    process.exit(0);
  }

  console.log('✅ [BUILD] Production frontend runtime changes detected:');
  runtimeFiles.slice(0, 15).forEach(file => console.log(`   + ${file}`));
  console.log('🚀 Proceeding with Vercel production build.');
  process.exit(1);
} catch {
  console.log('⚠️ [FALLBACK] Git diff command failed. Defaulting to proceed with build.');
  process.exit(1);
}
