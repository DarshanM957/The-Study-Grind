import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Pencil } from 'lucide-react';
import { DashboardMetrics, SubjectChartDatum } from '../types';
import {
  formatHours,
  formatHoursValue,
  formatMinutes,
  validateWeeklyGoalHours,
} from '../utils/analytics';

interface DashboardOverviewProps {
  metrics: DashboardMetrics;
  weeklyHours: number;
  onUpdateGoal: (newHours: number) => void;
  onLogSubject: (subject: string) => void;
}

const BAR_COLORS = ['#0f766e', '#0d9488', '#0284c7', '#d97706', '#475569', '#059669'];

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: SubjectChartDatum }>;
}

function SubjectChartTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }
  const item = payload[0].payload;
  return (
    <div className="bg-white border border-[#E2E6E2] rounded-lg px-3.5 py-2.5 shadow-sm text-xs">
      <p className="font-semibold text-[#181D1A]">{item.subject}</p>
      <div className="mt-1 space-y-0.5 text-[#525B56] tabular-nums">
        <p>
          Time studied:{' '}
          <span className="font-semibold text-[#181D1A]">
            {formatMinutes(item.minutes)} ({formatHours(item.minutes / 60)})
          </span>
        </p>
        <p>
          Sessions: <span className="font-medium text-[#181D1A]">{item.sessions}</span>
        </p>
        <p>
          Avg confidence:{' '}
          <span className="font-medium text-[#181D1A]">{item.avgConfidence} / 5</span>
        </p>
      </div>
    </div>
  );
}

export function DashboardOverview({
  metrics,
  weeklyHours,
  onUpdateGoal,
  onLogSubject,
}: DashboardOverviewProps) {
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(weeklyHours));
  const [goalError, setGoalError] = useState<string | undefined>();

  function startEditingGoal() {
    setGoalInput(String(weeklyHours));
    setGoalError(undefined);
    setIsEditingGoal(true);
  }

  function handleGoalSave(e: React.FormEvent) {
    e.preventDefault();
    const result = validateWeeklyGoalHours(goalInput);
    if (!result.valid || result.value === undefined) {
      setGoalError(result.error);
      return;
    }
    onUpdateGoal(result.value);
    setGoalError(undefined);
    setIsEditingGoal(false);
  }

  const weakest = metrics.weakestSubject;

  return (
    <section id="overview" aria-label="Study dashboard" className="space-y-5">
      {/* Four scannable summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Total hours in last 7 days */}
        <div className="bg-white border border-[#E2E6E2] rounded-xl p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#525B56]">Studied in last 7 days</p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#181D1A] font-display tabular-nums tracking-tight">
              {formatHours(metrics.last7DaysHours)}
            </p>
          </div>
          <p className="mt-3 pt-3 border-t border-[#EEF1EE] text-xs text-[#525B56] tabular-nums">
            {formatMinutes(metrics.last7DaysMinutes)} logged across today &amp; past 6 days
          </p>
        </div>

        {/* Card 2: Weekly goal progress + inline editor */}
        <div className="bg-white border border-[#E2E6E2] rounded-xl p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#525B56]">Weekly goal progress</p>
              {!isEditingGoal && (
                <button
                  type="button"
                  onClick={startEditingGoal}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded px-1 py-0.5"
                >
                  <Pencil className="w-3 h-3" aria-hidden="true" />
                  Edit target
                </button>
              )}
            </div>

            {isEditingGoal ? (
              <form noValidate onSubmit={handleGoalSave} className="mt-2 space-y-2">
                <div className="flex items-center gap-2">
                  <label htmlFor="weekly-goal-input" className="sr-only">
                    Study hours per week
                  </label>
                  <input
                    id="weekly-goal-input"
                    type="number"
                    min="0.5"
                    max="168"
                    step="0.5"
                    value={goalInput}
                    onChange={(e) => {
                      setGoalInput(e.target.value);
                      if (goalError) setGoalError(undefined);
                    }}
                    className="w-24 min-h-[38px] px-2.5 py-1 text-sm font-mono tabular-nums rounded-lg border border-[#D5DBD5] bg-white text-[#181D1A] focus:outline-none focus:border-teal-700"
                    autoFocus
                  />
                  <span className="text-xs text-[#525B56]">hrs / week</span>
                </div>
                {goalError && (
                  <p role="alert" className="text-xs font-medium text-rose-700">
                    {goalError}
                  </p>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="min-h-[34px] px-3 py-1 text-xs font-semibold text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors cursor-pointer"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingGoal(false)}
                    className="min-h-[34px] px-3 py-1 text-xs font-medium text-[#181D1A] bg-[#EEF1EE] rounded-md hover:bg-[#E2E6E2] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <p className="text-2xl sm:text-3xl font-bold text-[#181D1A] font-display tabular-nums tracking-tight">
                    {metrics.rawProgressPercent}%
                  </p>
                  <span className="text-xs font-medium text-[#525B56] tabular-nums">
                    {formatHoursValue(metrics.last7DaysHours)} / {formatHours(weeklyHours)}
                  </span>
                </div>
                <div
                  className="mt-3 w-full h-2.5 bg-[#EEF1EE] rounded-full overflow-hidden"
                  role="progressbar"
                  aria-valuenow={metrics.cappedProgressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Weekly study goal progress: ${metrics.rawProgressPercent}%`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      metrics.rawProgressPercent >= 100 ? 'bg-emerald-700' : 'bg-teal-700'
                    }`}
                    style={{ width: `${metrics.cappedProgressPercent}%` }}
                  />
                </div>
              </>
            )}
          </div>

          {!isEditingGoal && (
            <p className="mt-3 pt-3 border-t border-[#EEF1EE] text-xs text-[#525B56] tabular-nums">
              Target: {formatHours(weeklyHours)} per week
            </p>
          )}
        </div>

        {/* Card 3: Weakest subject */}
        <div className="bg-white border border-[#E2E6E2] rounded-xl p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#525B56]">Weakest subject</p>
            {weakest ? (
              <>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <p className="text-xl sm:text-2xl font-bold text-[#181D1A] font-display truncate">
                    {weakest.subject}
                  </p>
                  <span className="text-sm font-semibold text-rose-700 font-mono tabular-nums shrink-0">
                    {weakest.avgConfidence} / 5
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#525B56] tabular-nums">
                  Avg confidence · {weakest.scope === '7d' ? 'Last 7 days' : 'All saved sessions'}
                </p>
              </>
            ) : (
              <p className="mt-2 text-lg font-semibold text-[#525B56]">No data yet</p>
            )}
          </div>

          <div className="mt-3 pt-3 border-t border-[#EEF1EE] flex items-center justify-between gap-2">
            {weakest ? (
              <>
                <span className="text-xs text-[#525B56] tabular-nums">
                  {formatMinutes(weakest.totalMinutes)} studied
                </span>
                <button
                  type="button"
                  onClick={() => onLogSubject(weakest.subject)}
                  className="min-h-[34px] px-3 py-1 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-md hover:bg-teal-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Log revision
                </button>
              </>
            ) : (
              <span className="text-xs text-[#525B56]">Log a session to see insights</span>
            )}
          </div>
        </div>

        {/* Card 4: Active subjects & sessions */}
        <div className="bg-white border border-[#E2E6E2] rounded-xl p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#525B56]">Weekly activity</p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#181D1A] font-display tabular-nums tracking-tight">
              {metrics.sessionCountLast7Days}{' '}
              <span className="text-base font-medium text-[#525B56]">
                {metrics.sessionCountLast7Days === 1 ? 'session' : 'sessions'}
              </span>
            </p>
          </div>
          <p className="mt-3 pt-3 border-t border-[#EEF1EE] text-xs text-[#525B56] tabular-nums">
            {metrics.activeSubjectsCount}{' '}
            {metrics.activeSubjectsCount === 1 ? 'subject' : 'subjects'} studied in last 7 days
          </p>
        </div>
      </div>

      {/* Study time per subject chart */}
      <div className="bg-white border border-[#E2E6E2] rounded-xl p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#181D1A]">
              Study time per subject
            </h2>
            <p className="text-xs text-[#525B56]">
              Total minutes logged per subject over the last 7 days
            </p>
          </div>
          {metrics.subjectBreakdown.length > 0 && (
            <span className="text-xs font-medium text-[#525B56] font-mono tabular-nums">
              Total: {formatMinutes(metrics.last7DaysMinutes)}
            </span>
          )}
        </div>

        {metrics.subjectBreakdown.length > 0 ? (
          <div className="h-64 sm:h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.subjectBreakdown}
                margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E6E2" vertical={false} />
                <XAxis
                  dataKey="subject"
                  tick={{ fill: '#525B56', fontSize: 12 }}
                  axisLine={{ stroke: '#D5DBD5' }}
                  tickLine={false}
                  interval={0}
                  tickFormatter={(value: string) =>
                    value.length > 14 ? `${value.slice(0, 12)}…` : value
                  }
                />
                <YAxis
                  tick={{ fill: '#525B56', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  unit="m"
                  allowDecimals={false}
                />
                <Tooltip
                  content={<SubjectChartTooltip />}
                  cursor={{ fill: 'rgba(245, 246, 244, 0.85)' }}
                />
                <Bar dataKey="minutes" radius={[6, 6, 0, 0]} maxBarSize={56}>
                  {metrics.subjectBreakdown.map((entry, index) => (
                    <Cell
                      key={entry.subject}
                      fill={BAR_COLORS[index % BAR_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-52 flex flex-col items-center justify-center text-center border border-dashed border-[#D5DBD5] rounded-lg px-4">
            <p className="text-sm font-medium text-[#181D1A]">
              No study sessions recorded in the last 7 days
            </p>
            <p className="mt-1 text-xs text-[#525B56]">
              Log a study session to see your subject breakdown chart update automatically.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
