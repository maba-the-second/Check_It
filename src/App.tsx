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

const UPCOMING_DEMO_HTML = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>CheckIT Demos</title><script src="https://cdn.tailwindcss.com"></script><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet"><style>:root{--bg-obsidian:#000;--text-white:#FFF;--brand-mint:#32CFA0;--surface-graphite:#111513;--border-forest:#1B2420;--text-grey:#A5A5A5}html,body{height:100%;overflow:hidden}body{font-family:'Inter',-apple-system,BlinkMacSystemFont,sans-serif;background:var(--bg-obsidian);color:var(--text-white);background-image:radial-gradient(circle at 50% 0%,rgba(50,207,160,.08) 0%,transparent 55%)}.logo-text{font-family:'Inter',Arial,sans-serif;font-weight:700;font-size:98px;letter-spacing:-3.5px;fill:var(--text-white)}@keyframes viewEnter{from{opacity:0;transform:translateY(14px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}.view-active{display:grid!important;animation:viewEnter .5s cubic-bezier(.16,1,.3,1) forwards}@keyframes slideInUp{from{opacity:0;transform:translateY(20px) scale(.96)}to{opacity:1;transform:translateY(0) scale(1)}}.animate-msg{animation:slideInUp .5s cubic-bezier(.16,1,.3,1) forwards}@keyframes dropDown{0%{opacity:0;transform:translateY(-130%) scale(.94)}70%{opacity:1;transform:translateY(4%) scale(1.01)}100%{opacity:1;transform:translateY(0) scale(1)}}.notif-show{display:block!important;animation:dropDown .55s cubic-bezier(.22,1,.36,1) forwards}@keyframes tickBar{from{transform:scaleY(0)}to{transform:scaleY(1)}}@keyframes tickStroke{from{stroke-dashoffset:90}to{stroke-dashoffset:0}}.tick-badge-anim .tick-bar{transform-origin:bottom;animation:tickBar .25s cubic-bezier(.16,1,.3,1) forwards}.tick-badge-anim .tick-stroke{stroke-dasharray:90;stroke-dashoffset:90;animation:tickStroke .4s cubic-bezier(.16,1,.3,1) .15s forwards}@keyframes mintPulse{0%,100%{box-shadow:0 0 0 0 rgba(50,207,160,.6)}50%{box-shadow:0 0 0 10px rgba(50,207,160,0)}}.animate-mint-pulse{animation:mintPulse 1.4s infinite}.demo-pointer{position:absolute;width:28px;height:28px;background:rgba(50,207,160,.25);border:2px solid var(--brand-mint);border-radius:50%;pointer-events:none;z-index:50;transform:translate(-50%,-50%) scale(0);transition:top .65s cubic-bezier(.22,1,.36,1),left .65s cubic-bezier(.22,1,.36,1),transform .2s ease,background .2s ease}.demo-pointer.active{transform:translate(-50%,-50%) scale(1)}.demo-pointer.clicking{transform:translate(-50%,-50%) scale(.68);background:rgba(50,207,160,.65)}@keyframes scanGlow{0%{background-position:-200% 0}100%{background-position:200% 0}}.is-scanning{background:linear-gradient(90deg,#111513 20%,rgba(50,207,160,.26) 50%,#111513 80%)!important;background-size:200% 100%!important;animation:scanGlow .95s linear infinite!important}.stage-3d{perspective:1400px}.phone-3d{transform-style:preserve-3d;transform:rotateY(-16deg) rotateX(7deg) rotateZ(1.5deg);transition:transform .7s cubic-bezier(.16,1,.3,1);animation:floatTilt 6s ease-in-out infinite}.phone-3d:hover{animation-play-state:paused;transform:rotateY(-3deg) rotateX(2deg) rotateZ(0) scale(1.02)}@keyframes floatTilt{0%,100%{transform:translateY(0) rotateY(-16deg) rotateX(7deg) rotateZ(1.5deg)}50%{transform:translateY(-8px) rotateY(-12deg) rotateX(5deg) rotateZ(.5deg)}}.mac-3d{transform-style:preserve-3d;transform:rotateY(10deg) rotateX(5deg) rotateZ(-1deg);transition:transform .7s cubic-bezier(.16,1,.3,1);animation:macFloat 7s ease-in-out infinite}.mac-3d:hover{animation-play-state:paused;transform:rotateY(2deg) rotateX(1deg) rotateZ(0) scale(1.015)}@keyframes macFloat{0%,100%{transform:translateY(0) rotateY(10deg) rotateX(5deg) rotateZ(-1deg)}50%{transform:translateY(-8px) rotateY(7deg) rotateX(3deg) rotateZ(0)}}@keyframes extZoom{0%{transform:scale(1)}35%{transform:scale(1.45);box-shadow:0 0 0 8px rgba(50,207,160,.4)}100%{transform:scale(1.08);box-shadow:0 0 0 0 rgba(50,207,160,0)}}.ext-zoom{animation:extZoom .65s cubic-bezier(.22,1,.36,1) forwards}@keyframes popIn{0%{opacity:0;transform:scale(.88) translateY(-10px)}70%{opacity:1;transform:scale(1.02) translateY(2px)}100%{opacity:1;transform:scale(1) translateY(0)}}.pop-in{animation:popIn .45s cubic-bezier(.22,1,.36,1) forwards}.switch-tab{transition:all .3s cubic-bezier(.16,1,.3,1)}.switch-tab.is-active{background-color:var(--brand-mint);color:#000;box-shadow:0 4px 20px rgba(50,207,160,.35)}</style></head><body class="h-screen w-screen flex flex-col items-center justify-center px-6 sm:px-10 py-5 gap-6 overflow-hidden">
<nav class="inline-flex items-center p-1.5 rounded-full bg-[#111513] border border-[#1B2420] shadow-2xl shrink-0">
  <button id="tab-mobile" type="button" class="switch-tab is-active px-5 py-2 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer">Mobile Keyboard</button>
  <button id="tab-mac" type="button" class="switch-tab px-5 py-2 rounded-full text-xs sm:text-sm font-semibold text-[#A5A5A5] hover:text-white flex items-center gap-2 cursor-pointer">Mac Browser Extension</button>
</nav>
<main id="demo-mobile" class="view-active w-full max-w-5xl flex-1 min-h-0 grid-cols-1 md:grid-cols-2 gap-8 lg:gap-14 items-center">
  <div class="flex flex-col items-start text-left space-y-4">
    <svg class="h-11 sm:h-12 w-auto overflow-visible" viewBox="0 0 460 120"><defs><clipPath id="cbh"><rect x="260" y="18" width="95" height="79"/></clipPath></defs><text class="logo-text" x="34" y="96">Chec</text><text class="logo-text" x="348" y="96">IT</text><polygon fill="#FFF" points="301,67 319,67 344,96 322,96"/><g clip-path="url(#cbh)"><rect fill="#32CFA0" x="275" y="42" width="17.5" height="55"/><line fill="none" stroke="#32CFA0" stroke-width="17.5" x1="281" y1="98" x2="344" y2="12"/></g></svg>
    <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-white">Message Scanner</h1>
    <p class="text-sm sm:text-[15px] text-[#A5A5A5] max-w-md leading-relaxed">Spot phishing links and scam messages right from your keyboard before you click. Tap once to scan suspicious texts and get instant protection.</p>
    <div class="flex flex-wrap items-center gap-3 pt-2">
      <a href="#" onclick="return false;" class="px-6 py-2.5 rounded-full bg-[#32CFA0] text-black text-sm font-semibold hover:brightness-110 transition shadow-[0_10px_30px_-8px_rgba(50,207,160,0.45)]">Get it now</a>
      <button id="replay-btn" type="button" class="px-5 py-2.5 text-sm font-medium text-[#A5A5A5] hover:text-white bg-[#111513] border border-[#1B2420] rounded-full transition cursor-pointer">Replay Demo</button>
    </div>
  </div>
  <div class="stage-3d flex items-center justify-center h-full min-h-0">
    <div class="phone-3d relative w-full max-w-[275px] h-[470px] bg-[#0a0d0b] rounded-[36px] p-2 border border-[#1B2420] shadow-[35px_45px_90px_-15px_rgba(0,0,0,.95),0_25px_70px_-15px_rgba(50,207,160,.2)] flex flex-col">
      <div id="phone-screen" class="relative w-full h-full bg-black rounded-[28px] overflow-hidden flex flex-col justify-between">
        <div id="demo-pointer" class="demo-pointer"></div>
        <div id="checkit-notif" class="hidden absolute top-3 left-3 right-3 z-40 bg-[#111513]/95 backdrop-blur-md border border-red-500/40 rounded-2xl p-3 shadow-2xl"><div class="flex items-start gap-2.5"><div id="mobile-alert-tick" class="w-8 h-8 rounded-xl bg-[#32CFA0]/15 border border-[#32CFA0]/40 flex items-center justify-center shrink-0"><svg class="w-4 h-4" viewBox="0 0 80 80" fill="none"><rect class="tick-bar" fill="#32CFA0" x="14" y="28" width="13" height="38"/><line class="tick-stroke" stroke="#32CFA0" stroke-width="13" x1="18" y1="67" x2="68" y2="10"/></svg></div><div class="flex-1 min-w-0"><div class="flex items-center justify-between"><span class="text-[11px] font-semibold text-white">CheckIT Alert</span><span class="text-[9px] text-[#A5A5A5]">now</span></div><p class="text-[11px] text-red-400 font-medium mt-0.5">Phishing scam detected</p></div></div></div>
        <div class="flex-1 flex flex-col justify-between p-4 pt-5">
          <div class="flex items-center justify-between pb-2.5 border-b border-[#1B2420]"><div class="flex items-center gap-2"><div class="w-7 h-7 rounded-full bg-[#111513] border border-[#1B2420] flex items-center justify-center text-[10px] text-[#A5A5A5] font-semibold">?</div><div><div class="text-xs font-medium text-white">Unknown</div><div class="text-[9px] text-[#A5A5A5]">SMS Message</div></div></div><span class="text-[10px] text-[#A5A5A5]">9:41</span></div>
          <div class="flex-1 flex flex-col justify-end py-2"><div id="scam-msg" class="hidden flex flex-col items-start max-w-[92%]"><div id="scam-msg-bubble" class="bg-[#111513] border border-[#1B2420] rounded-2xl rounded-tl-sm px-3 py-2 text-[11px] text-[#E5E5E5] leading-relaxed"><span class="font-semibold text-white">Bank Alert:</span> Your account is locked. Verify now: <span class="text-[#32CFA0] underline">http://bit.ly/sec-login</span></div><span class="text-[9px] text-[#A5A5A5] mt-1 ml-1">Just now</span></div></div>
        </div>
        <div class="bg-[#0b0e0c] border-t border-[#1B2420] px-2 pt-2 pb-3 select-none space-y-1.5">
          <div class="flex items-center justify-between bg-[#111513] border border-[#1B2420] rounded-xl px-2.5 py-1.5"><svg class="h-3.5 w-auto overflow-visible" viewBox="0 0 460 120"><text class="logo-text" x="34" y="96">Chec</text><text class="logo-text" x="348" y="96">IT</text><polygon fill="#FFF" points="301,67 319,67 344,96 322,96"/><rect fill="#32CFA0" x="275" y="42" width="17.5" height="55"/><line stroke="#32CFA0" stroke-width="17.5" x1="281" y1="98" x2="344" y2="12"/></svg><button id="check-btn" type="button" class="px-3 py-1 rounded-full bg-[#32CFA0] text-black text-[10px] font-semibold cursor-pointer">Check</button></div>
          <div class="flex gap-1"><div class="flex-1 h-5 bg-[#111513] rounded"></div><div class="flex-1 h-5 bg-[#111513] rounded"></div><div class="flex-1 h-5 bg-[#111513] rounded"></div><div class="flex-1 h-5 bg-[#111513] rounded"></div><div class="flex-1 h-5 bg-[#111513] rounded"></div></div>
          <div class="flex gap-1 px-2"><div class="flex-1 h-5 bg-[#111513] rounded"></div><div class="flex-1 h-5 bg-[#111513] rounded"></div><div class="flex-1 h-5 bg-[#111513] rounded"></div><div class="flex-1 h-5 bg-[#111513] rounded"></div></div>
          <div class="flex gap-1"><div class="w-10 h-5 bg-[#111513] rounded"></div><div class="flex-1 h-5 bg-[#111513] rounded"></div><div class="w-12 h-5 bg-[#1B2420] rounded"></div></div>
        </div>
      </div>
    </div>
  </div>
</main>
<section id="demo-mac" class="hidden w-full max-w-5xl flex-1 min-h-0 grid-cols-1 md:grid-cols-2 gap-8 lg:gap-14 items-center">
  <div class="flex flex-col items-start text-left space-y-4">
    <svg class="h-11 sm:h-12 w-auto overflow-visible" viewBox="0 0 460 120"><text class="logo-text" x="34" y="96">Chec</text><text class="logo-text" x="348" y="96">IT</text><polygon fill="#FFF" points="301,67 319,67 344,96 322,96"/><rect fill="#32CFA0" x="275" y="42" width="17.5" height="55"/><line stroke="#32CFA0" stroke-width="17.5" x1="281" y1="98" x2="344" y2="12"/></svg>
    <h2 class="text-2xl sm:text-3xl font-bold tracking-tight text-white">Browser Extension</h2>
    <p class="text-sm sm:text-[15px] text-[#A5A5A5] max-w-md leading-relaxed">Catch fake news alerts and malicious update popups directly on your Mac browser. Click the CheckIT tick to verify any page in one second.</p>
    <div class="flex flex-wrap items-center gap-3 pt-2">
      <a href="#" onclick="return false;" class="px-6 py-2.5 rounded-full bg-[#32CFA0] text-black text-sm font-semibold hover:brightness-110 transition shadow-[0_10px_30px_-8px_rgba(50,207,160,0.45)]">Add to Browser</a>
      <button id="replay-mac-btn" type="button" class="px-5 py-2.5 text-sm font-medium text-[#A5A5A5] hover:text-white bg-[#111513] border border-[#1B2420] rounded-full transition cursor-pointer">Replay Demo</button>
    </div>
  </div>
  <div class="stage-3d flex items-center justify-center h-full min-h-0">
    <div class="mac-3d relative w-full max-w-[460px] bg-[#0b0e0c] rounded-2xl border border-[#1B2420] shadow-2xl overflow-hidden">
      <div class="flex items-center gap-3 px-3.5 py-2.5 bg-[#111513] border-b border-[#1B2420]">
        <div class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-[#ff5f56]/80"></span><span class="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]/80"></span><span class="w-2.5 h-2.5 rounded-full bg-[#27c93f]/80"></span></div>
        <div class="flex-1 bg-[#0a0d0b] border border-[#1B2420] rounded-lg px-2.5 py-1 text-[10px] text-[#A5A5A5] truncate"><span class="text-red-400">⚠</span> breaking-news-update.xyz/alert</div>
        <button id="mac-ext-btn" type="button" class="w-7 h-7 rounded-lg bg-[#0a0d0b] border border-[#32CFA0]/50 flex items-center justify-center cursor-pointer"><svg class="w-4 h-4" viewBox="0 0 80 80" fill="none"><rect fill="#32CFA0" x="14" y="28" width="13" height="38"/><line stroke="#32CFA0" stroke-width="13" x1="18" y1="67" x2="68" y2="10"/></svg></button>
      </div>
      <div class="relative h-[280px] bg-[#060807] p-5 flex flex-col justify-between overflow-hidden">
        <div class="space-y-2 opacity-60"><div class="h-3 w-28 bg-[#1B2420] rounded"></div><div class="h-4 w-4/5 bg-[#1B2420] rounded"></div><div class="h-3 w-full bg-[#111513] rounded"></div></div>
        <div id="mac-scam-popup" class="bg-[#111513] border border-[#1B2420] rounded-xl p-3.5 max-w-[270px]"><div class="text-[11px] font-semibold text-white">Urgent System Update Available</div><p class="text-[10px] text-[#A5A5A5] mt-1">Download <span class="text-[#32CFA0] underline">update-patch.dmg</span> to continue.</p><div class="mt-2 inline-block px-3 py-1 rounded bg-white/10 text-[10px] text-white">Install Update</div></div>
        <div id="mac-ext-alert" class="hidden absolute top-3 right-3 z-30 w-[220px] bg-[#111513]/95 border border-red-500/45 rounded-2xl p-3 shadow-2xl"><div class="flex items-start gap-2.5"><div id="mac-alert-tick" class="w-8 h-8 rounded-lg bg-[#32CFA0]/15 border border-[#32CFA0]/50 flex items-center justify-center shrink-0"><svg class="w-4 h-4" viewBox="0 0 80 80" fill="none"><rect class="tick-bar" fill="#32CFA0" x="14" y="28" width="13" height="38"/><line class="tick-stroke" stroke="#32CFA0" stroke-width="13" x1="18" y1="67" x2="68" y2="10"/></svg></div><div><div class="text-[11px] font-semibold text-white">CheckIT Extension</div><p class="text-[10px] text-red-400 font-medium mt-0.5">Fake update • Scam site</p></div></div></div>
        <div id="mac-pointer" class="demo-pointer"></div>
      </div>
    </div>
  </div>
</section>
<script>
const tabMobile=document.getElementById('tab-mobile'),tabMac=document.getElementById('tab-mac'),demoMobile=document.getElementById('demo-mobile'),demoMac=document.getElementById('demo-mac');
let currentDemo='mobile',autoSwitchTimer=null,timers=[],macTimers=[];
function startAutoSwitch(){clearTimeout(autoSwitchTimer);autoSwitchTimer=setTimeout(()=>switchDemo(currentDemo==='mobile'?'mac':'mobile'),10000)}
function switchDemo(t){currentDemo=t;if(t==='mobile'){tabMobile.classList.add('is-active');tabMobile.classList.remove('text-[#A5A5A5]');tabMac.classList.remove('is-active');tabMac.classList.add('text-[#A5A5A5]');demoMac.classList.remove('view-active');demoMac.classList.add('hidden');demoMobile.classList.remove('hidden');demoMobile.classList.add('view-active');clearMacTimers();runDemo()}else{tabMac.classList.add('is-active');tabMac.classList.remove('text-[#A5A5A5]');tabMobile.classList.remove('is-active');tabMobile.classList.add('text-[#A5A5A5]');demoMobile.classList.remove('view-active');demoMobile.classList.add('hidden');demoMac.classList.remove('hidden');demoMac.classList.add('view-active');clearTimers();runMacDemo()}startAutoSwitch()}
tabMobile.onclick=()=>switchDemo('mobile');tabMac.onclick=()=>switchDemo('mac');
const scamMsg=document.getElementById('scam-msg'),scamMsgBubble=document.getElementById('scam-msg-bubble'),checkBtn=document.getElementById('check-btn'),checkitNotif=document.getElementById('checkit-notif'),mobileAlertTick=document.getElementById('mobile-alert-tick'),pointer=document.getElementById('demo-pointer'),phoneScreen=document.getElementById('phone-screen');
function clearTimers(){timers.forEach(clearTimeout);timers=[]}
function resetDemo(){clearTimers();scamMsg.classList.add('hidden');scamMsg.classList.remove('animate-msg');scamMsgBubble.classList.remove('is-scanning','border-red-500/60');scamMsgBubble.classList.add('border-[#1B2420]');checkitNotif.classList.remove('notif-show');checkitNotif.classList.add('hidden');mobileAlertTick.classList.remove('tick-badge-anim');checkBtn.classList.remove('animate-mint-pulse');checkBtn.textContent='Check';pointer.classList.remove('active','clicking');pointer.style.top='50%';pointer.style.left='50%'}
function triggerScan(){checkBtn.classList.remove('animate-mint-pulse');checkBtn.textContent='Checking...';scamMsgBubble.classList.add('is-scanning');timers.push(setTimeout(()=>{scamMsgBubble.classList.remove('is-scanning','border-[#1B2420]');scamMsgBubble.classList.add('border-red-500/60');checkBtn.textContent='Check';checkitNotif.classList.remove('hidden');checkitNotif.classList.add('notif-show');mobileAlertTick.classList.add('tick-badge-anim')},1150))}
function runDemo(){resetDemo();timers.push(setTimeout(()=>{scamMsg.classList.remove('hidden');scamMsg.classList.add('animate-msg')},400));timers.push(setTimeout(()=>checkBtn.classList.add('animate-mint-pulse'),1050));timers.push(setTimeout(()=>{const s=phoneScreen.getBoundingClientRect(),b=checkBtn.getBoundingClientRect();pointer.style.left=(s.width>0?(b.left-s.left+b.width/2)+'px':'82%');pointer.style.top=(s.width>0?(b.top-s.top+b.height/2)+'px':'72%');pointer.classList.add('active')},1500));timers.push(setTimeout(()=>{pointer.classList.add('clicking');triggerScan()},2250));timers.push(setTimeout(()=>pointer.classList.remove('active','clicking'),2550))}
checkBtn.onclick=()=>{if(!scamMsg.classList.contains('hidden')){clearTimers();pointer.classList.remove('active','clicking');triggerScan()}};document.getElementById('replay-btn').onclick=runDemo;
const macExtBtn=document.getElementById('mac-ext-btn'),macExtAlert=document.getElementById('mac-ext-alert'),macAlertTick=document.getElementById('mac-alert-tick'),macScamPopup=document.getElementById('mac-scam-popup'),macPointer=document.getElementById('mac-pointer');
function clearMacTimers(){macTimers.forEach(clearTimeout);macTimers=[]}
function resetMacDemo(){clearMacTimers();macExtAlert.classList.add('hidden');macExtAlert.classList.remove('pop-in');macAlertTick.classList.remove('tick-badge-anim');macExtBtn.classList.remove('ext-zoom','animate-mint-pulse');macScamPopup.classList.remove('border-red-500/60','is-scanning');macScamPopup.classList.add('border-[#1B2420]');macPointer.classList.remove('active','clicking');macPointer.style.left='45%';macPointer.style.top='65%'}
function runMacDemo(){resetMacDemo();macTimers.push(setTimeout(()=>macExtBtn.classList.add('animate-mint-pulse'),500));macTimers.push(setTimeout(()=>{macPointer.style.left='93%';macPointer.style.top='6%';macPointer.classList.add('active')},1050));macTimers.push(setTimeout(()=>{macPointer.classList.add('clicking');macExtBtn.classList.remove('animate-mint-pulse');macExtBtn.classList.add('ext-zoom');macScamPopup.classList.add('is-scanning')},1750));macTimers.push(setTimeout(()=>macPointer.classList.remove('active','clicking'),2050));macTimers.push(setTimeout(()=>{macScamPopup.classList.remove('is-scanning','border-[#1B2420]');macScamPopup.classList.add('border-red-500/60');macExtAlert.classList.remove('hidden');macExtAlert.classList.add('pop-in');macAlertTick.classList.add('tick-badge-anim')},2550))}
macExtBtn.onclick=runMacDemo;document.getElementById('replay-mac-btn').onclick=runMacDemo;
window.onload=()=>{runDemo();startAutoSwitch()};
</script></body></html>`;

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
            className={`relative w-full max-h-[90vh] rounded-[28px] glass-card flex flex-col overflow-hidden border border-white/[0.1] shadow-2xl transition-all duration-300 ${
              infoModal === 'upcoming' ? 'max-w-6xl w-[96vw]' : 'max-w-2xl'
            }`}
          >
            {infoModal !== 'upcoming' ? (
              <div className="p-5 border-b border-white/[0.08] flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-white">
                    {infoModal === 'privacy' ? 'Privacy Policy' : 'Core Team'}
                  </h3>
                  <p className="text-xs text-[#8E8E93] mt-0.5">
                    {infoModal === 'privacy'
                      ? 'How Check It handles your messages and screenshots'
                      : 'Dharmaraja College, Kandy'}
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
            ) : (
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-black/65 hover:bg-white/[0.18] backdrop-blur-md border border-white/[0.14] text-white flex items-center justify-center text-lg leading-none transition-colors cursor-pointer"
                aria-label="Close"
              >
                ×
              </button>
            )}

            <div className={infoModal === 'upcoming' ? 'p-0 overflow-hidden' : 'p-5 overflow-y-auto'}>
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
                <iframe
                  title="CheckIT Interactive Scam Detection Demos"
                  className="w-full h-[82vh] max-h-[680px] min-h-[540px] border-0 bg-black block"
                  scrolling="no"
                  srcDoc={UPCOMING_DEMO_HTML}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
