export type ScreenId =
  | 'welcome'
  | 'life'
  | 'today'
  | 'goals'
  | 'finance'
  | 'journal'
  | 'reviews'
  | 'settings'
  | 'alarm';

export type ThemeMode = 'light' | 'dark';
export type AlarmSound = 'Ocean Tide' | 'Crisp Bell' | 'Coastal Chime' | 'Vibrate Only';
export type LeadTime = '5m' | '10m' | '15m' | '30m';
export type RoutinePriority = 'P1' | 'P2' | 'P3' | 'Fixed';
export type RoutineStatus = 'On time' | 'Completed' | 'Fixed shift' | 'Pending' | 'Missed';
export type GoalTimeline = 'daily' | 'monthly' | '3months' | '1year';
export type GoalPriority = 'P1' | 'P2' | 'P3';
export type LifePillar =
  | 'Health & Fitness'
  | 'Synexa Solutions'
  | 'Side Hustles & Content'
  | 'Spirituality & Wellbeing'
  | 'Financial Growth';

export interface Settings {
  theme: ThemeMode;
  calendarConnected: boolean;
  syncPersonalRoutine: boolean;
  syncWorkFocus: boolean;
  alarmSound: AlarmSound;
  leadTime: LeadTime;
  strictLock: boolean;
  snoozeLimit: boolean;
  quoteTime: string;
  sleepTime: string;
  sleepDuration: string;
  journalDate: string;
  journalTime: string;
  journalDayNum: number;
  activeQuoteText: string;
  activeQuoteAuthor: string;
  seeded: boolean;
}

export interface PillarSummary {
  healthWeight: string;
  healthTargetWeight: string;
  healthWorkouts: number;
  synexaLeads: number;
  synexaCalls: number;
  synexaMeetings: number;
  synexaClients: number;
  hustlesYt: number;
  hustlesIg: number;
  hustlesProjects: number;
  spiritTemple: number;
  spiritReadingMins: number;
  spiritJournalEntries: number;
}

export interface FinanceSummary {
  cashSavings: number;
  febAllocSave: number;
  febAllocExp: number;
}

export interface RoutineBlock {
  id: string;
  title: string;
  timeWindow: string;
  notes: string;
  priority: RoutinePriority;
  completed: boolean;
  alarm: boolean;
  status: RoutineStatus;
  sortOrder: number;
}

export interface GoalMilestone {
  text: string;
  done: boolean;
}

export interface Goal {
  id: string;
  title: string;
  timeline: GoalTimeline;
  pillar: LifePillar;
  priority: GoalPriority;
  startDate: string;
  targetDate: string;
  currentValue: number;
  targetValue: number;
  unit: string;
  notes: string;
  linkedGoalId: string;
  milestones: GoalMilestone[];
  completed: boolean;
}

export interface IncomeRecord {
  id: string;
  category: string;
  source: string;
  amount: number;
  date: string;
  recurring: boolean;
}

export interface ExpenseRecord {
  id: string;
  category: string;
  description: string;
  amount: number;
  date: string;
}

export interface FixedDeposit {
  id: string;
  bank: string;
  principal: number;
  maturity: string;
}

export interface GoldContribution {
  id: string;
  month: string;
  amount: number;
  status: string;
}

export interface JournalEntry {
  dateKey: string;
  gratitude1: string;
  gratitude2: string;
  gratitude3: string;
  passage: string;
  tomorrowNotes: string;
  weight: string;
  height: string;
}

export interface MealLog {
  id: string;
  dateKey: string;
  type: string;
  time: string;
  name: string;
  notes: string;
  img: string;
}

export interface ProgressPhoto {
  id: string;
  label: string;
  tag: string;
  date: string;
  time: string;
  src: string;
  alt: string;
}

export interface Review {
  id: string;
  reviewType: 'weekly' | 'monthly';
  periodKey: string;
  wins: string;
  challenges: string;
  nextPriorities: string;
  summary: string;
  financeNotes: string;
  adjustments: string;
}
