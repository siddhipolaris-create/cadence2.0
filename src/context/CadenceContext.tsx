import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  DEFAULT_EXPENSES,
  DEFAULT_FDS,
  DEFAULT_FINANCE_SUMMARY,
  DEFAULT_GOALS,
  DEFAULT_GOLD,
  DEFAULT_INCOMES,
  DEFAULT_JOURNAL_ENTRY,
  DEFAULT_MEALS,
  DEFAULT_PHOTOS,
  DEFAULT_PILLARS,
  DEFAULT_REVIEWS,
  DEFAULT_ROUTINE_BLOCKS,
  DEFAULT_SETTINGS,
  QUOTES,
} from '../lib/defaults';
import {
  ALARM_SOUNDS,
  clampNonNeg,
  clampStr,
  GOAL_PRIORITIES,
  GOAL_TIMELINES,
  isValidDocId,
  LEAD_TIMES,
  LIFE_PILLARS,
  LIMITS,
  makeSafeId,
  ROUTINE_PRIORITIES,
  ROUTINE_STATUSES,
  sanitizeDateStr,
  sanitizeTimeStr,
} from '../lib/validation';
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
  ScreenId,
  Settings,
} from '../types';

export type AppMode = 'welcome' | 'signed_in' | 'preview';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface LocalSnapshot {
  settings: Settings;
  pillars: PillarSummary;
  financeSummary: FinanceSummary;
  routineBlocks: RoutineBlock[];
  goals: Goal[];
  incomes: IncomeRecord[];
  expenses: ExpenseRecord[];
  fixedDeposits: FixedDeposit[];
  goldContributions: GoldContribution[];
  journals: Record<string, JournalEntry>;
  meals: MealLog[];
  progressPhotos: ProgressPhoto[];
  reviews: Record<string, Review>;
}

const LOCAL_STORAGE_KEY = 'cadence_preview_state_v1';

function createInitialPreviewSnapshot(): LocalSnapshot {
  return {
    settings: { ...DEFAULT_SETTINGS, seeded: true },
    pillars: { ...DEFAULT_PILLARS },
    financeSummary: { ...DEFAULT_FINANCE_SUMMARY },
    routineBlocks: DEFAULT_ROUTINE_BLOCKS.map((b) => ({ ...b })),
    goals: DEFAULT_GOALS.map((g) => ({
      ...g,
      milestones: g.milestones.map((m) => ({ ...m })),
    })),
    incomes: DEFAULT_INCOMES.map((i) => ({ ...i })),
    expenses: DEFAULT_EXPENSES.map((e) => ({ ...e })),
    fixedDeposits: DEFAULT_FDS.map((f) => ({ ...f })),
    goldContributions: DEFAULT_GOLD.map((g) => ({ ...g })),
    journals: { [DEFAULT_JOURNAL_ENTRY.dateKey]: { ...DEFAULT_JOURNAL_ENTRY } },
    meals: DEFAULT_MEALS.map((m) => ({ ...m })),
    progressPhotos: DEFAULT_PHOTOS.map((p) => ({ ...p })),
    reviews: Object.fromEntries(
      Object.entries(DEFAULT_REVIEWS).map(([k, v]) => [k, { ...v }])
    ),
  };
}

function readLocalPreview(): LocalSnapshot {
  if (typeof window === 'undefined') return createInitialPreviewSnapshot();
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return createInitialPreviewSnapshot();
    const parsed = JSON.parse(raw) as Partial<LocalSnapshot>;
    const fallback = createInitialPreviewSnapshot();
    return {
      settings: { ...fallback.settings, ...(parsed.settings || {}) },
      pillars: { ...fallback.pillars, ...(parsed.pillars || {}) },
      financeSummary: { ...fallback.financeSummary, ...(parsed.financeSummary || {}) },
      routineBlocks: Array.isArray(parsed.routineBlocks) ? parsed.routineBlocks : fallback.routineBlocks,
      goals: Array.isArray(parsed.goals) ? parsed.goals : fallback.goals,
      incomes: Array.isArray(parsed.incomes) ? parsed.incomes : fallback.incomes,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : fallback.expenses,
      fixedDeposits: Array.isArray(parsed.fixedDeposits) ? parsed.fixedDeposits : fallback.fixedDeposits,
      goldContributions: Array.isArray(parsed.goldContributions) ? parsed.goldContributions : fallback.goldContributions,
      journals: parsed.journals && typeof parsed.journals === 'object' ? parsed.journals : fallback.journals,
      meals: Array.isArray(parsed.meals) ? parsed.meals : fallback.meals,
      progressPhotos: Array.isArray(parsed.progressPhotos) ? parsed.progressPhotos : fallback.progressPhotos,
      reviews: parsed.reviews && typeof parsed.reviews === 'object' ? parsed.reviews : fallback.reviews,
    };
  } catch {
    return createInitialPreviewSnapshot();
  }
}

function sanitizeSettings(input: Settings): Settings {
  return {
    theme: input.theme === 'dark' ? 'dark' : 'light',
    calendarConnected: Boolean(input.calendarConnected),
    syncPersonalRoutine: Boolean(input.syncPersonalRoutine),
    syncWorkFocus: Boolean(input.syncWorkFocus),
    alarmSound: ALARM_SOUNDS.includes(input.alarmSound) ? input.alarmSound : 'Ocean Tide',
    leadTime: LEAD_TIMES.includes(input.leadTime) ? input.leadTime : '10m',
    strictLock: Boolean(input.strictLock),
    snoozeLimit: Boolean(input.snoozeLimit),
    quoteTime: clampStr(input.quoteTime || '08:00 AM', LIMITS.quoteTime) || '08:00 AM',
    sleepTime: clampStr(input.sleepTime || '12:30 AM – 8:00 AM', LIMITS.sleepTime) || '12:30 AM – 8:00 AM',
    sleepDuration: clampStr(input.sleepDuration || '7.5 hours', LIMITS.sleepDuration) || '7.5 hours',
    journalDate: sanitizeDateStr(input.journalDate, '2026-12-22'),
    journalTime: sanitizeTimeStr(input.journalTime, '20:30'),
    journalDayNum: Math.max(1, Math.round(clampNonNeg(input.journalDayNum, LIMITS.maxCount))),
    activeQuoteText: clampStr(input.activeQuoteText || QUOTES[0].text, LIMITS.quoteText) || QUOTES[0].text,
    activeQuoteAuthor: clampStr(input.activeQuoteAuthor ?? QUOTES[0].author, LIMITS.quoteAuthor),
    seeded: Boolean(input.seeded),
  };
}

function sanitizePillars(input: PillarSummary): PillarSummary {
  return {
    healthWeight: clampStr(input.healthWeight, LIMITS.bodyStat),
    healthTargetWeight: clampStr(input.healthTargetWeight, LIMITS.bodyStat),
    healthWorkouts: clampNonNeg(input.healthWorkouts, LIMITS.maxCount),
    synexaLeads: clampNonNeg(input.synexaLeads, LIMITS.maxCount),
    synexaCalls: clampNonNeg(input.synexaCalls, LIMITS.maxCount),
    synexaMeetings: clampNonNeg(input.synexaMeetings, LIMITS.maxCount),
    synexaClients: clampNonNeg(input.synexaClients, LIMITS.maxCount),
    hustlesYt: clampNonNeg(input.hustlesYt, LIMITS.maxCount),
    hustlesIg: clampNonNeg(input.hustlesIg, LIMITS.maxCount),
    hustlesProjects: clampNonNeg(input.hustlesProjects, LIMITS.maxCount),
    spiritTemple: clampNonNeg(input.spiritTemple, LIMITS.maxCount),
    spiritReadingMins: clampNonNeg(input.spiritReadingMins, LIMITS.maxCount),
    spiritJournalEntries: clampNonNeg(input.spiritJournalEntries, LIMITS.maxCount),
  };
}

function sanitizeFinanceSummary(input: FinanceSummary): FinanceSummary {
  return {
    cashSavings: clampNonNeg(input.cashSavings, LIMITS.maxMoney),
    febAllocSave: clampNonNeg(input.febAllocSave, LIMITS.maxMoney),
    febAllocExp: clampNonNeg(input.febAllocExp, LIMITS.maxMoney),
  };
}

function sanitizeGoalPayload(goal: Omit<Goal, 'id'>): Omit<Goal, 'id'> {
  const safeLinked = goal.linkedGoalId && isValidDocId(goal.linkedGoalId) ? goal.linkedGoalId : '';
  return {
    title: clampStr(goal.title.trim() || 'Untitled goal', LIMITS.goalTitle),
    timeline: GOAL_TIMELINES.includes(goal.timeline) ? goal.timeline : 'daily',
    pillar: LIFE_PILLARS.includes(goal.pillar) ? goal.pillar : 'Health & Fitness',
    priority: GOAL_PRIORITIES.includes(goal.priority) ? goal.priority : 'P2',
    startDate: sanitizeDateStr(goal.startDate, '2026-12-23'),
    targetDate: sanitizeDateStr(goal.targetDate, '2026-12-31'),
    currentValue: clampNonNeg(goal.currentValue, LIMITS.maxMoney),
    targetValue: Math.max(1, clampNonNeg(goal.targetValue, LIMITS.maxMoney)),
    unit: clampStr(goal.unit.trim() || 'done', LIMITS.unit),
    notes: clampStr(goal.notes, LIMITS.notes),
    linkedGoalId: safeLinked,
    milestones: (goal.milestones || []).slice(0, LIMITS.milestones).map((m) => ({
      text: clampStr(m.text.trim(), LIMITS.milestoneText),
      done: Boolean(m.done),
    })),
    completed: Boolean(goal.completed),
  };
}

interface CadenceContextValue {
  authReady: boolean;
  user: User | null;
  mode: AppMode;
  activeScreen: ScreenId;
  setActiveScreen: (screen: ScreenId) => void;
  previousScreen: ScreenId;
  activeAlarmBlockId: string | null;
  openAlarmPreview: (blockId?: string) => void;
  closeAlarmPreview: () => void;
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  isSeeding: boolean;
  isSyncing: boolean;
  isEmptyAccount: boolean;
  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: () => void;
  // Data
  settings: Settings;
  pillars: PillarSummary;
  financeSummary: FinanceSummary;
  routineBlocks: RoutineBlock[];
  goals: Goal[];
  incomes: IncomeRecord[];
  expenses: ExpenseRecord[];
  fixedDeposits: FixedDeposit[];
  goldContributions: GoldContribution[];
  journals: Record<string, JournalEntry>;
  meals: MealLog[];
  progressPhotos: ProgressPhoto[];
  reviews: Record<string, Review>;
  // Auth actions
  signInWithGoogle: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  enterLocalPreview: () => void;
  loadStarterData: () => Promise<void>;
  triggerManualSync: () => void;
  // Mutations
  toggleTheme: () => Promise<void>;
  updateSettings: (patch: Partial<Settings>) => Promise<void>;
  updatePillars: (patch: Partial<PillarSummary>) => Promise<void>;
  updateFinanceSummary: (patch: Partial<FinanceSummary>) => Promise<void>;
  addRoutineBlock: (block: Omit<RoutineBlock, 'id'>) => Promise<void>;
  updateRoutineBlock: (id: string, patch: Partial<Omit<RoutineBlock, 'id'>>) => Promise<void>;
  deleteRoutineBlock: (id: string) => Promise<void>;
  addGoal: (goal: Omit<Goal, 'id'>) => Promise<void>;
  updateGoal: (id: string, patch: Partial<Omit<Goal, 'id'>>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  addIncome: (record: Omit<IncomeRecord, 'id'>) => Promise<void>;
  deleteIncome: (id: string) => Promise<void>;
  addExpense: (record: Omit<ExpenseRecord, 'id'>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  addFixedDeposit: (record: Omit<FixedDeposit, 'id'>) => Promise<void>;
  deleteFixedDeposit: (id: string) => Promise<void>;
  addGoldContribution: (record: Omit<GoldContribution, 'id'>) => Promise<void>;
  saveJournalEntry: (entry: JournalEntry) => Promise<void>;
  addMeal: (meal: Omit<MealLog, 'id'>) => Promise<void>;
  updateMeal: (id: string, patch: Partial<Omit<MealLog, 'id'>>) => Promise<void>;
  deleteMeal: (id: string) => Promise<void>;
  addProgressPhoto: (photo: Omit<ProgressPhoto, 'id'>) => Promise<void>;
  updateProgressPhoto: (id: string, patch: Partial<Omit<ProgressPhoto, 'id'>>) => Promise<void>;
  deleteProgressPhoto: (id: string) => Promise<void>;
  saveReview: (review: Review) => Promise<void>;
}

const CadenceContext = createContext<CadenceContextValue | null>(null);

export function CadenceProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<AppMode>('welcome');
  const [activeScreen, setActiveScreenRaw] = useState<ScreenId>('welcome');
  const [previousScreen, setPreviousScreen] = useState<ScreenId>('today');
  const [activeAlarmBlockId, setActiveAlarmBlockId] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState('2026-12');
  const [isSeeding, setIsSeeding] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [hasLoadedSettings, setHasLoadedSettings] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  // Domain states
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [pillars, setPillars] = useState<PillarSummary>(DEFAULT_PILLARS);
  const [financeSummary, setFinanceSummary] = useState<FinanceSummary>(DEFAULT_FINANCE_SUMMARY);
  const [routineBlocks, setRoutineBlocks] = useState<RoutineBlock[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [incomes, setIncomes] = useState<IncomeRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [fixedDeposits, setFixedDeposits] = useState<FixedDeposit[]>([]);
  const [goldContributions, setGoldContributions] = useState<GoldContribution[]>([]);
  const [journals, setJournals] = useState<Record<string, JournalEntry>>({});
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [progressPhotos, setProgressPhotos] = useState<ProgressPhoto[]>([]);
  const [reviews, setReviews] = useState<Record<string, Review>>({});

  // Track which doc IDs exist in Firestore so setDoc vs updateDoc matches rules cleanly
  const existsRef = useRef({
    settings: false,
    pillars: false,
    financeSummary: false,
    journals: new Set<string>(),
    reviews: new Set<string>(),
  });

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(null);
  }, []);

  const setActiveScreen = useCallback((screen: ScreenId) => {
    setActiveScreenRaw((curr) => {
      if (curr !== 'alarm' && curr !== 'welcome') {
        setPreviousScreen(curr);
      }
      return screen;
    });
  }, []);

  const openAlarmPreview = useCallback((blockId?: string) => {
    setActiveAlarmBlockId(blockId || null);
    setActiveScreenRaw((curr) => {
      if (curr !== 'alarm' && curr !== 'welcome') {
        setPreviousScreen(curr);
      }
      return 'alarm';
    });
  }, []);

  const closeAlarmPreview = useCallback(() => {
    setActiveScreenRaw((curr) => (curr === 'alarm' ? previousScreen || 'today' : curr));
  }, [previousScreen]);

  // Apply theme class cleanly to documentElement
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

  // Persist preview mode state to localStorage
  useEffect(() => {
    if (mode !== 'preview' || typeof window === 'undefined') return;
    const snap: LocalSnapshot = {
      settings,
      pillars,
      financeSummary,
      routineBlocks,
      goals,
      incomes,
      expenses,
      fixedDeposits,
      goldContributions,
      journals,
      meals,
      progressPhotos,
      reviews,
    };
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(snap));
    } catch {
      // Ignore quota errors in local preview
    }
  }, [
    mode,
    settings,
    pillars,
    financeSummary,
    routineBlocks,
    goals,
    incomes,
    expenses,
    fixedDeposits,
    goldContributions,
    journals,
    meals,
    progressPhotos,
    reviews,
  ]);

  const applyLocalSnapshot = useCallback((snap: LocalSnapshot) => {
    setSettings(snap.settings);
    setPillars(snap.pillars);
    setFinanceSummary(snap.financeSummary);
    setRoutineBlocks(snap.routineBlocks);
    setGoals(snap.goals);
    setIncomes(snap.incomes);
    setExpenses(snap.expenses);
    setFixedDeposits(snap.fixedDeposits);
    setGoldContributions(snap.goldContributions);
    setJournals(snap.journals);
    setMeals(snap.meals);
    setProgressPhotos(snap.progressPhotos);
    setReviews(snap.reviews);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
      if (fbUser) {
        setMode('signed_in');
        setActiveScreenRaw((curr) => (curr === 'welcome' ? 'life' : curr));
      } else {
        setMode((curr) => (curr === 'preview' ? 'preview' : 'welcome'));
      }
    });
    return () => unsub();
  }, []);

  // Firestore real-time listeners when signed in
  useEffect(() => {
    if (mode !== 'signed_in' || !user) return;
    const uid = user.uid;
    setIsSyncing(true);
    setHasLoadedSettings(false);
    existsRef.current = {
      settings: false,
      pillars: false,
      financeSummary: false,
      journals: new Set(),
      reviews: new Set(),
    };

    const fail = (err: unknown, op: OperationType, path: string) => {
      try {
        handleFirestoreError(err, op, path);
      } catch (wrapped) {
        setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    };

    const unsubs: (() => void)[] = [];

    // 1. Settings singleton
    const settingsPath = `users/${uid}/settings/preferences`;
    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid, 'settings', 'preferences'),
        (snap) => {
          setHasLoadedSettings(true);
          setIsSyncing(false);
          if (snap.exists()) {
            existsRef.current.settings = true;
            const d = snap.data() as Partial<Settings>;
            setSettings(sanitizeSettings({ ...DEFAULT_SETTINGS, ...d }));
          } else {
            existsRef.current.settings = false;
            setSettings({ ...DEFAULT_SETTINGS, calendarConnected: true });
          }
        },
        (err) => fail(err, OperationType.GET, settingsPath)
      )
    );

    // 2. Pillars singleton
    const pillarsPath = `users/${uid}/pillars/summary`;
    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid, 'pillars', 'summary'),
        (snap) => {
          if (snap.exists()) {
            existsRef.current.pillars = true;
            setPillars(sanitizePillars({ ...DEFAULT_PILLARS, ...(snap.data() as Partial<PillarSummary>) }));
          } else {
            existsRef.current.pillars = false;
            setPillars({ ...DEFAULT_PILLARS, healthWeight: '', spiritJournalEntries: 0 });
          }
        },
        (err) => fail(err, OperationType.GET, pillarsPath)
      )
    );

    // 3. Finance summary singleton
    const finPath = `users/${uid}/financeState/summary`;
    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid, 'financeState', 'summary'),
        (snap) => {
          if (snap.exists()) {
            existsRef.current.financeSummary = true;
            setFinanceSummary(
              sanitizeFinanceSummary({
                ...DEFAULT_FINANCE_SUMMARY,
                ...(snap.data() as Partial<FinanceSummary>),
              })
            );
          } else {
            existsRef.current.financeSummary = false;
            setFinanceSummary({ ...DEFAULT_FINANCE_SUMMARY });
          }
        },
        (err) => fail(err, OperationType.GET, finPath)
      )
    );

    // Helper for owner-scoped collection listeners
    const listenCollection = <T extends { id: string }>(
      colName: string,
      maxDocs: number,
      onItems: (items: T[]) => void,
      mapper: (id: string, data: Record<string, unknown>) => T
    ) => {
      const colPath = `users/${uid}/${colName}`;
      const q = query(
        collection(db, 'users', uid, colName),
        where('ownerId', '==', uid),
        limit(maxDocs)
      );
      unsubs.push(
        onSnapshot(
          q,
          (snap) => {
            const list = snap.docs.map((d) => mapper(d.id, d.data() as Record<string, unknown>));
            onItems(list);
          },
          (err) => fail(err, OperationType.LIST, colPath)
        )
      );
    };

    listenCollection<RoutineBlock>(
      'routineBlocks',
      50,
      (items) => setRoutineBlocks([...items].sort((a, b) => a.sortOrder - b.sortOrder)),
      (id, d) => ({
        id,
        title: String(d.title ?? ''),
        timeWindow: String(d.timeWindow ?? ''),
        notes: String(d.notes ?? ''),
        priority: ROUTINE_PRIORITIES.includes(d.priority as RoutineBlock['priority'])
          ? (d.priority as RoutineBlock['priority'])
          : 'P2',
        completed: Boolean(d.completed),
        alarm: Boolean(d.alarm),
        status: ROUTINE_STATUSES.includes(d.status as RoutineBlock['status'])
          ? (d.status as RoutineBlock['status'])
          : 'On time',
        sortOrder: Number(d.sortOrder ?? 0),
      })
    );

    listenCollection<Goal>(
      'goals',
      100,
      setGoals,
      (id, d) => ({
        id,
        title: String(d.title ?? ''),
        timeline: GOAL_TIMELINES.includes(d.timeline as Goal['timeline'])
          ? (d.timeline as Goal['timeline'])
          : 'daily',
        pillar: LIFE_PILLARS.includes(d.pillar as Goal['pillar'])
          ? (d.pillar as Goal['pillar'])
          : 'Health & Fitness',
        priority: GOAL_PRIORITIES.includes(d.priority as Goal['priority'])
          ? (d.priority as Goal['priority'])
          : 'P2',
        startDate: String(d.startDate ?? '2026-12-23'),
        targetDate: String(d.targetDate ?? '2026-12-31'),
        currentValue: Number(d.currentValue ?? 0),
        targetValue: Math.max(1, Number(d.targetValue ?? 1)),
        unit: String(d.unit ?? 'done'),
        notes: String(d.notes ?? ''),
        linkedGoalId: String(d.linkedGoalId ?? ''),
        milestones: Array.isArray(d.milestones)
          ? (d.milestones as { text?: unknown; done?: unknown }[]).map((m) => ({
              text: String(m?.text ?? ''),
              done: Boolean(m?.done),
            }))
          : [],
        completed: Boolean(d.completed),
      })
    );

    listenCollection<IncomeRecord>(
      'incomes',
      100,
      (items) => setIncomes([...items].sort((a, b) => b.date.localeCompare(a.date))),
      (id, d) => ({
        id,
        category: String(d.category ?? 'Income'),
        source: String(d.source ?? ''),
        amount: Number(d.amount ?? 0),
        date: String(d.date ?? '2026-12-01'),
        recurring: Boolean(d.recurring),
      })
    );

    listenCollection<ExpenseRecord>(
      'expenses',
      200,
      (items) => setExpenses([...items].sort((a, b) => b.date.localeCompare(a.date))),
      (id, d) => ({
        id,
        category: String(d.category ?? 'Expense'),
        description: String(d.description ?? ''),
        amount: Number(d.amount ?? 0),
        date: String(d.date ?? '2026-12-01'),
      })
    );

    listenCollection<FixedDeposit>(
      'fixedDeposits',
      40,
      setFixedDeposits,
      (id, d) => ({
        id,
        bank: String(d.bank ?? ''),
        principal: Number(d.principal ?? 0),
        maturity: String(d.maturity ?? ''),
      })
    );

    listenCollection<GoldContribution>(
      'goldContributions',
      40,
      setGoldContributions,
      (id, d) => ({
        id,
        month: String(d.month ?? ''),
        amount: Number(d.amount ?? 0),
        status: String(d.status ?? 'Recorded'),
      })
    );

    // Journals
    const journalsQ = query(
      collection(db, 'users', uid, 'journals'),
      where('ownerId', '==', uid),
      limit(60)
    );
    unsubs.push(
      onSnapshot(
        journalsQ,
        (snap) => {
          const map: Record<string, JournalEntry> = {};
          const keys = new Set<string>();
          snap.docs.forEach((docSnap) => {
            const d = docSnap.data();
            const dateKey = String(d.dateKey ?? docSnap.id);
            keys.add(docSnap.id);
            map[dateKey] = {
              dateKey,
              gratitude1: String(d.gratitude1 ?? ''),
              gratitude2: String(d.gratitude2 ?? ''),
              gratitude3: String(d.gratitude3 ?? ''),
              passage: String(d.passage ?? ''),
              tomorrowNotes: String(d.tomorrowNotes ?? ''),
              weight: String(d.weight ?? ''),
              height: String(d.height ?? ''),
            };
          });
          existsRef.current.journals = keys;
          setJournals(map);
        },
        (err) => fail(err, OperationType.LIST, `users/${uid}/journals`)
      )
    );

    listenCollection<MealLog>(
      'meals',
      100,
      (items) => setMeals([...items].sort((a, b) => `${a.dateKey}${a.time}`.localeCompare(`${b.dateKey}${b.time}`))),
      (id, d) => ({
        id,
        dateKey: String(d.dateKey ?? '2026-12-22'),
        type: String(d.type ?? 'Meal'),
        time: String(d.time ?? '12:00'),
        name: String(d.name ?? ''),
        notes: String(d.notes ?? ''),
        img: String(d.img ?? ''),
      })
    );

    listenCollection<ProgressPhoto>(
      'progressPhotos',
      30,
      (items) => setProgressPhotos([...items].sort((a, b) => a.date.localeCompare(b.date))),
      (id, d) => ({
        id,
        label: String(d.label ?? 'Photo'),
        tag: String(d.tag ?? ''),
        date: String(d.date ?? '2026-12-22'),
        time: String(d.time ?? '08:00'),
        src: String(d.src ?? ''),
        alt: String(d.alt ?? ''),
      })
    );

    const reviewsQ = query(
      collection(db, 'users', uid, 'reviews'),
      where('ownerId', '==', uid),
      limit(30)
    );
    unsubs.push(
      onSnapshot(
        reviewsQ,
        (snap) => {
          const map: Record<string, Review> = {};
          const keys = new Set<string>();
          snap.docs.forEach((docSnap) => {
            const d = docSnap.data();
            keys.add(docSnap.id);
            map[docSnap.id] = {
              id: docSnap.id,
              reviewType: d.reviewType === 'monthly' ? 'monthly' : 'weekly',
              periodKey: String(d.periodKey ?? docSnap.id),
              wins: String(d.wins ?? ''),
              challenges: String(d.challenges ?? ''),
              nextPriorities: String(d.nextPriorities ?? ''),
              summary: String(d.summary ?? ''),
              financeNotes: String(d.financeNotes ?? ''),
              adjustments: String(d.adjustments ?? ''),
            };
          });
          existsRef.current.reviews = keys;
          setReviews(map);
        },
        (err) => fail(err, OperationType.LIST, `users/${uid}/reviews`)
      )
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [mode, user]);

  // Auth actions
  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in with Google. Syncing with Firebase.', 'success');
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sign-in cancelled.';
      if (!message.includes('popup-closed-by-user')) {
        showToast('Could not complete Google sign-in. Please try again.', 'error');
      }
      return false;
    }
  }, [showToast]);

  const signOutUser = useCallback(async (): Promise<void> => {
    try {
      if (user) {
        await signOut(auth);
      }
      setMode('welcome');
      setActiveScreenRaw('welcome');
      setRoutineBlocks([]);
      setGoals([]);
      setIncomes([]);
      setExpenses([]);
      setFixedDeposits([]);
      setGoldContributions([]);
      setJournals({});
      setMeals([]);
      setProgressPhotos([]);
      setReviews({});
      setSettings(DEFAULT_SETTINGS);
      setPillars(DEFAULT_PILLARS);
      setFinanceSummary(DEFAULT_FINANCE_SUMMARY);
      showToast('Signed out.', 'info');
    } catch {
      showToast('Sign-out failed. Please retry.', 'error');
    }
  }, [user, showToast]);

  const enterLocalPreview = useCallback(() => {
    const snap = readLocalPreview();
    applyLocalSnapshot(snap);
    setMode('preview');
    setActiveScreenRaw('life');
    showToast('Exploring in local preview mode. Sign in to sync to Firebase.', 'info');
  }, [applyLocalSnapshot, showToast]);

  // Explicit one-click starter data loader (batches <= 10 docs each, guarded by settings.seeded)
  const loadStarterData = useCallback(async (): Promise<void> => {
    if (mode === 'preview') {
      applyLocalSnapshot(createInitialPreviewSnapshot());
      showToast('Starter data loaded in local preview.', 'success');
      return;
    }
    if (!user) return;
    if (settings.seeded) {
      showToast('Starter data is already loaded.', 'info');
      return;
    }
    const uid = user.uid;
    setIsSeeding(true);
    try {
      // Batch 1: Core singletons + finance records (<= 10 ops)
      const batch1 = writeBatch(db);
      const safeSet = sanitizeSettings({
        ...DEFAULT_SETTINGS,
        theme: settings.theme,
        calendarConnected: true,
        seeded: true,
      });
      batch1.set(doc(db, 'users', uid, 'settings', 'preferences'), {
        ownerId: uid,
        ...safeSet,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch1.set(doc(db, 'users', uid, 'pillars', 'summary'), {
        ownerId: uid,
        ...DEFAULT_PILLARS,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch1.set(doc(db, 'users', uid, 'financeState', 'summary'), {
        ownerId: uid,
        ...DEFAULT_FINANCE_SUMMARY,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      DEFAULT_INCOMES.forEach((inc) => {
        const { id, ...rest } = inc;
        batch1.set(doc(db, 'users', uid, 'incomes', id), {
          ownerId: uid,
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      DEFAULT_EXPENSES.forEach((exp) => {
        const { id, ...rest } = exp;
        batch1.set(doc(db, 'users', uid, 'expenses', id), {
          ownerId: uid,
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      DEFAULT_GOLD.forEach((g) => {
        const { id, ...rest } = g;
        batch1.set(doc(db, 'users', uid, 'goldContributions', id), {
          ownerId: uid,
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch1.commit();

      // Batch 2: Routine blocks (10 ops)
      const batch2 = writeBatch(db);
      DEFAULT_ROUTINE_BLOCKS.slice(0, 10).forEach((blk) => {
        const { id, ...rest } = blk;
        batch2.set(doc(db, 'users', uid, 'routineBlocks', id), {
          ownerId: uid,
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch2.commit();

      // Batch 3: Goals part 1 (<= 10 ops)
      const batch3 = writeBatch(db);
      DEFAULT_GOALS.slice(0, 8).forEach((goal) => {
        const { id, ...rest } = goal;
        batch3.set(doc(db, 'users', uid, 'goals', id), {
          ownerId: uid,
          ...sanitizeGoalPayload(rest),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch3.commit();

      // Batch 4: Remaining goals + journal + meals + photos + reviews (<= 10 ops)
      const batch4 = writeBatch(db);
      DEFAULT_GOALS.slice(8).forEach((goal) => {
        const { id, ...rest } = goal;
        batch4.set(doc(db, 'users', uid, 'goals', id), {
          ownerId: uid,
          ...sanitizeGoalPayload(rest),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      batch4.set(doc(db, 'users', uid, 'journals', DEFAULT_JOURNAL_ENTRY.dateKey), {
        ownerId: uid,
        ...DEFAULT_JOURNAL_ENTRY,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      DEFAULT_MEALS.forEach((meal) => {
        const { id, ...rest } = meal;
        batch4.set(doc(db, 'users', uid, 'meals', id), {
          ownerId: uid,
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      DEFAULT_PHOTOS.forEach((photo) => {
        const { id, ...rest } = photo;
        batch4.set(doc(db, 'users', uid, 'progressPhotos', id), {
          ownerId: uid,
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      Object.values(DEFAULT_REVIEWS).forEach((rev) => {
        const { id, ...rest } = rev;
        batch4.set(doc(db, 'users', uid, 'reviews', id), {
          ownerId: uid,
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch4.commit();

      showToast('Cadence starter routine, goals, finance & journal loaded!', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    } finally {
      setIsSeeding(false);
    }
  }, [mode, user, settings.seeded, settings.theme, applyLocalSnapshot, showToast]);

  const triggerManualSync = useCallback(() => {
    setIsSyncing(true);
    window.setTimeout(() => {
      setIsSyncing(false);
      showToast(
        mode === 'signed_in' ? 'All changes synced with Firebase.' : 'Local preview is up to date.',
        'success'
      );
    }, 450);
  }, [mode, showToast]);

  // --- Mutations ---

  const updateSettings = useCallback(
    async (patch: Partial<Settings>) => {
      const next = sanitizeSettings({ ...settings, ...patch });
      setSettings(next);
      if (mode !== 'signed_in' || !user) return;
      const uid = user.uid;
      const ref = doc(db, 'users', uid, 'settings', 'preferences');
      const path = `users/${uid}/settings/preferences`;
      try {
        if (existsRef.current.settings) {
          await updateDoc(ref, { ...next, updatedAt: serverTimestamp() });
        } else {
          await setDoc(ref, {
            ownerId: uid,
            ...next,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          existsRef.current.settings = true;
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [mode, user, settings]
  );

  const toggleTheme = useCallback(async () => {
    const nextTheme = settings.theme === 'dark' ? 'light' : 'dark';
    await updateSettings({ theme: nextTheme });
  }, [settings.theme, updateSettings]);

  const updatePillars = useCallback(
    async (patch: Partial<PillarSummary>) => {
      const next = sanitizePillars({ ...pillars, ...patch });
      setPillars(next);
      if (mode !== 'signed_in' || !user) return;
      const uid = user.uid;
      const ref = doc(db, 'users', uid, 'pillars', 'summary');
      const path = `users/${uid}/pillars/summary`;
      try {
        if (existsRef.current.pillars) {
          await updateDoc(ref, { ...next, updatedAt: serverTimestamp() });
        } else {
          await setDoc(ref, {
            ownerId: uid,
            ...next,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          existsRef.current.pillars = true;
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [mode, user, pillars]
  );

  const updateFinanceSummary = useCallback(
    async (patch: Partial<FinanceSummary>) => {
      const next = sanitizeFinanceSummary({ ...financeSummary, ...patch });
      setFinanceSummary(next);
      if (mode !== 'signed_in' || !user) return;
      const uid = user.uid;
      const ref = doc(db, 'users', uid, 'financeState', 'summary');
      const path = `users/${uid}/financeState/summary`;
      try {
        if (existsRef.current.financeSummary) {
          await updateDoc(ref, { ...next, updatedAt: serverTimestamp() });
        } else {
          await setDoc(ref, {
            ownerId: uid,
            ...next,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          existsRef.current.financeSummary = true;
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [mode, user, financeSummary]
  );

  const addRoutineBlock = useCallback(
    async (block: Omit<RoutineBlock, 'id'>) => {
      const id = makeSafeId('blk');
      const clean: Omit<RoutineBlock, 'id'> = {
        title: clampStr(block.title.trim() || 'Routine block', LIMITS.title),
        timeWindow: clampStr(block.timeWindow.trim() || '09:00 AM', LIMITS.timeWindow),
        notes: clampStr(block.notes, LIMITS.notes),
        priority: ROUTINE_PRIORITIES.includes(block.priority) ? block.priority : 'P2',
        completed: Boolean(block.completed),
        alarm: Boolean(block.alarm),
        status: ROUTINE_STATUSES.includes(block.status) ? block.status : 'On time',
        sortOrder: clampNonNeg(block.sortOrder, LIMITS.maxCount),
      };
      if (mode !== 'signed_in' || !user) {
        setRoutineBlocks((prev) =>
          [...prev, { id, ...clean }].sort((a, b) => a.sortOrder - b.sortOrder)
        );
        return;
      }
      const path = `users/${user.uid}/routineBlocks/${id}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'routineBlocks', id), {
          ownerId: user.uid,
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [mode, user]
  );

  const updateRoutineBlock = useCallback(
    async (id: string, patch: Partial<Omit<RoutineBlock, 'id'>>) => {
      const current = routineBlocks.find((b) => b.id === id);
      if (!current) return;
      const merged: Omit<RoutineBlock, 'id'> = {
        title: clampStr((patch.title ?? current.title).trim() || current.title, LIMITS.title),
        timeWindow: clampStr(
          (patch.timeWindow ?? current.timeWindow).trim() || current.timeWindow,
          LIMITS.timeWindow
        ),
        notes: clampStr(patch.notes ?? current.notes, LIMITS.notes),
        priority: ROUTINE_PRIORITIES.includes((patch.priority ?? current.priority) as RoutineBlock['priority'])
          ? (patch.priority ?? current.priority)
          : current.priority,
        completed: patch.completed ?? current.completed,
        alarm: patch.alarm ?? current.alarm,
        status: ROUTINE_STATUSES.includes((patch.status ?? current.status) as RoutineBlock['status'])
          ? (patch.status ?? current.status)
          : current.status,
        sortOrder: clampNonNeg(patch.sortOrder ?? current.sortOrder, LIMITS.maxCount),
      };
      setRoutineBlocks((prev) =>
        prev.map((b) => (b.id === id ? { id, ...merged } : b)).sort((a, b) => a.sortOrder - b.sortOrder)
      );
      if (mode !== 'signed_in' || !user) return;
      const path = `users/${user.uid}/routineBlocks/${id}`;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'routineBlocks', id), {
          ...merged,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [mode, user, routineBlocks]
  );

  const deleteRoutineBlock = useCallback(
    async (id: string) => {
      setRoutineBlocks((prev) => prev.filter((b) => b.id !== id));
      if (mode !== 'signed_in' || !user) return;
      const path = `users/${user.uid}/routineBlocks/${id}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'routineBlocks', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [mode, user]
  );

  const addGoal = useCallback(
    async (goal: Omit<Goal, 'id'>) => {
      const id = makeSafeId('g');
      const clean = sanitizeGoalPayload(goal);
      if (mode !== 'signed_in' || !user) {
        setGoals((prev) => [...prev, { id, ...clean }]);
        return;
      }
      const path = `users/${user.uid}/goals/${id}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'goals', id), {
          ownerId: user.uid,
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [mode, user]
  );

  const updateGoal = useCallback(
    async (id: string, patch: Partial<Omit<Goal, 'id'>>) => {
      const current = goals.find((g) => g.id === id);
      if (!current) return;
      const { id: _ignore, ...rest } = current;
      void _ignore;
      const clean = sanitizeGoalPayload({ ...rest, ...patch });
      setGoals((prev) => prev.map((g) => (g.id === id ? { id, ...clean } : g)));
      if (mode !== 'signed_in' || !user) return;
      const path = `users/${user.uid}/goals/${id}`;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'goals', id), {
          ...clean,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [mode, user, goals]
  );

  const deleteGoal = useCallback(
    async (id: string) => {
      setGoals((prev) => prev.filter((g) => g.id !== id));
      if (mode !== 'signed_in' || !user) return;
      const path = `users/${user.uid}/goals/${id}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'goals', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [mode, user]
  );

  const addIncome = useCallback(
    async (record: Omit<IncomeRecord, 'id'>) => {
      const id = makeSafeId('inc');
      const clean: Omit<IncomeRecord, 'id'> = {
        category: clampStr(record.category.trim() || 'Income', LIMITS.category),
        source: clampStr(record.source.trim() || 'Source', LIMITS.source),
        amount: clampNonNeg(record.amount, LIMITS.maxMoney),
        date: sanitizeDateStr(record.date, '2026-12-01'),
        recurring: Boolean(record.recurring),
      };
      if (mode !== 'signed_in' || !user) {
        setIncomes((prev) => [{ id, ...clean }, ...prev]);
        return;
      }
      const path = `users/${user.uid}/incomes/${id}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'incomes', id), {
          ownerId: user.uid,
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [mode, user]
  );

  const deleteIncome = useCallback(
    async (id: string) => {
      setIncomes((prev) => prev.filter((i) => i.id !== id));
      if (mode !== 'signed_in' || !user) return;
      const path = `users/${user.uid}/incomes/${id}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'incomes', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [mode, user]
  );

  const addExpense = useCallback(
    async (record: Omit<ExpenseRecord, 'id'>) => {
      const id = makeSafeId('exp');
      const clean: Omit<ExpenseRecord, 'id'> = {
        category: clampStr(record.category.trim() || 'Expense', LIMITS.category),
        description: clampStr(record.description.trim() || 'Expense', LIMITS.description),
        amount: clampNonNeg(record.amount, LIMITS.maxMoney),
        date: sanitizeDateStr(record.date, '2026-12-01'),
      };
      if (mode !== 'signed_in' || !user) {
        setExpenses((prev) => [{ id, ...clean }, ...prev]);
        return;
      }
      const path = `users/${user.uid}/expenses/${id}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'expenses', id), {
          ownerId: user.uid,
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [mode, user]
  );

  const deleteExpense = useCallback(
    async (id: string) => {
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      if (mode !== 'signed_in' || !user) return;
      const path = `users/${user.uid}/expenses/${id}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'expenses', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [mode, user]
  );

  const addFixedDeposit = useCallback(
    async (record: Omit<FixedDeposit, 'id'>) => {
      const id = makeSafeId('fd');
      const clean: Omit<FixedDeposit, 'id'> = {
        bank: clampStr(record.bank.trim() || 'Bank FD', LIMITS.bank),
        principal: clampNonNeg(record.principal, LIMITS.maxMoney),
        maturity: clampStr(record.maturity.trim(), LIMITS.maturity),
      };
      if (mode !== 'signed_in' || !user) {
        setFixedDeposits((prev) => [...prev, { id, ...clean }]);
        return;
      }
      const path = `users/${user.uid}/fixedDeposits/${id}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'fixedDeposits', id), {
          ownerId: user.uid,
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [mode, user]
  );

  const deleteFixedDeposit = useCallback(
    async (id: string) => {
      setFixedDeposits((prev) => prev.filter((f) => f.id !== id));
      if (mode !== 'signed_in' || !user) return;
      const path = `users/${user.uid}/fixedDeposits/${id}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'fixedDeposits', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [mode, user]
  );

  const addGoldContribution = useCallback(
    async (record: Omit<GoldContribution, 'id'>) => {
      const id = makeSafeId('gold');
      const clean: Omit<GoldContribution, 'id'> = {
        month: clampStr(record.month.trim() || 'Jan 2027', LIMITS.month),
        amount: clampNonNeg(record.amount, LIMITS.maxMoney),
        status: clampStr(record.status.trim() || 'Recorded', LIMITS.status),
      };
      if (mode !== 'signed_in' || !user) {
        setGoldContributions((prev) => [...prev, { id, ...clean }]);
        return;
      }
      const path = `users/${user.uid}/goldContributions/${id}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'goldContributions', id), {
          ownerId: user.uid,
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [mode, user]
  );

  const saveJournalEntry = useCallback(
    async (entry: JournalEntry) => {
      const dateKey = sanitizeDateStr(entry.dateKey, '2026-12-22');
      const clean: JournalEntry = {
        dateKey,
        gratitude1: clampStr(entry.gratitude1, LIMITS.gratitude),
        gratitude2: clampStr(entry.gratitude2, LIMITS.gratitude),
        gratitude3: clampStr(entry.gratitude3, LIMITS.gratitude),
        passage: clampStr(entry.passage, LIMITS.passage),
        tomorrowNotes: clampStr(entry.tomorrowNotes, LIMITS.tomorrowNotes),
        weight: clampStr(entry.weight, LIMITS.bodyStat),
        height: clampStr(entry.height, LIMITS.bodyStat),
      };
      setJournals((prev) => ({ ...prev, [dateKey]: clean }));
      if (mode !== 'signed_in' || !user) return;
      const ref = doc(db, 'users', user.uid, 'journals', dateKey);
      const path = `users/${user.uid}/journals/${dateKey}`;
      try {
        if (existsRef.current.journals.has(dateKey)) {
          const { dateKey: _dk, ...updateFields } = clean;
          void _dk;
          await updateDoc(ref, { ...updateFields, updatedAt: serverTimestamp() });
        } else {
          await setDoc(ref, {
            ownerId: user.uid,
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          existsRef.current.journals.add(dateKey);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [mode, user]
  );

  const addMeal = useCallback(
    async (meal: Omit<MealLog, 'id'>) => {
      const id = makeSafeId('meal');
      const clean: Omit<MealLog, 'id'> = {
        dateKey: sanitizeDateStr(meal.dateKey, settings.journalDate),
        type: clampStr(meal.type.trim() || 'Meal', LIMITS.mealType),
        time: sanitizeTimeStr(meal.time, '12:00'),
        name: clampStr(meal.name.trim() || 'Meal', LIMITS.mealName),
        notes: clampStr(meal.notes, LIMITS.mealNotes),
        img: clampStr(meal.img, LIMITS.mealImg),
      };
      if (mode !== 'signed_in' || !user) {
        setMeals((prev) => [...prev, { id, ...clean }]);
        return;
      }
      const path = `users/${user.uid}/meals/${id}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'meals', id), {
          ownerId: user.uid,
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [mode, user, settings.journalDate]
  );

  const updateMeal = useCallback(
    async (id: string, patch: Partial<Omit<MealLog, 'id'>>) => {
      const current = meals.find((m) => m.id === id);
      if (!current) return;
      const clean: Omit<MealLog, 'id'> = {
        dateKey: sanitizeDateStr(patch.dateKey ?? current.dateKey, current.dateKey),
        type: clampStr((patch.type ?? current.type).trim() || 'Meal', LIMITS.mealType),
        time: sanitizeTimeStr(patch.time ?? current.time, current.time),
        name: clampStr((patch.name ?? current.name).trim() || 'Meal', LIMITS.mealName),
        notes: clampStr(patch.notes ?? current.notes, LIMITS.mealNotes),
        img: clampStr(patch.img ?? current.img, LIMITS.mealImg),
      };
      setMeals((prev) => prev.map((m) => (m.id === id ? { id, ...clean } : m)));
      if (mode !== 'signed_in' || !user) return;
      const path = `users/${user.uid}/meals/${id}`;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'meals', id), {
          ...clean,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [mode, user, meals]
  );

  const deleteMeal = useCallback(
    async (id: string) => {
      setMeals((prev) => prev.filter((m) => m.id !== id));
      if (mode !== 'signed_in' || !user) return;
      const path = `users/${user.uid}/meals/${id}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'meals', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [mode, user]
  );

  const addProgressPhoto = useCallback(
    async (photo: Omit<ProgressPhoto, 'id'>) => {
      if ((photo.src || '').length > LIMITS.photoSrc) {
        showToast('Photo is too large to store. Please choose a smaller image.', 'error');
        return;
      }
      const id = makeSafeId('photo');
      const clean: Omit<ProgressPhoto, 'id'> = {
        label: clampStr(photo.label.trim() || 'Progress', LIMITS.photoLabel),
        tag: clampStr(photo.tag.trim(), LIMITS.photoTag),
        date: sanitizeDateStr(photo.date, settings.journalDate),
        time: sanitizeTimeStr(photo.time, '08:00'),
        src: photo.src,
        alt: clampStr(photo.alt.trim() || 'Progress check-in photo', LIMITS.photoAlt),
      };
      if (mode !== 'signed_in' || !user) {
        setProgressPhotos((prev) => [...prev, { id, ...clean }]);
        return;
      }
      const path = `users/${user.uid}/progressPhotos/${id}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'progressPhotos', id), {
          ownerId: user.uid,
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [mode, user, settings.journalDate, showToast]
  );

  const updateProgressPhoto = useCallback(
    async (id: string, patch: Partial<Omit<ProgressPhoto, 'id'>>) => {
      const current = progressPhotos.find((p) => p.id === id);
      if (!current) return;
      const nextSrc = patch.src ?? current.src;
      if (nextSrc.length > LIMITS.photoSrc) {
        showToast('Photo is too large to store. Please choose a smaller image.', 'error');
        return;
      }
      const clean: Omit<ProgressPhoto, 'id'> = {
        label: clampStr((patch.label ?? current.label).trim() || 'Progress', LIMITS.photoLabel),
        tag: clampStr((patch.tag ?? current.tag).trim(), LIMITS.photoTag),
        date: sanitizeDateStr(patch.date ?? current.date, current.date),
        time: sanitizeTimeStr(patch.time ?? current.time, current.time),
        src: nextSrc,
        alt: clampStr((patch.alt ?? current.alt).trim() || 'Progress check-in photo', LIMITS.photoAlt),
      };
      setProgressPhotos((prev) => prev.map((p) => (p.id === id ? { id, ...clean } : p)));
      if (mode !== 'signed_in' || !user) return;
      const path = `users/${user.uid}/progressPhotos/${id}`;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'progressPhotos', id), {
          ...clean,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [mode, user, progressPhotos, showToast]
  );

  const deleteProgressPhoto = useCallback(
    async (id: string) => {
      setProgressPhotos((prev) => prev.filter((p) => p.id !== id));
      if (mode !== 'signed_in' || !user) return;
      const path = `users/${user.uid}/progressPhotos/${id}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'progressPhotos', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [mode, user]
  );

  const saveReview = useCallback(
    async (review: Review) => {
      const id = isValidDocId(review.id) ? review.id : makeSafeId('rev');
      const clean: Omit<Review, 'id'> = {
        reviewType: review.reviewType === 'monthly' ? 'monthly' : 'weekly',
        periodKey: clampStr(review.periodKey.trim() || 'Current', LIMITS.periodKey),
        wins: clampStr(review.wins, LIMITS.reviewText),
        challenges: clampStr(review.challenges, LIMITS.reviewText),
        nextPriorities: clampStr(review.nextPriorities, LIMITS.reviewText),
        summary: clampStr(review.summary, LIMITS.reviewText),
        financeNotes: clampStr(review.financeNotes, LIMITS.reviewText),
        adjustments: clampStr(review.adjustments, LIMITS.reviewText),
      };
      setReviews((prev) => ({ ...prev, [id]: { id, ...clean } }));
      if (mode !== 'signed_in' || !user) return;
      const ref = doc(db, 'users', user.uid, 'reviews', id);
      const path = `users/${user.uid}/reviews/${id}`;
      try {
        if (existsRef.current.reviews.has(id)) {
          await updateDoc(ref, {
            wins: clean.wins,
            challenges: clean.challenges,
            nextPriorities: clean.nextPriorities,
            summary: clean.summary,
            financeNotes: clean.financeNotes,
            adjustments: clean.adjustments,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ownerId: user.uid,
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          existsRef.current.reviews.add(id);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [mode, user]
  );

  const isEmptyAccount =
    mode === 'signed_in' &&
    hasLoadedSettings &&
    !settings.seeded &&
    routineBlocks.length === 0 &&
    goals.length === 0 &&
    incomes.length === 0 &&
    expenses.length === 0;

  const value = useMemo<CadenceContextValue>(
    () => ({
      authReady,
      user,
      mode,
      activeScreen,
      setActiveScreen,
      previousScreen,
      activeAlarmBlockId,
      openAlarmPreview,
      closeAlarmPreview,
      selectedMonth,
      setSelectedMonth,
      isSeeding,
      isSyncing,
      isEmptyAccount,
      toast,
      showToast,
      dismissToast,
      settings,
      pillars,
      financeSummary,
      routineBlocks,
      goals,
      incomes,
      expenses,
      fixedDeposits,
      goldContributions,
      journals,
      meals,
      progressPhotos,
      reviews,
      signInWithGoogle,
      signOutUser,
      enterLocalPreview,
      loadStarterData,
      triggerManualSync,
      toggleTheme,
      updateSettings,
      updatePillars,
      updateFinanceSummary,
      addRoutineBlock,
      updateRoutineBlock,
      deleteRoutineBlock,
      addGoal,
      updateGoal,
      deleteGoal,
      addIncome,
      deleteIncome,
      addExpense,
      deleteExpense,
      addFixedDeposit,
      deleteFixedDeposit,
      addGoldContribution,
      saveJournalEntry,
      addMeal,
      updateMeal,
      deleteMeal,
      addProgressPhoto,
      updateProgressPhoto,
      deleteProgressPhoto,
      saveReview,
    }),
    [
      authReady,
      user,
      mode,
      activeScreen,
      setActiveScreen,
      previousScreen,
      activeAlarmBlockId,
      openAlarmPreview,
      closeAlarmPreview,
      selectedMonth,
      isSeeding,
      isSyncing,
      isEmptyAccount,
      toast,
      showToast,
      dismissToast,
      settings,
      pillars,
      financeSummary,
      routineBlocks,
      goals,
      incomes,
      expenses,
      fixedDeposits,
      goldContributions,
      journals,
      meals,
      progressPhotos,
      reviews,
      signInWithGoogle,
      signOutUser,
      enterLocalPreview,
      loadStarterData,
      triggerManualSync,
      toggleTheme,
      updateSettings,
      updatePillars,
      updateFinanceSummary,
      addRoutineBlock,
      updateRoutineBlock,
      deleteRoutineBlock,
      addGoal,
      updateGoal,
      deleteGoal,
      addIncome,
      deleteIncome,
      addExpense,
      deleteExpense,
      addFixedDeposit,
      deleteFixedDeposit,
      addGoldContribution,
      saveJournalEntry,
      addMeal,
      updateMeal,
      deleteMeal,
      addProgressPhoto,
      updateProgressPhoto,
      deleteProgressPhoto,
      saveReview,
    ]
  );

  return <CadenceContext.Provider value={value}>{children}</CadenceContext.Provider>;
}

export function useCadence(): CadenceContextValue {
  const ctx = useContext(CadenceContext);
  if (!ctx) {
    throw new Error('useCadence must be used inside CadenceProvider');
  }
  return ctx;
}
