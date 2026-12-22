import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Check,
  KeyRound,
  AlertTriangle,
  CheckCircle2,
  MessageSquare,
  Link2,
  Sparkles,
  ShieldCheck,
  Languages,
  Phone,
  Mail,
  X,
} from 'lucide-react';
import type { AnalysisResult, SupportedLanguage } from './types';
import { analyzeSubmission } from './lib/analyze';
import { LANGUAGE_OPTIONS, UI_STRINGS } from './lib/i18n';
import { SL_AUTHORITIES, type AuthorityContact } from './data/authorities';
import { CheckItLogo } from './components/CheckItLogo';
import { HighlightedMessage } from './components/HighlightedMessage';
import { UrlAnatomyCard } from './components/UrlAnatomyCard';
import { SandboxCard } from './components/SandboxCard';

type ViewMode = 'hero' | 'progress' | 'report';
type InfoModalType = 'privacy' | 'devs' | 'upcoming' | null;

const FRIENDLY_SIGNAL_LABELS: Record<string, string> = {
  SUBDOMAIN_SPOOFING: 'Fake Subdomain Trick',
  LOOKALIKE_DOMAIN: 'Lookalike Brand Name',
  INSECURE_HTTP: 'Unencrypted Link (HTTP)',
  RAW_IP_HOST: 'Raw IP Address Link',
  PUNYCODE_DOMAIN: 'Hidden Punycode Characters',
  HOMOGRAPH_CHARS: 'Lookalike Foreign Letters',
  URL_SHORTENER: 'Hidden Shortened Link',
  SUSPICIOUS_TLD: 'High-Risk Domain Ending',
  URGENCY_PRESSURE: 'Panic / Rush Pressure',
  CREDENTIAL_REQUEST: 'Asks for Password or OTP',
  FINANCIAL_BAIT: 'Money, Fee, or Prize Hook',
  OFF_PLATFORM_REDIRECT: 'Moves Chat to WhatsApp / Telegram',
  MALFORMED_URL: 'Broken or Unusual Link',
};

const QUICK_EXAMPLES: { id: string; label: string; text: string }[] = [
  {
    id: 'bank',
    label: 'Bank Alert',
    text: 'Your account is closing due to suspicious activity. Confirm your PIN at http://combank-secure.verify-login.xyz/auth to keep it active.',
  },
  {
    id: 'job',
    label: 'Fake Job Offer',
    text: 'Hi! We saw your profile and want to offer a part-time remote job paying LKR 8,000/day. Message us on Telegram via https://t.me/hr_fast_onboarding to start.',
  },
  {
    id: 'parcel',
    label: 'SL Post Fee',
    text: 'SL Post: Your parcel is held due to unpaid customs fee of LKR 450. Pay now at https://slpost-clearance.xyz/pay',
  },
  {
    id: 'otp',
    label: 'Legitimate OTP',
    text: 'Your bank OTP is 482910. Do not share this code with anyone. If you did not request it, call your bank or visit https://www.sampath.lk/help',
  },
];

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [splashFading, setSplashFading] = useState(false);

  const [view, setView] = useState<ViewMode>('hero');
  const [animStep, setAnimStep] = useState<1 | 2 | 3 | 4>(1);
  const [isTyping, setIsTyping] = useState(false);

  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [inputText, setInputText] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState<string>('');

  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [showKeyBar, setShowKeyBar] = useState(false);
  const [apiKeyOverride, setApiKeyOverride] = useState(() => {
    try {
      return sessionStorage.getItem('checkit_gemini_key') || '';
    } catch {
      return '';
    }
  });

  const [toast, setToast] = useState<string | null>(null);
  const [showExamples, setShowExamples] = useState(false);
  const [infoModal, setInfoModal] = useState<InfoModalType>(null);
  const [showDirectory, setShowDirectory] = useState(false);
  const [dirSearch, setDirSearch] = useState('');
  const [dirCat, setDirCat] = useState<'All' | AuthorityContact['cat']>('All');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const t = UI_STRINGS[language];

  const showToastMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  // Splash intro timer
  useEffect(() => {
    const fadeTimer = setTimeout(() => setSplashFading(true), 1700);
    const hideTimer = setTimeout(() => setShowSplash(false), 2150);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  const dismissSplash = () => {
    setSplashFading(true);
    setTimeout(() => setShowSplash(false), 250);
  };

  const resetToHome = () => {
    setView('hero');
    setResult(null);
    setInputText('');
    setImagePreview(null);
    setImageBase64(null);
    setImageMimeType(null);
    setImageFileName('');
    setIsTyping(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const runScan = useCallback(
    async (
      textToScan: string = inputText,
      imgB64: string | null = imageBase64,
      imgMime: string | null = imageMimeType,
      explicitKey?: string,
      explicitLang?: SupportedLanguage
    ) => {
      if (!textToScan.trim() && !imgB64) {
        showToastMsg('Paste a message, link, or screenshot first.');
        return;
      }

      const targetLang = explicitLang || language;
      setIsTyping(false);
      setView('progress');
      setAnimStep(1);

      const t2 = setTimeout(() => setAnimStep(2), 350);
      const t3 = setTimeout(() => setAnimStep(3), 800);

      try {
        const res = await analyzeSubmission({
          text: textToScan,
          imageBase64: imgB64,
          imageMimeType: imgMime,
          apiKeyOverride: explicitKey !== undefined ? explicitKey : apiKeyOverride,
          outputLanguage: targetLang,
        });
        setAnimStep(4);
        setResult(res);
        setTimeout(() => setView('report'), 280);
      } finally {
        clearTimeout(t2);
        clearTimeout(t3);
      }
    },
    [apiKeyOverride, imageBase64, imageMimeType, inputText, language]
  );

  const handleLanguageChange = (nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    if (view === 'report' && (inputText.trim() || imageBase64)) {
      void runScan(inputText, imageBase64, imageMimeType, undefined, nextLang);
    }
  };

  const handleImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) return;
      setImagePreview(dataUrl);
      setImageBase64(dataUrl.slice(commaIdx + 1));
      setImageMimeType(file.type);
      setImageFileName(file.name || 'Pasted screenshot');
    };
    reader.readAsDataURL(file);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          handleImageFile(file);
          showToastMsg('Screenshot attached');
          break;
        }
      }
    }
  };

  const removeScreenshot = () => {
    setImagePreview(null);
    setImageBase64(null);
    setImageMimeType(null);
    setImageFileName('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCopyWarning = async () => {
    if (!result) return;
    const warningText = [
      `[Check It Scam Alert — ${result.verdict.replace('_', ' ')} (${result.riskScore}/100)]`,
      `Summary: ${result.summary}`,
      `What they want: ${result.attackerGoal}`,
      `Next step: ${result.safeActions[0] ?? 'Do not click unknown links.'}`,
    ].join('\n');
    await navigator.clipboard.writeText(warningText);
    showToastMsg(t.copiedWarning);
  };

  const handleDownloadJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `check-it-report-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToastMsg('Exported JSON report');
  };

  // Safe signs for "Why Not / Safe Signs" card
  const safeSigns = useMemo(() => {
    if (!result) return [];
    const signs: { title: string; detail: string }[] = [];
    if (result.urlAnatomy.length === 0) {
      signs.push({ title: 'No Suspicious Links', detail: 'No clickable phishing URLs were detected in the text.' });
    } else if (result.urlAnatomy.every((u) => !u.suspicious)) {
      signs.push({
        title: 'Clean Domain Structure',
        detail: `Link points to ${result.urlAnatomy[0].rootDomain} with no fake subdomains or lookalike characters.`,
      });
    }
    if (!result.signals.some((s) => s.type === 'CREDENTIAL_REQUEST')) {
      signs.push({ title: 'No Password / OTP Harvest', detail: 'Does not directly ask you to reply with a PIN, password, or OTP.' });
    }
    if (!result.signals.some((s) => s.type === 'URGENCY_PRESSURE')) {
      signs.push({ title: 'No Panic Deadline', detail: 'Does not threaten an immediate 2-hour account lock.' });
    }
    if (result.verdict === 'SAFE' && signs.length === 0) {
      signs.push({ title: 'Verified Safe Pattern', detail: 'Both local rules and AI found no manipulative intent.' });
    }
    return signs;
  }, [result]);

  // Filtered Sri Lanka authorities
  const filteredAuthorities = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    return SL_AUTHORITIES.filter((a) => {
      const catOk = dirCat === 'All' || a.cat === dirCat;
      const qOk =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.phone.toLowerCase().includes(q) ||
        a.note.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [dirCat, dirSearch]);

  const topContacts = useMemo(() => SL_AUTHORITIES.slice(0, 2), []);

  const displayMessage = inputText.trim() || result?.extractedText || '';

  // Ring math for verdict card
  const ringRadius = 48;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = result ? ringCirc - (result.riskScore / 100) * ringCirc : ringCirc;
  const ringColor =
    result?.verdict === 'HIGH_RISK' ? '#FF453A' : result?.verdict === 'SUSPICIOUS' ? '#FFD60A' : '#32CFA0';

  const progressWidth = animStep === 1 ? '18%' : animStep === 2 ? '48%' : animStep === 3 ? '78%' : '100%';

  return (
    <div
      className={`min-h-screen ambient-bg flex flex-col text-[#F5F5F7] ${isTyping ? 'is-typing' : ''}`}
      onPaste={handlePaste}
    >
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-6 z-50 px-4 py-2.5 rounded-full glass-card border border-white/[0.12] text-xs font-semibold text-white shadow-2xl">
          {toast}
        </div>
      )}

      {/* Animated CheckIT Splash Screen */}
      {showSplash && (
        <div
          onClick={dismissSplash}
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-black p-6 transition-opacity duration-500 cursor-pointer ${
            splashFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="w-full max-w-2xl flex flex-col items-center justify-center">
            <CheckItLogo animated className="w-full max-w-[420px] h-auto overflow-visible" />
            <div className="tagline-wrap animate-tagline mt-5 text-center">
              <p className="text-base sm:text-lg font-medium tracking-wide text-[#A5A5A5]">
                See the bait before you bite
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Minimalist Frosted Top Bar */}
      <header className="focus-dim-target focus-dim-header sticky top-0 z-30 bg-black/70 backdrop-blur-xl border-b border-white/[0.08] no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={resetToHome}
            className="flex items-center gap-2 group active:scale-[0.97] transition-transform cursor-pointer"
            aria-label="Check It Home"
          >
            <CheckItLogo className="h-6 sm:h-7 w-auto overflow-visible" />
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            {view === 'report' && (
              <button
                type="button"
                onClick={resetToHome}
                className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-white/[0.08] hover:bg-white/[0.14] text-white transition-all active:scale-[0.96] cursor-pointer"
              >
                New Scan
              </button>
            )}

            {/* Apple-style Segmented Language Control */}
            <div className="inline-flex items-center p-0.5 rounded-full bg-white/[0.08] border border-white/[0.06] text-[11px] font-semibold">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleLanguageChange(opt.id)}
                  className={`px-2.5 py-1 rounded-full transition-all cursor-pointer ${
                    language === opt.id
                      ? 'bg-white text-black shadow-sm'
                      : 'text-[#AEAEB2] hover:text-white'
                  }`}
                >
                  {opt.short}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowKeyBar((v) => !v)}
              title="Set optional Gemini API key"
              className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                result?.engine === 'hybrid'
                  ? 'bg-[#32CFA0]/15 border-[#32CFA0]/40 text-[#32CFA0]'
                  : 'bg-white/[0.06] border-white/[0.08] text-[#AEAEB2] hover:text-white'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Optional Session API Key Drawer */}
        {showKeyBar && (
          <div className="border-t border-white/[0.08] bg-[#141416]/95 px-4 sm:px-6 py-3">
            <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center gap-3">
              <p className="text-xs text-[#AEAEB2] flex-1">
                <strong className="text-white">Gemini API Key (Optional):</strong> Uses your server{' '}
                <code className="px-1 py-0.5 rounded bg-white/[0.08] text-[#32CFA0]">.env.local</code> by default, or
                paste a session key here.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  value={apiKeyOverride}
                  onChange={(e) => {
                    const nextKey = e.target.value;
                    setApiKeyOverride(nextKey);
                    try {
                      if (nextKey.trim()) sessionStorage.setItem('checkit_gemini_key', nextKey.trim());
                      else sessionStorage.removeItem('checkit_gemini_key');
                    } catch {
                      // ignore
                    }
                  }}
                  placeholder="Paste Gemini API key..."
                  className="w-56 px-3.5 py-1.5 rounded-full bg-black/60 border border-white/[0.12] text-xs text-white placeholder:text-[#636366] focus:outline-none focus:border-[#32CFA0]"
                />
                <button
                  type="button"
                  onClick={() => {
                    setShowKeyBar(false);
                    if (view === 'report' && (inputText.trim() || imageBase64)) {
                      void runScan(inputText, imageBase64, imageMimeType, apiKeyOverride);
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-[#32CFA0] text-black text-xs font-semibold cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Print-only Header */}
      <div className="hidden print-only max-w-4xl mx-auto w-full px-6 pt-6 pb-2 border-b border-neutral-300">
        <h1 className="text-xl font-bold text-black">Check It — Phishing &amp; Scam Report</h1>
        <p className="text-xs text-neutral-600">
          Generated {result ? new Date(result.analyzedAt).toLocaleString() : new Date().toLocaleString()}
        </p>
      </div>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col justify-center">
        {/* ============================================================
            VIEW 1: CLEAN MINIMALIST INPUT BAR
           ============================================================ */}
        {view === 'hero' && (
          <section className="w-full max-w-2xl mx-auto flex flex-col items-center justify-center py-8 sm:py-16 reveal-up">
            <div className="focus-dim-target focus-dim-hero text-center mb-8 space-y-2.5">
              <h1 className="text-4xl sm:text-[52px] font-bold tracking-[-0.03em] leading-[1.08] text-white">
                Think before you click.
              </h1>
              <p className="text-[15px] sm:text-[17px] text-[#8E8E93] font-normal">
                Paste a suspicious SMS, link, email, or drop a screenshot.
              </p>
            </div>

            {/* Orbiting Mint Glow Composer */}
            <div className="composer-shell w-full">
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleImageFile(file);
                }}
                className="relative z-10 w-full rounded-[27.5px] bg-[#141416]/95 backdrop-blur-2xl p-3.5 sm:p-4 transition-all duration-300"
              >
                {/* Screenshot preview chip */}
                {imagePreview && (
                  <div className="mb-3 flex items-center gap-3 p-2 pr-2.5 rounded-2xl glass-inset">
                    <img
                      src={imagePreview}
                      alt="Screenshot preview"
                      className="w-10 h-10 rounded-xl object-cover border border-white/10"
                    />
                    <span className="text-xs font-medium text-white truncate flex-1">{imageFileName}</span>
                    <button
                      type="button"
                      onClick={removeScreenshot}
                      className="w-6 h-6 rounded-full bg-white/10 hover:bg-[#FF453A] text-white flex items-center justify-center text-sm leading-none transition-colors cursor-pointer"
                      aria-label="Remove screenshot"
                    >
                      ×
                    </button>
                  </div>
                )}

                <textarea
                  rows={2}
                  maxLength={4000}
                  value={inputText}
                  onFocus={() => setIsTyping(true)}
                  onBlur={() => setIsTyping(false)}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                      e.preventDefault();
                      void runScan();
                    }
                  }}
                  placeholder="Type your scam message, link, or anything..."
                  className="w-full resize-none bg-transparent text-[15px] sm:text-base text-white placeholder:text-[#636366] focus:outline-none px-2 py-1 leading-relaxed"
                />

                <div className="flex items-center justify-between pt-3 mt-1.5 border-t border-white/[0.08]">
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      id="screenshot-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageFile(file);
                      }}
                    />
                    <label
                      htmlFor="screenshot-upload"
                      className="cursor-pointer w-9 h-9 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-white flex items-center justify-center transition-all active:scale-[0.94]"
                      title="Attach screenshot (or press Ctrl+V)"
                    >
                      <Plus className="w-4 h-4" />
                    </label>

                    <button
                      type="button"
                      onClick={() => setShowExamples((v) => !v)}
                      className="px-3.5 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[#AEAEB2] hover:text-white text-xs font-medium transition-all active:scale-[0.96] cursor-pointer"
                    >
                      Try examples
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => void runScan()}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#32CFA0] hover:bg-[#3CE0AE] text-black text-[13px] font-semibold transition-all active:scale-[0.95] shadow-[0_4px_16px_rgba(50,207,160,0.28)] cursor-pointer"
                  >
                    <Check className="w-4 h-4 stroke-[2.6]" />
                    <span>Analyse</span>
                  </button>
                </div>
              </div>
            </div>

            {showExamples && (
              <div className="w-full mt-4 flex flex-wrap justify-center gap-2 reveal-up">
                {QUICK_EXAMPLES.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      setInputText(ex.text);
                      setShowExamples(false);
                      void runScan(ex.text, null, null);
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-xs font-medium text-[#D1D1D6] hover:text-white transition-all active:scale-[0.96] cursor-pointer"
                  >
                    {ex.label}
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ============================================================
            VIEW 2: ANIMATED 4-STEP ICON PROGRESS
           ============================================================ */}
        {view === 'progress' && (
          <section className="w-full max-w-2xl mx-auto py-14 flex flex-col items-center morph-view">
            <div className="grid grid-cols-4 gap-3 sm:gap-6 w-full items-start">
              {[
                { id: 1, label: 'Reading', Icon: MessageSquare },
                { id: 2, label: 'Link & Sandbox', Icon: Link2 },
                { id: 3, label: 'AI Check', Icon: Sparkles },
                { id: 4, label: 'Verdict', Icon: ShieldCheck },
              ].map(({ id, label, Icon }) => {
                const active = animStep === id;
                const done = animStep > id;
                return (
                  <div key={id} className="flex flex-col items-center text-center gap-2.5">
                    <div
                      className={`w-14 h-14 rounded-2xl glass-card flex items-center justify-center transition-all duration-300 ${
                        active
                          ? 'step-active-icon bg-[#32CFA0]/15 border-[#32CFA0]/60 text-[#32CFA0]'
                          : done
                            ? 'bg-[#32CFA0]/15 border-[#32CFA0]/40 text-[#32CFA0]'
                            : 'text-[#8E8E93]'
                      }`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <span
                      className={`text-xs font-medium transition-colors ${
                        active || done ? 'text-white' : 'text-[#8E8E93]'
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="w-full h-1 bg-white/[0.08] rounded-full mt-9 overflow-hidden">
              <div
                className="h-full bg-[#32CFA0] rounded-full transition-all duration-500 ease-out"
                style={{ width: progressWidth }}
              />
            </div>
          </section>
        )}

        {/* ============================================================
            VIEW 3: SPLIT GLASS REPORT
           ============================================================ */}
        {view === 'report' && result && (
          <section className="w-full morph-view">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* LEFT SIDE: Animated Risk Ring & Verdict */}
              <div className="lg:col-span-4 rounded-[28px] glass-card p-6 flex flex-col items-center justify-center text-center gap-5">
                <div className="relative w-44 h-44 sm:w-52 sm:h-52 shrink-0 flex items-center justify-center mt-auto">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r={ringRadius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
                    <circle
                      className="risk-ring-progress"
                      cx="60"
                      cy="60"
                      r={ringRadius}
                      fill="none"
                      stroke={ringColor}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={ringOffset}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[54px] font-bold text-white leading-none tracking-[-0.04em]">
                      {result.riskScore}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8E8E93] mt-1.5">
                      Risk / 100
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5 max-w-xs">
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <span
                      className={`inline-flex items-center px-3.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider border ${
                        result.verdict === 'HIGH_RISK'
                          ? 'bg-[#FF453A]/15 text-[#FF453A] border-[#FF453A]/25'
                          : result.verdict === 'SUSPICIOUS'
                            ? 'bg-[#FFD60A]/15 text-[#FFD60A] border-[#FFD60A]/25'
                            : 'bg-[#32CFA0]/15 text-[#32CFA0] border-[#32CFA0]/25'
                      }`}
                    >
                      {result.verdict === 'HIGH_RISK'
                        ? t.verdictDanger
                        : result.verdict === 'SUSPICIOUS'
                          ? t.verdictCaution
                          : t.verdictSafe}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-medium text-[#AEAEB2]">
                    <span className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.08]">
                      {result.engine === 'hybrid' ? `Hybrid (${result.modelUsed || 'Gemini'})` : 'Local Forensics'}
                    </span>
                    {result.detectedLanguage && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.08]">
                        <Languages className="w-2.5 h-2.5 text-[#32CFA0]" />
                        {result.detectedLanguage}
                      </span>
                    )}
                  </div>

                  <p className="text-[15px] font-medium text-[#E5E5EA] leading-snug">{result.summary}</p>
                  {result.fallbackNotice && (
                    <p className="text-[11px] text-[#FFD60A]">{result.fallbackNotice}</p>
                  )}
                </div>

                {/* Compact Actions */}
                <div className="pt-4 mt-auto border-t border-white/[0.08] w-full flex flex-wrap items-center justify-center gap-2 no-print">
                  <button
                    type="button"
                    onClick={() => void handleCopyWarning()}
                    className="px-4 py-2 rounded-full bg-white hover:bg-[#E5E5EA] text-black text-xs font-semibold transition-all active:scale-[0.96] cursor-pointer"
                  >
                    Copy Warning
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    className="px-3.5 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-white text-xs font-medium transition-all active:scale-[0.96] cursor-pointer"
                  >
                    JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-white text-xs font-medium transition-all active:scale-[0.96] cursor-pointer"
                  >
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={resetToHome}
                    className="px-3.5 py-2 rounded-full border border-[#32CFA0]/40 text-[#32CFA0] hover:bg-[#32CFA0]/10 text-xs font-medium transition-all active:scale-[0.96] cursor-pointer"
                  >
                    New
                  </button>
                </div>
              </div>

              {/* RIGHT SIDE: Evidence Grid */}
              <div className="lg:col-span-8 flex flex-col gap-4">
                {/* Top Right: Why Flagged vs Safe Signs & Sandbox */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* WHY IT'S FLAGGED (Forensics + Gemini AI Tactics) */}
                  <div className="rounded-[24px] glass-card p-5 flex flex-col gap-3 max-h-[340px] overflow-y-auto">
                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="w-7 h-7 rounded-xl bg-[#FF453A]/15 text-[#FF453A] flex items-center justify-center">
                        <AlertTriangle className="w-3.5 h-3.5" />
                      </div>
                      <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-white">
                        Why It&apos;s Flagged
                      </h2>
                    </div>

                    <div className="space-y-2">
                      {result.aiTactics.map((tactic, i) => (
                        <div key={`ai-${i}`} className="p-3 rounded-2xl glass-inset space-y-1 text-xs">
                          <div className="font-semibold text-white">{tactic.label}</div>
                          {tactic.quote && (
                            <div className="text-[11px] italic text-[#32CFA0] truncate">“{tactic.quote}”</div>
                          )}
                          <p className="text-[11px] text-[#AEAEB2] leading-snug">{tactic.explanation}</p>
                        </div>
                      ))}

                      {result.signals.map((sig, i) => (
                        <div key={`sig-${i}`} className="p-3 rounded-2xl glass-inset space-y-0.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-white">
                              {FRIENDLY_SIGNAL_LABELS[sig.type] || sig.type.replace(/_/g, ' ')}
                            </span>
                            <span
                              className={`text-[10px] font-semibold uppercase ${
                                sig.severity === 'high' ? 'text-[#FF453A]' : 'text-[#FFD60A]'
                              }`}
                            >
                              {sig.severity}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#8E8E93]">{sig.detail}</p>
                        </div>
                      ))}

                      {result.aiTactics.length === 0 && result.signals.length === 0 && (
                        <p className="p-3 rounded-2xl glass-inset text-xs text-[#8E8E93]">
                          No phishing red flags or manipulation tactics detected.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* SAFE SIGNS + LIVE REDIRECT & DOM SANDBOX */}
                  <div className="rounded-[24px] glass-card p-5 flex flex-col gap-3 max-h-[340px] overflow-y-auto">
                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="w-7 h-7 rounded-xl bg-[#32CFA0]/15 text-[#32CFA0] flex items-center justify-center">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </div>
                      <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-white">
                        {result.sandboxReport ? 'Sandbox & Safe Signs' : 'Safe Signs'}
                      </h2>
                    </div>

                    {result.sandboxReport && <SandboxCard report={result.sandboxReport} />}

                    <div className="space-y-2">
                      {safeSigns.map((s, i) => (
                        <div key={i} className="p-3 rounded-2xl glass-inset space-y-0.5 text-xs">
                          <div className="font-semibold text-[#6EE7C3]">{s.title}</div>
                          <p className="text-[11px] text-[#AEAEB2]">{s.detail}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bottom Right: Message X-Ray + URL Bar | Action Steps + Sri Lanka Reporting */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-[24px] glass-card p-5 space-y-3">
                    {displayMessage ? (
                      <HighlightedMessage
                        text={displayMessage}
                        spans={result.flaggedSpans}
                        isExtractedFromImage={!inputText.trim() && Boolean(result.extractedText)}
                      />
                    ) : (
                      <p className="text-xs text-[#8E8E93]">No text extracted.</p>
                    )}
                    <UrlAnatomyCard urls={result.urlAnatomy} />
                  </div>

                  <div className="rounded-[24px] glass-card p-5 space-y-3.5">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8E8E93] mb-1">
                        {t.ifComply}
                      </div>
                      <p className="text-[13px] font-medium text-white leading-snug">{result.simulationPreview}</p>
                    </div>

                    <div className="pt-3 border-t border-white/[0.08]">
                      <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8E8E93] mb-2">
                        {t.nextSteps}
                      </div>
                      <ol className="space-y-1.5 text-[13px] text-[#E5E5EA] list-decimal list-inside">
                        {result.safeActions.map((act, i) => (
                          <li key={i} className="leading-snug">
                            {act}
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="pt-3 border-t border-white/[0.08] space-y-2 no-print">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#32CFA0]">
                          Report in Sri Lanka
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowDirectory(true)}
                          className="text-[11px] font-semibold text-white/80 hover:text-[#32CFA0] transition-colors cursor-pointer"
                        >
                          View all contacts →
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-1.5">
                        {topContacts.map((c, idx) => (
                          <div
                            key={idx}
                            className="px-3 py-2 rounded-xl glass-inset flex items-center justify-between gap-2 text-[11px]"
                          >
                            <span className="font-semibold text-white truncate">{c.name}</span>
                            <span className="text-[#32CFA0] font-mono shrink-0">{c.phone}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Minimalist Frosted Footer */}
      <footer className="w-full border-t border-white/[0.08] bg-black/50 backdrop-blur-xl no-print mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 grid grid-cols-1 md:grid-cols-3 items-center gap-3 text-xs">
          <div className="flex justify-center md:justify-start">
            <button
              type="button"
              onClick={() => setInfoModal('upcoming')}
              className="group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] transition-all active:scale-[0.97] cursor-pointer"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#32CFA0] animate-pulse" />
              <span className="text-[11px] font-semibold text-white tracking-wide">New</span>
            </button>
          </div>

          <div className="flex items-center justify-center gap-5 text-[11px] font-medium text-[#8E8E93]">
            <button
              type="button"
              onClick={() => setInfoModal('privacy')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setInfoModal('devs')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Developers
            </button>
            <button
              type="button"
              onClick={() => setInfoModal('upcoming')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Upcoming
            </button>
          </div>

          <div className="hidden md:block" />
        </div>
      </footer>

      {/* Sri Lanka Authorities Directory Modal */}
      {showDirectory && (
        <div
          onClick={() => setShowDirectory(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xl flex items-center justify-center p-4 no-print"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[85vh] rounded-[28px] glass-card flex flex-col overflow-hidden border border-white/[0.1] shadow-2xl"
          >
            <div className="p-5 border-b border-white/[0.08] flex items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-white">Sri Lanka Reporting Authorities</h3>
                <p className="text-xs text-[#8E8E93] mt-0.5">
                  Official cybercrime, emergency, banking, telecom &amp; consumer hotlines
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDirectory(false)}
                className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 border-b border-white/[0.08] flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <input
                type="text"
                value={dirSearch}
                onChange={(e) => setDirSearch(e.target.value)}
                placeholder="Search banks, cybercrime, telecom, hotline..."
                className="flex-1 px-4 py-2 rounded-full bg-white/[0.06] border border-white/[0.08] text-xs text-white placeholder:text-[#636366] focus:outline-none focus:border-[#32CFA0]/60"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {(['All', 'Cyber & Police', 'Banks', 'Telecom & Post', 'Consumer & Jobs'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setDirCat(cat)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                      dirCat === cat ? 'bg-white text-black' : 'bg-white/[0.06] text-[#AEAEB2] hover:text-white'
                    }`}
                  >
                    {cat === 'Cyber & Police'
                      ? 'Cyber'
                      : cat === 'Telecom & Post'
                        ? 'Telecom'
                        : cat === 'Consumer & Jobs'
                          ? 'Consumer'
                          : cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredAuthorities.map((auth, idx) => (
                <div key={idx} className="p-4 rounded-2xl glass-inset space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">{auth.name}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.06] text-[#AEAEB2]">
                      {auth.cat}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8E8E93]">{auth.note}</p>
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-[#32CFA0] font-mono">
                      <Phone className="w-3 h-3" />
                      {auth.phone}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#AEAEB2]">
                      <Mail className="w-3 h-3" />
                      {auth.email}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Privacy / Developers / Upcoming Modal */}
      {infoModal && (
        <div
          onClick={() => setInfoModal(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xl flex items-center justify-center p-4 no-print"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[85vh] rounded-[28px] glass-card flex flex-col overflow-hidden border border-white/[0.1] shadow-2xl"
          >
            <div className="p-5 border-b border-white/[0.08] flex items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {infoModal === 'privacy'
                    ? 'Privacy Policy'
                    : infoModal === 'devs'
                      ? 'Core Team'
                      : 'Coming Soon to Check It'}
                </h3>
                <p className="text-xs text-[#8E8E93] mt-0.5">
                  {infoModal === 'privacy'
                    ? 'How Check It handles your messages and screenshots'
                    : infoModal === 'devs'
                      ? 'Dharmaraja College, Kandy'
                      : 'Planned expansions beyond Stage 01'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto">
              {infoModal === 'privacy' && (
                <div className="space-y-3 text-xs leading-relaxed text-[#AEAEB2]">
                  <div className="text-[11px] font-medium text-[#8E8E93]">Effective 22 December 2026</div>

                  <div className="p-3.5 rounded-2xl bg-[#FFD60A]/10 border border-[#FFD60A]/30 space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#FFD60A]">
                      Remove Private Details Before You Scan
                    </div>
                    <p className="text-[#F5F5F7]">
                      Hide PINs, OTPs, passwords, card and account numbers, and ID numbers, especially in screenshots.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl glass-inset space-y-3">
                    <div>
                      <h4 className="font-semibold text-white mb-0.5">1. What we process</h4>
                      <p>
                        The messages, links and screenshots you submit. These may contain names, phone numbers, account
                        details or other personal information, about you or other people. We use them only to check for
                        scams and show you a report.
                      </p>
                    </div>

                    <div>
                      <h4 className="font-semibold text-white mb-0.5">2. AI analysis</h4>
                      <p>
                        When you tap Analyse, your text and any screenshot are sent to Google’s Gemini API, which may
                        process them outside Sri Lanka. On Google’s free service, Google may use this content and the
                        responses to improve its products, and human reviewers may read it. Google’s own terms apply.
                      </p>
                    </div>

                    <div>
                      <h4 className="font-semibold text-white mb-0.5">3. Storage</h4>
                      <p>
                        Checkit has no user database and does not save your scans. The report stays in the page until
                        you reload or close it. Google, and our hosting provider, may keep data or logs under their own
                        policies.
                      </p>
                    </div>

                    <div>
                      <h4 className="font-semibold text-white mb-0.5">4. Other services</h4>
                      <p>
                        Checkit loads Tailwind CSS from its delivery network and fonts from Google Fonts. These
                        providers receive technical details such as your IP address and browser type.
                      </p>
                    </div>

                    <div>
                      <h4 className="font-semibold text-white mb-0.5">5. Cookies and accounts</h4>
                      <p>
                        No account is needed. Checkit’s own code sets no cookies, uses no browser storage and runs no
                        analytics.
                      </p>
                    </div>

                    <div>
                      <h4 className="font-semibold text-white mb-0.5">6. Copies you make</h4>
                      <p>
                        Copied warnings, JSON exports and PDFs stay on your device unless you share them. A JSON export
                        includes the full message text.
                      </p>
                    </div>

                    <div>
                      <h4 className="font-semibold text-white mb-0.5">7. Your choices</h4>
                      <p>
                        You can choose not to submit anything. To ask about your data or raise a concern, contact us.
                        We handle personal data with regard to Sri Lanka’s Personal Data Protection Act, No. 9 of 2022,
                        as amended.
                      </p>
                    </div>

                    <div>
                      <h4 className="font-semibold text-white mb-0.5">8. Young users</h4>
                      <p>
                        If you are under 18, ask a parent, guardian or teacher before submitting a message that
                        contains personal details.
                      </p>
                    </div>

                    <div>
                      <h4 className="font-semibold text-white mb-0.5">9. Changes</h4>
                      <p>We will update the date above whenever this policy changes.</p>
                    </div>

                    <div className="pt-2 border-t border-white/[0.08] text-white font-medium">
                      Contact: <span className="text-[#32CFA0]">dulajbandara28@gmail.com</span>
                    </div>
                  </div>
                </div>
              )}

              {infoModal === 'devs' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      initial: 'N',
                      name: 'Nadil Kalpana',
                      role: 'Main Programmer',
                      grad: 'from-[#3EE0AF] to-[#1B8A68] text-black',
                      roleColor: 'text-[#32CFA0]',
                    },
                    {
                      initial: 'D',
                      name: 'Dulaj Bandara',
                      role: 'UI Designer & Researcher',
                      grad: 'from-[#60A5FA] to-[#2563EB] text-white',
                      roleColor: 'text-blue-400',
                    },
                    {
                      initial: 'J',
                      name: 'Jovindu Bandara',
                      role: 'Researcher',
                      grad: 'from-[#C084FC] to-[#7C3AED] text-white',
                      roleColor: 'text-purple-400',
                    },
                  ].map((dev) => (
                    <div
                      key={dev.name}
                      className="p-5 rounded-2xl glass-inset flex flex-col items-center text-center gap-2.5 border border-white/[0.06]"
                    >
                      <div
                        className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${dev.grad} text-xl font-extrabold flex items-center justify-center`}
                      >
                        {dev.initial}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white">{dev.name}</div>
                        <div className={`text-[11px] font-semibold mt-0.5 ${dev.roleColor}`}>{dev.role}</div>
                        <div className="text-[10px] text-[#8E8E93] mt-1">Dharmaraja College, Kandy</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {infoModal === 'upcoming' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      title: 'Chrome Extension',
                      desc: 'Warns you right inside your browser before you click a phishing link or type into a fake bank login.',
                    },
                    {
                      title: 'Mobile Overlay App',
                      desc: 'A lightweight floating scanner on smartphones to check SMS, WhatsApp, and payment screens on top of any app.',
                    },
                    {
                      title: 'Messaging Assistant',
                      desc: 'Forward any suspicious text, link, or screenshot to our WhatsApp/Telegram assistant for an instant check.',
                    },
                  ].map((item) => (
                    <div key={item.title} className="p-4 rounded-2xl glass-inset space-y-2 border border-white/[0.06]">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#32CFA0]/15 text-[#32CFA0]">
                        Planned
                      </span>
                      <div className="text-sm font-bold text-white">{item.title}</div>
                      <p className="text-xs text-[#AEAEB2] leading-relaxed">{item.desc}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
