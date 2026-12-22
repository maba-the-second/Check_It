import type { AnalysisResult, FlaggedSpan, Severity, Signal, SupportedLanguage, UrlAnatomy } from '../types';

const SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'cutt.ly',
  'rb.gy',
  'is.gd',
  'shorturl.at',
  'rebrand.ly',
  'ow.ly',
]);

const SUSPICIOUS_TLDS = new Set([
  'xyz',
  'top',
  'click',
  'shop',
  'buzz',
  'rest',
  'zip',
  'mov',
  'live',
  'tk',
  'ml',
  'ga',
  'cf',
  'gq',
  'vip',
  'cfd',
  'icu',
  'cam',
  'work',
]);

const MULTI_PART_SUFFIXES = [
  'co.uk',
  'org.uk',
  'com.au',
  'co.in',
  'com.lk',
  'gov.lk',
  'ac.lk',
  'org.lk',
  'com.sg',
  'com.my',
];

const SAFE_DOMAINS = new Set([
  'google.com',
  'microsoft.com',
  'apple.com',
  'amazon.com',
  'paypal.com',
  'dhl.com',
  'fedex.com',
  'github.com',
  'linkedin.com',
  'netflix.com',
  'combank.lk',
  'boc.lk',
  'sampath.lk',
  'hnb.lk',
  'dialog.lk',
  'slpost.gov.lk',
  'peoplesbank.lk',
  'nsb.lk',
  'mobitel.lk',
]);

const PROTECTED_BRANDS = [
  'paypal',
  'google',
  'microsoft',
  'apple',
  'amazon',
  'netflix',
  'whatsapp',
  'instagram',
  'linkedin',
  'binance',
  'combank',
  'sampath',
  'dialog',
  'mobitel',
  'peoplesbank',
  'slpost',
  'fedex',
  'dhl',
];

const IMPERSONATION_TERMS = [
  'bank',
  'paypal',
  'google',
  'microsoft',
  'apple',
  'amazon',
  'netflix',
  'dhl',
  'fedex',
  'whatsapp',
  'combank',
  'sampath',
  'boc',
  'hnb',
  'nsb',
  'dialog',
  'mobitel',
  'slpost',
  'peoples',
  'secure',
  'verify',
  'login',
  'account',
  'update',
  'support',
  'parcel',
  'delivery',
];

const SINGLISH_MARKERS =
  /\b(oyage|oyata|obage|ginuma|karanna|ewanna|ikmanata|ikmanin|wahama|hadisi|danma|salli|danna|ganna|wenawa|nathi|eka|ekak|machan|malli|akka|aiye|api|mehema|thahawuru|katath|epa|rupiyal|laksha|thiyagayak)\b/gi;

export function detectLanguage(text: string): string {
  const hasSinhala = /[\u0D80-\u0DFF]/.test(text);
  const hasTamil = /[\u0B80-\u0BFF]/.test(text);
  const hasLatin = /[A-Za-z]/.test(text);
  const singlishHits = (text.match(SINGLISH_MARKERS) ?? []).length;

  if (hasSinhala && hasTamil) return 'Sinhala + Tamil (Mixed)';
  if (hasSinhala) return hasLatin ? 'Sinhala + English' : 'Sinhala (සිංහල)';
  if (hasTamil) return hasLatin ? 'Tamil + English' : 'Tamil (தமிழ்)';
  if (singlishHits >= 2) return 'Singlish';
  return 'English';
}

const PHRASE_RULES: {
  pattern: RegExp;
  type: string;
  category: string;
  severity: Severity;
  reason: string;
  ignoreIfContextMatches?: RegExp;
}[] = [
  // English + Singlish Urgency
  {
    pattern:
      /\b(urgent|immediately|act now|final warning|within \d+ (?:hours?|minutes?)|account (?:will be )?(?:locked|suspended|restricted|terminated)|last chance|hadisi|wahama|ikmanata|ikmanin|danma|block wenawa|suspend wenawa|lock wenawa|awasan niwedanaya|paya \d+)\b/gi,
    type: 'URGENCY_PRESSURE',
    category: 'urgency',
    severity: 'medium',
    reason: 'Creates artificial time pressure to prevent you from verifying the claim.',
  },
  // Sinhala & Tamil Urgency (Unicode — no \b word boundary)
  {
    pattern:
      /(හදිසි|වහාම|ඉක්මනින්|අවසන් නිවේදනය|අවහිර කරනු ලැබේ|තාවකාලිකව අත්හිටුවනු|පැය\s*\d+|அவசரம்|உடனடியாக|உடனே|கடைசி எச்சரிக்கை|முடக்கப்படும்|நிறுத்தப்படும்)/gu,
    type: 'URGENCY_PRESSURE',
    category: 'urgency',
    severity: 'medium',
    reason: 'Uses urgent Sinhala/Tamil phrasing to rush you into acting without checking.',
  },
  // English + Singlish Credential Requests
  {
    pattern:
      /\b(enter your (?:otp|pin|password|cvv)|share your (?:otp|pin|code)|confirm your (?:password|card number|cvv|pin)|verify your account|seed phrase|recovery phrase|otp eka ewanna|code eka ewanna|pin eka ewanna|password eka|account eka verify|ginuma thahawuru|card number eka)\b/gi,
    type: 'CREDENTIAL_REQUEST',
    category: 'credentials',
    severity: 'high',
    reason: 'Requests sensitive login, OTP, or payment credentials.',
    ignoreIfContextMatches:
      /\b(never share|do not share|don't share|nobody from .* will ask|katath denna epa|share karanna epa)\b/i,
  },
  // Sinhala & Tamil Credential Requests
  {
    pattern:
      /(මුරපදය|රහස් අංකය|කේතය එවන්න|ගිණුම තහවුරු කරන්න|කාඩ්පත් අංකය|கடவுச்சொல்|ரகசிய எண்|குறியீட்டை அனுப்பவும்|கணக்கை உறுதிப்படுத்தவும்|அட்டை எண்)/gu,
    type: 'CREDENTIAL_REQUEST',
    category: 'credentials',
    severity: 'high',
    reason: 'Asks for your password, OTP, PIN, or account verification details.',
    ignoreIfContextMatches: /(කිසිවෙකු සමඟ බෙදා නොගන්න|කාටවත් දෙන්න එපා|பகிர வேண்டாம்|யாருக்கும் தெரிவிக்க வேண்டாம்)/u,
  },
  // English + Singlish Financial / Prize Bait
  {
    pattern:
      /\b(claim your prize|you(?:'ve| have)? won|tax refund|gift card|wire transfer|crypto wallet|small (?:customs|processing|registration|release) fee|refundable deposit|thiyagayak dina|salli dina|prize eka ganna|salli danna|customs gasthu)\b/gi,
    type: 'FINANCIAL_BAIT',
    category: 'financial_bait',
    severity: 'medium',
    reason: 'Uses a reward, refund, or small-fee hook commonly seen in advance-fee scams.',
  },
  // Sinhala & Tamil Financial / Prize Bait
  {
    pattern:
      /(ත්‍යාගයක් දිනා|මුදල් දිනා|රේගු ගාස්තු|ලියාපදිංචි ගාස්තු|බදු මුදල් ආපසු|பரிசு வென்றுள்ளீர்கள்|பணம் வெல்ல|சுங்க கட்டணம்|பதிவு கட்டணம்)/gu,
    type: 'FINANCIAL_BAIT',
    category: 'financial_bait',
    severity: 'medium',
    reason: 'Uses a prize, customs fee, or money hook typical of scam messages.',
  },
  // Off-platform redirect
  {
    pattern:
      /\b(message (?:us|me) on (?:whatsapp|telegram)|reply on (?:whatsapp|telegram)|contact hr on telegram|whatsapp karanna|telegram karanna|wa\.me\/|t\.me\/)\b/gi,
    type: 'OFF_PLATFORM_REDIRECT',
    category: 'social_engineering',
    severity: 'medium',
    reason: 'Moves the conversation to an encrypted chat app outside official channels.',
  },
];

function normalizeLookalikes(str: string): string {
  return str
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'l')
    .replace(/3/g, 'e')
    .replace(/5/g, 's')
    .replace(/@/g, 'a')
    .replace(/rn/g, 'm');
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function splitDomain(hostname: string): { subdomain: string; rootDomain: string; sld: string; tld: string } {
  const clean = hostname.toLowerCase().replace(/\.$/, '');
  const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(clean);
  if (isIp) return { subdomain: '', rootDomain: clean, sld: clean, tld: '' };

  const parts = clean.split('.');
  const tld = parts[parts.length - 1] ?? '';
  if (parts.length <= 2) {
    return { subdomain: '', rootDomain: clean, sld: parts[0] ?? clean, tld };
  }

  const lastTwo = parts.slice(-2).join('.');
  if (MULTI_PART_SUFFIXES.includes(lastTwo) && parts.length >= 3) {
    return {
      subdomain: parts.slice(0, -3).join('.'),
      rootDomain: parts.slice(-3).join('.'),
      sld: parts[parts.length - 3] ?? '',
      tld: lastTwo,
    };
  }

  return {
    subdomain: parts.slice(0, -2).join('.'),
    rootDomain: lastTwo,
    sld: parts[parts.length - 2] ?? '',
    tld,
  };
}

function extractUrls(input: string): string[] {
  const found = new Set<string>();
  const explicitMatches = input.match(/https?:\/\/[^\s"'<>]+/gi) ?? [];
  for (const m of explicitMatches) {
    found.add(m.replace(/[.,);!?]+$/, ''));
  }

  const bareMatches =
    input.match(/\b(?:www\.|bit\.ly\/|tinyurl\.com\/|cutt\.ly\/|rb\.gy\/|shorturl\.at\/)[^\s"'<>]+/gi) ?? [];
  for (const m of bareMatches) {
    const cleaned = m.replace(/[.,);!?]+$/, '');
    const alreadyCovered = Array.from(found).some((u) => u.includes(cleaned));
    if (!alreadyCovered) {
      found.add(`https://${cleaned}`);
    }
  }

  return Array.from(found);
}

export function runForensics(input: string, outputLanguage: SupportedLanguage = 'en'): AnalysisResult {
  const signals: Signal[] = [];
  const flaggedSpans: FlaggedSpan[] = [];
  const urlAnatomy: UrlAnatomy[] = [];
  let score = 0;

  const addScore = (severity: Severity) => {
    score += severity === 'high' ? 30 : severity === 'medium' ? 16 : 6;
  };

  // 1. Inspect URLs
  const urls = extractUrls(input);

  for (const raw of urls) {
    try {
      const parsed = new URL(raw);
      const protocol = parsed.protocol.replace(':', '');
      const { subdomain, rootDomain, sld, tld } = splitDomain(parsed.hostname);
      const reasons: string[] = [];

      if (protocol === 'http') {
        reasons.push('Uses unencrypted HTTP instead of HTTPS.');
        signals.push({
          type: 'INSECURE_HTTP',
          detail: `${rootDomain} serves over unencrypted HTTP.`,
          severity: 'medium',
        });
        addScore('medium');
      }

      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(parsed.hostname)) {
        reasons.push('Links directly to a raw IP address instead of a verified domain.');
        signals.push({
          type: 'RAW_IP_HOST',
          detail: `Raw IP host detected: ${parsed.hostname}`,
          severity: 'high',
        });
        addScore('high');
      }

      if (parsed.hostname.includes('xn--')) {
        reasons.push('Uses Punycode (xn--) encoding, commonly abused for lookalike domains.');
        signals.push({
          type: 'PUNYCODE_DOMAIN',
          detail: `Punycode hostname: ${parsed.hostname}`,
          severity: 'high',
        });
        addScore('high');
      }

      if (/[^\x00-\x7F]/.test(parsed.hostname)) {
        reasons.push('Contains non-ASCII characters (possible homograph spoofing).');
        signals.push({
          type: 'HOMOGRAPH_CHARS',
          detail: `Non-ASCII characters inside ${parsed.hostname}`,
          severity: 'high',
        });
        addScore('high');
      }

      if (SHORTENERS.has(rootDomain)) {
        reasons.push('URL shortener masks the actual destination website.');
        signals.push({
          type: 'URL_SHORTENER',
          detail: `Shortened link via ${rootDomain}`,
          severity: 'medium',
        });
        addScore('medium');
      }

      const topTld = tld.split('.').pop() ?? tld;
      if (SUSPICIOUS_TLDS.has(topTld)) {
        reasons.push(`Uses a high-abuse domain ending (.${topTld}).`);
        signals.push({
          type: 'SUSPICIOUS_TLD',
          detail: `High-abuse TLD detected: .${topTld}`,
          severity: 'medium',
        });
        addScore('medium');
      }

      if (!SAFE_DOMAINS.has(rootDomain)) {
        if (subdomain) {
          const hit = IMPERSONATION_TERMS.find((term) => subdomain.includes(term));
          if (hit) {
            reasons.push(`Subdomain impersonates "${hit}" while the real root domain is "${rootDomain}".`);
            signals.push({
              type: 'SUBDOMAIN_SPOOFING',
              detail: `Misleading subdomain "${subdomain}" hosted on "${rootDomain}".`,
              severity: 'high',
            });
            addScore('high');
          }
        }

        const normalizedSld = normalizeLookalikes(sld);
        for (const brand of PROTECTED_BRANDS) {
          const dist = levenshtein(normalizedSld, brand);
          const containsBrandWithExtras =
            sld.includes(brand) && sld !== brand && !SAFE_DOMAINS.has(rootDomain);
          const isTypoSquat = brand.length >= 4 && dist > 0 && dist <= 1;
          const isLeetSpoof = normalizedSld === brand && sld !== brand;

          if (isLeetSpoof || isTypoSquat || containsBrandWithExtras) {
            reasons.push(`Root domain "${rootDomain}" mimics trusted brand "${brand}".`);
            signals.push({
              type: 'LOOKALIKE_DOMAIN',
              detail: `Domain "${rootDomain}" closely resembles "${brand}".`,
              severity: 'high',
            });
            addScore('high');
            break;
          }
        }
      }

      const suspicious = reasons.length > 0;
      urlAnatomy.push({
        raw,
        protocol,
        subdomain,
        rootDomain,
        path: parsed.pathname + parsed.search,
        suspicious,
        reasons,
      });

      if (suspicious) {
        flaggedSpans.push({
          text: raw,
          category: 'spoofed_url',
          severity: reasons.some(
            (r) =>
              r.includes('Subdomain') ||
              r.includes('raw IP') ||
              r.includes('Punycode') ||
              r.includes('mimics trusted brand') ||
              r.includes('homograph')
          )
            ? 'high'
            : 'medium',
          reason: reasons[0],
        });
      }
    } catch {
      signals.push({
        type: 'MALFORMED_URL',
        detail: `Malformed URL detected: ${raw}`,
        severity: 'low',
      });
      addScore('low');
    }
  }

  // 2. Inspect text triggers (English, Sinhala, Singlish, Tamil)
  for (const rule of PHRASE_RULES) {
    if (rule.ignoreIfContextMatches && rule.ignoreIfContextMatches.test(input)) {
      continue;
    }
    const matches = Array.from(input.matchAll(rule.pattern));
    if (matches.length > 0) {
      const sample = matches[0][0];
      signals.push({
        type: rule.type,
        detail: `Detected phrasing: "${sample}"`,
        severity: rule.severity,
      });
      addScore(rule.severity);
      for (const m of matches) {
        flaggedSpans.push({
          text: m[0],
          category: rule.category,
          severity: rule.severity,
          reason: rule.reason,
        });
      }
    }
  }

  const riskScore = Math.min(100, score);
  const verdict = riskScore >= 60 ? 'HIGH_RISK' : riskScore >= 25 ? 'SUSPICIOUS' : 'SAFE';
  const detectedLanguage = detectLanguage(input);

  return {
    verdict,
    riskScore,
    confidence: signals.length >= 2 ? 'high' : signals.length === 1 ? 'medium' : 'low',
    detectedLanguage,
    outputLanguage,
    summary:
      verdict === 'HIGH_RISK'
        ? 'Multiple high-risk technical or social-engineering phishing signals detected.'
        : verdict === 'SUSPICIOUS'
          ? 'Warning indicators found — verify the sender independently before acting.'
          : 'No obvious rule-based phishing signals detected in this message.',
    attackerGoal:
      verdict === 'SAFE'
        ? 'None detected'
        : urlAnatomy.some((u) => u.suspicious)
          ? 'Credential harvesting or malicious redirect via untrusted link'
          : 'Social engineering to extract money, credentials, or off-platform contact',
    signals,
    aiTactics: [],
    flaggedSpans,
    safeActions:
      verdict === 'SAFE'
        ? [
            'This looks low-risk, though you should still ignore unexpected requests from unknown senders.',
            'Never share OTPs, PINs, or passwords even if a message appears legitimate.',
          ]
        : [
            'Do not click the link or reply with passwords, OTPs, or payment details.',
            'Open the official app or type the organization’s real website manually to verify.',
            'Block and report the sender, and warn anyone else who received the same message.',
          ],
    urlAnatomy,
    simulationPreview:
      verdict === 'SAFE'
        ? 'No malicious redirect or credential trap was identified by deterministic inspection.'
        : urlAnatomy.some((u) => u.suspicious)
          ? `Clicking leads to "${urlAnatomy.find((u) => u.suspicious)?.rootDomain}", a third-party domain likely hosting a fake login or payment form.`
          : 'Complying will likely pull you into an off-platform scammer chat or payment request.',
    engine: 'deterministic-only',
    analyzedAt: new Date().toISOString(),
    inputPreview: input.slice(0, 120),
  };
}
