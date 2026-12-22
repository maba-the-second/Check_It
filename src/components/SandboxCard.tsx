import { ArrowRight, QrCode, ShieldAlert, ShieldCheck, Radio } from 'lucide-react';
import type { SandboxReport } from '../types';

interface SandboxCardProps {
  report: SandboxReport;
}

export function SandboxCard({ report }: SandboxCardProps) {
  const isLive = report.mode === 'live';

  return (
    <div className="p-3.5 rounded-2xl glass-inset space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8E8E93]">
          Safe Redirect &amp; DOM Sandbox
        </span>
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
            isLive ? 'bg-[#32CFA0]/15 text-[#32CFA0]' : 'bg-white/[0.08] text-[#AEAEB2]'
          }`}
        >
          <Radio className="w-2.5 h-2.5" />
          {isLive ? 'Live Detonation' : 'Demo Sandbox'}
        </span>
      </div>

      {/* Hop-by-hop chain */}
      <div className="flex flex-wrap items-center gap-1.5">
        {report.hops.map((hop, idx) => (
          <div key={hop.step} className="flex items-center gap-1.5 max-w-full">
            <div className="px-2.5 py-1.5 rounded-xl bg-white/[0.05] border border-white/[0.08] text-[11px] max-w-[190px]">
              <div className="flex items-center gap-1.5 text-[9px] font-semibold text-[#8E8E93]">
                <span>Hop {hop.step}</span>
                <span>•</span>
                <span>{hop.status}</span>
                {hop.isCrossDomain && <span className="text-[#FF453A]">Switch</span>}
              </div>
              <div className="font-mono text-white truncate" title={hop.url}>
                {hop.host}
              </div>
            </div>
            {idx < report.hops.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-[#636366] shrink-0" />}
          </div>
        ))}
      </div>

      {/* Quick Trap Indicators */}
      <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
        {report.brandImpersonation && (
          <span className="px-2 py-0.5 rounded-md bg-[#FF453A]/15 text-[#FF8A80]">
            Mimics {report.brandImpersonation}
          </span>
        )}
        {report.hasPasswordInput && (
          <span className="px-2 py-0.5 rounded-md bg-[#FF453A]/15 text-[#FF8A80]">Password Form</span>
        )}
        {report.hasMfaPrompt && (
          <span className="px-2 py-0.5 rounded-md bg-[#FFD60A]/15 text-[#FFD60A]">Fake OTP / MFA Prompt</span>
        )}
        {report.hiddenFormAction && (
          <span className="px-2 py-0.5 rounded-md bg-[#FF453A]/15 text-[#FF8A80] truncate max-w-full">
            Hidden Form → {report.hiddenFormAction}
          </span>
        )}
      </div>

      {/* DOM / QR findings */}
      <div className="space-y-1.5">
        {report.domFindings.map((f, idx) => {
          const isSafe = f.severity === 'safe';
          const isQr = f.type === 'QR_PHISH_PAYLOAD';
          return (
            <div
              key={idx}
              className="flex items-start gap-2 text-[11px] leading-snug text-[#D1D1D6]"
            >
              {isQr ? (
                <QrCode className="w-3.5 h-3.5 text-[#FF453A] shrink-0 mt-0.5" />
              ) : isSafe ? (
                <ShieldCheck className="w-3.5 h-3.5 text-[#32CFA0] shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-3.5 h-3.5 text-[#FF453A] shrink-0 mt-0.5" />
              )}
              <div>
                <span className="font-semibold text-white">{f.title}: </span>
                <span className="text-[#AEAEB2]">{f.detail}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
