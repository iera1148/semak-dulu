import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { Language } from '@/lib/i18n';
import { SAMPLE_SUSPICIOUS, SAMPLE_CALMER, generateIntentionReply } from '@/lib/safety';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export type ReplyIntention = 'accept' | 'request_info' | 'reject';

const REPLY_SYSTEM_INSTRUCTION = `You are Semak Dulu's AI Safety Action Assistant for Malaysian university students.
Generate a tailored, professional response to an internship offer according to the user's specific intention and the evaluated risk level of the offer.

Reply Intentions:
1. "accept":
   - For users wanting to proceed with the internship.
   - If the offer has HIGH RISK or warning signs, express interest conditionally subject to independent verification. Strictly REFUSE upfront payments, fees, or sharing confidential documents (like IC photos or bank details) over unverified channels.
   - If LOW RISK, express sincere appreciation, confirm interview or start details, and state you will follow up via their official company email or portal.
2. "request_info":
   - For users wanting to verify the opportunity before committing.
   - Ask polite, direct questions requesting the registered company name, corporate domain email address, official offer letter, office location, and specific job scope.
3. "reject":
   - For users who do not want to proceed.
   - Craft a polite, respectful, and professional rejection declining the offer without unnecessary confrontation.

Rules:
- Generate dynamic text tailored directly to the specific offer message and findings.
- Do NOT use canned or hardcoded boilerplate phrases.
- Write the reply in the requested language (English or Bahasa Malaysia).
- Return strictly JSON with a single key: "reply" (string).`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { text, level = 'mid', intention = 'request_info', language = 'EN', flags = [] } = body;
    const lang: Language = language === 'BM' ? 'BM' : 'EN';
    const chosenIntention: ReplyIntention = ['accept', 'request_info', 'reject'].includes(intention)
      ? intention
      : 'request_info';

    const trimmedText = (text || '').trim();
    const isSuspiciousSample = trimmedText === SAMPLE_SUSPICIOUS.trim();
    const isCalmerSample = trimmedText === SAMPLE_CALMER.trim();

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
    if (!apiKey) {
      if (isSuspiciousSample || isCalmerSample) {
        return NextResponse.json({
          reply: generateIntentionReply(chosenIntention, level, lang),
          isOfflineSample: true,
          authConfigured: false,
        });
      }

      return NextResponse.json(
        {
          error: 'auth_missing',
          message: lang === 'BM'
            ? 'Pengesahan API belum dikonfigurasi.'
            : 'API authentication has not been configured.',
        },
        { status: 401 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `Context:
- Original Internship Offer:
"""
${(text || '').trim()}
"""
- Assessed Risk Level: ${level.toUpperCase()}
- Warning Flags Found: ${JSON.stringify(flags)}
- User's Chosen Intention: ${chosenIntention.toUpperCase()}
- Desired Output Language: ${lang === 'BM' ? 'Bahasa Malaysia' : 'English'}

Generate the appropriate reply as JSON: { "reply": "..." }`;

    const callModel = async (model: string) => {
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('TIMEOUT')), 15000);
      });

      const generatePromise = ai.models.generateContent({
        model,
        contents: [prompt],
        config: {
          systemInstruction: REPLY_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          temperature: 0.2,
          maxOutputTokens: 500,
        },
      });

      return await Promise.race([generatePromise, timeoutPromise]);
    };

    const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
    let replyText = '';
    let lastError: any = null;

    for (const m of modelsToTry) {
      try {
        const res = await callModel(m);
        const raw = res?.text || '{}';
        const parsed = JSON.parse(raw.replace(/```json\n?|\n?```/g, '').trim());
        if (parsed.reply) {
          replyText = parsed.reply;
          break;
        }
      } catch (err: any) {
        lastError = err;
        console.warn(`Reply generator attempt failed for ${m}:`, err?.message?.slice(0, 100));
      }
    }

    if (!replyText) {
      console.warn('Gemini models unavailable, falling back to safe intention generator');
      replyText = generateIntentionReply(chosenIntention, level, lang);
    }

    return NextResponse.json({ reply: replyText });
  } catch (error: any) {
    console.error('Error generating reply:', error?.message);
    return NextResponse.json(
      {
        error: 'server_error',
        message: 'Failed to generate reply.',
      },
      { status: 500 }
    );
  }
}
