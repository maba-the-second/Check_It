import { Lock, Unlock } from 'lucide-react';
import type { UrlAnatomy } from '../types';

interface UrlAnatomyCardProps {
  urls: UrlAnatomy[];
}

export function UrlAnatomyCard({ urls }: UrlAnatomyCardProps) {
  if (!urls.length) return null;

  return (
    <div className="pt-3 border-t border-white/[0.08] space-y-2.5">
      {urls.map((u, idx) => (
        <div key={idx} className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1 font-mono text-[11px]">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border ${
                  u.protocol === 'http'
                    ? 'bg-[#FFD60A]/15 border-[#FFD60A]/35 text-[#FFD60A]'
                    : 'bg-white/[0.06] border-white/[0.08] text-[#32CFA0]'
                }`}
              >
                {u.protocol === 'http' ? <Unlock className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
                {u.protocol}://
              </span>

              {u.subdomain && (
                <span className="px-2 py-0.5 rounded-md bg-white/[0.06] text-[#AEAEB2]" title="Decoy subdomain">
                  {u.subdomain}.
                </span>
              )}

              <span
                className={`px-2 py-0.5 rounded-md font-bold border ${
                  u.suspicious
                    ? 'bg-[#FF453A]/20 border-[#FF453A]/50 text-[#FF8A80]'
                    : 'bg-[#32CFA0]/15 border-[#32CFA0]/40 text-[#6EE7C3]'
                }`}
                title="Real website owner"
              >
                {u.rootDomain}
              </span>

              {u.path && u.path !== '/' && (
                <span className="text-[#8E8E93] truncate max-w-[140px]">{u.path}</span>
              )}
            </div>

            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                u.suspicious
                  ? 'bg-[#FF453A]/15 text-[#FF453A]'
                  : 'bg-[#32CFA0]/15 text-[#32CFA0]'
              }`}
            >
              {u.suspicious ? 'Suspicious Link' : 'Clean Link'}
            </span>
          </div>

          {u.suspicious && u.reasons[0] && (
            <p className="text-[11px] text-[#8E8E93]">{u.reasons[0]}</p>
          )}
        </div>
      ))}
    </div>
  );
}
