export const REPORT_REASONS = [
  'Uncomfortable or unsafe behavior',
  'No-show or late cancellation',
  'Faulty cable or overheating phone',
  'Suspicious USB or data transfer prompt',
  'Spam or misleading profile',
  'Other safety concern',
] as const;

export const SAFE_MEETUP_PRESETS = [
  'Coffee shop entrance',
  'Public library lobby',
  'Mall food court',
  'Campus main plaza',
  'Train station lobby',
  'Supermarket front bench',
] as const;

export const QUICK_CHAT_REPLIES = [
  'On my way (~2 min)',
  "I'm at the main entrance",
  'Ready to connect',
  'Please set USB to charge-only',
  'Thanks for the boost!',
  'Heading out soon',
] as const;

export const BUG_REPORT_CATEGORIES = [
  { id: 'bug', label: 'App bug / glitch' },
  { id: 'crash', label: 'Crash or freeze' },
  { id: 'safety', label: 'Safety concern' },
  { id: 'account', label: 'Account / login issue' },
  { id: 'feature', label: 'Feature idea' },
] as const;
