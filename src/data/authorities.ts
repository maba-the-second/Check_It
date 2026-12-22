export interface AuthorityContact {
  name: string;
  cat: 'Cyber & Police' | 'Banks' | 'Telecom & Post' | 'Consumer & Jobs';
  phone: string;
  email: string;
  note: string;
}

export const SL_AUTHORITIES: AuthorityContact[] = [
  { name: 'Sri Lanka CERT|CC', cat: 'Cyber & Police', phone: '101 / +94 11 269 1692', email: 'cert@cert.gov.lk', note: 'Phishing, malware & cyber incidents' },
  { name: 'Police Emergency Hotline', cat: 'Cyber & Police', phone: '119', email: 'police@police.lk', note: 'Immediate threat or emergency' },
  { name: 'CID Cyber Crime Division', cat: 'Cyber & Police', phone: '+94 11 242 2176', email: 'cid@police.lk', note: 'Online fraud & financial scams' },
  { name: 'Computer Crime Investigation (CCID)', cat: 'Cyber & Police', phone: '+94 11 242 2176', email: 'ccid@police.lk', note: 'Cyber extortion & account hacking' },
  { name: 'Police Tell IGP', cat: 'Cyber & Police', phone: '+94 11 242 1111', email: 'telligp@police.lk', note: 'Public police complaints' },
  { name: 'National Child Protection (NCPA)', cat: 'Cyber & Police', phone: '1929', email: 'ncpa@childprotection.gov.lk', note: 'Online safety for children & students' },
  { name: 'Commercial Bank of Ceylon', cat: 'Banks', phone: '+94 11 235 3353', email: 'info@combank.net', note: 'Card blocking & ComBank Digital fraud' },
  { name: 'Bank of Ceylon (BOC)', cat: 'Banks', phone: '1975 / +94 11 220 4444', email: 'boc@boc.lk', note: '24/7 BOC call centre & phishing reports' },
  { name: 'Sampath Bank', cat: 'Banks', phone: '+94 11 230 3050', email: 'info@sampath.lk', note: 'Sampath Vishwa & card fraud desk' },
  { name: 'Hatton National Bank (HNB)', cat: 'Banks', phone: '+94 11 246 2462', email: 'hnbconnect@hnb.lk', note: 'HNB Digital & card security' },
  { name: "People's Bank", cat: 'Banks', phone: '1961 / +94 11 248 1481', email: 'info@peoplesbank.lk', note: "People's Wave & account support" },
  { name: 'National Savings Bank (NSB)', cat: 'Banks', phone: '+94 11 237 9379', email: 'callcentre@nsb.lk', note: 'NSB hotline & scam reporting' },
  { name: 'Central Bank (CBSL) Financial Intelligence', cat: 'Banks', phone: '+94 11 247 7125', email: 'fiu@cbsl.lk', note: 'Financial fraud & pyramid schemes' },
  { name: 'Dialog Axiata', cat: 'Telecom & Post', phone: '1777 / +94 77 767 8678', email: 'service@dialog.lk', note: 'SIM swap, fake prize & SMS spam' },
  { name: 'SLT-Mobitel', cat: 'Telecom & Post', phone: '1717 / 1212', email: 'info@mobitel.lk', note: 'Mobile & broadband scam reports' },
  { name: 'TRCSL (Telecom Regulator)', cat: 'Telecom & Post', phone: '1900 / +94 11 268 9345', email: 'dgtsl@trc.gov.lk', note: 'Spam SMS & spoofed caller IDs' },
  { name: 'Department of Posts (SL Post)', cat: 'Telecom & Post', phone: '1950 / +94 11 232 8301', email: 'info@slpost.lk', note: 'Fake parcel customs fee SMS scams' },
  { name: 'Consumer Affairs Authority (CAA)', cat: 'Consumer & Jobs', phone: '1977', email: 'chairman@caa.gov.lk', note: 'Online shopping & fake seller scams' },
  { name: 'SLBFE (Foreign Employment)', cat: 'Consumer & Jobs', phone: '1989', email: 'info@slbfe.lk', note: 'Fake overseas job & agency scams' },
];
