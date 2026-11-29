import { GoogleGenAI } from '@google/genai';
import fs from 'node:fs';

let apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  const envContent = fs.readFileSync('.env.local', 'utf8');
  const match = envContent.match(/GEMINI_API_KEY=([^\r\n]+)/);
  if (match) apiKey = match[1].trim();
}

const ai = new GoogleGenAI({ apiKey });

const candidateModels = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash'
];

const sampleText = "Hi, this is Aina from HR TalentHub Malaysia. We found your profile and would like to offer you an Internship as Marketing Executive. Allowance RM1,800 a month. To confirm your slot today, please send a photo of your IC (front and back) and pay a RM50 registration fee to Maybank 162034567890 (Aina Binti Razak). Fill in this form: bit.ly/intern-slot-2026. Only 3 slots left. Reply YES now.";

const shortInstruction = `You are Semak Dulu, an AI digital safety analyzer for Malaysian internship offers.
Evaluate legitimacy and risk level ("high", "mid", "low").
- high: upfront fees, IC photos over chat, personal bank transfers, severe urgency.
- mid: vague details, missing official corporate domain/website.
- low: legitimate company, no fees, standard recruitment.
Return valid JSON:
{
  "level": "high"|"mid"|"low",
  "asks": ["string"],
  "flags": [{"quote": "string", "reason": "string"}],
  "reply": "string"
}`;

async function benchmark() {
  console.log('--- Benchmarking Model Speeds ---');
  for (const model of candidateModels) {
    const t0 = Date.now();
    try {
      const res = await ai.models.generateContent({
        model,
        contents: [
          `Internship offer message text:\n"""\n${sampleText}\n"""\nRequested Output Language: English.`
        ],
        config: {
          systemInstruction: shortInstruction,
          responseMimeType: 'application/json',
          temperature: 0.1,
          maxOutputTokens: 800,
        }
      });
      const t1 = Date.now();
      const elapsed = t1 - t0;
      const text = res?.text || '';
      console.log(`[${model}] SUCCESS: ${elapsed}ms | Output len: ${text.length}`);
    } catch (err) {
      const t1 = Date.now();
      console.log(`[${model}] ERROR: ${t1 - t0}ms - ${err?.status || err?.message?.slice(0, 80)}`);
    }
  }
}

benchmark();
