import { useEffect, useMemo, useRef, useState } from 'react';
import { Landmark, Plus, Trash2 } from 'lucide-react';
import { useCadence } from '../context/CadenceContext';
import { BottomSheet, ConfirmDialog } from '../components/SharedUI';
import { formatINR } from '../lib/defaults';

type FinanceTab = 'overview' | 'ledger' | 'savings' | 'budget';

const MONTHS = [
  { id: '2026-12', label: 'Dec 2026' },
  { id: '2027-01', label: 'Jan 2027' },
  { id: '2027-02', label: 'Feb 2027 (Transition)' },
];

export function FinanceScreen() {
  const {
    selectedMonth,
    setSelectedMonth,
    financeSummary,
    updateFinanceSummary,
    incomes,
    expenses,
    fixedDeposits,
    goldContributions,
    addIncome,
    deleteIncome,
    addExpense,
    deleteExpense,
    addFixedDeposit,
    deleteFixedDeposit,
    addGoldContribution,
    showToast,
  } = useCadence();

  const [tab, setTab] = useState<FinanceTab>('overview');
  const [showIncomeSheet, setShowIncomeSheet] = useState(false);
  const [showExpenseSheet, setShowExpenseSheet] = useState(false);
  const [showFdSheet, setShowFdSheet] = useState(false);
  const [showGoldSheet, setShowGoldSheet] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{
    kind: 'income' | 'expense' | 'fd';
    id: string;
    label: string;
  } | null>(null);

  // Forms
  const [incForm, setIncForm] = useState({
    source: '',
    category: 'Amazon salary',
    amount: '',
    date: '2026-12-01',
    recurring: false,
  });
  const [expForm, setExpForm] = useState({
    description: '',
    category: 'Living',
    amount: '',
    date: '2026-12-05',
  });
  const [fdForm, setFdForm] = useState({
    bank: '',
    principal: '20000',
    maturity: '1 year',
  });
  const [goldForm, setGoldForm] = useState({
    month: 'Jan 2027',
    amount: '10000',
    status: 'Recorded',
  });
  const [cashInput, setCashInput] = useState(String(financeSummary.cashSavings));

  // Debounced Feb 2027 allocator
  const [febSave, setFebSave] = useState(financeSummary.febAllocSave);
  const [febExp, setFebExp] = useState(financeSummary.febAllocExp);
  const allocTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCashInput(String(financeSummary.cashSavings));
  }, [financeSummary.cashSavings]);

  useEffect(() => {
    setFebSave(financeSummary.febAllocSave);
    setFebExp(financeSummary.febAllocExp);
  }, [financeSummary.febAllocSave, financeSummary.febAllocExp]);

  const scheduleAllocSave = (nextSave: number, nextExp: number) => {
    if (allocTimerRef.current) window.clearTimeout(allocTimerRef.current);
    allocTimerRef.current = window.setTimeout(() => {
      void updateFinanceSummary({ febAllocSave: nextSave, febAllocExp: nextExp });
    }, 1000);
  };

  useEffect(() => {
    return () => {
      if (allocTimerRef.current) window.clearTimeout(allocTimerRef.current);
    };
  }, []);

  const isTransitionMonth = selectedMonth === '2027-02';

  const metrics = useMemo(() => {
    // Recurring income carries across 2026-12 / 2027-01 / 2027-02
    const monthIncomes = incomes.filter(
      (i) => i.date.startsWith(selectedMonth) || (i.recurring && i.date <= `${selectedMonth}-31`)
    );
    const rawExpenses = expenses.filter((e) => e.date.startsWith(selectedMonth));
    const fallbackExpenses =
      rawExpenses.length > 0 ? rawExpenses : expenses.filter((e) => e.date.startsWith('2026-12'));

    const activeExpenses = isTransitionMonth
      ? fallbackExpenses.filter((e) => !e.description.toLowerCase().includes('gold'))
      : fallbackExpenses;

    const totalInc = monthIncomes.reduce((s, i) => s + i.amount, 0);
    const totalExp = activeExpenses.reduce((s, e) => s + e.amount, 0);
    const fdTotal = fixedDeposits.reduce((s, f) => s + f.principal, 0);
    const totalSavings = financeSummary.cashSavings + fdTotal;

    return {
      monthIncomes,
      activeExpenses,
      totalInc,
      totalExp,
      surplus: totalInc - totalExp,
      fdTotal,
      totalSavings,
    };
  }, [incomes, expenses, fixedDeposits, financeSummary.cashSavings, selectedMonth, isTransitionMonth]);

  const chartMax = Math.max(1, metrics.totalInc, metrics.totalExp);
  const febRemaining = Math.max(0, 15000 - febSave - febExp);

  const handleSaveIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(incForm.amount);
    if (!incForm.source.trim() || !amount || amount <= 0) {
      showToast('Enter a valid source and amount.', 'error');
      return;
    }
    await addIncome({
      source: incForm.source.trim(),
      category: incForm.category.trim() || 'Income',
      amount,
      date: incForm.date,
      recurring: incForm.recurring,
    });
    setShowIncomeSheet(false);
    setIncForm({ source: '', category: 'Side income', amount: '', date: `${selectedMonth}-01`, recurring: false });
    showToast('Income recorded.', 'success');
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(expForm.amount);
    if (!expForm.description.trim() || !amount || amount <= 0) {
      showToast('Enter a valid description and amount.', 'error');
      return;
    }
    await addExpense({
      description: expForm.description.trim(),
      category: expForm.category.trim() || 'Expense',
      amount,
      date: expForm.date,
    });
    setShowExpenseSheet(false);
    setExpForm({ description: '', category: 'Living', amount: '', date: `${selectedMonth}-05` });
    showToast('Expense recorded.', 'success');
  };

  const handleSaveFd = async (e: React.FormEvent) => {
    e.preventDefault();
    const principal = Number(fdForm.principal);
    if (!fdForm.bank.trim() || !principal || principal <= 0) {
      showToast('Enter bank name and principal.', 'error');
      return;
    }
    await addFixedDeposit({
      bank: fdForm.bank.trim(),
      principal,
      maturity: fdForm.maturity.trim(),
    });
    setShowFdSheet(false);
    setFdForm({ bank: '', principal: '20000', maturity: '1 year' });
    showToast('Fixed deposit added.', 'success');
  };

  const handleSaveGold = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(goldForm.amount);
    if (!goldForm.month.trim() || !amount || amount <= 0) return;
    await addGoldContribution({
      month: goldForm.month.trim(),
      amount,
      status: goldForm.status.trim() || 'Recorded',
    });
    setShowGoldSheet(false);
    showToast('Gold / Bhishi contribution logged.', 'success');
  };

  const handleSaveCash = async () => {
    const val = Math.max(0, Number(cashInput) || 0);
    await updateFinanceSummary({ cashSavings: val });
    showToast('Cash savings updated.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#5C666E] dark:text-[#98A2AB] uppercase tracking-wider">
            Personal Finance Hub
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
            Finance
          </h1>
        </div>
        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          aria-label="Select month"
          className="rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-white dark:bg-[#1B2023] px-3.5 py-2 text-xs font-semibold"
        >
          {MONTHS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
      </header>

      {/* Sub-tabs */}
      <div className="inline-flex rounded-xl bg-[#E8EFF4] dark:bg-[#1B2023] p-1 border border-[#DCE5EB] dark:border-[#2F363C] overflow-x-auto max-w-full">
        {(['overview', 'ledger', 'savings', 'budget'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
              tab === t
                ? 'bg-white dark:bg-[#2A3339] text-[#00477D] dark:text-[#A1C9FF] shadow-xs'
                : 'text-[#42474E] dark:text-[#A1AAB2]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Monthly income', value: formatINR(metrics.totalInc), color: 'text-[#17643C] dark:text-[#7CD6A4]' },
          { label: 'Monthly spent', value: formatINR(metrics.totalExp), color: 'text-[#BA1A1A] dark:text-[#FFB4AB]' },
          { label: 'Total savings', value: formatINR(metrics.totalSavings), color: 'text-[#00477D] dark:text-[#A1C9FF]' },
          { label: 'Monthly surplus', value: formatINR(metrics.surplus), color: 'text-[#006875] dark:text-[#7BD4E4]' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-4"
          >
            <p className="text-xs text-[#5C666E] dark:text-[#98A2AB]">{kpi.label}</p>
            <p className={`font-mono text-xl sm:text-2xl font-bold tabular-nums mt-1 ${kpi.color}`}>
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Quick Actions + Chart */}
          <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold">Income vs Expenses</h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIncForm((f) => ({ ...f, date: `${selectedMonth}-01` }));
                    setShowIncomeSheet(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#E1F4EA] dark:bg-[#173528] text-[#17643C] dark:text-[#7CD6A4] px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Income
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExpForm((f) => ({ ...f, date: `${selectedMonth}-05` }));
                    setShowExpenseSheet(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#FFEDE8] dark:bg-[#421B15] text-[#BA1A1A] dark:text-[#FFB4AB] px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Expense
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-medium">Income</span>
                  <span className="font-mono font-semibold tabular-nums">{formatINR(metrics.totalInc)}</span>
                </div>
                <div className="h-4 w-full rounded-full bg-[#E5EDF2] dark:bg-[#2C3338] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#17643C] dark:bg-[#7CD6A4] transition-all duration-300"
                    style={{ width: `${Math.round((metrics.totalInc / chartMax) * 100)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-medium">Expenses</span>
                  <span className="font-mono font-semibold tabular-nums">{formatINR(metrics.totalExp)}</span>
                </div>
                <div className="h-4 w-full rounded-full bg-[#E5EDF2] dark:bg-[#2C3338] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#BA1A1A] dark:bg-[#FFB4AB] transition-all duration-300"
                    style={{ width: `${Math.round((metrics.totalExp / chartMax) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Financial Reminders */}
          <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-3">
            <h2 className="font-display text-lg font-semibold">Reminders &amp; Milestones</h2>
            <ul className="space-y-2.5 text-sm text-[#42474E] dark:text-[#B8C0C7]">
              <li className="pb-2.5 border-b border-[#EDF2F6] dark:border-[#2A3136]">
                <p className="font-medium text-[#171C1F] dark:text-[#E1E5EA]">
                  Gold / Bhishi plan: {isTransitionMonth ? 'Ended' : 'Ending Jan 2027'}
                </p>
                <p className="text-xs mt-0.5">
                  {isTransitionMonth
                    ? '₹15,000/mo is now freed up to allocate between FDs and living buffer.'
                    : '₹10,000 monthly contribution remains active through January 2027.'}
                </p>
              </li>
              <li className="pb-2.5 border-b border-[#EDF2F6] dark:border-[#2A3136]">
                <p className="font-medium text-[#171C1F] dark:text-[#E1E5EA]">
                  FD Reserve Target: {fixedDeposits.length} / 5 deposits
                </p>
                <p className="text-xs mt-0.5 tabular-nums">
                  {formatINR(metrics.fdTotal)} locked toward ₹1,00,000 (5 × ₹20,000).
                </p>
              </li>
              <li>
                <p className="font-medium text-[#171C1F] dark:text-[#E1E5EA]">
                  Cash emergency buffer
                </p>
                <p className="text-xs mt-0.5 tabular-nums">
                  Currently {formatINR(financeSummary.cashSavings)} of ₹50,000 goal.
                </p>
              </li>
            </ul>
          </section>
        </div>
      )}

      {tab === 'ledger' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Income Ledger */}
          <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Income Ledger</h2>
              <button
                type="button"
                onClick={() => setShowIncomeSheet(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#006875] dark:text-[#7BD4E4] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            <div className="divide-y divide-[#EDF2F6] dark:divide-[#2A3136]">
              {incomes.map((inc) => (
                <div key={inc.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{inc.source}</p>
                    <p className="text-xs text-[#5C666E] dark:text-[#98A2AB]">
                      {inc.category} · {inc.date}
                      {inc.recurring ? ' · Recurring' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#17643C] dark:text-[#7CD6A4]">
                      +{formatINR(inc.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({ kind: 'income', id: inc.id, label: inc.source })
                      }
                      className="p-1.5 rounded-lg text-[#5C666E] hover:text-[#BA1A1A] cursor-pointer"
                      aria-label="Delete income"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              {incomes.length === 0 && (
                <p className="py-6 text-center text-sm text-[#5C666E]">No income entries yet.</p>
              )}
            </div>
          </section>

          {/* Expense Ledger */}
          <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Expense Ledger</h2>
              <button
                type="button"
                onClick={() => setShowExpenseSheet(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#006875] dark:text-[#7BD4E4] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            <div className="divide-y divide-[#EDF2F6] dark:divide-[#2A3136]">
              {expenses.map((exp) => (
                <div key={exp.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{exp.description}</p>
                    <p className="text-xs text-[#5C666E] dark:text-[#98A2AB]">
                      {exp.category} · {exp.date}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#BA1A1A] dark:text-[#FFB4AB]">
                      -{formatINR(exp.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({ kind: 'expense', id: exp.id, label: exp.description })
                      }
                      className="p-1.5 rounded-lg text-[#5C666E] hover:text-[#BA1A1A] cursor-pointer"
                      aria-label="Delete expense"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              {expenses.length === 0 && (
                <p className="py-6 text-center text-sm text-[#5C666E]">No expense entries yet.</p>
              )}
            </div>
          </section>
        </div>
      )}

      {tab === 'savings' && (
        <div className="space-y-4">
          {/* Cash Savings */}
          <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex-1">
              <h2 className="font-display text-lg font-semibold">Cash Savings Buffer</h2>
              <p className="text-xs text-[#5C666E] dark:text-[#98A2AB] mt-0.5">
                Liquid emergency reserve (target ₹50,000).
              </p>
              <div className="mt-3 flex gap-2 max-w-xs">
                <input
                  type="number"
                  min={0}
                  value={cashInput}
                  onChange={(e) => setCashInput(e.target.value)}
                  className="flex-1 rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm font-mono tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => void handleSaveCash()}
                  className="rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs text-[#5C666E]">Total Reserve (Cash + FDs)</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#00477D] dark:text-[#A1C9FF]">
                {formatINR(metrics.totalSavings)}
              </p>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Fixed Deposits */}
            <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-semibold">Fixed Deposits (5 × ₹20k)</h2>
                  <p className="text-xs text-[#5C666E] tabular-nums">
                    {fixedDeposits.length} / 5 created · {formatINR(metrics.fdTotal)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFdSheet(true)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#D2F7FF] dark:bg-[#1A3942] text-[#00477D] dark:text-[#A1C9FF] px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add FD
                </button>
              </div>
              <div className="divide-y divide-[#EDF2F6] dark:divide-[#2A3136]">
                {fixedDeposits.map((fd) => (
                  <div key={fd.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Landmark className="w-4 h-4 text-[#006875] dark:text-[#7BD4E4] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{fd.bank}</p>
                        <p className="text-xs text-[#5C666E]">Maturity: {fd.maturity || '—'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold tabular-nums">
                        {formatINR(fd.principal)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({ kind: 'fd', id: fd.id, label: fd.bank })
                        }
                        className="p-1.5 text-[#5C666E] hover:text-[#BA1A1A] cursor-pointer"
                        aria-label="Delete FD"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
                {fixedDeposits.length === 0 && (
                  <p className="py-6 text-center text-sm text-[#5C666E]">
                    No fixed deposits recorded yet.
                  </p>
                )}
              </div>
            </section>

            {/* Gold / Bhishi */}
            <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-semibold">Gold / Bhishi Plan</h2>
                  <p className="text-xs text-[#5C666E]">
                    {isTransitionMonth ? 'Gold: Ended (Jan 2027 complete)' : 'Ends Jan 2027'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGoldSheet(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DCE5EB] dark:border-[#343B40] px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Log
                </button>
              </div>
              <div className="divide-y divide-[#EDF2F6] dark:divide-[#2A3136]">
                {goldContributions.map((g) => (
                  <div key={g.id} className="py-3 flex items-center justify-between text-sm">
                    <div>
                      <p className="font-medium">{g.month}</p>
                      <p className="text-xs text-[#5C666E]">{g.status}</p>
                    </div>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatINR(g.amount)}
                    </span>
                  </div>
                ))}
                {goldContributions.length === 0 && (
                  <p className="py-6 text-center text-sm text-[#5C666E]">No contributions logged yet.</p>
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {tab === 'budget' && (
        <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold">Feb 2027 Transition Allocator</h2>
              <p className="text-xs text-[#5C666E] dark:text-[#98A2AB]">
                After Gold/Bhishi ends in Jan 2027, allocate the ₹15,000 freed monthly cash flow.
              </p>
            </div>
            <span className="font-mono text-sm font-bold tabular-nums text-[#006875] dark:text-[#7BD4E4]">
              {formatINR(febRemaining)} unallocated
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <label className="block space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">Redirect to FDs &amp; Savings</span>
                <span className="font-mono font-semibold tabular-nums">{formatINR(febSave)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={15000}
                step={500}
                value={febSave}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setFebSave(val);
                  scheduleAllocSave(val, febExp);
                }}
                className="w-full accent-[#006875]"
              />
            </label>

            <label className="block space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">Flexible Living Buffer</span>
                <span className="font-mono font-semibold tabular-nums">{formatINR(febExp)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={15000}
                step={500}
                value={febExp}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setFebExp(val);
                  scheduleAllocSave(febSave, val);
                }}
                className="w-full accent-[#00477D]"
              />
            </label>
          </div>
          <p className="text-xs text-[#5C666E] dark:text-[#98A2AB]">
            Changes auto-save to Firebase after 1 second.
          </p>
        </section>
      )}

      {/* Sheets */}
      <BottomSheet open={showIncomeSheet} title="Add income" onClose={() => setShowIncomeSheet(false)}>
        <form onSubmit={handleSaveIncome} className="space-y-3.5">
          <input
            type="text"
            required
            placeholder="Source (e.g. Amazon, Synexa)"
            value={incForm.source}
            onChange={(e) => setIncForm((s) => ({ ...s, source: e.target.value }))}
            className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm"
          />
          <input
            type="text"
            placeholder="Category"
            value={incForm.category}
            onChange={(e) => setIncForm((s) => ({ ...s, category: e.target.value }))}
            className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              required
              min={1}
              placeholder="Amount (₹)"
              value={incForm.amount}
              onChange={(e) => setIncForm((s) => ({ ...s, amount: e.target.value }))}
              className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm font-mono"
            />
            <input
              type="date"
              value={incForm.date}
              onChange={(e) => setIncForm((s) => ({ ...s, date: e.target.value }))}
              className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={incForm.recurring}
              onChange={(e) => setIncForm((s) => ({ ...s, recurring: e.target.checked }))}
              className="w-4 h-4 accent-[#006875]"
            />
            <span>Recurring monthly income</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowIncomeSheet(false)} className="rounded-xl border border-[#DCE5EB] dark:border-[#343B40] px-4 py-2 text-sm cursor-pointer">Cancel</button>
            <button type="submit" className="rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-5 py-2 text-sm font-semibold cursor-pointer">Save</button>
          </div>
        </form>
      </BottomSheet>

      <BottomSheet open={showExpenseSheet} title="Add expense" onClose={() => setShowExpenseSheet(false)}>
        <form onSubmit={handleSaveExpense} className="space-y-3.5">
          <input
            type="text"
            required
            placeholder="Description"
            value={expForm.description}
            onChange={(e) => setExpForm((s) => ({ ...s, description: e.target.value }))}
            className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm"
          />
          <input
            type="text"
            placeholder="Category (e.g. Family contribution)"
            value={expForm.category}
            onChange={(e) => setExpForm((s) => ({ ...s, category: e.target.value }))}
            className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              required
              min={1}
              placeholder="Amount (₹)"
              value={expForm.amount}
              onChange={(e) => setExpForm((s) => ({ ...s, amount: e.target.value }))}
              className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm font-mono"
            />
            <input
              type="date"
              value={expForm.date}
              onChange={(e) => setExpForm((s) => ({ ...s, date: e.target.value }))}
              className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowExpenseSheet(false)} className="rounded-xl border border-[#DCE5EB] dark:border-[#343B40] px-4 py-2 text-sm cursor-pointer">Cancel</button>
            <button type="submit" className="rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-5 py-2 text-sm font-semibold cursor-pointer">Save</button>
          </div>
        </form>
      </BottomSheet>

      <BottomSheet open={showFdSheet} title="Add Fixed Deposit" onClose={() => setShowFdSheet(false)}>
        <form onSubmit={handleSaveFd} className="space-y-3.5">
          <input
            type="text"
            required
            placeholder="Bank name (e.g. HDFC FD #1)"
            value={fdForm.bank}
            onChange={(e) => setFdForm((s) => ({ ...s, bank: e.target.value }))}
            className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              required
              min={1}
              value={fdForm.principal}
              onChange={(e) => setFdForm((s) => ({ ...s, principal: e.target.value }))}
              className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm font-mono"
            />
            <input
              type="text"
              placeholder="Maturity (e.g. 1 year)"
              value={fdForm.maturity}
              onChange={(e) => setFdForm((s) => ({ ...s, maturity: e.target.value }))}
              className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowFdSheet(false)} className="rounded-xl border border-[#DCE5EB] dark:border-[#343B40] px-4 py-2 text-sm cursor-pointer">Cancel</button>
            <button type="submit" className="rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-5 py-2 text-sm font-semibold cursor-pointer">Save</button>
          </div>
        </form>
      </BottomSheet>

      <BottomSheet open={showGoldSheet} title="Log Gold / Bhishi" onClose={() => setShowGoldSheet(false)}>
        <form onSubmit={handleSaveGold} className="space-y-3.5">
          <input
            type="text"
            required
            placeholder="Month (e.g. Jan 2027)"
            value={goldForm.month}
            onChange={(e) => setGoldForm((s) => ({ ...s, month: e.target.value }))}
            className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm"
          />
          <input
            type="number"
            required
            min={1}
            value={goldForm.amount}
            onChange={(e) => setGoldForm((s) => ({ ...s, amount: e.target.value }))}
            className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm font-mono"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowGoldSheet(false)} className="rounded-xl border border-[#DCE5EB] dark:border-[#343B40] px-4 py-2 text-sm cursor-pointer">Cancel</button>
            <button type="submit" className="rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-5 py-2 text-sm font-semibold cursor-pointer">Save</button>
          </div>
        </form>
      </BottomSheet>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete record?"
        message={`Remove "${confirmDelete?.label || ''}" from your finance ledger?`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (confirmDelete) {
            if (confirmDelete.kind === 'income') await deleteIncome(confirmDelete.id);
            if (confirmDelete.kind === 'expense') await deleteExpense(confirmDelete.id);
            if (confirmDelete.kind === 'fd') await deleteFixedDeposit(confirmDelete.id);
            showToast('Record deleted.', 'info');
          }
          setConfirmDelete(null);
        }}
      />
    </div>
  );
}
