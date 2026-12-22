export type Severity = 'low' | 'medium' | 'high';
export type Verdict = 'SAFE' | 'SUSPICIOUS' | 'HIGH_RISK';
export type Confidence = 'low' | 'medium' | 'high';
export type SupportedLanguage = 'en' | 'si' | 'singlish' | 'ta';

export interface Signal {
  type: string;
  detail: string;
  severity: Severity;
}

export interface AiTactic {
  label: string;
  quote: string;
  explanation: string;
}

export interface FlaggedSpan {
  text: string;
  category: string;
  severity: Severity;
  reason: string;
}

export interface UrlAnatomy {
  raw: string;
  protocol: string;
  subdomain: string;
  rootDomain: string;
  path: string;
  suspicious: boolean;
  reasons: string[];
}

export interface RedirectHop {
  step: number;
  url: string;
  host: string;
  status: number;
  label: string;
  isCrossDomain: boolean;
}

export interface DomFinding {
  type:
    | 'PASSWORD_FORM'
    | 'HIDDEN_FORM_ACTION'
    | 'FAKE_MFA_PROMPT'
    | 'FAVICON_BRAND_MISMATCH'
    | 'QR_PHISH_PAYLOAD'
    | 'VISUAL_CLONE'
    | 'CLEAN_DOM';
  title: string;
  detail: string;
  severity: Severity | 'safe';
}

export interface SandboxReport {
  targetUrl: string;
  mode: 'live' | 'simulated-sandbox';
  modeReason: string;
  hops: RedirectHop[];
  finalUrl: string;
  pageTitle: string;
  faviconUrl: string | null;
  brandImpersonation: string | null;
  formCount: number;
  hasPasswordInput: boolean;
  hasMfaPrompt: boolean;
  hiddenFormAction: string | null;
  domFindings: DomFinding[];
  qrDetected?: boolean;
  qrDetail?: string;
}

export interface AnalysisResult {
  verdict: Verdict;
  riskScore: number;
  confidence: Confidence;
  detectedLanguage: string;
  outputLanguage: SupportedLanguage;
  summary: string;
  attackerGoal: string;
  extractedText?: string;
  signals: Signal[];
  aiTactics: AiTactic[];
  flaggedSpans: FlaggedSpan[];
  safeActions: string[];
  urlAnatomy: UrlAnatomy[];
  sandboxReport?: SandboxReport | null;
  simulationPreview: string;
  engine: 'hybrid' | 'deterministic-only';
  modelUsed?: string;
  fallbackNotice?: string;
  analyzedAt: string;
  inputPreview: string;
}

export interface ScenarioPreset {
  id: string;
  title: string;
  badge: string;
  badgeTone: 'danger' | 'warning' | 'safe';
  channel: 'SMS' | 'Email' | 'WhatsApp' | 'DM';
  languageLabel: string;
  description: string;
  message: string;
}

export interface HistoryItem {
  id: string;
  timestamp: string;
  preview: string;
  verdict: Verdict;
  riskScore: number;
  hasImage: boolean;
  result: AnalysisResult;
  originalText: string;
}
