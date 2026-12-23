import type {
  ExpenseRecord,
  FinanceSummary,
  FixedDeposit,
  Goal,
  GoldContribution,
  IncomeRecord,
  JournalEntry,
  MealLog,
  PillarSummary,
  ProgressPhoto,
  Review,
  RoutineBlock,
  Settings,
} from '../types';

export const ASSETS = {
  nebulaBackdrop: '/src/assets/images/nebula_backdrop_1798051615428.jpg',
  mealBreakfast: '/src/assets/images/meal_breakfast_1798051615412.jpg',
  mealLunch: '/src/assets/images/meal_lunch_1798051615605.jpg',
  progressDay1: '/src/assets/images/progress_day1_1798051615964.jpg',
  progressToday: '/src/assets/images/progress_today_1798051617413.jpg',
} as const;

export const inr = new Intl.NumberFormat('en-IN');

export function formatINR(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  return `${amount < 0 ? '-' : ''}₹${inr.format(abs)}`;
}

export const QUOTES = [
  {
    text: '“We are what we repeatedly do. Excellence, then, is not an act, but a habit.”',
    author: '— Will Durant',
  },
  {
    text: '“Discipline is choosing between what you want now and what you want most.”',
    author: '— Abraham Lincoln',
  },
  {
    text: '“How we spend our days is, of course, how we spend our lives.”',
    author: '— Annie Dillard',
  },
  {
    text: '“Small daily improvements over time lead to stunning results.”',
    author: '— Robin Sharma',
  },
];

export const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  calendarConnected: false,
  syncPersonalRoutine: true,
  syncWorkFocus: true,
  alarmSound: 'Ocean Tide',
  leadTime: '10m',
  strictLock: true,
  snoozeLimit: true,
  quoteTime: '08:00 AM',
  sleepTime: '12:30 AM – 8:00 AM',
  sleepDuration: '7.5 hours',
  journalDate: '2026-12-22',
  journalTime: '20:30',
  journalDayNum: 14,
  activeQuoteText: QUOTES[0].text,
  activeQuoteAuthor: QUOTES[0].author,
  seeded: false,
};

export const DEFAULT_PILLARS: PillarSummary = {
  healthWeight: '68.4',
  healthTargetWeight: '',
  healthWorkouts: 0,
  synexaLeads: 0,
  synexaCalls: 0,
  synexaMeetings: 0,
  synexaClients: 0,
  hustlesYt: 0,
  hustlesIg: 0,
  hustlesProjects: 0,
  spiritTemple: 0,
  spiritReadingMins: 0,
  spiritJournalEntries: 14,
};

export const DEFAULT_FINANCE_SUMMARY: FinanceSummary = {
  cashSavings: 0,
  febAllocSave: 0,
  febAllocExp: 0,
};

export const DEFAULT_ROUTINE_BLOCKS: RoutineBlock[] = [
  {
    id: 'blk-1',
    timeWindow: '8:00 AM – 8:30 AM',
    title: 'Wake up, freshen up, hydrate & morning routine',
    notes: '',
    priority: 'P2',
    completed: true,
    alarm: true,
    status: 'On time',
    sortOrder: 1,
  },
  {
    id: 'blk-2',
    timeWindow: '8:30 AM – 9:00 AM',
    title: 'Breakfast and plan the day',
    notes: '',
    priority: 'P2',
    completed: false,
    alarm: true,
    status: 'On time',
    sortOrder: 2,
  },
  {
    id: 'blk-3',
    timeWindow: '9:00 AM – 11:30 AM',
    title: 'Synexa deep work',
    notes: 'Client acquisition, sales, business development and important projects.',
    priority: 'P1',
    completed: false,
    alarm: true,
    status: 'On time',
    sortOrder: 3,
  },
  {
    id: 'blk-4',
    timeWindow: '11:30 AM – 12:00 PM',
    title: 'Exercise',
    notes: 'Start with a manageable 15-minute beginner workout.',
    priority: 'P2',
    completed: false,
    alarm: true,
    status: 'On time',
    sortOrder: 4,
  },
  {
    id: 'blk-5',
    timeWindow: '12:00 PM – 12:30 PM',
    title: 'Shower and get ready',
    notes: '',
    priority: 'P3',
    completed: false,
    alarm: false,
    status: 'On time',
    sortOrder: 5,
  },
  {
    id: 'blk-6',
    timeWindow: '12:30 PM – 1:00 PM',
    title: 'Lunch',
    notes: '',
    priority: 'P2',
    completed: false,
    alarm: true,
    status: 'On time',
    sortOrder: 6,
  },
  {
    id: 'blk-7',
    timeWindow: '1:00 PM – 1:45 PM',
    title: 'Personal tasks & transition to work',
    notes: '',
    priority: 'P2',
    completed: false,
    alarm: true,
    status: 'On time',
    sortOrder: 7,
  },
  {
    id: 'blk-8',
    timeWindow: '2:00 PM – 11:00 PM',
    title: 'Amazon L2 Technical Support',
    notes: 'Include your actual breaks and meal breaks within this shift.',
    priority: 'Fixed',
    completed: false,
    alarm: true,
    status: 'Fixed shift',
    sortOrder: 8,
  },
  {
    id: 'blk-9',
    timeWindow: '11:00 PM – 12:00 AM',
    title: 'Dinner, relaxation & personal time',
    notes: '',
    priority: 'P3',
    completed: false,
    alarm: false,
    status: 'On time',
    sortOrder: 9,
  },
  {
    id: 'blk-10',
    timeWindow: '12:00 AM – 12:30 AM',
    title: 'Wind down, prep for tomorrow & sleep',
    notes: '',
    priority: 'P3',
    completed: false,
    alarm: true,
    status: 'On time',
    sortOrder: 10,
  },
];

export const DEFAULT_GOALS: Goal[] = [
  {
    id: 'g-d1',
    title: 'Finish 90m Synexa deep work sprint',
    timeline: 'daily',
    pillar: 'Synexa Solutions',
    priority: 'P1',
    startDate: '2026-12-23',
    targetDate: '2026-12-23',
    currentValue: 0,
    targetValue: 1,
    unit: 'session',
    notes: 'Linked to morning alarm & Google Calendar',
    linkedGoalId: 'g-m2',
    milestones: [],
    completed: false,
  },
  {
    id: 'g-d2',
    title: '60m gym workout & 2L hydration',
    timeline: 'daily',
    pillar: 'Health & Fitness',
    priority: 'P2',
    startDate: '2026-12-23',
    targetDate: '2026-12-23',
    currentValue: 0,
    targetValue: 1,
    unit: 'workout',
    notes: 'Log meal & weight in Journal',
    linkedGoalId: 'g-m1',
    milestones: [],
    completed: false,
  },
  {
    id: 'g-d3',
    title: '15m morning stretch & spiritual reading',
    timeline: 'daily',
    pillar: 'Spirituality & Wellbeing',
    priority: 'P3',
    startDate: '2026-12-23',
    targetDate: '2026-12-23',
    currentValue: 1,
    targetValue: 1,
    unit: 'done',
    notes: 'Completed at 06:30 AM',
    linkedGoalId: '',
    milestones: [],
    completed: true,
  },
  {
    id: 'g-m1',
    title: 'Hit 25 mornings without snoozing',
    timeline: 'monthly',
    pillar: 'Health & Fitness',
    priority: 'P1',
    startDate: '2026-12-01',
    targetDate: '2026-12-31',
    currentValue: 14,
    targetValue: 25,
    unit: 'days',
    notes: 'Morning anchor builds consistency across all pillars',
    linkedGoalId: '',
    milestones: [
      { text: '14-day streak achieved', done: true },
      { text: 'Reach 25 days by Dec 31', done: false },
    ],
    completed: false,
  },
  {
    id: 'g-m2',
    title: 'Deliver 3 Synexa Solutions client sprints',
    timeline: 'monthly',
    pillar: 'Synexa Solutions',
    priority: 'P1',
    startDate: '2026-12-01',
    targetDate: '2026-12-31',
    currentValue: 2,
    targetValue: 3,
    unit: 'sprints',
    notes: 'Focus on quality delivery & documentation',
    linkedGoalId: '',
    milestones: [
      { text: 'Sprint 1 & 2 shipped', done: true },
      { text: 'Sprint 3 final review', done: false },
    ],
    completed: false,
  },
  {
    id: 'g-m3',
    title: 'Finish 2 non-fiction books',
    timeline: 'monthly',
    pillar: 'Spirituality & Wellbeing',
    priority: 'P3',
    startDate: '2026-12-01',
    targetDate: '2026-12-31',
    currentValue: 2,
    targetValue: 2,
    unit: 'books',
    notes: 'Read 15 mins daily before sleep',
    linkedGoalId: '',
    milestones: [],
    completed: true,
  },
  {
    id: 'g-3m1',
    title: 'Reach ₹50,000 cash savings + 2 Fixed Deposits',
    timeline: '3months',
    pillar: 'Financial Growth',
    priority: 'P1',
    startDate: '2026-12-01',
    targetDate: '2027-02-28',
    currentValue: 25000,
    targetValue: 90000,
    unit: '₹',
    notes: 'Feb 2027 Bhishi ends → redirect ₹10,000/mo into FDs',
    linkedGoalId: 'g-1y1',
    milestones: [
      { text: 'Save ₹25,000 cash buffer', done: true },
      { text: 'Open FD #1 (₹20,000)', done: false },
      { text: 'Open FD #2 (₹20,000)', done: false },
    ],
    completed: false,
  },
  {
    id: 'g-3m2',
    title: 'Publish 12 content pieces for Side Hustles',
    timeline: '3months',
    pillar: 'Side Hustles & Content',
    priority: 'P2',
    startDate: '2026-12-01',
    targetDate: '2027-02-28',
    currentValue: 4,
    targetValue: 12,
    unit: 'posts',
    notes: '1 post/week on LinkedIn & YouTube shorts',
    linkedGoalId: '',
    milestones: [
      { text: '4 December posts live', done: true },
      { text: '4 January posts', done: false },
    ],
    completed: false,
  },
  {
    id: 'g-1y1',
    title: 'Build ₹1,50,000 reserve (₹50k cash + 5×₹20k FDs)',
    timeline: '1year',
    pillar: 'Financial Growth',
    priority: 'P1',
    startDate: '2026-12-01',
    targetDate: '2027-06-30',
    currentValue: 25000,
    targetValue: 150000,
    unit: '₹',
    notes: 'Tracked live in Finance Hub',
    linkedGoalId: '',
    milestones: [
      { text: '₹50,000 cash reserve', done: false },
      { text: '5 Fixed Deposits × ₹20,000', done: false },
    ],
    completed: false,
  },
  {
    id: 'g-1y2',
    title: 'Complete 365 hours of focused skill & Synexa growth',
    timeline: '1year',
    pillar: 'Synexa Solutions',
    priority: 'P1',
    startDate: '2026-01-01',
    targetDate: '2026-12-31',
    currentValue: 310,
    targetValue: 365,
    unit: 'hrs',
    notes: '1 hour minimum per day',
    linkedGoalId: '',
    milestones: [],
    completed: false,
  },
  {
    id: 'g-1y3',
    title: 'Run a 10K under 55 minutes',
    timeline: '1year',
    pillar: 'Health & Fitness',
    priority: 'P2',
    startDate: '2026-01-01',
    targetDate: '2026-12-31',
    currentValue: 1,
    targetValue: 1,
    unit: 'race',
    notes: 'Achieved personal best in Nov 2026',
    linkedGoalId: '',
    milestones: [],
    completed: true,
  },
];

export const DEFAULT_INCOMES: IncomeRecord[] = [
  {
    id: 'inc-1',
    source: 'Amazon',
    category: 'Amazon salary',
    amount: 35000,
    date: '2026-12-01',
    recurring: true,
  },
];

export const DEFAULT_EXPENSES: ExpenseRecord[] = [
  {
    id: 'exp-1',
    description: 'Monthly family support',
    category: 'Family contribution',
    amount: 20000,
    date: '2026-12-02',
  },
  {
    id: 'exp-2',
    description: 'Monthly Gold / Bhishi',
    category: 'Investments',
    amount: 10000,
    date: '2026-12-05',
  },
];

export const DEFAULT_FDS: FixedDeposit[] = [];

export const DEFAULT_GOLD: GoldContribution[] = [
  { id: 'gold-1', month: 'Dec 2026', amount: 10000, status: 'Recorded' },
];

export const DEFAULT_JOURNAL_ENTRY: JournalEntry = {
  dateKey: '2026-12-22',
  gratitude1: 'Waking up at 6 AM with clear energy',
  gratitude2: 'Quiet 90-min focus block before meetings',
  gratitude3: 'Healthy homemade lunch & sunny walk',
  passage:
    'Completed my morning stretch right when the 06:30 alarm rang, stayed off my phone for the first hour, and finished the main project outline during my deep work block. Feeling noticeably calmer and more consistent than two weeks ago.',
  tomorrowNotes:
    'Prep workout clothes tonight before 9:30 PM wind-down. Start P1 deep work at 9:15 AM and pack almonds for afternoon snack.',
  weight: '68.4',
  height: '174',
};

export const DEFAULT_MEALS: MealLog[] = [
  {
    id: 'meal-1',
    dateKey: '2026-12-22',
    type: 'Breakfast',
    time: '08:00',
    name: 'Greek yogurt, berries & oats',
    notes: 'High protein · Black coffee',
    img: ASSETS.mealBreakfast,
  },
  {
    id: 'meal-2',
    dateKey: '2026-12-22',
    type: 'Lunch',
    time: '13:15',
    name: 'Grilled salmon & greens bowl',
    notes: 'Brown rice, avocado, edamame',
    img: ASSETS.mealLunch,
  },
];

export const DEFAULT_PHOTOS: ProgressPhoto[] = [
  {
    id: 'photo-1',
    label: 'Day 1',
    date: '2026-12-08',
    time: '08:00',
    tag: 'Start',
    src: ASSETS.progressDay1,
    alt: 'Day 1 morning wellness corner check-in photo',
  },
  {
    id: 'photo-2',
    label: 'Today',
    date: '2026-12-22',
    time: '08:15',
    tag: 'Day 14',
    src: ASSETS.progressToday,
    alt: 'Day 14 progress wellness corner photo',
  },
];

export const DEFAULT_REVIEWS: Record<string, Review> = {
  weekly_current: {
    id: 'weekly_current',
    reviewType: 'weekly',
    periodKey: 'Dec 16 – 23',
    wins: 'Kept 14-day morning alarm streak and shipped 2 Synexa client sprints.',
    challenges: 'Skipped 1 midday walk on Friday due to client call overrun.',
    nextPriorities:
      '1. Complete Synexa Sprint 3\n2. Log all meals & weight daily\n3. Open first ₹20k FD in Feb plan',
    summary: '',
    financeNotes: '',
    adjustments: '',
  },
  'monthly_2026-12': {
    id: 'monthly_2026-12',
    reviewType: 'monthly',
    periodKey: '2026-12',
    wins: '',
    challenges: '',
    nextPriorities: '',
    summary: 'Strong habit foundation across morning routine and Synexa delivery.',
    financeNotes: 'Amazon ₹35k income allocated: ₹20k family, ₹10k Bhishi (1 month left).',
    adjustments: 'Redirect ₹10k Bhishi + ₹5k surplus into FDs starting Feb 2027.',
  },
};

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function formatMonthDay(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatTime12(time24: string): string {
  if (!time24 || !time24.includes(':')) return time24 || '';
  const [hStr, mStr] = time24.split(':');
  let h = parseInt(hStr, 10);
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${mStr} ${ampm}`;
}

export function getNextDayStr(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]) + 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function compressImageToDataUrl(file: File, maxDim = 360, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not process image.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export function playAlarmPreview(sound: Settings['alarmSound']): void {
  if (sound === 'Vibrate Only') {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.([150, 80, 150]);
    }
    return;
  }
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    if (sound === 'Ocean Tide') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(329.63, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.45);
    } else if (sound === 'Crisp Bell') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.25);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.3);
    }
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    // Audio playback may be blocked until user gesture
  }
}
