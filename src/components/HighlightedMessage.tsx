import { useMemo, useState } from 'react';
import type { FlaggedSpan } from '../types';

interface HighlightedMessageProps {
  text: string;
  spans: FlaggedSpan[];
  isExtractedFromImage?: boolean;
}

interface TextSegment {
  text: string;
  span?: FlaggedSpan;
}

export function HighlightedMessage({ text, spans, isExtractedFromImage }: HighlightedMessageProps) {
  const [selectedSpan, setSelectedSpan] = useState<FlaggedSpan | null>(null);

  const segments = useMemo<TextSegment[]>(() => {
    if (!text) return [];
    if (!spans.length) return [{ text }];

    const lowerText = text.toLowerCase();
    const matches: { start: number; end: number; span: FlaggedSpan }[] = [];

    for (const span of spans) {
      const needle = span.text.trim();
      if (!needle) continue;
      const lowerNeedle = needle.toLowerCase();
      let searchFrom = 0;

      while (searchFrom < lowerText.length) {
        const idx = lowerText.indexOf(lowerNeedle, searchFrom);
        if (idx === -1) break;
        matches.push({ start: idx, end: idx + needle.length, span });
        searchFrom = idx + needle.length;
      }
    }

    if (!matches.length) return [{ text }];

    matches.sort((a, b) => a.start - b.start || b.end - a.end);

    const filtered: typeof matches = [];
    let cursor = 0;
    for (const m of matches) {
      if (m.start >= cursor) {
        filtered.push(m);
        cursor = m.end;
      }
    }

    const result: TextSegment[] = [];
    let pos = 0;
    for (const m of filtered) {
      if (m.start > pos) result.push({ text: text.slice(pos, m.start) });
      result.push({ text: text.slice(m.start, m.end), span: m.span });
      pos = m.end;
    }
    if (pos < text.length) result.push({ text: text.slice(pos) });

    return result;
  }, [text, spans]);

  const activeSpan = selectedSpan ?? spans[0] ?? null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-white">
          {isExtractedFromImage ? 'Screenshot X-Ray' : 'Message X-Ray'}
        </h2>
        <span className="text-[11px] font-medium text-[#32CFA0]">
          {spans.length > 0 ? `${spans.length} flagged` : 'Clean text'}
        </span>
      </div>

      <div className="p-3.5 rounded-2xl glass-inset text-[13px] text-[#E5E5EA] leading-relaxed whitespace-pre-wrap break-words max-h-36 overflow-y-auto">
        {segments.map((seg, i) => {
          if (!seg.span) return <span key={i}>{seg.text}</span>;
          const isSelected = activeSpan?.text === seg.span.text;
          const cls =
            seg.span.severity === 'high'
              ? 'xray-span xray-span-high'
              : seg.span.severity === 'medium'
                ? 'xray-span xray-span-med'
                : 'xray-span xray-span-low';
          return (
            <button
              key={i}
              type="button"
              onClick={() => setSelectedSpan(seg.span!)}
              className={`${cls} ${isSelected ? 'active' : ''} text-left`}
            >
              {seg.text}
            </button>
          );
        })}
      </div>

      {activeSpan && (
        <div className="px-3.5 py-2.5 rounded-xl glass-inset flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-xs font-semibold text-white truncate block">“{activeSpan.text}”</span>
            <p className="text-[11px] text-[#8E8E93]">{activeSpan.reason}</p>
          </div>
          <span
            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase shrink-0 ${
              activeSpan.severity === 'high'
                ? 'bg-[#FF453A]/15 text-[#FF453A]'
                : activeSpan.severity === 'medium'
                  ? 'bg-[#FFD60A]/15 text-[#FFD60A]'
                  : 'bg-[#32CFA0]/15 text-[#32CFA0]'
            }`}
          >
            {activeSpan.category.replace(/_/g, ' ')}
          </span>
        </div>
      )}
    </div>
  );
}
