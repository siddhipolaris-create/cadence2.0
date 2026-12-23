import type {
  AlarmSound,
  GoalPriority,
  GoalTimeline,
  LeadTime,
  LifePillar,
  RoutinePriority,
  RoutineStatus,
} from '../types';

export const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_PATTERN = /^\d{2}:\d{2}$/;

export const ALARM_SOUNDS: AlarmSound[] = [
  'Ocean Tide',
  'Crisp Bell',
  'Coastal Chime',
  'Vibrate Only',
];

export const LEAD_TIMES: LeadTime[] = ['5m', '10m', '15m', '30m'];

export const LIFE_PILLARS: LifePillar[] = [
  'Health & Fitness',
  'Synexa Solutions',
  'Side Hustles & Content',
  'Spirituality & Wellbeing',
  'Financial Growth',
];

export const GOAL_TIMELINES: GoalTimeline[] = ['daily', 'monthly', '3months', '1year'];
export const GOAL_PRIORITIES: GoalPriority[] = ['P1', 'P2', 'P3'];
export const ROUTINE_PRIORITIES: RoutinePriority[] = ['P1', 'P2', 'P3', 'Fixed'];
export const ROUTINE_STATUSES: RoutineStatus[] = [
  'On time',
  'Completed',
  'Fixed shift',
  'Pending',
  'Missed',
];

export const LIMITS = {
  id: 128,
  title: 140,
  goalTitle: 160,
  timeWindow: 60,
  notes: 300,
  unit: 24,
  quoteText: 400,
  quoteAuthor: 120,
  category: 60,
  source: 120,
  description: 140,
  bank: 100,
  maturity: 40,
  month: 30,
  status: 30,
  gratitude: 240,
  passage: 4000,
  tomorrowNotes: 2000,
  bodyStat: 16,
  mealType: 40,
  mealName: 140,
  mealNotes: 240,
  mealImg: 500,
  photoLabel: 60,
  photoTag: 40,
  photoSrc: 150000,
  photoAlt: 160,
  reviewText: 2000,
  periodKey: 30,
  sleepTime: 40,
  sleepDuration: 30,
  quoteTime: 20,
  milestones: 15,
  milestoneText: 160,
  maxMoney: 100000000,
  maxCount: 1000000,
} as const;

export function clampStr(value: string | undefined | null, maxLen: number): string {
  return String(value ?? '').slice(0, maxLen);
}

export function clampNonNeg(value: number | string | undefined | null, max: number): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(max, num);
}

export function sanitizeDateStr(value: string | undefined | null, fallback = '2026-12-23'): string {
  const s = String(value ?? '').trim();
  return DATE_PATTERN.test(s) ? s : fallback;
}

export function sanitizeTimeStr(value: string | undefined | null, fallback = '20:30'): string {
  const s = String(value ?? '').trim();
  return TIME_PATTERN.test(s) ? s : fallback;
}

export function makeSafeId(prefix: string): string {
  const raw = `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '');
  return cleaned.slice(0, LIMITS.id);
}

export function isValidDocId(id: string): boolean {
  return id.length >= 1 && id.length <= LIMITS.id && ID_PATTERN.test(id);
}
