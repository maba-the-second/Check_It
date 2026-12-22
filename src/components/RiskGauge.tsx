import { ShieldAlert, ShieldCheck, ShieldQuestion, Cpu, Sparkles, Languages } from 'lucide-react';
import type { AnalysisResult, SupportedLanguage } from '../types';
import { UI_STRINGS } from '../lib/i18n';

interface RiskGaugeProps {
  result: AnalysisResult;
  language: SupportedLanguage;
}

export function RiskGauge({ result, language }: RiskGaugeProps) {
  const { verdict, riskScore, confidence, engine, modelUsed, detectedLanguage } = result;
  const t = UI_STRINGS[language];

  const theme =
    verdict === 'HIGH_RISK'
      ? {
          ring: '#f43f5e',
          bg: 'bg-gradient-to-br from-rose-500/15 via-slate-900/90 to-slate-900 border-rose-500/40',
          text: 'text-rose-400',
          badge: 'bg-rose-500/20 text-rose-200 border-rose-500/40',
          headline: t.verdictDanger,
          Icon: ShieldAlert,
        }
      : verdict === 'SUSPICIOUS'
        ? {
            ring: '#f59e0b',
            bg: 'bg-gradient-to-br from-amber-500/15 via-slate-900/90 to-slate-900 border-amber-500/40',
            text: 'text-amber-400',
            badge: 'bg-amber-500/20 text-amber-200 border-amber-500/40',
            headline: t.verdictCaution,
            Icon: ShieldQuestion,
          }
        : {
            ring: '#10b981',
            bg: 'bg-gradient-to-br from-emerald-500/15 via-slate-900/90 to-slate-900 border-emerald-500/40',
            text: 'text-emerald-400',
            badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40',
            headline: t.verdictSafe,
            Icon: ShieldCheck,
          };

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (riskScore / 100) * circumference;
  const Icon = theme.Icon;

  return (
    <div className={`print-card rounded-2xl border p-5 sm:p-6 ${theme.bg} transition-all`}>
      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
        {/* Radial Risk Score */}
        <div className="relative flex-shrink-0 w-28 h-28 flex items-center justify-center mx-auto sm:mx-0">
          <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="currentColor"
              className="text-slate-800"
              strokeWidth="9"
            />
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={theme.ring}
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-all duration-700 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-2xl font-bold tracking-tight ${theme.text}`}>{riskScore}</span>
            <span className="text-[10px] uppercase tracking-wider text-slate-400">Risk / 100</span>
          </div>
        </div>

        {/* Plain-English / Localized Verdict */}
        <div className="flex-1 min-w-0 space-y-2.5 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${theme.badge}`}>
              <Icon className="w-3.5 h-3.5" />
              {theme.headline}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-950/80 text-slate-300 border border-slate-700">
              {engine === 'hybrid' ? (
                <>
                  <Sparkles className="w-3 h-3 text-cyan-400" />
                  Hybrid AI ({modelUsed || 'Gemini'})
                </>
              ) : (
                <>
                  <Cpu className="w-3 h-3 text-amber-400" />
                  Local Forensics Only
                </>
              )}
            </span>
            {detectedLanguage && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-500/15 text-indigo-200 border border-indigo-500/35">
                <Languages className="w-3 h-3 text-indigo-300" />
                {detectedLanguage}
              </span>
            )}
          </div>

          <p className="text-base sm:text-lg font-semibold text-white leading-snug">{result.summary}</p>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-xs text-slate-300">
            <span>
              <strong className="text-slate-400 font-medium">{t.senderWants}</strong> {result.attackerGoal}
            </span>
            <span className="text-slate-500">•</span>
            <span className="capitalize text-slate-400">Confidence: {confidence}</span>
          </div>
        </div>
      </div>

      {result.fallbackNotice && (
        <div className="mt-4 pt-3 border-t border-slate-700/60 text-xs text-amber-300/90 flex items-center gap-2">
          <Cpu className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{result.fallbackNotice}</span>
        </div>
      )}
    </div>
  );
}
