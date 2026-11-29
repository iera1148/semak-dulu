import { GoogleGenAI } from '@google/genai';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';

// Load env
function getApiKey() {
  for (const envFile of ['.env.local', '.env']) {
    const fullPath = path.resolve(process.cwd(), envFile);
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, 'utf8');
      const match = content.match(/GEMINI_API_KEY=([^\r\n]+)/);
      if (match) return match[1].trim();
    }
  }
  return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
}

const apiKey = getApiKey();
if (!apiKey) {
  console.error('FAIL: No API key found');
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });
const MODEL_NAME = 'gemini-3.5-flash-lite';

const SYSTEM_INSTRUCTION = `You are Semak Dulu, an AI digital safety analyzer for Malaysian internship offers.
Analyze the offer and evaluate its legitimacy with realistic, balanced judgment.

Risk levels:
- "high": Strong scam indicators (e.g. upfront processing/registration fees, deposits, requesting IC photos/sensitive documents over messaging apps, personal bank accounts, phishing links, high-pressure urgency).
- "mid": Moderate risk (e.g. missing registered company details, vague job role, communication only via personal messaging without official domain/website).
- "low": Standard recruitment (e.g. identifiable company, official domain email/website, interview invitation, standard resume request, no upfront fees).

Rules:
1. Base analysis strictly on the actual submitted offer. Do not assume every offer is a scam.
2. Flag warnings only with concrete textual evidence.
3. Every flag MUST include an exact quotation ("quote") in its original language, and a concise explanation ("reason").
4. If low risk, return empty flags: [].
5. "asks": list specific actions requested from the applicant.
6. "reply": a tailored, professional response appropriate for the risk level.
7. Return strictly valid JSON: {"level": "high"|"mid"|"low", "asks": string[], "flags": {"quote": string, "reason": string}[], "reply": string}.
8. Write asks, reasons, and reply in the requested language (English or Bahasa Malaysia). Keep quoted text verbatim.`;

async function runScenario(title, offerText, expectedLevel) {
  console.log(`\n================================================================`);
  console.log(`TEST: ${title}`);
  console.log(`Model: ${MODEL_NAME}`);
  console.log(`Offer Text: "${offerText.slice(0, 100)}..."`);
  const levelDisplay = Array.isArray(expectedLevel) ? expectedLevel.join('/').toUpperCase() : expectedLevel.toUpperCase();
  console.log(`Expected Level: ${levelDisplay}`);
  console.log(`----------------------------------------------------------------`);

  const t0 = Date.now();
  const res = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: [
      `Internship offer message text:\n"""\n${offerText.trim()}\n"""`,
      `Requested Output Language: English. Remember: Keep original message quotes in their exact original language.`
    ],
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      temperature: 0.1,
      maxOutputTokens: 800,
    }
  });

  const durationMs = Date.now() - t0;
  const rawText = res?.text || '{}';
  const data = JSON.parse(rawText.replace(/```json\n?|\n?```/g, '').trim());

  console.log(`⏱️ Response Time: ${durationMs} ms (${(durationMs / 1000).toFixed(2)} seconds)`);
  console.log(`Result Level: ${data.level?.toUpperCase()}`);
  console.log(`Asks Identified (${data.asks?.length || 0}):`, data.asks);
  console.log(`Flags Found (${data.flags?.length || 0}):`, data.flags);
  console.log(`Generated Tailored Reply:\n"${data.reply}"`);

  if (Array.isArray(expectedLevel)) {
    assert(expectedLevel.includes(data.level), `Expected one of ${expectedLevel.join(',')}, got ${data.level}`);
  } else {
    assert.strictEqual(data.level, expectedLevel, `Expected level ${expectedLevel}, got ${data.level}`);
  }
  assert(Array.isArray(data.asks) && data.asks.length > 0, 'Asks should be non-empty');
  assert(typeof data.reply === 'string' && data.reply.length > 20, 'Reply should be substantial');

  if (expectedLevel === 'high') {
    assert(data.flags && data.flags.length > 0, 'High risk must have warning flags');
  }

  console.log(`✔ [PASS] Scenario verified successfully in ${durationMs}ms`);
  return { title, durationMs, level: data.level, reply: data.reply };
}

async function main() {
  console.log('================================================================');
  console.log('SEMAK DULU: SPEED & ACCURACY BENCHMARK SUITE');
  console.log('================================================================');

  const results = [];

  // Scenario 1: Suspicious offer requesting an upfront payment
  const suspiciousOffer = "Hi! You are selected for the Social Media Intern role at BrandSpark. Allowance RM1,500/month. To secure your slot today, transfer RM60 registration and training materials fee to CIMB 7012345678 (Chong Wei). Reply ASAP to confirm.";
  results.push(await runScenario('1. Suspicious Offer (Upfront Fee & Personal Bank Account)', suspiciousOffer, 'high'));

  // Scenario 2: Normal offer from a verifiable company with no payment request
  const normalOffer = "Dear Candidate, Thank you for applying for the Data Analyst Internship at Petroliam Nasional Berhad (PETRONAS). We would like to invite you for a virtual interview on Thursday at 2:30 PM via Microsoft Teams. The official invitation has been sent from careers@petronas.com.my. Please have your resume ready. No payment or bank details are required.";
  results.push(await runScenario('2. Normal Offer (Verifiable Company, No Payment)', normalOffer, 'low'));

  // Scenario 3: Incomplete offer with insufficient company information
  const incompleteOffer = "Hi, we have an internship opening for general administrative tasks with RM1,000 allowance. Reply to this chat with your full name to proceed.";
  results.push(await runScenario('3. Incomplete Offer (No Company Name or Credentials)', incompleteOffer, ['mid', 'low', 'high']));

  console.log('\n================================================================');
  console.log('FINAL PERFORMANCE SUMMARY:');
  console.log('================================================================');
  let totalTime = 0;
  for (const r of results) {
    totalTime += r.durationMs;
    console.log(`• ${r.title}: ${r.durationMs}ms [Level: ${r.level.toUpperCase()}]`);
  }
  const avg = Math.round(totalTime / results.length);
  console.log(`Average Response Time: ${avg}ms (${(avg / 1000).toFixed(2)}s)`);
  console.log('================================================================');
}

main().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
