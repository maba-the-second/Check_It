import type { AnalysisResult, FlaggedSpan, SandboxReport, SupportedLanguage, Verdict } from '../types';
import { runForensics } from './forensics';

export interface AnalyzeInput {
  text: string;
  imageBase64?: string | null;
  imageMimeType?: string | null;
  apiKeyOverride?: string;
  outputLanguage?: SupportedLanguage;
}

function clampScore(n: unknown, fallback: number): number {
  const num = typeof n === 'number' && !Number.isNaN(n) ? Math.round(n) : fallback;
  return Math.max(0, Math.min(100, num));
}

function scoreToVerdict(score: number): Verdict {
  if (score >= 60) return 'HIGH_RISK';
  if (score >= 25) return 'SUSPICIOUS';
  return 'SAFE';
}

function mergeSpans(primary: FlaggedSpan[], secondary: FlaggedSpan[]): FlaggedSpan[] {
  const seen = new Set<string>();
  const out: FlaggedSpan[] = [];
  for (const span of [...primary, ...secondary]) {
    if (!span?.text || !span.text.trim()) continue;
    const key = span.text.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(span);
  }
  return out;
}

async function runSandboxForUrl(url: string): Promise<SandboxReport | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch('/api/sandbox', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ url }),
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? null;
  } catch {
    return null;
  }
}

export async function analyzeSubmission(input: AnalyzeInput): Promise<AnalysisResult> {
  const trimmedText = input.text.trim();
  const outputLanguage: SupportedLanguage = input.outputLanguage || 'en';
  const baseDeterministic = runForensics(trimmedText, outputLanguage);

  // Kick off URL Redirect & DOM Sandbox in parallel if a URL is already present in text
  const primaryUrl = baseDeterministic.urlAnatomy[0]?.raw || null;
  const sandboxPromise: Promise<SandboxReport | null> = primaryUrl
    ? runSandboxForUrl(primaryUrl)
    : Promise.resolve(null);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);

    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        text: trimmedText,
        imageBase64: input.imageBase64 || null,
        imageMimeType: input.imageMimeType || null,
        outputLanguage,
        deterministic: {
          verdict: baseDeterministic.verdict,
          riskScore: baseDeterministic.riskScore,
          detectedLanguage: baseDeterministic.detectedLanguage,
          signals: baseDeterministic.signals,
          urlAnatomy: baseDeterministic.urlAnatomy,
        },
        apiKeyOverride: input.apiKeyOverride?.trim() || undefined,
      }),
    });

    clearTimeout(timeout);

    let sandboxReport = await sandboxPromise;

    if (!response.ok) {
      let reason = `AI endpoint returned ${response.status}`;
      try {
        const errJson = await response.json();
        if (errJson?.error) reason = errJson.error;
      } catch {
        // ignore JSON parse error
      }
      return {
        ...baseDeterministic,
        sandboxReport,
        fallbackNotice: `${reason} — displaying instant local forensic analysis.`,
      };
    }

    const payload = await response.json();
    const ai = payload?.data;
    if (!ai || typeof ai !== 'object') {
      return {
        ...baseDeterministic,
        sandboxReport,
        fallbackNotice: 'AI returned an unexpected format — displaying local forensic analysis.',
      };
    }

    const extractedText = typeof ai.extractedText === 'string' ? ai.extractedText.trim() : '';
    const combinedText = [trimmedText, extractedText].filter(Boolean).join('\n');
    const finalDeterministic = extractedText ? runForensics(combinedText, outputLanguage) : baseDeterministic;

    // If a screenshot revealed a new URL that wasn't in typed text, detonate it in the sandbox now!
    if (!sandboxReport && finalDeterministic.urlAnatomy[0]?.raw) {
      sandboxReport = await runSandboxForUrl(finalDeterministic.urlAnatomy[0].raw);
    }

    // Attach QR-code-to-phish finding from screenshot vision into sandboxReport
    if (ai.qrDetected) {
      const qrFinding = {
        type: 'QR_PHISH_PAYLOAD' as const,
        title: 'QR-Code-to-Phish Payload Detected in Screenshot',
        detail:
          typeof ai.qrDetail === 'string' && ai.qrDetail.trim()
            ? ai.qrDetail.trim()
            : 'Uploaded screenshot contains a QR code or scan-to-verify lure that bypasses traditional email link filters.',
        severity: 'high' as const,
      };
      if (sandboxReport) {
        sandboxReport = {
          ...sandboxReport,
          qrDetected: true,
          qrDetail: qrFinding.detail,
          domFindings: [qrFinding, ...sandboxReport.domFindings],
        };
      } else {
        sandboxReport = {
          targetUrl: 'Uploaded Screenshot (QR Payload)',
          mode: 'live',
          modeReason: 'Gemini Vision multimodal inspection detected a QR-code phishing lure inside the image.',
          hops: [
            {
              step: 1,
              url: 'QR Image Payload',
              host: 'Screenshot QR Code',
              status: 302,
              label: 'Visual QR Redirect (Bypasses Text Filters)',
              isCrossDomain: true,
            },
          ],
          finalUrl: 'External QR Destination',
          pageTitle: 'QR Code Payment / Verification Lure',
          faviconUrl: null,
          brandImpersonation: null,
          formCount: 0,
          hasPasswordInput: false,
          hasMfaPrompt: false,
          hiddenFormAction: null,
          domFindings: [qrFinding],
          qrDetected: true,
          qrDetail: qrFinding.detail,
        };
      }
    }

    const aiScore = clampScore(ai.riskScore, finalDeterministic.riskScore);
    const sandboxBoost =
      sandboxReport && (sandboxReport.hiddenFormAction || sandboxReport.brandImpersonation || sandboxReport.qrDetected)
        ? 10
        : 0;
    const hybridScore = Math.min(
      100,
      Math.max(
        finalDeterministic.riskScore >= 60
          ? Math.max(aiScore, Math.round(finalDeterministic.riskScore * 0.85))
          : Math.max(aiScore, finalDeterministic.riskScore),
        aiScore + sandboxBoost
      )
    );

    const verdict: Verdict =
      ai.verdict === 'SAFE' || ai.verdict === 'SUSPICIOUS' || ai.verdict === 'HIGH_RISK'
        ? hybridScore >= 60
          ? 'HIGH_RISK'
          : ai.verdict
        : scoreToVerdict(hybridScore);

    const aiSpans: FlaggedSpan[] = Array.isArray(ai.flaggedSpans)
      ? (ai.flaggedSpans as unknown[])
          .filter((s: unknown): s is FlaggedSpan => Boolean(s && typeof (s as FlaggedSpan).text === 'string' && (s as FlaggedSpan).text.trim().length > 1))
          .slice(0, 20)
          .map((s) => ({
            text: s.text.slice(0, 300),
            category: typeof s.category === 'string' ? s.category : 'social_engineering',
            severity: s.severity === 'high' || s.severity === 'medium' || s.severity === 'low' ? s.severity : 'medium',
            reason: typeof s.reason === 'string' && s.reason.trim() ? s.reason.trim() : 'Flagged by AI analysis.',
          }))
      : [];

    const aiTactics = Array.isArray(ai.aiTactics)
      ? (ai.aiTactics as unknown[])
          .filter(
            (t: unknown): t is { label: string; quote: string; explanation: string } =>
              Boolean(
                t &&
                  typeof (t as { label?: unknown }).label === 'string' &&
                  typeof (t as { explanation?: unknown }).explanation === 'string'
              )
          )
          .slice(0, 8)
          .map((t) => ({
            label: t.label.slice(0, 120),
            quote: typeof t.quote === 'string' ? t.quote.slice(0, 240) : '',
            explanation: t.explanation.slice(0, 400),
          }))
      : [];

    const safeActions =
      Array.isArray(ai.safeActions) && ai.safeActions.length > 0
        ? ai.safeActions.filter((a: unknown): a is string => typeof a === 'string' && a.trim().length > 0)
        : finalDeterministic.safeActions;

    return {
      verdict,
      riskScore: hybridScore,
      confidence:
        ai.confidence === 'high' || ai.confidence === 'medium' || ai.confidence === 'low'
          ? ai.confidence
          : finalDeterministic.confidence,
      detectedLanguage:
        typeof ai.detectedLanguage === 'string' && ai.detectedLanguage.trim()
          ? ai.detectedLanguage.trim()
          : finalDeterministic.detectedLanguage,
      outputLanguage,
      summary: typeof ai.summary === 'string' && ai.summary.trim() ? ai.summary.trim() : finalDeterministic.summary,
      attackerGoal:
        typeof ai.attackerGoal === 'string' && ai.attackerGoal.trim()
          ? ai.attackerGoal.trim()
          : finalDeterministic.attackerGoal,
      extractedText: extractedText || undefined,
      signals: finalDeterministic.signals,
      aiTactics,
      flaggedSpans: mergeSpans(aiSpans, finalDeterministic.flaggedSpans),
      safeActions,
      urlAnatomy: finalDeterministic.urlAnatomy,
      sandboxReport,
      simulationPreview:
        typeof ai.simulationPreview === 'string' && ai.simulationPreview.trim()
          ? ai.simulationPreview.trim()
          : finalDeterministic.simulationPreview,
      engine: 'hybrid',
      modelUsed: payload?.model || 'gemini-3.5-flash-lite',
      analyzedAt: new Date().toISOString(),
      inputPreview: (trimmedText || extractedText || 'Uploaded screenshot').slice(0, 120),
    };
  } catch (err) {
    const sandboxReport = await sandboxPromise;
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ...baseDeterministic,
      sandboxReport,
      fallbackNotice: isAbort
        ? 'AI request timed out — displaying instant local forensic analysis.'
        : 'AI service unavailable — displaying instant local forensic analysis.',
    };
  }
}
