import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.resolve(__dirname, '..', 'dist', 'assets');

if (!fs.existsSync(assetsDir)) {
  console.error(`[verify-prod-bundle] dist/assets not found at ${assetsDir}`);
  process.exit(1);
}

const forbiddenPatterns = [
  /https?:\/\/localhost:\d+/gi,
  /wss?:\/\/localhost(?::\d+)?/gi,
  /https?:\/\/127\.0\.0\.1(?::\d+)?/gi,
  /wss?:\/\/127\.0\.0\.1(?::\d+)?/gi,
];

const violations = [];
for (const file of fs.readdirSync(assetsDir)) {
  if (!file.endsWith('.js')) continue;
  const fullPath = path.join(assetsDir, file);
  const content = fs.readFileSync(fullPath, 'utf8');
  for (const pattern of forbiddenPatterns) {
    const matches = content.match(pattern);
    if (matches) {
      violations.push({ file, matches: [...new Set(matches)] });
    }
  }
}

if (violations.length > 0) {
  console.error('[verify-prod-bundle] FAILED: Found hardcoded localhost/127.0.0.1 URLs in production bundle:');
  for (const v of violations) {
    console.error(`  - dist/assets/${v.file}: ${v.matches.join(', ')}`);
  }
  process.exit(1);
}

console.log('[verify-prod-bundle] PASSED: No hardcoded localhost URLs found in dist/assets/*.js');
