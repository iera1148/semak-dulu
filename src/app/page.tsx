'use client';

import { useState, useRef, useEffect } from 'react';
import { 
  Search, 
  Check, 
  CheckCircle2, 
  AlertTriangle, 
  Info, 
  Image as ImageIcon, 
  X, 
  Copy, 
  ShieldAlert, 
  ShieldCheck, 
  FileText, 
  CreditCard, 
  Clock, 
  Link2, 
  ArrowDown, 
  ExternalLink,
  MessageSquare
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Language, translations } from '@/lib/i18n';
import { 
  SAMPLE_SUSPICIOUS, 
  SAMPLE_CALMER, 
  getSampleAnalysis, 
  generateStandardReply, 
  AnalysisResult 
} from '@/lib/safety';

export default function Home() {
  const [lang, setLang] = useState<Language>('EN');
  const [inputText, setInputText] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [replyIntention, setReplyIntention] = useState<'accept' | 'request_info' | 'reject'>('request_info');
  const [generatingReply, setGeneratingReply] = useState(false);
  const [editableReply, setEditableReply] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const t = translations[lang];

  // Dynamic reply generation helper
  const generateDynamicReply = async (
    intention: 'accept' | 'request_info' | 'reject',
    targetLang: Language,
    currentResult: AnalysisResult | null = result
  ) => {
    if (!currentResult) return;
    setGeneratingReply(true);
    setReplyError(null);

    try {
      const res = await fetch('/api/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: inputText,
          level: currentResult.level,
          intention,
          language: targetLang,
          flags: currentResult.flags,
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setReplyError(
          data?.message ||
          (targetLang === 'BM' ? 'Gagal menjana balasan.' : 'Failed to generate reply.')
        );
        return;
      }

      if (data?.reply) {
        setEditableReply(data.reply);
        setResult((prev) => (prev ? { ...prev, reply: data.reply } : null));
      }
    } catch {
      setReplyError(
        targetLang === 'BM'
          ? 'Ralat sambungan semasa menjana balasan.'
          : 'Network error while generating reply.'
      );
    } finally {
      setGeneratingReply(false);
    }
  };

  const handleIntentionSelect = async (newIntention: 'accept' | 'request_info' | 'reject') => {
    if (newIntention === replyIntention && editableReply && !replyError) return;
    setReplyIntention(newIntention);
    await generateDynamicReply(newIntention, lang);
  };

  // Handle global language change
  const handleLanguageChange = async (newLang: Language) => {
    if (newLang === lang) return;
    setLang(newLang);

    // If result is already present, update language-dependent fields while preserving original message and flags
    if (result) {
      const isSuspicious = inputText.trim() === SAMPLE_SUSPICIOUS.trim();
      const isCalmer = inputText.trim() === SAMPLE_CALMER.trim();

      if (isSuspicious || isCalmer) {
        const sampleAnalysis = getSampleAnalysis(isSuspicious, newLang);
        setResult(sampleAnalysis);
        setEditableReply(sampleAnalysis.reply);
      } else {
        await generateDynamicReply(replyIntention, newLang, result);
      }
    }
  };

  // Optimizes and compresses screenshots before upload for 10x faster transfer & AI vision processing
  const optimizeImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 1200;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(e.target?.result as string);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        };
        img.onerror = () => resolve(e.target?.result as string);
        img.src = e.target?.result as string;
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      try {
        const optimized = await optimizeImage(file);
        setImagePreview(optimized);
      } catch {
        const reader = new FileReader();
        reader.onloadend = () => {
          setImagePreview(reader.result as string);
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const clearAll = () => {
    setInputText('');
    setImagePreview(null);
    setResult(null);
    setErrorMessage(null);
    setEditableReply('');
    setReplyError(null);
    setReplyIntention('request_info');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const loadSample = (sampleText: string) => {
    setInputText(sampleText);
    setImagePreview(null);
    setResult(null);
    setErrorMessage(null);
    setEditableReply('');
    setReplyError(null);
    setReplyIntention('request_info');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCheck = async () => {
    if (!inputText.trim() && !imagePreview) return;

    setLoading(true);
    setErrorMessage(null);
    setResult(null);
    setEditableReply('');
    setReplyError(null);
    setReplyIntention('request_info');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, 25000); // 25-second client timeout for fast flash response

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: inputText,
          image: imagePreview,
          language: lang,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        if (data?.error === 'auth_missing') {
          setErrorMessage(t.checker.authMissing);
        } else if (data?.error === 'invalid_key') {
          setErrorMessage(t.checker.invalidKeyError);
        } else if (data?.error === 'quota_exceeded') {
          setErrorMessage(t.checker.quotaError);
        } else if (data?.error === 'timeout') {
          setErrorMessage(t.checker.timeoutError);
        } else {
          setErrorMessage(data?.message || t.checker.genericError);
        }
        return;
      }

      if (!data) {
        setErrorMessage(t.checker.genericError);
        return;
      }

      setResult(data);
      setEditableReply(data.reply || '');

      // Smooth scroll to results
      setTimeout(() => {
        const resultsEl = document.getElementById('analysis-results');
        if (resultsEl) {
          resultsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err?.name === 'AbortError') {
        setErrorMessage(t.checker.timeoutError);
      } else if (err?.message?.includes('Failed to fetch') || err?.message?.includes('NetworkError')) {
        setErrorMessage(t.checker.networkError);
      } else {
        setErrorMessage(t.checker.genericError);
      }
    } finally {
      setLoading(false);
    }
  };

  const copyReply = async () => {
    if (!editableReply) return;
    try {
      await navigator.clipboard.writeText(editableReply);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = editableReply;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      } catch {
        // Fallback
      }
    }
  };

  return (
    <div className="min-h-screen bg-cream text-dark flex flex-col font-sans antialiased selection:bg-amber-light/60 selection:text-forest">
      {/* SECTION A — HEADER / NAVIGATION */}
      <header className="sticky top-0 z-50 bg-cream/90 backdrop-blur-md border-b border-sage/60 transition-all">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          {/* Logo & Identity */}
          <a href="#home" className="flex items-center gap-2.5 text-forest group">
            <div className="w-9 h-9 rounded-xl bg-forest text-cream flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <span className="relative flex items-center justify-center">
                <Search className="w-4 h-4 stroke-[2.5]" />
                <Check className="w-2.5 h-2.5 absolute -bottom-0.5 -right-1 text-amber stroke-[3]" />
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-lg tracking-tight text-forest leading-none">Semak Dulu</span>
              <span className="text-[10px] font-medium text-forest/60 tracking-wider uppercase mt-0.5">Malaysia</span>
            </div>
          </a>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-forest/80">
            <a href="#home" className="hover:text-forest transition-colors">{t.nav.home}</a>
            <a href="#why" className="hover:text-forest transition-colors">{t.nav.why}</a>
            <a href="#check" className="hover:text-forest transition-colors">{t.nav.check}</a>
          </nav>

          {/* Controls: CTA & Language Selector */}
          <div className="flex items-center gap-3">
            {/* Global Language Selector (accessible on mobile & desktop) */}
            <div className="flex items-center p-1 bg-sage/60 rounded-xl border border-sage text-xs font-semibold text-forest" role="group" aria-label={t.nav.langSelect}>
              <button
                type="button"
                onClick={() => handleLanguageChange('EN')}
                className={`min-h-[44px] min-w-[44px] px-3 py-2 rounded-lg transition-all flex items-center justify-center ${
                  lang === 'EN' 
                    ? 'bg-white text-forest shadow-xs font-bold' 
                    : 'text-forest/70 hover:text-forest'
                }`}
                aria-pressed={lang === 'EN'}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => handleLanguageChange('BM')}
                className={`min-h-[44px] min-w-[44px] px-3 py-2 rounded-lg transition-all flex items-center justify-center ${
                  lang === 'BM' 
                    ? 'bg-white text-forest shadow-xs font-bold' 
                    : 'text-forest/70 hover:text-forest'
                }`}
                aria-pressed={lang === 'BM'}
              >
                BM
              </button>
            </div>

            {/* Header CTA Button */}
            <a 
              href="#check"
              className="bg-forest text-cream text-xs sm:text-sm font-semibold px-4 py-2 sm:px-5 sm:py-2.5 rounded-full hover:bg-forest-light active:scale-95 transition-all shadow-xs"
            >
              {t.nav.cta}
            </a>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1">
        {/* SECTION B — HERO / INTRODUCTION */}
        <section id="home" className="pt-12 sm:pt-20 pb-16 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Headlines & Introduction */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-sage/50 border border-sage text-forest text-xs font-semibold tracking-wide">
                <ShieldCheck className="w-3.5 h-3.5 text-forest" />
                <span>{t.hero.badge}</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem] font-extrabold text-forest tracking-tight leading-[1.15]">
                {t.hero.headlinePart1} <br />
                <span className="text-coral relative inline-block mt-1">
                  {t.hero.headlinePart2}
                  <svg className="absolute -bottom-1.5 left-0 w-full h-2.5 text-amber/60 -z-10" viewBox="0 0 100 12" preserveAspectRatio="none">
                    <path d="M0 6 Q 50 12 100 6" stroke="currentColor" strokeWidth="6" fill="transparent" strokeLinecap="round" />
                  </svg>
                </span>
              </h1>

              <p className="text-base sm:text-lg text-dark/80 leading-relaxed max-w-xl">
                {t.hero.subtext}
              </p>

              <div className="p-4 rounded-2xl bg-white/70 border border-sage/70 max-w-xl shadow-xs">
                <p className="text-sm font-medium text-forest/90 leading-relaxed">
                  {t.hero.productIntro}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <a 
                  href="#check"
                  className="bg-forest text-cream font-bold px-6 sm:px-7 py-3.5 rounded-2xl hover:bg-forest-light active:scale-[0.98] transition-all shadow-md shadow-forest/10 flex items-center gap-2.5 text-sm sm:text-base"
                >
                  <Search className="w-4 h-4" />
                  <span>{t.hero.primaryCta}</span>
                </a>
                <a 
                  href="#why"
                  className="bg-sage/40 text-forest font-semibold px-5 sm:px-6 py-3.5 rounded-2xl hover:bg-sage/70 active:scale-[0.98] transition-all text-sm sm:text-base border border-sage/60"
                >
                  {t.hero.secondaryCta}
                </a>
              </div>
            </div>

            {/* Right Column: Hero Visual Mockup Card */}
            <div className="lg:col-span-5 relative mt-4 lg:mt-0">
              <div className="relative mx-auto max-w-md bg-white rounded-3xl p-6 sm:p-7 shadow-xl shadow-forest/5 border border-sage">
                {/* Mock Chat Header */}
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-sage/40">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-sage/70 text-forest font-bold flex items-center justify-center text-sm">
                      HR
                    </div>
                    <div>
                      <div className="font-bold text-sm text-forest leading-tight">{t.hero.visualSenderName}</div>
                      <div className="text-[11px] text-dark/50">{t.hero.visualSenderTitle}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider bg-sage/40 text-forest px-2.5 py-1 rounded-full">
                    {t.hero.visualMessageHeader}
                  </span>
                </div>

                {/* Mock Message Bubble */}
                <div className="bg-cream/70 rounded-2xl p-4 border border-sage/40 text-xs sm:text-[13px] text-dark/90 leading-relaxed mb-5">
                  <p className="font-medium">
                    "{t.hero.visualMessageText}"
                  </p>
                </div>

                {/* Flag Highlights */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5 p-2 rounded-xl bg-coral/10 border border-coral/20 text-coral-dark text-xs font-semibold">
                    <CreditCard className="w-3.5 h-3.5 text-coral shrink-0" />
                    <span>{t.hero.visualTagFee}</span>
                  </div>
                  <div className="flex items-center gap-2.5 p-2 rounded-xl bg-coral/10 border border-coral/20 text-coral-dark text-xs font-semibold">
                    <FileText className="w-3.5 h-3.5 text-coral shrink-0" />
                    <span>{t.hero.visualTagIC}</span>
                  </div>
                  <div className="flex items-center gap-2.5 p-2 rounded-xl bg-amber/20 border border-amber/30 text-dark text-xs font-semibold">
                    <Clock className="w-3.5 h-3.5 text-yellow-700 shrink-0" />
                    <span>{t.hero.visualTagUrgent}</span>
                  </div>
                </div>

                {/* Central Visual Badge */}
                <div className="mt-6 pt-4 border-t border-sage/40 flex items-center justify-center">
                  <div className="bg-forest text-cream font-bold text-xs sm:text-sm px-4 py-2 rounded-full shadow-sm flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber animate-pulse"></span>
                    <span>{t.hero.visualPausePhrase}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION C — WHY SEMAK DULU? */}
        <section id="why" className="py-16 sm:py-20 bg-forest text-cream px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-14">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight mb-3">
                {t.why.title}
              </h2>
              <p className="text-cream/80 text-sm sm:text-base leading-relaxed">
                {t.why.subtitle}
              </p>
            </div>

            {/* Three Educational Cards */}
            <div className="grid md:grid-cols-3 gap-6">
              {/* Card 01 */}
              <div className="bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-7 hover:bg-white/10 transition-colors flex flex-col justify-between">
                <div>
                  <div className="w-11 h-11 rounded-2xl bg-amber/20 text-amber flex items-center justify-center mb-5">
                    <FileText className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-cream mb-2">
                    {t.why.card1Title}
                  </h3>
                  <p className="text-cream/70 text-sm leading-relaxed">
                    {t.why.card1Text}
                  </p>
                </div>
              </div>

              {/* Card 02 */}
              <div className="bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-7 hover:bg-white/10 transition-colors flex flex-col justify-between">
                <div>
                  <div className="w-11 h-11 rounded-2xl bg-coral/20 text-coral flex items-center justify-center mb-5">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-cream mb-2">
                    {t.why.card2Title}
                  </h3>
                  <p className="text-cream/70 text-sm leading-relaxed">
                    {t.why.card2Text}
                  </p>
                </div>
              </div>

              {/* Card 03 */}
              <div className="bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-7 hover:bg-white/10 transition-colors flex flex-col justify-between">
                <div>
                  <div className="w-11 h-11 rounded-2xl bg-sage/20 text-sage flex items-center justify-center mb-5">
                    <Clock className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-cream mb-2">
                    {t.why.card3Title}
                  </h3>
                  <p className="text-cream/70 text-sm leading-relaxed">
                    {t.why.card3Text}
                  </p>
                </div>
              </div>
            </div>

            {/* Visual Transition to Checker */}
            <div className="mt-12 text-center flex flex-col items-center justify-center gap-3">
              <p className="text-cream/70 text-sm font-medium">
                {t.why.bottomCtaText}
              </p>
              <a 
                href="#check"
                className="inline-flex items-center gap-2 text-amber font-bold text-sm hover:underline"
              >
                <span>{t.why.bottomCtaButton}</span>
                <ArrowDown className="w-4 h-4 animate-bounce" />
              </a>
            </div>
          </div>
        </section>

        {/* SECTION D — MAIN APPLICATION (ONLY TWO FEATURES) */}
        <section id="check" className="py-16 sm:py-24 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto">
            {/* Checker Header */}
            <div className="text-center mb-10">
              <span className="text-xs font-bold uppercase tracking-wider text-forest/70 bg-sage/40 px-3 py-1 rounded-full border border-sage/60">
                {t.checker.toolBadge}
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-forest mt-3 mb-2 tracking-tight">
                {t.checker.title}
              </h2>
              <p className="text-sm sm:text-base text-dark/70 max-w-xl mx-auto">
                {t.checker.subtitle}
              </p>
            </div>

            {/* Checker Container Card */}
            <div className="bg-white rounded-[2rem] p-6 sm:p-9 shadow-xl shadow-forest/5 border border-sage/60">
              {/* FEATURE 1: READ THE OFFER (INPUT) */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label htmlFor="offer-message" className="text-sm font-bold text-forest flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-forest" />
                    <span>{t.checker.inputLabel}</span>
                  </label>
                  <span className="text-[11px] text-dark/50 font-medium">
                    {t.checker.preserveOriginalText}
                  </span>
                </div>

                <textarea
                  id="offer-message"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={t.checker.placeholder}
                  className="w-full min-h-[160px] sm:min-h-[180px] p-4 sm:p-5 rounded-2xl border-2 border-sage/50 bg-cream/30 focus:bg-white focus:border-forest text-dark text-sm sm:text-base placeholder:text-dark/30 transition-all resize-y"
                  rows={5}
                />

                {/* Upload & Sample Controls Bar */}
                <div className="p-4 rounded-2xl bg-sage/20 border border-sage/40 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                  {/* Screenshot Upload / Preview */}
                  <div className="w-full md:w-auto">
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleImageUpload}
                      accept="image/png, image/jpeg, image/webp"
                      className="hidden"
                      id="screenshot-input"
                    />

                    {!imagePreview ? (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-forest bg-white px-3.5 py-2 rounded-xl border border-sage shadow-xs hover:bg-cream active:scale-95 transition-all"
                      >
                        <ImageIcon className="w-4 h-4 text-forest" />
                        <span>{t.checker.uploadButton}</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-3">
                        <img 
                          src={imagePreview} 
                          alt="Screenshot preview" 
                          className="w-12 h-12 rounded-xl object-cover border border-forest/20 shadow-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setImagePreview(null);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-coral bg-coral/10 hover:bg-coral/20 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>{t.checker.removeImage}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Sample Buttons for Demo */}
                  <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                    <button
                      type="button"
                      onClick={() => loadSample(SAMPLE_SUSPICIOUS)}
                      className="text-xs font-semibold px-3 py-2 rounded-xl bg-coral/10 text-coral-dark border border-coral/20 hover:bg-coral/20 transition-all"
                    >
                      {t.checker.sampleSuspicious}
                    </button>
                    <button
                      type="button"
                      onClick={() => loadSample(SAMPLE_CALMER)}
                      className="text-xs font-semibold px-3 py-2 rounded-xl bg-forest/10 text-forest border border-forest/20 hover:bg-forest/20 transition-all"
                    >
                      {t.checker.sampleCalmer}
                    </button>
                  </div>
                </div>

                {/* Primary Action Button (Check) & Clear */}
                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleCheck}
                    disabled={loading || (!inputText.trim() && !imagePreview)}
                    className="flex-1 bg-forest text-cream font-bold py-3.5 sm:py-4 rounded-2xl hover:bg-forest-light active:scale-[0.99] transition-all shadow-md shadow-forest/10 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-base"
                  >
                    {loading ? (
                      <>
                        <span className="w-4 h-4 border-2 border-cream/30 border-t-cream rounded-full animate-spin"></span>
                        <span>{t.checker.checkingButton}</span>
                      </>
                    ) : (
                      <>
                        <Search className="w-4 h-4 stroke-[2.5]" />
                        <span>{t.checker.checkButton}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={clearAll}
                    className="px-5 sm:px-6 py-3.5 sm:py-4 rounded-2xl font-bold text-forest bg-sage/40 hover:bg-sage/70 transition-all active:scale-95 text-sm sm:text-base border border-sage/60"
                  >
                    {t.checker.clearButton}
                  </button>
                </div>

                {/* Privacy Notice */}
                <p className="text-center text-xs text-dark/60 pt-2 flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-forest/70 shrink-0" />
                  <span>{t.checker.privacyNote}</span>
                </p>

                {/* Error Banner */}
                {errorMessage && (
                  <div className="p-4 rounded-2xl bg-coral/10 border border-coral/30 text-coral-dark text-sm font-medium flex items-start gap-3 mt-4">
                    <AlertTriangle className="w-5 h-5 text-coral shrink-0 mt-0.5" />
                    <p className="leading-relaxed">{errorMessage}</p>
                  </div>
                )}
              </div>

              {/* RESULTS SECTION (Feature 1 Output + Feature 2) */}
              <AnimatePresence>
                {result && (
                  <motion.div
                    id="analysis-results"
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35 }}
                    className="mt-10 pt-10 border-t border-sage space-y-10"
                  >
                    {/* FEATURE 1: ASSESSMENT RESULTS */}
                    <div className="space-y-6">
                      <div className="flex items-center gap-2 text-xs font-bold text-forest uppercase tracking-wider">
                        <span className="w-6 h-6 rounded-full bg-forest text-cream flex items-center justify-center text-[11px]">1</span>
                        <span>{t.results.feature1Title}</span>
                      </div>

                      {/* 1. Assessment Level Card */}
                      <div
                        className={`p-6 sm:p-7 rounded-3xl border-2 transition-all ${
                          result.level === 'high'
                            ? 'bg-coral/10 border-coral/40'
                            : result.level === 'mid'
                            ? 'bg-amber/15 border-amber/50'
                            : 'bg-sage/30 border-sage'
                        }`}
                      >
                        <div className="flex items-start gap-4">
                          <div className="shrink-0 mt-1">
                            {result.level === 'high' ? (
                              <div className="w-12 h-12 rounded-2xl bg-coral text-white flex items-center justify-center shadow-xs">
                                <ShieldAlert className="w-6 h-6" />
                              </div>
                            ) : result.level === 'mid' ? (
                              <div className="w-12 h-12 rounded-2xl bg-amber-dark text-dark flex items-center justify-center shadow-xs">
                                <AlertTriangle className="w-6 h-6" />
                              </div>
                            ) : (
                              <div className="w-12 h-12 rounded-2xl bg-forest text-cream flex items-center justify-center shadow-xs">
                                <ShieldCheck className="w-6 h-6" />
                              </div>
                            )}
                          </div>

                          <div className="space-y-1 flex-1">
                            {/* Level Name in Clear Written Words */}
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-xs font-black tracking-wider uppercase px-2.5 py-0.5 rounded-md ${
                                  result.level === 'high'
                                    ? 'bg-coral text-white'
                                    : result.level === 'mid'
                                    ? 'bg-amber text-dark'
                                    : 'bg-forest text-cream'
                                }`}
                              >
                                {result.level === 'high'
                                  ? t.results.levelHigh
                                  : result.level === 'mid'
                                  ? t.results.levelMid
                                  : t.results.levelLow}
                              </span>
                            </div>

                            {/* Headline */}
                            <h3 className="text-xl sm:text-2xl font-extrabold text-forest pt-1">
                              {result.level === 'high'
                                ? t.results.headlineHigh
                                : result.level === 'mid'
                                ? t.results.headlineMid
                                : t.results.headlineLow}
                            </h3>

                            {/* Brief Explanation */}
                            <p className="text-xs sm:text-sm text-dark/80 leading-relaxed pt-1">
                              {result.level === 'high'
                                ? t.results.descHigh
                                : result.level === 'mid'
                                ? t.results.descMid
                                : t.results.descLow}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* 2. What they are asking you to do */}
                      {result.asks && result.asks.length > 0 && (
                        <div className="space-y-3 pt-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-forest/80">
                            {t.results.askingTitle}
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {result.asks.map((ask, index) => (
                              <div
                                key={index}
                                className="inline-flex items-center gap-2 px-3 py-1.5 bg-cream rounded-xl border border-sage text-xs font-semibold text-forest shadow-2xs"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-forest"></span>
                                <span>{ask}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 3. Warning Signs (Quoted exact risky wording + explanation) */}
                      {result.flags && result.flags.length > 0 && (
                        <div className="space-y-3 pt-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-forest/80">
                            {t.results.flagsTitle}
                          </h4>
                          <div className="space-y-3">
                            {result.flags.map((flag, index) => (
                              <div
                                key={index}
                                className="p-4 rounded-2xl bg-white border border-sage/80 shadow-xs space-y-1.5"
                              >
                                <div className="text-xs font-mono font-bold text-coral-dark bg-coral/10 px-2.5 py-1 rounded-lg inline-block break-words max-w-full">
                                  "{flag.quote}"
                                </div>
                                <p className="text-xs sm:text-sm text-dark/80 leading-relaxed pt-1">
                                  {flag.reason}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* FEATURE 2: WRITE THE REPLY */}
                    <div className="pt-8 border-t border-sage space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs font-bold text-forest uppercase tracking-wider">
                          <span className="w-6 h-6 rounded-full bg-forest text-cream flex items-center justify-center text-[11px]">2</span>
                          <span>{t.results.feature2Title}</span>
                        </div>
                      </div>

                      <div className="p-5 sm:p-6 rounded-3xl bg-sage/20 border border-sage space-y-5">
                        {/* Multiple-Choice Reply Intention Selector */}
                        <div className="space-y-2.5">
                          <label className="block text-xs font-bold text-forest/80 uppercase tracking-wider">
                            {t.results.intentionLabel}
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            {/* Option 1: Accept / Show Interest */}
                            <button
                              type="button"
                              onClick={() => handleIntentionSelect('accept')}
                              disabled={generatingReply}
                              className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between gap-1.5 ${
                                replyIntention === 'accept'
                                  ? 'bg-forest text-cream border-forest shadow-sm'
                                  : 'bg-white/85 text-forest border-sage hover:bg-white active:scale-[0.99]'
                              } disabled:opacity-50`}
                            >
                              <div className="flex items-center justify-between w-full">
                                <span className="text-xs font-bold leading-tight">{t.results.intentionAccept}</span>
                                {replyIntention === 'accept' && <Check className="w-3.5 h-3.5 text-amber shrink-0" />}
                              </div>
                              <span className={`text-[11px] leading-relaxed ${replyIntention === 'accept' ? 'text-cream/80' : 'text-dark/65'}`}>
                                {t.results.intentionAcceptDesc}
                              </span>
                            </button>

                            {/* Option 2: Request More Information */}
                            <button
                              type="button"
                              onClick={() => handleIntentionSelect('request_info')}
                              disabled={generatingReply}
                              className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between gap-1.5 ${
                                replyIntention === 'request_info'
                                  ? 'bg-forest text-cream border-forest shadow-sm'
                                  : 'bg-white/85 text-forest border-sage hover:bg-white active:scale-[0.99]'
                              } disabled:opacity-50`}
                            >
                              <div className="flex items-center justify-between w-full">
                                <span className="text-xs font-bold leading-tight">{t.results.intentionInfo}</span>
                                {replyIntention === 'request_info' && <Check className="w-3.5 h-3.5 text-amber shrink-0" />}
                              </div>
                              <span className={`text-[11px] leading-relaxed ${replyIntention === 'request_info' ? 'text-cream/80' : 'text-dark/65'}`}>
                                {t.results.intentionInfoDesc}
                              </span>
                            </button>

                            {/* Option 3: Politely Reject */}
                            <button
                              type="button"
                              onClick={() => handleIntentionSelect('reject')}
                              disabled={generatingReply}
                              className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between gap-1.5 ${
                                replyIntention === 'reject'
                                  ? 'bg-forest text-cream border-forest shadow-sm'
                                  : 'bg-white/85 text-forest border-sage hover:bg-white active:scale-[0.99]'
                              } disabled:opacity-50`}
                            >
                              <div className="flex items-center justify-between w-full">
                                <span className="text-xs font-bold leading-tight">{t.results.intentionReject}</span>
                                {replyIntention === 'reject' && <Check className="w-3.5 h-3.5 text-amber shrink-0" />}
                              </div>
                              <span className={`text-[11px] leading-relaxed ${replyIntention === 'reject' ? 'text-cream/80' : 'text-dark/65'}`}>
                                {t.results.intentionRejectDesc}
                              </span>
                            </button>
                          </div>
                        </div>

                        {/* Top bar for Editable Textarea: Hint & Copy Button */}
                        <div className="flex items-center justify-between gap-3 pt-1">
                          <span className="text-xs font-medium text-dark/75">
                            {t.results.editableReplyHint}
                          </span>
                          <button
                            type="button"
                            onClick={copyReply}
                            disabled={generatingReply || !editableReply}
                            className="inline-flex items-center gap-1.5 bg-white text-forest text-xs font-bold px-3.5 py-1.5 rounded-xl border border-sage shadow-2xs hover:bg-forest hover:text-cream active:scale-95 transition-all disabled:opacity-40 shrink-0"
                          >
                            {copied ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-forest" />
                                <span>{t.results.copiedButton}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>{t.results.copyButton}</span>
                              </>
                            )}
                          </button>
                        </div>

                        {/* Loading State or Editable Textarea */}
                        {generatingReply ? (
                          <div className="p-10 rounded-2xl bg-white border border-sage/60 flex flex-col items-center justify-center gap-3 text-forest shadow-2xs">
                            <span className="w-5 h-5 border-2 border-forest/30 border-t-forest rounded-full animate-spin"></span>
                            <span className="text-xs font-semibold">{t.results.generatingReply}</span>
                          </div>
                        ) : (
                          <textarea
                            value={editableReply}
                            onChange={(e) => setEditableReply(e.target.value)}
                            rows={7}
                            className="w-full p-4 rounded-2xl bg-white border border-sage/60 text-xs sm:text-sm font-medium leading-relaxed text-dark focus:border-forest focus:outline-none transition-all resize-y shadow-2xs"
                            placeholder={t.results.replyCardLabel}
                          />
                        )}

                        {replyError && (
                          <div className="p-3.5 rounded-xl bg-coral/10 border border-coral/30 text-coral-dark text-xs font-medium flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-coral shrink-0" />
                            <span>{replyError}</span>
                          </div>
                        )}

                        {/* Mandatory Exact Disclaimer */}
                        <p className="text-[11px] sm:text-xs text-dark/60 text-center font-medium italic pt-1">
                          "{t.results.disclaimer}"
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </section>
      </main>

      {/* SECTION E — FOOTER */}
      <footer className="bg-forest text-cream py-12 px-4 sm:px-6 border-t border-forest-light">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          {/* Logo & Tagline */}
          <div className="space-y-1">
            <div className="flex items-center justify-center md:justify-start gap-2">
              <span className="font-bold text-lg text-cream">Semak Dulu</span>
              <span className="text-[10px] font-semibold bg-amber text-dark px-2 py-0.5 rounded-md">
                Malaysia
              </span>
            </div>
            <p className="text-xs text-sage/80 font-medium">
              {t.footer.tagline}
            </p>
            <p className="text-[11px] text-cream/50 pt-1">
              {t.footer.safetyReminder}
            </p>
          </div>

          {/* Navigation & Mission Statement */}
          <div className="flex flex-col items-center md:items-end gap-2 text-xs text-cream/70">
            <p>{t.footer.statement}</p>
            <a 
              href="#check" 
              className="text-amber font-semibold hover:underline inline-flex items-center gap-1.5 mt-1"
            >
              <span>{t.footer.backToChecker}</span>
              <Search className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
