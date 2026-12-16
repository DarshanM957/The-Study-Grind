import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  History,
  LayoutDashboard,
  Layers,
  PlusCircle,
  X,
} from 'lucide-react';
import { DashboardOverview } from './components/DashboardOverview';
import { EditSessionModal } from './components/EditSessionModal';
import { FocusTimer } from './components/FocusTimer';
import { SessionForm } from './components/SessionForm';
import { SessionHistory } from './components/SessionHistory';
import { SmartAlertsBanner } from './components/SmartAlertsBanner';
import { DEFAULT_STUDY_GOAL, buildSeedSessions } from './data/seed';
import { ConfidenceRating, HistoryFilters, StudyGoal, StudySession } from './types';
import {
  CONFIDENCE_SHORT_LABELS,
  computeDashboardMetrics,
  filterSessions,
  formatDisplayDate,
  formatHours,
  formatHoursValue,
  formatMinutes,
  getCanonicalSubjects,
  getLocalTodayDateString,
  sortSessionsNewestFirst,
} from './utils/analytics';
import {
  loadInitialGoal,
  loadInitialSessions,
  saveGoal,
  saveSessions,
} from './utils/storage';

type WorkspaceView = 'dashboard' | 'log' | 'history' | 'all';

interface ToastState {
  id: number;
  message: string;
  undoSession?: StudySession;
  actionLabel?: string;
  onAction?: () => void;
}

function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ss-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const [activeView, setActiveView] = useState<WorkspaceView>('dashboard');
  const [todayStr, setTodayStr] = useState<string>(() => getLocalTodayDateString());
  const [sessions, setSessions] = useState<StudySession[]>(() => loadInitialSessions());
  const [goal, setGoal] = useState<StudyGoal>(() => loadInitialGoal());

  const [filters, setFilters] = useState<HistoryFilters>({
    subject: 'ALL',
    dateFrom: '',
    dateTo: '',
    search: '',
  });

  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [prefillSignal, setPrefillSignal] = useState<{
    nonce: number;
    subject?: string;
    minutes?: string;
  }>({ nonce: 0 });
  const [toast, setToast] = useState<ToastState | null>(null);

  const formSectionRef = useRef<HTMLElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Keep local calendar date accurate if tab stays open past midnight
  useEffect(() => {
    const checkDate = () => {
      const current = getLocalTodayDateString();
      setTodayStr((prev) => (prev === current ? prev : current));
    };
    const interval = window.setInterval(checkDate, 60_000);
    window.addEventListener('focus', checkDate);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', checkDate);
    };
  }, []);

  // Persist sessions & goal to localStorage whenever state changes
  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    saveGoal(goal);
  }, [goal]);

  const showToast = useCallback(
    (
      message: string,
      options?: {
        undoSession?: StudySession;
        actionLabel?: string;
        onAction?: () => void;
      }
    ) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      const id = Date.now();
      setToast({
        id,
        message,
        undoSession: options?.undoSession,
        actionLabel: options?.actionLabel,
        onAction: options?.onAction,
      });
      toastTimerRef.current = window.setTimeout(
        () => {
          setToast((current) => (current?.id === id ? null : current));
        },
        options?.undoSession ? 6000 : 4000
      );
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const canonicalSubjects = useMemo(() => getCanonicalSubjects(sessions), [sessions]);

  const metrics = useMemo(
    () => computeDashboardMetrics(sessions, goal.weeklyHours, todayStr),
    [sessions, goal.weeklyHours, todayStr]
  );

  const filteredSessions = useMemo(
    () => filterSessions(sessions, filters),
    [sessions, filters]
  );

  const recentSessions = useMemo(
    () => sortSessionsNewestFirst(sessions).slice(0, 4),
    [sessions]
  );

  function navigateToLogForm(prefill?: { subject?: string; minutes?: string }) {
    if (activeView !== 'all') {
      setActiveView('log');
    }
    setPrefillSignal((prev) => ({
      nonce: prev.nonce + 1,
      subject: prefill?.subject,
      minutes: prefill?.minutes,
    }));
    requestAnimationFrame(() => {
      formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function handlePrefillSubject(subject: string) {
    navigateToLogForm({ subject });
  }

  function handlePrefillMinutes(minutes: number) {
    navigateToLogForm({ minutes: String(minutes) });
    showToast(`Timer minutes (${minutes} mins) added to the session form.`);
  }

  function handleAddSession(cleaned: {
    date: string;
    subject: string;
    topic?: string;
    minutes: number;
    confidence: ConfidenceRating;
  }) {
    const newSession: StudySession = {
      id: generateSessionId(),
      date: cleaned.date,
      subject: cleaned.subject,
      topic: cleaned.topic,
      minutes: cleaned.minutes,
      confidence: cleaned.confidence,
      createdAt: Date.now(),
    };
    setSessions((prev) => [newSession, ...prev]);
    showToast(`Saved ${cleaned.subject} (${cleaned.minutes} mins).`, {
      actionLabel: activeView === 'log' ? 'View Dashboard' : undefined,
      onAction: activeView === 'log' ? () => setActiveView('dashboard') : undefined,
    });
  }

  function handleSaveEditedSession(
    id: string,
    updated: {
      date: string;
      subject: string;
      topic?: string;
      minutes: number;
      confidence: ConfidenceRating;
    }
  ) {
    setSessions((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              date: updated.date,
              subject: updated.subject,
              topic: updated.topic,
              minutes: updated.minutes,
              confidence: updated.confidence,
            }
          : item
      )
    );
    setEditingSession(null);
    showToast(`Updated ${updated.subject} session.`);
  }

  function handleDeleteSession(sessionToDelete: StudySession) {
    setSessions((prev) => prev.filter((item) => item.id !== sessionToDelete.id));
    showToast(`Deleted ${sessionToDelete.subject} (${sessionToDelete.minutes} mins).`, {
      undoSession: sessionToDelete,
    });
  }

  function handleUndoDelete() {
    if (!toast?.undoSession) return;
    const restored = toast.undoSession;
    setSessions((prev) => {
      if (prev.some((s) => s.id === restored.id)) return prev;
      return [restored, ...prev];
    });
    setToast(null);
  }

  function handleUpdateGoal(newHours: number) {
    setGoal({ weeklyHours: newHours });
    showToast(`Weekly goal updated to ${newHours} hours.`);
  }

  function handleResetSampleData() {
    const seeded = buildSeedSessions(todayStr);
    setSessions(seeded);
    setGoal(DEFAULT_STUDY_GOAL);
    setFilters({ subject: 'ALL', dateFrom: '', dateTo: '', search: '' });
    showToast('Restored default sample sessions and 10-hour weekly goal.');
  }

  function handleClearAllData() {
    setSessions([]);
    setFilters({ subject: 'ALL', dateFrom: '', dateTo: '', search: '' });
    showToast('Cleared all saved study sessions.');
  }

  const navItems: Array<{
    id: WorkspaceView;
    label: string;
    mobileLabel: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', mobileLabel: 'Dashboard', icon: LayoutDashboard },
    { id: 'log', label: 'Log Session', mobileLabel: 'Log', icon: PlusCircle },
    {
      id: 'history',
      label: 'History',
      mobileLabel: 'History',
      icon: History,
      count: sessions.length,
    },
    { id: 'all', label: 'All Views', mobileLabel: 'All', icon: Layers },
  ];

  const activeNavMeta = navItems.find((item) => item.id === activeView)!;

  return (
    <div className="min-h-screen bg-[#F5F6F4] text-[#181D1A] flex flex-col">
      {/* Top Bar Contract: 3 clean zones */}
      <header className="bg-white border-b border-[#E2E6E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => setActiveView('dashboard')}
            className="font-display text-lg font-bold tracking-tight text-[#181D1A] whitespace-nowrap shrink-0 cursor-pointer"
          >
            The Study Grind
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#525B56]"
          >
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-teal-700 text-[#181D1A] font-semibold'
                      : 'border-transparent hover:text-[#181D1A]'
                  }`}
                >
                  {item.label}
                  {item.count !== undefined ? ` (${item.count})` : ''}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => navigateToLogForm()}
              className="min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
            >
              Log Study Session
            </button>
          </div>
        </div>

        {/* Mobile Tab Bar (< md) — non-sticky, >= 44px touch height, zero overflow */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#EEF1EE] px-2 py-1.5 grid grid-cols-4 gap-1 bg-[#FAFBF9]"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[44px] px-1.5 py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-teal-700 text-white font-semibold'
                    : 'text-[#525B56] hover:bg-[#EAECE9] hover:text-[#181D1A]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate max-w-full">
                  {item.mobileLabel}
                  {item.count !== undefined ? ` (${item.count})` : ''}
                </span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Workspace with Left Sidebar on Desktop */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col lg:flex-row gap-6 items-start">
        {/* Desktop Sidebar Navigation */}
        <aside
          aria-label="Workspace sections"
          className="hidden lg:flex lg:w-60 shrink-0 flex-col gap-5 sticky top-6"
        >
          <div className="bg-white border border-[#E2E6E2] rounded-xl p-2 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full min-h-[42px] px-3 py-2 rounded-lg flex items-center justify-between gap-2 text-sm transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-teal-700 text-white font-semibold'
                      : 'text-[#525B56] hover:bg-[#F5F6F4] hover:text-[#181D1A] font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        isActive ? 'text-teal-100' : 'text-[#717B75]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick Weekly Summary in Sidebar */}
          <div className="bg-white border border-[#E2E6E2] rounded-xl p-4 space-y-3">
            <p className="text-xs font-semibold text-[#525B56]">This week’s pace</p>
            <div>
              <p className="text-xl font-bold font-display text-[#181D1A] tabular-nums">
                {formatHoursValue(metrics.last7DaysHours)} / {formatHours(goal.weeklyHours)}
              </p>
              <div className="mt-2 w-full h-2 bg-[#EEF1EE] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    metrics.rawProgressPercent >= 100 ? 'bg-emerald-700' : 'bg-teal-700'
                  }`}
                  style={{ width: `${metrics.cappedProgressPercent}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-[#525B56] tabular-nums">
                {metrics.rawProgressPercent}% of weekly goal
              </p>
            </div>
            {metrics.weakestSubject && (
              <div className="pt-3 border-t border-[#EEF1EE] flex items-center justify-between gap-2 text-xs">
                <span className="text-[#525B56]">Weakest:</span>
                <button
                  type="button"
                  onClick={() => handlePrefillSubject(metrics.weakestSubject!.subject)}
                  className="font-semibold text-teal-800 hover:underline cursor-pointer truncate"
                >
                  {metrics.weakestSubject.subject} ({metrics.weakestSubject.avgConfidence}/5)
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* Main Viewport */}
        <main className="flex-1 min-w-0 w-full space-y-6">
          {/* Page Header & Breadcrumb */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-[#525B56] mb-1">
                The Study Grind / {activeNavMeta.label}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#181D1A] tracking-tight text-balance">
                Smart Study Planner
              </h1>
            </div>
            <p className="text-xs text-[#525B56] font-mono tabular-nums whitespace-nowrap">
              Today: {todayStr}
            </p>
          </div>

          {/* F6: Smart Alerts Banner — shown on Dashboard, Log, and All Views */}
          {activeView !== 'history' && (
            <SmartAlertsBanner
              inactivityAlerts={metrics.inactivityAlerts}
              goalAlert={metrics.goalAlert}
              hasSessions={sessions.length > 0}
              onLogSubject={handlePrefillSubject}
            />
          )}

          {/* VIEW 1: DASHBOARD */}
          {activeView === 'dashboard' && (
            <>
              <DashboardOverview
                metrics={metrics}
                weeklyHours={goal.weeklyHours}
                onUpdateGoal={handleUpdateGoal}
                onLogSubject={handlePrefillSubject}
              />

              {/* Recent Sessions Preview with direct jump to History */}
              <section
                aria-label="Recent study sessions"
                className="bg-white border border-[#E2E6E2] rounded-xl overflow-hidden"
              >
                <div className="px-4 py-3.5 sm:px-5 border-b border-[#EEF1EE] flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-[#181D1A]">
                      Recent Sessions
                    </h2>
                    <p className="text-xs text-[#525B56]">
                      Latest logged study activity
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveView('history')}
                    className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    View all ({sessions.length})
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                {recentSessions.length > 0 ? (
                  <div className="divide-y divide-[#EEF1EE]">
                    {recentSessions.map((session) => (
                      <div
                        key={session.id}
                        className="px-4 py-3 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-[#181D1A]">
                              {session.subject}
                            </span>
                            {session.topic && (
                              <>
                                <span className="text-[#9AA39D]" aria-hidden="true">
                                  ·
                                </span>
                                <span className="text-xs text-[#525B56]">
                                  {session.topic}
                                </span>
                              </>
                            )}
                          </div>
                          <p className="text-xs text-[#525B56] mt-0.5 tabular-nums">
                            {formatDisplayDate(session.date, todayStr)} ({session.date}) ·{' '}
                            {formatMinutes(session.minutes)} · Confidence {session.confidence}/5 (
                            {CONFIDENCE_SHORT_LABELS[session.confidence]})
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingSession(session)}
                            className="min-h-[44px] sm:min-h-[36px] px-3 py-1 text-xs font-medium text-[#181D1A] bg-white border border-[#D5DBD5] rounded-md hover:bg-[#F5F6F4] transition-colors cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSession(session)}
                            className="min-h-[44px] sm:min-h-[36px] px-3 py-1 text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-md hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="px-4 py-8 text-center">
                    <p className="text-sm font-medium text-[#181D1A]">
                      No sessions logged yet
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateToLogForm()}
                      className="mt-3 min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors cursor-pointer"
                    >
                      Log your first session
                    </button>
                  </div>
                )}
              </section>
            </>
          )}

          {/* VIEW 2: LOG SESSION + FOCUS TIMER */}
          {activeView === 'log' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <section
                ref={formSectionRef}
                id="log-session"
                aria-label="Log a study session"
                className="xl:col-span-7 bg-white border border-[#E2E6E2] rounded-xl overflow-hidden"
              >
                <div className="px-4 py-3.5 sm:px-5 border-b border-[#EEF1EE]">
                  <h2 className="text-base font-semibold text-[#181D1A]">
                    Log Study Session
                  </h2>
                  <p className="text-xs text-[#525B56] mt-0.5">
                    Record what you studied, how long, and how confident you feel.
                  </p>
                </div>
                <div className="p-4 sm:p-5">
                  <SessionForm
                    mode="create"
                    todayStr={todayStr}
                    existingSubjects={canonicalSubjects}
                    prefillSignal={prefillSignal}
                    onSubmit={handleAddSession}
                  />
                </div>
              </section>

              <div className="xl:col-span-5 space-y-5">
                <FocusTimer onUseMinutes={handlePrefillMinutes} defaultOpen />
              </div>
            </div>
          )}

          {/* VIEW 3: HISTORY */}
          {activeView === 'history' && (
            <SessionHistory
              allSessionsCount={sessions.length}
              filteredSessions={filteredSessions}
              subjects={canonicalSubjects}
              filters={filters}
              todayStr={todayStr}
              onChangeFilters={setFilters}
              onEditSession={setEditingSession}
              onDeleteSession={handleDeleteSession}
              onResetSampleData={handleResetSampleData}
              onClearAllData={handleClearAllData}
            />
          )}

          {/* VIEW 4: ALL VIEWS */}
          {activeView === 'all' && (
            <>
              <DashboardOverview
                metrics={metrics}
                weeklyHours={goal.weeklyHours}
                onUpdateGoal={handleUpdateGoal}
                onLogSubject={handlePrefillSubject}
              />

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <div className="xl:col-span-5 space-y-6">
                  <section
                    ref={formSectionRef}
                    id="log-session"
                    aria-label="Log a study session"
                    className="bg-white border border-[#E2E6E2] rounded-xl overflow-hidden"
                  >
                    <div className="px-4 py-3.5 sm:px-5 border-b border-[#EEF1EE]">
                      <h2 className="text-base font-semibold text-[#181D1A]">
                        Log Study Session
                      </h2>
                      <p className="text-xs text-[#525B56] mt-0.5">
                        Record what you studied, how long, and how confident you feel.
                      </p>
                    </div>
                    <div className="p-4 sm:p-5">
                      <SessionForm
                        mode="create"
                        todayStr={todayStr}
                        existingSubjects={canonicalSubjects}
                        prefillSignal={prefillSignal}
                        onSubmit={handleAddSession}
                      />
                    </div>
                  </section>

                  <FocusTimer onUseMinutes={handlePrefillMinutes} />
                </div>

                <div className="xl:col-span-7 min-w-0">
                  <SessionHistory
                    allSessionsCount={sessions.length}
                    filteredSessions={filteredSessions}
                    subjects={canonicalSubjects}
                    filters={filters}
                    todayStr={todayStr}
                    onChangeFilters={setFilters}
                    onEditSession={setEditingSession}
                    onDeleteSession={handleDeleteSession}
                    onResetSampleData={handleResetSampleData}
                    onClearAllData={handleClearAllData}
                  />
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      {/* Clean minimal footer */}
      <footer className="border-t border-[#E2E6E2] bg-white mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#525B56]">
          <span>The Study Grind · Saved locally in your browser</span>
          <span>No account required</span>
        </div>
      </footer>

      {/* F3: Edit Session Modal */}
      <EditSessionModal
        session={editingSession}
        todayStr={todayStr}
        existingSubjects={canonicalSubjects}
        onSave={handleSaveEditedSession}
        onClose={() => setEditingSession(null)}
      />

      {/* Toast feedback with Undo or quick view switch */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-sm z-50 bg-[#181D1A] text-white rounded-xl px-4 py-3 shadow-lg flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <p className="text-xs sm:text-sm font-medium truncate">{toast.message}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {toast.undoSession && (
              <button
                type="button"
                onClick={handleUndoDelete}
                className="px-2.5 py-1 text-xs font-semibold text-teal-300 hover:text-teal-200 underline underline-offset-2 cursor-pointer whitespace-nowrap"
              >
                Undo
              </button>
            )}
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.();
                  setToast(null);
                }}
                className="px-2.5 py-1 text-xs font-semibold text-teal-300 hover:text-teal-200 underline underline-offset-2 cursor-pointer whitespace-nowrap"
              >
                {toast.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="p-1 text-[#9AA39D] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
