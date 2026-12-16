import { AlertTriangle, CheckCircle2, Clock, Target } from 'lucide-react';
import { SubjectInactivityAlert, WeeklyGoalAlert } from '../types';

interface SmartAlertsBannerProps {
  inactivityAlerts: SubjectInactivityAlert[];
  goalAlert: WeeklyGoalAlert;
  hasSessions: boolean;
  onLogSubject: (subject: string) => void;
}

export function SmartAlertsBanner({
  inactivityAlerts,
  goalAlert,
  hasSessions,
  onLogSubject,
}: SmartAlertsBannerProps) {
  const isGoalMet = goalAlert.status !== 'short';

  return (
    <section
      aria-label="Smart alerts"
      className="bg-white border border-[#E2E6E2] rounded-xl overflow-hidden"
    >
      <div className="px-4 py-3 sm:px-5 border-b border-[#EEF1EE] flex items-center justify-between gap-4">
        <h2 className="text-sm font-semibold text-[#181D1A]">
          Smart Revision &amp; Goal Alerts
        </h2>
        <span className="text-xs text-[#525B56] whitespace-nowrap">Live feedback</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#EEF1EE]">
        {/* Inactivity Alerts Zone */}
        <div className="p-4 sm:p-5 flex flex-col gap-3">
          {inactivityAlerts.length > 0 ? (
            inactivityAlerts.map((alert) => (
              <div
                key={alert.subject}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg bg-amber-50/75 border border-amber-200/80 px-3.5 py-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertTriangle
                    className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#181D1A] leading-snug">
                      {alert.message}
                    </p>
                    <p className="text-xs text-[#525B56] mt-0.5 font-mono tabular-nums">
                      Last studied {alert.lastDate}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onLogSubject(alert.subject)}
                  className="inline-flex items-center justify-center min-h-[44px] sm:min-h-[36px] px-3.5 py-2 text-xs font-semibold text-amber-950 bg-white border border-amber-300 rounded-lg hover:bg-amber-100/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                >
                  Revise {alert.subject}
                </button>
              </div>
            ))
          ) : (
            <div className="flex items-start gap-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200/80 px-3.5 py-3">
              <CheckCircle2
                className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-medium text-[#181D1A] leading-snug">
                  {hasSessions
                    ? 'All subjects studied within the last 2 days. Great consistency!'
                    : 'No study sessions logged yet. Add a session to start tracking subject activity.'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Weekly Goal Gap Zone */}
        <div className="p-4 sm:p-5 flex items-center">
          <div
            className={`w-full flex items-start gap-2.5 rounded-lg border px-3.5 py-3 ${
              isGoalMet
                ? 'bg-emerald-50/70 border-emerald-200/80'
                : 'bg-teal-50/60 border-teal-200/80'
            }`}
          >
            {isGoalMet ? (
              <Target className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <Clock className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div>
              <p className="text-sm font-medium text-[#181D1A] leading-snug">
                {goalAlert.message}
              </p>
              <p className="text-xs text-[#525B56] mt-0.5">
                Calculated from your rolling 7-day window (today and the past 6 days).
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
