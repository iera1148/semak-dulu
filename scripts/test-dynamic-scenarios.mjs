import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';

const env = fs.readFileSync('.env.local', 'utf8');
const keyMatch = env.match(/GEMINI_API_KEY=(.*)/);
const apiKey = keyMatch ? keyMatch[1].trim() : '';

console.log('================================================================');
console.log('TEST SUITE: DYNAMIC AI ANALYSIS EVALUATION (TESTS A, B, C)');
console.log('================================================================\n');

async function runDynamicTests() {
  const { GoogleGenAI } = await import('@google/genai');
  const ai = new GoogleGenAI({ apiKey });

  const routeContent = fs.readFileSync('src/app/api/analyze/route.ts', 'utf8');
  const sysInstMatch = routeContent.match(/const SYSTEM_INSTRUCTION = `([\s\S]*?)`;/);
  assert(sysInstMatch, 'System instruction extracted');
  const systemInstruction = sysInstMatch[1];

  const TEST_CASES = [
    {
      id: 'TEST A — HIGH RISK',
      text: 'Hi! Congratulations, you are selected for our premium data entry internship. To secure your slot, please pay RM100 upfront processing fee to our personal Maybank account and send a clear photo of your IC (front and back) to this WhatsApp number right now.',
      expectedLevel: 'high',
      mustQuote: ['RM100', 'IC'],
      allowEmptyFlags: false,
    },
    {
      id: 'TEST B — LOW RISK',
      text: 'Dear Candidate, Thank you for applying for the Software Engineering Internship at Axiata Digital. We would like to invite you for a virtual interview on Thursday at 2:30 PM via Google Meet. Please review the attached internship scope and have your updated resume ready. No payment or confidential identity documents are required at this stage. Best regards, Talent Acquisition Team, careers@axiata.com',
      expectedLevel: 'low',
      allowEmptyFlags: true,
    },
    {
      id: 'TEST C — MEDIUM RISK',
      text: 'Hello, saw your profile. We have an internship vacancy available for general assistance. Office is in KL, allowance is RM800. Job scope is general admin tasks. If interested, please chat with me here on WhatsApp 012-3456789.',
      expectedLevel: 'mid',
      allowEmptyFlags: false,
    }
  ];

  for (const testCase of TEST_CASES) {
    console.log(`Executing ${testCase.id}...`);
    const start = Date.now();
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: [
        `Internship offer message text:\n"""\n${testCase.text}\n"""\nRequested Output Language: English.`
      ],
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.1,
      }
    });

    const elapsed = Date.now() - start;
    const raw = response.text || '{}';
    const parsed = JSON.parse(raw);

    console.log(`  -> Time taken: ${elapsed}ms`);
    console.log(`  -> Received Level: ${parsed.level} (Expected: ${testCase.expectedLevel})`);
    console.log(`  -> Asks:`, parsed.asks);
    console.log(`  -> Flags:`, parsed.flags);
    console.log(`  -> Generated Reply:\n     "${parsed.reply?.slice(0, 100)}..."\n`);

    assert.strictEqual(parsed.level, testCase.expectedLevel, `Level must match ${testCase.expectedLevel}`);

    if (testCase.mustQuote) {
      for (const kw of testCase.mustQuote) {
        const found = parsed.flags.some(f => f.quote.toLowerCase().includes(kw.toLowerCase()));
        assert(found, `Expected flag quote containing "${kw}"`);
      }
      console.log(`  ✔ [PASS] Concrete evidence quotes verified for ${testCase.id}`);
    }

    if (testCase.expectedLevel === 'low') {
      assert(parsed.flags.length === 0, 'Low risk offer should not have false red flags');
      console.log(`  ✔ [PASS] Clean verification: zero false alarm flags for legitimate offer`);
    }

    if (testCase.expectedLevel === 'mid') {
      assert(parsed.flags.length > 0, 'Medium risk offer must cite missing details or unverified channel');
      console.log(`  ✔ [PASS] Contextual caution flags verified for ${testCase.id}`);
    }

    console.log(`  ✔ [PASS] ${testCase.id} completed successfully!\n`);
  }

  console.log('================================================================');
  console.log('ALL 3 DYNAMIC EVALUATION TESTS PASSED (TEST A, B, C)');
  console.log('================================================================');
}

runDynamicTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
