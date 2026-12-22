import type { SupportedLanguage } from '../types';

export interface UiStrings {
  subtitle: string;
  steps: {
    1: { title: string; subtitle: string };
    2: { title: string; subtitle: string };
    3: { title: string; subtitle: string };
    4: { title: string; subtitle: string };
  };
  step1Heading: string;
  step1Desc: string;
  tryExample: string;
  placeholder: string;
  uploadTitle: string;
  uploadSub: string;
  scanButton: string;
  step2Heading: string;
  step2Desc: string;
  step3Heading: string;
  step3Desc: string;
  step4Heading: string;
  step4Desc: string;
  ifComply: string;
  nextSteps: string;
  verdictDanger: string;
  verdictCaution: string;
  verdictSafe: string;
  senderWants: string;
  copyWarning: string;
  copiedWarning: string;
  printReport: string;
  scanAnother: string;
}

export const LANGUAGE_OPTIONS: { id: SupportedLanguage; label: string; short: string }[] = [
  { id: 'en', label: 'English', short: 'EN' },
  { id: 'si', label: 'සිංහල', short: 'සිං' },
  { id: 'singlish', label: 'Singlish', short: 'Singlish' },
  { id: 'ta', label: 'தமிழ்', short: 'தமிழ்' },
];

export const UI_STRINGS: Record<SupportedLanguage, UiStrings> = {
  en: {
    subtitle: 'Step-by-Step AI Scam & Phishing Dissector',
    steps: {
      1: { title: 'Add Message', subtitle: 'Paste text, link, or screenshot' },
      2: { title: 'Link & Rule Check', subtitle: 'Instant local URL forensics' },
      3: { title: 'AI Trickery Check', subtitle: 'Gemini reads tone & tactics' },
      4: { title: 'Verdict & Actions', subtitle: 'Clear proof & safe next steps' },
    },
    step1Heading: 'Add a Suspicious Message, Link, or Screenshot',
    step1Desc: 'Supports English, Sinhala (සිංහල), Singlish, and Tamil (தமிழ்) — text or screenshots.',
    tryExample: 'Try a 1-click example:',
    placeholder: 'Paste any suspicious SMS, email, WhatsApp message, or link in English, Sinhala, Singlish, or Tamil...',
    uploadTitle: 'Upload a Screenshot',
    uploadSub: 'Drag & drop, click, or press Ctrl+V',
    scanButton: "Scan Now — Check If It's a Scam",
    step2Heading: 'Quick Link & Fact Check',
    step2Desc: 'Before using AI, local code checks the real website domain, encryption, and multilingual scam triggers.',
    step3Heading: 'AI Tone & Trickery Check',
    step3Desc: 'Gemini AI reads the full message to spot subtle social engineering that simple rules miss.',
    step4Heading: 'What Happens If You Click & What To Do Next',
    step4Desc: 'Clear, safe guidance you can follow right away or forward to family, friends, or IT.',
    ifComply: 'What likely happens if you comply',
    nextSteps: 'Recommended Next Steps',
    verdictDanger: 'Danger — Likely a Scam',
    verdictCaution: 'Caution — Looks Suspicious',
    verdictSafe: 'Safe — No Scam Signals Found',
    senderWants: 'What the sender wants:',
    copyWarning: 'Copy Warning to Share',
    copiedWarning: 'Copied Warning!',
    printReport: 'Print / Save PDF Report',
    scanAnother: 'Scan Another Message',
  },
  si: {
    subtitle: 'පියවරෙන් පියවර AI වංචා සහ ෆිෂිං පරීක්ෂකය',
    steps: {
      1: { title: 'පණිවිඩය එක් කරන්න', subtitle: 'පණිවිඩය, ලින්ක් හෝ ස්ක්‍රීන්ෂොට්' },
      2: { title: 'ලින්ක් පරීක්ෂාව', subtitle: 'ක්ෂණික වෙබ් අඩවි පරීක්ෂාව' },
      3: { title: 'AI උපක්‍රම පරීක්ෂාව', subtitle: 'Gemini AI මගින් විශ්ලේෂණය' },
      4: { title: 'තීරණය සහ පියවර', subtitle: 'ආරක්ෂිත උපදෙස් සහ වාර්තාව' },
    },
    step1Heading: 'සැක සහිත පණිවිඩයක්, ලින්ක් එකක් හෝ ස්ක්‍රීන්ෂොට් එකක් එක් කරන්න',
    step1Desc: 'සිංහල, Singlish, දෙමළ (தமிழ்) සහ ඉංග්‍රීසි පණිවිඩ හෝ ස්ක්‍රීන්ෂොට් පරීක්ෂා කළ හැක.',
    tryExample: 'උදාහරණයක් තෝරන්න:',
    placeholder: 'සැක සහිත SMS, WhatsApp පණිවිඩයක් හෝ ලින්ක් එකක් මෙහි paste කරන්න...',
    uploadTitle: 'ස්ක්‍රීන්ෂොට් එකක් දමන්න',
    uploadSub: 'Click කරන්න හෝ Ctrl+V ඔබන්න',
    scanButton: 'දැන් පරීක්ෂා කරන්න — මෙය වංචාවක්ද?',
    step2Heading: 'ක්ෂණික ලින්ක් සහ මූලික පරීක්ෂාව',
    step2Desc: 'AI භාවිතයට පෙර සැබෑ වෙබ් අඩවිය, ආරක්ෂාව සහ වංචනික වචන ක්ෂණිකව පරීක්ෂා කරයි.',
    step3Heading: 'AI උපක්‍රම සහ භාෂා විශ්ලේෂණය',
    step3Desc: 'සාමාන්‍ය නීතිවලට හසු නොවන සියුම් රැවටීම් සහ බලපෑම් Gemini AI හඳුනා ගනී.',
    step4Heading: 'ක්ලික් කළහොත් කුමක් වේද? — ඊළඟට කළ යුතු දේ',
    step4Desc: 'ඔබට හෝ පවුලේ අයට ආරක්ෂිතව අනුගමනය කළ හැකි පැහැදිලි උපදෙස්.',
    ifComply: 'ඔබ මෙයට ප්‍රතිචාර දැක්වුවහොත් සිදුවිය හැකි දේ',
    nextSteps: 'ආරක්ෂිත පියවර',
    verdictDanger: 'අවදානම් — මෙය වංචාවක් විය හැකියි',
    verdictCaution: 'ප්‍රවේශම් වන්න — සැක සහිතයි',
    verdictSafe: 'ආරක්ෂිතයි — වංචනික ලක්ෂණ නොමැත',
    senderWants: 'වංචාකරුගේ අරමුණ:',
    copyWarning: 'අනතුරු ඇඟවීම කොපි කරන්න',
    copiedWarning: 'කොපි වුණා!',
    printReport: 'PDF වාර්තාව මුද්‍රණය කරන්න',
    scanAnother: 'තවත් පණිවිඩයක් පරීක්ෂා කරන්න',
  },
  singlish: {
    subtitle: 'Step-by-Step AI Scam & Phishing Check Karanna',
    steps: {
      1: { title: 'Message Eka Danna', subtitle: 'Text, link, or screenshot ekak' },
      2: { title: 'Link & Rule Check', subtitle: 'Aththa website eka balanawa' },
      3: { title: 'AI Trickery Check', subtitle: 'Gemini AI tone eka kiyawanawa' },
      4: { title: 'Result & Next Steps', subtitle: 'Karanna ona dewal pahadiliwa' },
    },
    step1Heading: 'Saka sahitha Message ekak, Link ekak, or Screenshot ekak danna',
    step1Desc: 'English, Sinhala (සිංහල), Singlish, saha Tamil (தமிழ்) okkoma support karanawa.',
    tryExample: '1-click example ekak try karanna:',
    placeholder: 'Saka sahitha SMS, WhatsApp message ekak, or link ekak methana paste karanna...',
    uploadTitle: 'Screenshot Ekak Danna',
    uploadSub: 'Drag & drop, click, or Ctrl+V obanna',
    scanButton: 'Danma Scan Karanna — Meka Scam Ekakda?',
    step2Heading: 'Quick Link & Fact Check',
    step2Desc: 'AI walata kalin, aththa domain eka, HTTP/HTTPS, saha scam wachana check karanawa.',
    step3Heading: 'AI Tone & Manipulation Check',
    step3Desc: 'Normal rules walata ahu nowena boru job offers, panic tricks Gemini AI allagannawa.',
    step4Heading: 'Click Kaloth Mokada Wenne? — Karanna Ona Dewal',
    step4Desc: 'Oyata ho gedara ayata yawanna puluwan sarala arakshitha upades.',
    ifComply: 'Link eka click kaloth ho details dunnoth wenna puluwan de',
    nextSteps: 'Dan Karanna Ona Dewal',
    verdictDanger: 'Danger — Meka Scam Ekak Wenna Puluwan',
    verdictCaution: 'Parissam Wenna — Tikak Saka Sahithai',
    verdictSafe: 'Safe — Scam Lakunu Mukuth Na',
    senderWants: 'Yawanakenage aramuna:',
    copyWarning: 'Warning Eka Copy Karanna',
    copiedWarning: 'Copy Wuna!',
    printReport: 'PDF Report Ekak Ganna',
    scanAnother: 'Thawa Message Ekak Check Karanna',
  },
  ta: {
    subtitle: 'படிப்படியான AI மோசடி மற்றும் ஃபிஷிங் பரிசோதகர்',
    steps: {
      1: { title: 'செய்தியைச் சேர்க்கவும்', subtitle: 'உரை, இணைப்பு அல்லது ஸ்கிரீன்ஷாட்' },
      2: { title: 'இணைப்பு பரிசோதனை', subtitle: 'உடனடி இணையதள சரிபார்ப்பு' },
      3: { title: 'AI தந்திரப் பரிசோதனை', subtitle: 'Gemini AI பகுப்பாய்வு' },
      4: { title: 'முடிவு & பாதுகாப்பு', subtitle: 'தெளிவான ஆதாரம் & படிகள்' },
    },
    step1Heading: 'சந்தேகத்திற்குரிய செய்தி, இணைப்பு அல்லது ஸ்கிரீன்ஷாட்டைச் சேர்க்கவும்',
    step1Desc: 'தமிழ், சிங்களம் (සිංහල), Singlish மற்றும் ஆங்கிலம் அனைத்தையும் ஆதரிக்கிறது.',
    tryExample: 'மாதிரி ஒன்றை முயற்சிக்கவும்:',
    placeholder: 'சந்தேகமான SMS, WhatsApp செய்தி அல்லது இணைப்பை இங்கே ஒட்டவும்...',
    uploadTitle: 'ஸ்கிரீன்ஷாட் பதிவேற்றவும்',
    uploadSub: 'கிளிக் செய்யவும் அல்லது Ctrl+V அழுத்தவும்',
    scanButton: 'இப்போது பரிசோதிக்கவும் — இது மோசடியா?',
    step2Heading: 'விரைவு இணைப்பு & விதி பரிசோதனை',
    step2Desc: 'AI-க்கு முன், உண்மையான இணையதள முகவரி மற்றும் மோசடி வார்த்தைகளை உடனடியாகச் சரிபார்க்கும்.',
    step3Heading: 'AI தொனி & ஏமாற்றுப் பரிசோதனை',
    step3Desc: 'சாதாரண விதிகளில் சிக்காத நுட்பமான ஏமாற்று தந்திரங்களை Gemini AI கண்டறியும்.',
    step4Heading: 'கிளிக் செய்தால் என்ன நடக்கும்? — அடுத்த படிகள்',
    step4Desc: 'நீங்களும் உங்கள் குடும்பத்தினரும் பாதுகாப்பாக இருக்கத் தெளிவான வழிகாட்டல்.',
    ifComply: 'நீங்கள் இதற்குப் பதிலளித்தால் நடக்கக்கூடியது',
    nextSteps: 'பரிந்துரைக்கப்பட்ட பாதுகாப்புப் படிகள்',
    verdictDanger: 'அபாயம் — இது மோசடியாக இருக்கலாம்',
    verdictCaution: 'எச்சரிக்கை — சந்தேகத்திற்குரியது',
    verdictSafe: 'பாதுகாப்பானது — மோசடி அறிகுறிகள் இல்லை',
    senderWants: 'அனுப்புநரின் நோக்கம்:',
    copyWarning: 'எச்சரிக்கையை நகலெடு',
    copiedWarning: 'நகலெடுக்கப்பட்டது!',
    printReport: 'PDF அறிக்கையை அச்சிடு',
    scanAnother: 'மற்றொரு செய்தியைச் சரிபார்',
  },
};
