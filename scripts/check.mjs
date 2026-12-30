#!/usr/bin/env node
/**
 * Static validation: Astro content/type sync + TypeScript tsc --noEmit + ESM syntax check across scripts & tests.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

execFileSync('./node_modules/.bin/astro', ['sync'], { stdio: 'inherit' });
execFileSync('./node_modules/.bin/tsc', ['--noEmit'], { stdio: 'inherit' });

function walkMjs(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkMjs(p, out);
    else if (e.name.endsWith('.mjs')) out.push(p);
  }
  return out;
}

const mjsFiles = [...walkMjs('scripts'), ...walkMjs('src'), ...walkMjs('tests')];
for (const f of mjsFiles) {
  execFileSync('node', ['--check', f], { stdio: 'inherit' });
}

console.log(`[check] PASSED — astro sync, tsc --noEmit, and ${mjsFiles.length} ESM syntax checks OK.`);
