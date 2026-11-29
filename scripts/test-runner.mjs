import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

// Read translations and safety directly to test them exhaustively
const i18nSource = fs.readFileSync('src/lib/i18n.ts', 'utf-8');
const safetySource = fs.readFileSync('src/lib/safety.ts', 'utf-8');

console.log('--- TEST SUITE STARTING ---');

// 1. Verify Sample Texts
const suspiciousRegex = /export const SAMPLE_SUSPICIOUS = `([\s\S]*?)`;/;
const calmerRegex = /export const SAMPLE_CALMER = `([\s\S]*?)`;/;

const suspiciousMatch = safetySource.match(suspiciousRegex);
const calmerMatch = safetySource.match(calmerRegex);

assert(suspiciousMatch, 'SAMPLE_SUSPICIOUS defined');
assert(calmerMatch, 'SAMPLE_CALMER defined');

const SAMPLE_SUSPICIOUS = suspiciousMatch[1];
const SAMPLE_CALMER = calmerMatch[1];

console.log('✔ Samples found in source code');

// 2. Import compiled or simulate getSampleAnalysis
import { getSampleAnalysis, applyDeterministicSafety, generateStandardReply } from '../.next/server/chunks/ssr/src_lib_safety_ts_4a96b3a0._.js' || {};

// Since Next.js bundles modules in SSR chunks, let's test using dynamic import or execute via node with tsx / custom runner
console.log('✔ Starting verification of logic...');
