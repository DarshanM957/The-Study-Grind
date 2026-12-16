import {
  ConfidenceRating,
  DashboardMetrics,
  HistoryFilters,
  SessionFormInput,
  SessionValidationErrors,
  StudySession,
  SubjectChartDatum,
  SubjectInactivityAlert,
  WeakestSubjectInfo,
  WeeklyGoalAlert,
} from '../types';

export const PRESET_SUBJECTS = [
  'Maths',
  'Science',
  'English',
  'History',
  'Computer Science',
] as const;

export const CONFIDENCE_LABELS: Record<ConfidenceRating, string> = {
  1: '1 - Struggling',
  2: '2 - Needs review',
  3: '3 - Okay',
  4: '4 - Good',
  5: '5 - Confident',
};

export const CONFIDENCE_SHORT_LABELS: Record<ConfidenceRating, string> = {
  1: 'Struggling',
  2: 'Needs review',
  3: 'Okay',
  4: 'Good',
  5: 'Confident',
};

const MS_PER_DAY = 86_400_000;

export function getLocalTodayDateString(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDateStrict(dateStr: string): { year: number; month: number; day: number } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const candidate = new Date(year, month - 1, day);
  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

export function addDaysToLocalDate(dateStr: string, offsetDays: number): string {
  const parsed = parseLocalDateStrict(dateStr);
  if (!parsed) {
    return dateStr;
  }
  const d = new Date(parsed.year, parsed.month - 1, parsed.day + offsetDays);
  return getLocalTodayDateString(d);
}

export function diffCalendarDays(fromDateStr: string, toDateStr: string): number {
  const from = parseLocalDateStrict(fromDateStr);
  const to = parseLocalDateStrict(toDateStr);
  if (!from || !to) {
    return 0;
  }
  const fromUtc = Date.UTC(from.year, from.month - 1, from.day);
  const toUtc = Date.UTC(to.year, to.month - 1, to.day);
  return Math.round((toUtc - fromUtc) / MS_PER_DAY);
}

export function isWithinLast7Days(dateStr: string, todayStr: string): boolean {
  if (!parseLocalDateStrict(dateStr)) {
    return false;
  }
  const diff = diffCalendarDays(dateStr, todayStr);
  return diff >= 0 && diff <= 6;
}

export function formatDisplayDate(dateStr: string, todayStr: string): string {
  if (!parseLocalDateStrict(dateStr)) {
    return dateStr;
  }
  const diff = diffCalendarDays(dateStr, todayStr);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';

  const parsed = parseLocalDateStrict(dateStr)!;
  const dateObj = new Date(parsed.year, parsed.month - 1, parsed.day);
  return dateObj.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatHoursValue(hours: number): string {
  const rounded = Math.round(hours * 10) / 10;
  if (Math.abs(rounded - Math.round(rounded)) < 1e-9) {
    return String(Math.round(rounded));
  }
  return rounded.toFixed(1);
}

export function formatHours(hours: number): string {
  const formatted = formatHoursValue(hours);
  const numeric = Number(formatted);
  return `${formatted} ${numeric === 1 ? 'hour' : 'hours'}`;
}

export function formatDays(days: number): string {
  return `${days} ${days === 1 ? 'day' : 'days'}`;
}

export function formatMinutes(minutes: number): string {
  const rounded = Math.round(minutes);
  return `${rounded} ${rounded === 1 ? 'min' : 'mins'}`;
}

export function normalizeSubjectName(raw: string, existingSubjects: string[] = []): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';

  const lower = cleaned.toLowerCase();
  const presetMatch = PRESET_SUBJECTS.find((s) => s.toLowerCase() === lower);
  if (presetMatch) return presetMatch;

  const existingMatch = existingSubjects.find((s) => s.trim().toLowerCase() === lower);
  if (existingMatch) return existingMatch.trim();

  return cleaned;
}

export function getCanonicalSubjects(sessions: StudySession[]): string[] {
  const seen = new Map<string, string>();
  for (const session of sessions) {
    const trimmed = session.subject.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, trimmed);
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
}

export function validateSessionInput(
  input: SessionFormInput,
  todayStr: string
): SessionValidationErrors {
  const errors: SessionValidationErrors = {};

  const dateVal = input.date.trim();
  if (!dateVal) {
    errors.date = 'Please select a study date.';
  } else if (!parseLocalDateStrict(dateVal)) {
    errors.date = 'Enter a valid calendar date (YYYY-MM-DD).';
  } else if (diffCalendarDays(dateVal, todayStr) < 0) {
    errors.date = 'Future dates are not allowed. Choose today or an earlier date.';
  }

  const subjectVal = input.subject.trim();
  if (!subjectVal) {
    errors.subject = 'Please enter or select a subject.';
  } else if (subjectVal.length > 60) {
    errors.subject = 'Subject name must be 60 characters or fewer.';
  }

  if (input.topic.trim().length > 100) {
    errors.topic = 'Topic must be 100 characters or fewer.';
  }

  const minutesRaw = input.minutes.trim();
  if (!minutesRaw) {
    errors.minutes = 'Please enter minutes studied.';
  } else {
    const parsedMinutes = Number(minutesRaw);
    if (!Number.isFinite(parsedMinutes) || Number.isNaN(parsedMinutes)) {
      errors.minutes = 'Minutes must be a valid number.';
    } else if (parsedMinutes <= 0) {
      errors.minutes = 'Minutes studied must be greater than 0.';
    } else if (parsedMinutes > 1440) {
      errors.minutes = 'Minutes studied cannot exceed 1440 (24 hours) per session.';
    }
  }

  if (
    input.confidence === '' ||
    ![1, 2, 3, 4, 5].includes(Number(input.confidence))
  ) {
    errors.confidence = 'Please select a confidence rating from 1 to 5.';
  }

  return errors;
}

export function validateWeeklyGoalHours(raw: string): { valid: boolean; value?: number; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Enter a weekly hours target.' };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || Number.isNaN(num)) {
    return { valid: false, error: 'Goal must be a valid number.' };
  }
  if (num <= 0) {
    return { valid: false, error: 'Goal must be greater than 0 hours.' };
  }
  if (num > 168) {
    return { valid: false, error: 'Weekly goal cannot exceed 168 hours.' };
  }
  return { valid: true, value: Math.round(num * 10) / 10 };
}

export function sortSessionsNewestFirst(sessions: StudySession[]): StudySession[] {
  return [...sessions].sort((a, b) => {
    if (a.date !== b.date) {
      return b.date.localeCompare(a.date);
    }
    return b.createdAt - a.createdAt;
  });
}

export function filterSessions(
  sessions: StudySession[],
  filters: HistoryFilters
): StudySession[] {
  const searchLower = filters.search.trim().toLowerCase();
  const subjectLower = filters.subject !== 'ALL' ? filters.subject.toLowerCase() : '';

  return sortSessionsNewestFirst(sessions).filter((session) => {
    if (subjectLower && session.subject.trim().toLowerCase() !== subjectLower) {
      return false;
    }
    if (filters.dateFrom && session.date < filters.dateFrom) {
      return false;
    }
    if (filters.dateTo && session.date > filters.dateTo) {
      return false;
    }
    if (searchLower) {
      const subjectMatch = session.subject.toLowerCase().includes(searchLower);
      const topicMatch = (session.topic ?? '').toLowerCase().includes(searchLower);
      if (!subjectMatch && !topicMatch) {
        return false;
      }
    }
    return true;
  });
}

function computeWeakestSubject(
  last7DaysSessions: StudySession[],
  allSessions: StudySession[]
): WeakestSubjectInfo | null {
  const scope: '7d' | 'all' = last7DaysSessions.length > 0 ? '7d' : 'all';
  const pool = scope === '7d' ? last7DaysSessions : allSessions;

  if (pool.length === 0) {
    return null;
  }

  const grouped = new Map<
    string,
    { subject: string; totalConfidence: number; totalMinutes: number; sessionCount: number }
  >();

  for (const s of pool) {
    const trimmed = s.subject.trim();
    const key = trimmed.toLowerCase();
    const existing = grouped.get(key);
    if (existing) {
      existing.totalConfidence += s.confidence;
      existing.totalMinutes += s.minutes;
      existing.sessionCount += 1;
    } else {
      grouped.set(key, {
        subject: trimmed,
        totalConfidence: s.confidence,
        totalMinutes: s.minutes,
        sessionCount: 1,
      });
    }
  }

  const candidates = Array.from(grouped.values()).map((entry) => ({
    subject: entry.subject,
    avgConfidence: Math.round((entry.totalConfidence / entry.sessionCount) * 10) / 10,
    rawAvgConfidence: entry.totalConfidence / entry.sessionCount,
    totalMinutes: entry.totalMinutes,
    sessionCount: entry.sessionCount,
    scope,
  }));

  candidates.sort((a, b) => {
    if (Math.abs(a.rawAvgConfidence - b.rawAvgConfidence) > 1e-9) {
      return a.rawAvgConfidence - b.rawAvgConfidence;
    }
    if (a.totalMinutes !== b.totalMinutes) {
      return a.totalMinutes - b.totalMinutes;
    }
    return a.subject.localeCompare(b.subject);
  });

  const best = candidates[0];
  return {
    subject: best.subject,
    avgConfidence: best.avgConfidence,
    totalMinutes: best.totalMinutes,
    sessionCount: best.sessionCount,
    scope,
  };
}

function computeInactivityAlerts(
  allSessions: StudySession[],
  todayStr: string
): SubjectInactivityAlert[] {
  const latestBySubject = new Map<string, { subject: string; lastDate: string }>();

  for (const session of allSessions) {
    if (!parseLocalDateStrict(session.date)) continue;
    // Only consider sessions up to today
    if (diffCalendarDays(session.date, todayStr) < 0) continue;

    const trimmed = session.subject.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    const current = latestBySubject.get(key);
    if (!current || session.date > current.lastDate) {
      latestBySubject.set(key, { subject: trimmed, lastDate: session.date });
    }
  }

  const alerts: SubjectInactivityAlert[] = [];
  for (const entry of latestBySubject.values()) {
    const daysSince = diffCalendarDays(entry.lastDate, todayStr);
    if (daysSince >= 3) {
      alerts.push({
        subject: entry.subject,
        daysSince,
        lastDate: entry.lastDate,
        message: `You haven’t studied ${entry.subject} for ${formatDays(daysSince)}. Time to revise it!`,
      });
    }
  }

  alerts.sort((a, b) => {
    const aIsScience = a.subject.toLowerCase() === 'science';
    const bIsScience = b.subject.toLowerCase() === 'science';
    if (aIsScience && !bIsScience) return -1;
    if (!aIsScience && bIsScience) return 1;
    if (b.daysSince !== a.daysSince) return b.daysSince - a.daysSince;
    return a.subject.localeCompare(b.subject);
  });

  return alerts;
}

function computeGoalAlert(
  last7DaysMinutes: number,
  goalHours: number
): WeeklyGoalAlert {
  const targetMinutes = Math.round(goalHours * 60);
  const remainingMinutes = targetMinutes - last7DaysMinutes;

  if (remainingMinutes > 0) {
    const remainingText =
      remainingMinutes < 6
        ? formatMinutes(remainingMinutes)
        : formatHours(remainingMinutes / 60);
    return {
      status: 'short',
      remainingMinutes,
      message: `You’re ${remainingText} short of this week’s target.`,
    };
  }

  if (remainingMinutes === 0) {
    return {
      status: 'met',
      remainingMinutes: 0,
      message: `You’ve hit this week’s ${formatHours(goalHours)} target!`,
    };
  }

  const surplusMinutes = Math.abs(remainingMinutes);
  const surplusText =
    surplusMinutes < 6
      ? formatMinutes(surplusMinutes)
      : formatHours(surplusMinutes / 60);

  return {
    status: 'exceeded',
    remainingMinutes,
    message: `Weekly target reached! You’re ${surplusText} ahead of this week’s ${formatHours(goalHours)} goal.`,
  };
}

export function computeDashboardMetrics(
  sessions: StudySession[],
  goalHours: number,
  todayStr: string
): DashboardMetrics {
  const last7DaysSessions = sessions.filter((s) => isWithinLast7Days(s.date, todayStr));
  const last7DaysMinutes = last7DaysSessions.reduce((sum, s) => sum + s.minutes, 0);
  const last7DaysHours = last7DaysMinutes / 60;

  const rawProgressPercent =
    goalHours > 0 ? Math.round((last7DaysHours / goalHours) * 100) : 0;
  const cappedProgressPercent = Math.min(100, Math.max(0, rawProgressPercent));

  const subjectMap = new Map<
    string,
    { subject: string; minutes: number; sessions: number; totalConfidence: number }
  >();

  for (const s of last7DaysSessions) {
    const trimmed = s.subject.trim();
    const key = trimmed.toLowerCase();
    const existing = subjectMap.get(key);
    if (existing) {
      existing.minutes += s.minutes;
      existing.sessions += 1;
      existing.totalConfidence += s.confidence;
    } else {
      subjectMap.set(key, {
        subject: trimmed,
        minutes: s.minutes,
        sessions: 1,
        totalConfidence: s.confidence,
      });
    }
  }

  const subjectBreakdown: SubjectChartDatum[] = Array.from(subjectMap.values())
    .map((entry) => ({
      subject: entry.subject,
      minutes: Math.round(entry.minutes),
      hours: Math.round((entry.minutes / 60) * 10) / 10,
      sessions: entry.sessions,
      avgConfidence: Math.round((entry.totalConfidence / entry.sessions) * 10) / 10,
    }))
    .sort((a, b) => {
      if (b.minutes !== a.minutes) return b.minutes - a.minutes;
      return a.subject.localeCompare(b.subject);
    });

  return {
    last7DaysSessions,
    last7DaysMinutes,
    last7DaysHours,
    rawProgressPercent,
    cappedProgressPercent,
    activeSubjectsCount: subjectBreakdown.length,
    sessionCountLast7Days: last7DaysSessions.length,
    subjectBreakdown,
    weakestSubject: computeWeakestSubject(last7DaysSessions, sessions),
    inactivityAlerts: computeInactivityAlerts(sessions, todayStr),
    goalAlert: computeGoalAlert(last7DaysMinutes, goalHours),
  };
}
