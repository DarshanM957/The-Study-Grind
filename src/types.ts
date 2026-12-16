export type ConfidenceRating = 1 | 2 | 3 | 4 | 5;

export interface StudySession {
  id: string;
  date: string; // Local YYYY-MM-DD
  subject: string;
  topic?: string;
  minutes: number;
  confidence: ConfidenceRating;
  createdAt: number;
}

export interface StudyGoal {
  weeklyHours: number;
}

export interface SessionFormInput {
  date: string;
  subject: string;
  topic: string;
  minutes: string;
  confidence: ConfidenceRating | '';
}

export interface SessionValidationErrors {
  date?: string;
  subject?: string;
  topic?: string;
  minutes?: string;
  confidence?: string;
}

export interface SubjectChartDatum {
  subject: string;
  minutes: number;
  hours: number;
  sessions: number;
  avgConfidence: number;
}

export interface WeakestSubjectInfo {
  subject: string;
  avgConfidence: number;
  totalMinutes: number;
  sessionCount: number;
  scope: '7d' | 'all';
}

export interface SubjectInactivityAlert {
  subject: string;
  daysSince: number;
  lastDate: string;
  message: string;
}

export interface WeeklyGoalAlert {
  status: 'short' | 'met' | 'exceeded';
  message: string;
  remainingMinutes: number;
}

export interface DashboardMetrics {
  last7DaysSessions: StudySession[];
  last7DaysMinutes: number;
  last7DaysHours: number;
  rawProgressPercent: number;
  cappedProgressPercent: number;
  activeSubjectsCount: number;
  sessionCountLast7Days: number;
  subjectBreakdown: SubjectChartDatum[];
  weakestSubject: WeakestSubjectInfo | null;
  inactivityAlerts: SubjectInactivityAlert[];
  goalAlert: WeeklyGoalAlert;
}

export interface HistoryFilters {
  subject: string; // 'ALL' or canonical subject
  dateFrom: string;
  dateTo: string;
  search: string;
}
