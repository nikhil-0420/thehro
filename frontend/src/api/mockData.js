export const STATIC_HELP_CONTACTS = [
  {
    name: 'National Cyber Crime Helpline',
    type: 'call',
    value: '1930',
    note: 'Free. Report fraud as early as possible.',
  },
  {
    name: 'Report online',
    type: 'link',
    value: 'https://cybercrime.gov.in',
    note: 'Official cyber crime portal.',
  },
  {
    name: 'Your bank',
    type: 'text',
    value: 'Use the number on the back of your card',
    note: 'Ask them to block your card or freeze transfers.',
  },
];

export const MOCK_SCAM_LIKELY = {
  id: 'an_8f3k2',
  verdict: 'scam_likely',
  risk_score: 94,
  confidence: 'high',
  headline: 'This is almost certainly a scam.',
  summary:
    'No real police or CBI officer arrests people over a video call or asks for money to close a case.',
  scam_type: 'digital_arrest',
  tactics: [
    { tactic: 'authority', explanation: 'Pretends to be CBI officers.' },
    { tactic: 'fear', explanation: 'Threatens arrest and a frozen bank account.' },
    { tactic: 'isolation', explanation: 'Tells you to stay on the video call.' },
    { tactic: 'secrecy', explanation: 'Tells you not to tell your family.' },
  ],
  evidence: [
    {
      quote: 'you are under digital arrest',
      reason: 'Digital arrest does not exist in Indian law.',
    },
    {
      quote: 'do not tell anyone',
      reason: 'Scammers isolate you so no one can stop you.',
    },
  ],
  input_source: 'text',
  input_text:
    'This is CBI. A parcel in your name has drugs. You are under digital arrest, stay on video and do not tell anyone.',
  links: [
    {
      url: 'http://sbi-kyc-update.xyz/login',
      risk: 'high',
      reason: 'Not an official bank website address.',
    },
  ],
  what_to_do_now: [
    'Hang up or end the video call now.',
    'Do not send any money or share any OTP.',
    'Call someone you trust and tell them what happened.',
    'Call 1930 to report it.',
  ],
  do_not: [
    'Do not stay on the call.',
    "Do not move money to a 'safe account'.",
    'Do not click any link they sent.',
  ],
  say_this: 'I will call back on the official number.',
  trusted_contact_message:
    'I think someone is trying to scam me right now, pretending to be CBI. Please call me immediately. I am not sending any money.',
  help_contacts: STATIC_HELP_CONTACTS,
  engine: 'gemini_rules',
};

export const MOCK_SUSPICIOUS = {
  id: 'an_5m2p9',
  verdict: 'suspicious',
  risk_score: 58,
  confidence: 'medium',
  headline: 'Be careful. This shows signs of a job or fee scam.',
  summary:
    'Real employers and banks do not ask you to pay a registration fee before giving you work or money.',
  scam_type: 'job_investment',
  tactics: [
    {
      tactic: 'too_good_to_be_true',
      explanation: 'Promises high daily pay for simple tasks.',
    },
    {
      tactic: 'payment_demand',
      explanation: 'Asks you to pay a fee upfront.',
    },
  ],
  evidence: [
    {
      quote: 'pay Rs 2,000 registration fee',
      reason: 'Legitimate jobs do not charge a joining or registration fee.',
    },
  ],
  input_source: 'text',
  input_text:
    'Earn Rs 5,000 per day from home liking videos. Just pay Rs 2,000 registration fee to activate your account today.',
  links: [],
  what_to_do_now: [
    'Do not pay any registration or activation fee.',
    'Stop replying to this message or group.',
    'Ask a family member or friend for a second opinion.',
  ],
  do_not: [
    'Do not send money via UPI or bank transfer.',
    'Do not share your bank details or Aadhaar.',
  ],
  say_this: null,
  trusted_contact_message:
    'Someone sent me a job offer asking for Rs 2,000 upfront. Can you check this with me before I reply?',
  help_contacts: STATIC_HELP_CONTACTS,
  engine: 'gemini_rules',
};

export const MOCK_UNCLEAR = {
  id: 'an_1x7q4',
  verdict: 'unclear',
  risk_score: 12,
  confidence: 'low',
  headline: 'No clear signs of a scam, but stay careful.',
  summary:
    'We did not find obvious scam phrases, but never trust a message blindly if it asks you to click a link or act fast.',
  scam_type: 'none_detected',
  tactics: [],
  evidence: [],
  input_source: 'text',
  input_text: 'Your monthly bank statement is ready to view in your official banking app.',
  links: [],
  what_to_do_now: [
    "Do not click links. Open your bank's app yourself.",
    'Check the sender before replying.',
    'If you feel unsure, call someone you trust.',
  ],
  do_not: [
    'Do not share any OTP, PIN, or password.',
    'Do not rush if the message asks you to act immediately.',
  ],
  say_this: null,
  trusted_contact_message:
    'I received a message and want to double-check it with you before I take any action.',
  help_contacts: STATIC_HELP_CONTACTS,
  engine: 'gemini_rules',
};

export const EXAMPLE_SCENARIOS = [
  {
    id: 'digital_arrest',
    label: 'Digital arrest',
    text: 'This is CBI. A parcel in your name has drugs. You are under digital arrest, stay on video and do not tell anyone. http://sbi-kyc-update.xyz/login',
    mockOutcome: 'scam_likely',
  },
  {
    id: 'kyc_bank',
    label: 'KYC / bank',
    text: 'Dear customer, your SBI account will be blocked in 2 hours. Update your PAN KYC immediately at http://sbi-kyc-update.xyz/login or share the OTP sent to your phone.',
    mockOutcome: 'scam_likely',
  },
  {
    id: 'courier',
    label: 'Courier',
    text: 'India Post: Your parcel could not be delivered due to incomplete address. Pay Rs 25 redelivery fee and confirm your card details within 12 hours.',
    mockOutcome: 'scam_likely',
  },
  {
    id: 'job_offer',
    label: 'Job offer',
    text: 'Earn Rs 5,000 per day from home liking videos. Just pay Rs 2,000 registration fee to activate your account today.',
    mockOutcome: 'suspicious',
  },
  {
    id: 'family_voice',
    label: 'Family voice',
    text: 'Beta, my phone is broken and I am calling from a friend number. I need Rs 15,000 urgently for hospital bill, please send on this UPI ID right now and do not tell Papa.',
    mockOutcome: 'scam_likely',
  },
];
