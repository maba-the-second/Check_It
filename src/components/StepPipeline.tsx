import { Check, ClipboardPaste, Cpu, Brain, ShieldCheck, Loader2 } from 'lucide-react';
import type { SupportedLanguage } from '../types';
import { UI_STRINGS } from '../lib/i18n';

export type PipelineStep = 1 | 2 | 3 | 4;

interface StepPipelineProps {
  currentStep: PipelineStep;
  isScanning: boolean;
  hasResult: boolean;
  language: SupportedLanguage;
  onStepClick?: (step: PipelineStep) => void;
}

const STEP_ICONS = {
  1: ClipboardPaste,
  2: Cpu,
  3: Brain,
  4: ShieldCheck,
};

export function StepPipeline({ currentStep, isScanning, hasResult, language, onStepClick }: StepPipelineProps) {
  const t = UI_STRINGS[language];
  const stepIds: PipelineStep[] = [1, 2, 3, 4];

  return (
    <div className="no-print rounded-2xl border border-slate-800/90 bg-slate-900/60 p-3 sm:p-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {stepIds.map((id) => {
          const isCompleted = hasResult ? true : id < currentStep;
          const isActive = isScanning ? id === currentStep : !hasResult && id === 1;
          const isHighlighted = hasResult && id === currentStep;
          const Icon = STEP_ICONS[id];
          const copy = t.steps[id];

          return (
            <button
              key={id}
              type="button"
              onClick={() => onStepClick?.(id)}
              className={`group relative flex items-center gap-3 rounded-xl border p-2.5 sm:p-3 text-left transition-all cursor-pointer ${
                isActive
                  ? 'border-cyan-500/70 bg-cyan-500/10 shadow-sm shadow-cyan-500/15'
                  : isHighlighted
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : isCompleted
                      ? 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                      : 'border-slate-800/70 bg-slate-950/40 opacity-70 hover:opacity-100'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold transition-colors ${
                  isActive
                    ? 'bg-cyan-500 text-slate-950'
                    : isCompleted
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-slate-800 text-slate-400'
                }`}
              >
                {isActive && isScanning ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isCompleted && !isActive ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Icon className="w-4 h-4" />
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Step {id}
                  </span>
                </div>
                <div className="text-xs sm:text-sm font-semibold text-slate-100 truncate">{copy.title}</div>
                <div className="text-[11px] text-slate-400 truncate hidden sm:block">{copy.subtitle}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
