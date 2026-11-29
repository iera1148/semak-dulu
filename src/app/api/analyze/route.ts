import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { 
  SAMPLE_SUSPICIOUS, 
  SAMPLE_CALMER, 
  getSampleAnalysis, 
  applyDeterministicSafety, 
  generateStandardReply,
  AnalysisResult 
} from '@/lib/safety';
import { Language } from '@/lib/i18n';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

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

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { text, image, language = 'EN' } = body;
    const lang: Language = language === 'BM' ? 'BM' : 'EN';

    const trimmedText = (text || '').trim();

    // Check if the text matches the exact official buildathon samples
    const isSuspiciousSample = trimmedText === SAMPLE_SUSPICIOUS.trim();
    const isCalmerSample = trimmedText === SAMPLE_CALMER.trim();

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';

    // If API key is missing and not a recognized sample, return clear missing auth message
    if (!apiKey) {
      if (isSuspiciousSample || isCalmerSample) {
        // Buildathon requirement: "The samples must work even when Gemini authentication is unavailable."
        const sampleResult = getSampleAnalysis(isSuspiciousSample, lang);
        return NextResponse.json({
          ...sampleResult,
          isOfflineSample: true,
          authConfigured: false,
        });
      }

      return NextResponse.json(
        {
          error: 'auth_missing',
          message: lang === 'BM' 
            ? 'Semakan AI tidak tersedia kerana pengesahan belum dikonfigurasi.' 
            : 'AI checking is unavailable because authentication has not been configured.',
        },
        { status: 401 }
      );
    }

    // When API key is available, initialize Google Gen AI
    const ai = new GoogleGenAI({ apiKey });

    // Prepare multimodal contents array
    const contents: any[] = [];

    // Support screenshot image understanding
    if (image && typeof image === 'string') {
      const parts = image.split(',');
      const base64Data = parts.length > 1 ? parts[1] : parts[0];
      const mimeMatch = image.match(/data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64/);
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

      contents.push({
        inlineData: {
          data: base64Data,
          mimeType: mimeType,
        },
      });
    }

    // Add message text if present
    if (trimmedText) {
      contents.push(`Internship offer message text:\n"""\n${trimmedText}\n"""`);
    }

    // Add target language instruction
    contents.push(`Requested Output Language: ${lang === 'BM' ? 'Bahasa Malaysia' : 'English'}. Remember: Keep original message quotes in their exact original language.`);

    // Helper to call Gemini with timeout and optimal token budgeting
    const callGeminiModel = async (model: string) => {
      // 15s server-side timeout per model attempt
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('GEMINI_TIMEOUT')), 15000);
      });

      const generatePromise = ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          temperature: 0.1,
          maxOutputTokens: 800,
        },
      });

      return await Promise.race([generatePromise, timeoutPromise]);
    };

    let responseText = '';
    // Use gemini-3.5-flash-lite as primary high-speed model; fallback to gemini-3.1-flash-lite
    const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
    let lastError: any = null;

    for (const modelName of modelsToTry) {
      try {
        const response = await callGeminiModel(modelName);
        responseText = response?.text || '{}';
        if (responseText && responseText !== '{}') {
          break;
        }
      } catch (err: any) {
        lastError = err;
        console.warn(`Model ${modelName} attempt failed:`, err?.message?.slice(0, 120));
        // If error is invalid API key or permission denied, stop trying other models
        const isAuthError = err?.status === 400 || err?.status === 401 || err?.status === 403 || 
          (err?.message && (err.message.includes('API_KEY_INVALID') || err.message.includes('PERMISSION_DENIED')));
        if (isAuthError) {
          return NextResponse.json(
            {
              error: 'invalid_key',
              message: lang === 'BM'
                ? 'Kunci API Gemini tidak sah atau tidak mempunyai kebenaran.'
                : 'Invalid Gemini API key or insufficient permissions.',
            },
            { status: 401 }
          );
        }

        // If quota exceeded, return quota error immediately
        const isQuotaError = err?.status === 429 || (err?.message && (err.message.includes('RESOURCE_EXHAUSTED') || err.message.includes('quota')));
        if (isQuotaError) {
          return NextResponse.json(
            {
              error: 'quota_exceeded',
              message: lang === 'BM'
                ? 'Had kuota Gemini AI telah dicapai. Sila tunggu sebentar sebelum mencuba lagi.'
                : 'Gemini AI quota limit exceeded. Please wait a moment before trying again.',
            },
            { status: 429 }
          );
        }
      }
    }

    // If all models failed or timed out, handle gracefully
    if (!responseText || responseText === '{}') {
      if (lastError?.message === 'GEMINI_TIMEOUT') {
        return NextResponse.json(
          {
            error: 'timeout',
            message: lang === 'BM'
              ? 'Permintaan ke perkhidmatan AI melebihi had masa. Sila cuba lagi.'
              : 'The AI request timed out. Please try again.',
          },
          { status: 504 }
        );
      }

      return NextResponse.json(
        {
          error: 'ai_error',
          message: lang === 'BM'
            ? 'Perkhidmatan AI menghadapi masalah sementara. Sila cuba lagi.'
            : 'The AI service encountered a temporary error. Please try again.',
        },
        { status: 502 }
      );
    }

    // Parse JSON
    let parsed: AnalysisResult;
    try {
      parsed = JSON.parse(responseText);
    } catch (parseError) {
      // Clean up markdown block if present
      const cleaned = responseText.replace(/```json\n?|\n?```/g, '').trim();
      parsed = JSON.parse(cleaned);
    }

    // Validate structure
    if (!parsed || !parsed.level) {
      parsed = {
        level: 'mid',
        asks: [],
        flags: [],
        reply: generateStandardReply('mid', lang),
      };
    }

    // Standardize level mapping
    if (parsed.level !== 'high' && parsed.level !== 'mid' && parsed.level !== 'low') {
      parsed.level = 'mid';
    }

    // Return the genuine dynamic Gemini AI analysis result without replacing or forcing overrides
    return NextResponse.json({
      ...parsed,
      authConfigured: true,
    });
  } catch (error: any) {
    // Never expose raw internal server errors to users
    console.error('Server check error:', error?.message);
    return NextResponse.json(
      {
        error: 'server_error',
        message: 'Failed to complete analysis. Please try again.',
      },
      { status: 500 }
    );
  }
}
