import { useState } from 'react';
import { Pencil, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { HistoryFilters, StudySession } from '../types';
import {
  CONFIDENCE_SHORT_LABELS,
  addDaysToLocalDate,
  formatDisplayDate,
  formatMinutes,
} from '../utils/analytics';

interface SessionHistoryProps {
  allSessionsCount: number;
  filteredSessions: StudySession[];
  subjects: string[];
  filters: HistoryFilters;
  todayStr: string;
  onChangeFilters: (next: HistoryFilters) => void;
  onEditSession: (session: StudySession) => void;
  onDeleteSession: (session: StudySession) => void;
  onResetSampleData: () => void;
  onClearAllData: () => void;
}

export function SessionHistory({
  allSessionsCount,
  filteredSessions,
  subjects,
  filters,
  todayStr,
  onChangeFilters,
  onEditSession,
  onDeleteSession,
  onResetSampleData,
  onClearAllData,
}: SessionHistoryProps) {
  const [confirmAction, setConfirmAction] = useState<'reset' | 'clear' | null>(null);

  const sevenDaysAgoStr = addDaysToLocalDate(todayStr, -6);
  const isLast7DaysQuickActive =
    filters.dateFrom === sevenDaysAgoStr && filters.dateTo === todayStr;
  const isAllTimeQuickActive = !filters.dateFrom && !filters.dateTo;

  const hasAnyActiveFilter =
    filters.subject !== 'ALL' ||
    filters.dateFrom !== '' ||
    filters.dateTo !== '' ||
    filters.search.trim() !== '';

  function clearAllFilters() {
    onChangeFilters({
      subject: 'ALL',
      dateFrom: '',
      dateTo: '',
      search: '',
    });
  }

  function applyQuickRange(range: 'all' | '7d') {
    if (range === 'all') {
      onChangeFilters({ ...filters, dateFrom: '', dateTo: '' });
    } else {
      onChangeFilters({ ...filters, dateFrom: sevenDaysAgoStr, dateTo: todayStr });
    }
  }

  function handleConfirmAction() {
    if (confirmAction === 'reset') {
      onResetSampleData();
    } else if (confirmAction === 'clear') {
      onClearAllData();
    }
    setConfirmAction(null);
  }

  return (
    <section
      id="history"
      aria-label="Saved study history"
      className="bg-white border border-[#E2E6E2] rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-4 sm:px-5 border-b border-[#EEF1EE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#181D1A]">Saved History</h2>
          <p className="text-xs text-[#525B56] mt-0.5 tabular-nums">
            Showing {filteredSessions.length} of {allSessionsCount}{' '}
            {allSessionsCount === 1 ? 'session' : 'sessions'} · Newest first
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setConfirmAction('reset')}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-medium text-[#181D1A] bg-white border border-[#D5DBD5] rounded-lg hover:bg-[#F5F6F4] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset sample data
          </button>
          <button
            type="button"
            disabled={allSessionsCount === 0}
            onClick={() => setConfirmAction('clear')}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Clear all data
          </button>
        </div>
      </div>

      {/* Inline confirmation banner */}
      {confirmAction && (
        <div
          role="alertdialog"
          aria-label="Confirm history action"
          className="px-4 py-3 sm:px-5 bg-amber-50 border-b border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <p className="text-xs sm:text-sm font-medium text-[#181D1A]">
            {confirmAction === 'reset'
              ? 'Reset saved sessions to the default sample dataset? Current entries will be replaced.'
              : 'Delete all saved study sessions? This clears your history.'}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleConfirmAction}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                confirmAction === 'clear'
                  ? 'bg-rose-700 hover:bg-rose-800'
                  : 'bg-teal-700 hover:bg-teal-800'
              }`}
            >
              {confirmAction === 'reset' ? 'Confirm reset' : 'Confirm clear'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmAction(null)}
              className="min-h-[38px] px-3.5 py-1.5 text-xs font-medium text-[#181D1A] bg-white border border-[#D5DBD5] rounded-lg hover:bg-[#F5F6F4] transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Filter & Search Bar (F4) */}
      <div className="px-4 py-4 sm:px-5 border-b border-[#EEF1EE] bg-[#FAFBF9] space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search input */}
          <div className="relative">
            <label htmlFor="history-search" className="block text-xs font-medium text-[#525B56] mb-1">
              Search subject or topic
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#717B75] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="history-search"
                type="search"
                placeholder="e.g. Algebra, Science..."
                value={filters.search}
                onChange={(e) => onChangeFilters({ ...filters, search: e.target.value })}
                className="w-full min-h-[44px] pl-9 pr-3 py-2 text-sm rounded-lg border border-[#D5DBD5] bg-white text-[#181D1A] focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
              />
            </div>
          </div>

          {/* Subject filter */}
          <div>
            <label htmlFor="history-subject-filter" className="block text-xs font-medium text-[#525B56] mb-1">
              Subject
            </label>
            <select
              id="history-subject-filter"
              value={filters.subject}
              onChange={(e) => onChangeFilters({ ...filters, subject: e.target.value })}
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-[#D5DBD5] bg-white text-[#181D1A] focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
            >
              <option value="ALL">All subjects</option>
              {subjects.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>

          {/* Date From */}
          <div>
            <label htmlFor="history-date-from" className="block text-xs font-medium text-[#525B56] mb-1">
              From date
            </label>
            <input
              id="history-date-from"
              type="date"
              value={filters.dateFrom}
              max={filters.dateTo || todayStr}
              onChange={(e) => onChangeFilters({ ...filters, dateFrom: e.target.value })}
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-[#D5DBD5] bg-white text-[#181D1A] font-mono tabular-nums focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
            />
          </div>

          {/* Date To */}
          <div>
            <label htmlFor="history-date-to" className="block text-xs font-medium text-[#525B56] mb-1">
              To date
            </label>
            <input
              id="history-date-to"
              type="date"
              value={filters.dateTo}
              min={filters.dateFrom || undefined}
              max={todayStr}
              onChange={(e) => onChangeFilters({ ...filters, dateTo: e.target.value })}
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-[#D5DBD5] bg-white text-[#181D1A] font-mono tabular-nums focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
            />
          </div>
        </div>

        {/* Quick range chips & clear filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1 p-1 bg-[#EAECE9] rounded-lg">
            <button
              type="button"
              onClick={() => applyQuickRange('all')}
              className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                isAllTimeQuickActive
                  ? 'bg-white text-[#181D1A] shadow-xs'
                  : 'text-[#525B56] hover:text-[#181D1A]'
              }`}
            >
              All time
            </button>
            <button
              type="button"
              onClick={() => applyQuickRange('7d')}
              className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                isLast7DaysQuickActive
                  ? 'bg-white text-[#181D1A] shadow-xs'
                  : 'text-[#525B56] hover:text-[#181D1A]'
              }`}
            >
              Last 7 days
            </button>
          </div>

          {hasAnyActiveFilter && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Content: Empty states vs Desktop Table & Mobile Cards */}
      {allSessionsCount === 0 ? (
        <div className="px-4 py-12 text-center">
          <p className="text-sm font-semibold text-[#181D1A]">No study sessions saved yet</p>
          <p className="mt-1 text-xs text-[#525B56] max-w-sm mx-auto">
            Use the Log Session view to add your first entry, or restore the sample dataset.
          </p>
          <button
            type="button"
            onClick={onResetSampleData}
            className="mt-4 inline-flex items-center justify-center min-h-[44px] px-4 py-2 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors cursor-pointer"
          >
            Load sample sessions
          </button>
        </div>
      ) : filteredSessions.length === 0 ? (
        <div className="px-4 py-12 text-center">
          <p className="text-sm font-semibold text-[#181D1A]">No matching sessions found</p>
          <p className="mt-1 text-xs text-[#525B56]">
            Try adjusting your subject, date range, or search query.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="mt-4 inline-flex items-center justify-center min-h-[44px] px-4 py-2 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E6E2] text-xs font-medium text-[#525B56] bg-[#FAFBF9]">
                  <th scope="col" className="py-3 px-5">
                    Date
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Subject &amp; Topic
                  </th>
                  <th scope="col" className="py-3 px-4 text-right">
                    Duration
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Confidence
                  </th>
                  <th scope="col" className="py-3 px-5 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1EE] text-sm">
                {filteredSessions.map((session) => {
                  const confidenceColor =
                    session.confidence <= 2
                      ? 'text-rose-700'
                      : session.confidence === 3
                      ? 'text-amber-700'
                      : 'text-emerald-700';

                  return (
                    <tr
                      key={session.id}
                      className="hover:bg-[#FAFBF9] transition-colors"
                    >
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <div className="font-medium text-[#181D1A]">
                          {formatDisplayDate(session.date, todayStr)}
                        </div>
                        <div className="text-xs text-[#525B56] font-mono tabular-nums">
                          {session.date}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#181D1A]">
                          {session.subject}
                        </div>
                        {session.topic && (
                          <div className="text-xs text-[#525B56] mt-0.5">
                            {session.topic}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono tabular-nums font-medium text-[#181D1A]">
                        {formatMinutes(session.minutes)}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`font-semibold font-mono tabular-nums ${confidenceColor}`}>
                          {session.confidence} / 5
                        </span>
                        <span className="text-[#9AA39D] mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs text-[#525B56]">
                          {CONFIDENCE_SHORT_LABELS[session.confidence]}
                        </span>
                      </td>

                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => onEditSession(session)}
                            aria-label={`Edit ${session.subject} session on ${session.date}`}
                            className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 text-xs font-medium text-[#181D1A] bg-white border border-[#D5DBD5] rounded-md hover:bg-[#F5F6F4] transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSession(session)}
                            aria-label={`Delete ${session.subject} session on ${session.date}`}
                            className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-md hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards (360px+ friendly, >= 44px touch targets) */}
          <div className="md:hidden divide-y divide-[#EEF1EE]">
            {filteredSessions.map((session) => {
              const confidenceColor =
                session.confidence <= 2
                  ? 'text-rose-700'
                  : session.confidence === 3
                  ? 'text-amber-700'
                  : 'text-emerald-700';

              return (
                <article key={session.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#181D1A] truncate">
                        {session.subject}
                      </h3>
                      {session.topic && (
                        <p className="text-xs text-[#525B56] mt-0.5 break-words">
                          {session.topic}
                        </p>
                      )}
                    </div>
                    <span className="text-sm font-mono font-semibold text-[#181D1A] tabular-nums shrink-0">
                      {formatMinutes(session.minutes)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#525B56]">
                    <span className="tabular-nums">
                      {formatDisplayDate(session.date, todayStr)} ({session.date})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold tabular-nums ${confidenceColor}`}>
                      Confidence {session.confidence}/5 ({CONFIDENCE_SHORT_LABELS[session.confidence]})
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onEditSession(session)}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 text-xs font-medium text-[#181D1A] bg-white border border-[#D5DBD5] rounded-lg hover:bg-[#F5F6F4] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSession(session)}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
