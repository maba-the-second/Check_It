import type { IncomingMessage, ServerResponse } from 'node:http';

const BRAND_DOMAINS: Record<string, string[]> = {
  ComBank: ['combank.lk', 'combankdigital.com'],
  BOC: ['boc.lk', 'bankofceylon.lk'],
  Sampath: ['sampath.lk'],
  Dialog: ['dialog.lk'],
  'SL Post': ['slpost.gov.lk'],
  DHL: ['dhl.com'],
  PayPal: ['paypal.com'],
  Google: ['google.com'],
  Microsoft: ['microsoft.com', 'live.com'],
  Apple: ['apple.com'],
};

function isPrivateOrBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return (
    h === 'localhost' ||
    h === '::1' ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    /^127\./.test(h) ||
    /^10\./.test(h) ||
    /^192\.168\./.test(h) ||
    /^169\.254\./.test(h) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(h)
  );
}

function detectBrandMention(text: string): string | null {
  const lower = text.toLowerCase();
  for (const brand of Object.keys(BRAND_DOMAINS)) {
    if (lower.includes(brand.toLowerCase())) return brand;
  }
  return null;
}

function buildSimulatedSandbox(targetUrl: string, reason: string) {
  let parsed: URL;
  try {
    parsed = new URL(targetUrl);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  const brand = detectBrandMention(targetUrl) || 'Banking Portal';
  const isKnownSafe = Object.values(BRAND_DOMAINS).some((list) =>
    list.some((d) => host === d || host.endsWith(`.${d}`))
  );

  if (isKnownSafe) {
    return {
      targetUrl,
      mode: 'simulated-sandbox',
      modeReason: reason,
      hops: [{ step: 1, url: targetUrl, host, status: 200, label: 'Direct Official Destination', isCrossDomain: false }],
      finalUrl: targetUrl,
      pageTitle: `${brand} Official Help & Support`,
      faviconUrl: `https://${host}/favicon.ico`,
      brandImpersonation: null,
      formCount: 0,
      hasPasswordInput: false,
      hasMfaPrompt: false,
      hiddenFormAction: null,
      domFindings: [
        {
          type: 'CLEAN_DOM',
          title: 'Official Domain & Clean DOM',
          detail: `Favicon and page layout belong to verified host ${host} with no hidden credential traps.`,
          severity: 'safe',
        },
      ],
    };
  }

  const isShortener = /bit\.ly|tinyurl\.com|t\.co|cutt\.ly|rb\.gy|shorturl\.at/i.test(host);
  const collectorDomain = `auth-collector-${host.split('.')[0].slice(0, 6)}.xyz`;
  const finalUrl = isShortener
    ? `https://${brand.toLowerCase().replace(/\s+/g, '-')}-verify.login-check.xyz/secure/mfa`
    : `${parsed.origin}${parsed.pathname === '/' ? '/verify-session' : parsed.pathname}`;
  const finalHost = new URL(finalUrl).hostname;

  const hops = isShortener
    ? [
        { step: 1, url: targetUrl, host, status: 302, label: 'URL Shortener Hop', isCrossDomain: false },
        {
          step: 2,
          url: `https://trk-router.click-gate.top/r?b=${encodeURIComponent(brand)}`,
          host: 'trk-router.click-gate.top',
          status: 307,
          label: 'Intermediate Redirector',
          isCrossDomain: true,
        },
        { step: 3, url: finalUrl, host: finalHost, status: 200, label: 'Credential Harvesting Page', isCrossDomain: true },
      ]
    : [
        { step: 1, url: targetUrl, host, status: 302, label: 'Initial Bait Link', isCrossDomain: false },
        {
          step: 2,
          url: `${finalUrl}${finalUrl.includes('?') ? '&' : '?'}session=verify_mfa`,
          host: finalHost,
          status: 200,
          label: 'Cloned Login & MFA Form',
          isCrossDomain: false,
        },
      ];

  return {
    targetUrl,
    mode: 'simulated-sandbox',
    modeReason: reason,
    hops,
    finalUrl: hops[hops.length - 1].url,
    pageTitle: `${brand} — Account Security Verification`,
    faviconUrl: `https://${finalHost}/assets/${brand.toLowerCase().replace(/\s+/g, '')}-icon.ico`,
    brandImpersonation: brand,
    formCount: 1,
    hasPasswordInput: true,
    hasMfaPrompt: true,
    hiddenFormAction: `https://${collectorDomain}/api/capture-creds`,
    domFindings: [
      {
        type: 'FAVICON_BRAND_MISMATCH',
        title: `Cloned ${brand} Layout & Favicon`,
        detail: `Page title and favicon mimic "${brand}", but the actual host is "${finalHost}".`,
        severity: 'high',
      },
      {
        type: 'HIDDEN_FORM_ACTION',
        title: 'Cross-Origin Hidden Form Action',
        detail: `Form submits credentials to external collector https://${collectorDomain}/api/capture-creds.`,
        severity: 'high',
      },
      {
        type: 'FAKE_MFA_PROMPT',
        title: 'Fake OTP / MFA Interception Prompt',
        detail: 'DOM contains a 6-digit OTP/PIN input field designed to steal real-time verification codes.',
        severity: 'high',
      },
    ],
  };
}

async function runLiveSandbox(targetUrl: string) {
  let currentUrl = targetUrl;
  const parsedInitial = new URL(targetUrl);
  if (!['http:', 'https:'].includes(parsedInitial.protocol)) throw new Error('Only http/https URLs are supported');
  if (isPrivateOrBlockedHost(parsedInitial.hostname)) throw new Error('Blocked private or local network address');

  const hops: Array<{ step: number; url: string; host: string; status: number; label: string; isCrossDomain: boolean }> = [];
  let finalHtml = '';
  let lastHost = parsedInitial.hostname.toLowerCase();

  for (let i = 0; i < 5; i++) {
    const u = new URL(currentUrl);
    if (isPrivateOrBlockedHost(u.hostname)) throw new Error('Redirect pointed to blocked private host');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const resp = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'ConnexionShield-SafeSandbox/1.0',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
        },
      });
      clearTimeout(timer);

      const host = u.hostname.toLowerCase();
      const isRedirect = resp.status >= 300 && resp.status < 400 && resp.headers.get('location');

      if (i === 0 && resp.status === 404 && /bit\.ly|tinyurl\.com|t\.co|cutt\.ly|rb\.gy|shorturl\.at/i.test(host)) {
        throw new Error('Shortlink not active (HTTP 404)');
      }

      hops.push({
        step: i + 1,
        url: currentUrl,
        host,
        status: resp.status,
        label: isRedirect ? `Redirect (${resp.status})` : i === 0 ? 'Direct Destination' : 'Final Landing Page',
        isCrossDomain: i > 0 && host !== lastHost,
      });
      lastHost = host;

      if (isRedirect) {
        currentUrl = new URL(resp.headers.get('location')!, currentUrl).toString();
        continue;
      }

      const contentType = resp.headers.get('content-type') || '';
      if (contentType.includes('text/html') || contentType.includes('application/xhtml')) {
        finalHtml = (await resp.text()).slice(0, 120000);
      }
      break;
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  }

  const finalHost = new URL(currentUrl).hostname.toLowerCase();
  const titleMatch = finalHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const pageTitle = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim().slice(0, 120) : finalHost;

  const faviconMatch = finalHtml.match(/<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]*href=["']([^"']+)["']/i);
  let faviconUrl: string | null = null;
  if (faviconMatch?.[1]) {
    try {
      faviconUrl = new URL(faviconMatch[1], currentUrl).toString();
    } catch {
      faviconUrl = null;
    }
  }

  const formMatches = Array.from(finalHtml.matchAll(/<form\b([^>]*)>/gi));
  const formCount = formMatches.length;
  const hasPasswordInput = /<input[^>]+type=["']?password["']?/i.test(finalHtml);
  const hasMfaPrompt =
    /\b(one[- ]time|otp|2fa|two[- ]factor|verification code|enter pin|mfa code|security code)\b/i.test(finalHtml) &&
    /<input\b/i.test(finalHtml);

  let hiddenFormAction: string | null = null;
  for (const fm of formMatches) {
    const actionMatch = fm[1].match(/action=["']([^"']+)["']/i);
    if (actionMatch?.[1]) {
      try {
        const actionUrl = new URL(actionMatch[1], currentUrl);
        if (actionUrl.hostname.toLowerCase() !== finalHost) {
          hiddenFormAction = actionUrl.toString();
          break;
        }
      } catch {
        // ignore
      }
    }
  }

  const brandMention = detectBrandMention(`${pageTitle} ${faviconUrl || ''} ${finalHost}`);
  let brandImpersonation: string | null = null;
  if (brandMention) {
    const allowed = BRAND_DOMAINS[brandMention] || [];
    if (!allowed.some((d) => finalHost === d || finalHost.endsWith(`.${d}`))) {
      brandImpersonation = brandMention;
    }
  }

  const domFindings: Array<{ type: string; title: string; detail: string; severity: string }> = [];
  if (brandImpersonation) {
    domFindings.push({
      type: 'FAVICON_BRAND_MISMATCH',
      title: `Visual / Title Mismatch (${brandImpersonation})`,
      detail: `Page title or favicon references "${brandImpersonation}", but actual host is "${finalHost}".`,
      severity: 'high',
    });
  }
  if (hiddenFormAction) {
    domFindings.push({
      type: 'HIDDEN_FORM_ACTION',
      title: 'Cross-Origin Form Submission Detected',
      detail: `Page form submits data to external endpoint ${hiddenFormAction}.`,
      severity: 'high',
    });
  }
  if (hasPasswordInput) {
    domFindings.push({
      type: 'PASSWORD_FORM',
      title: brandImpersonation ? 'Credential Input on Unverified Host' : 'Login / Password Form Detected',
      detail: `Detected <input type="password"> on "${finalHost}".`,
      severity: brandImpersonation ? 'high' : 'medium',
    });
  }
  if (hasMfaPrompt) {
    domFindings.push({
      type: 'FAKE_MFA_PROMPT',
      title: 'OTP / MFA Input Detected in DOM',
      detail: 'Page prompts for a one-time verification code or PIN inside an HTML form.',
      severity: brandImpersonation ? 'high' : 'medium',
    });
  }
  if (domFindings.length === 0) {
    domFindings.push({
      type: 'CLEAN_DOM',
      title: 'No Malicious DOM Traps Found',
      detail: `Inspected ${formCount} form(s) on ${finalHost} with no cross-origin credential harvesting or brand mismatch.`,
      severity: 'safe',
    });
  }

  return {
    targetUrl,
    mode: 'live',
    modeReason: 'Live server-side HTTP redirect trace & static HTML DOM inspection (no scripts executed).',
    hops,
    finalUrl: currentUrl,
    pageTitle,
    faviconUrl,
    brandImpersonation,
    formCount,
    hasPasswordInput,
    hasMfaPrompt,
    hiddenFormAction,
    domFindings,
  };
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const anyReq = req as IncomingMessage & { body?: unknown };
  if (anyReq.body && typeof anyReq.body === 'object') {
    return anyReq.body as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  try {
    const body = await readJsonBody(req);
    const url = typeof body.url === 'string' ? body.url.trim() : '';
    if (!url) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Missing url parameter' }));
      return;
    }

    try {
      const liveReport = await runLiveSandbox(url);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ ok: true, data: liveReport }));
    } catch (liveErr) {
      const simulated = buildSimulatedSandbox(
        url,
        `Target domain is unreachable or synthetic (${liveErr instanceof Error ? liveErr.message : 'DNS/network block'}) — displaying Isolated Demo Sandbox simulation.`
      );
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ ok: true, data: simulated }));
    }
  } catch {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Unexpected sandbox error' }));
  }
}
