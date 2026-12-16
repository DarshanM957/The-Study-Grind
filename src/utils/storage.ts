import { DEFAULT_STUDY_GOAL, buildSeedSessions } from '../data/seed';
import { ConfidenceRating, StudyGoal, StudySession } from '../types';
import { parseLocalDateStrict } from './analytics';

export const SESSIONS_STORAGE_KEY = 'studysprint_sessions_v1';
export const GOAL_STORAGE_KEY = 'studysprint_goal_v1';

function isValidSession(item: unknown): item is StudySession {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.date === 'string' &&
    parseLocalDateStrict(candidate.date) !== null &&
    typeof candidate.subject === 'string' &&
    candidate.subject.trim().length > 0 &&
    (candidate.topic === undefined || typeof candidate.topic === 'string') &&
    typeof candidate.minutes === 'number' &&
    Number.isFinite(candidate.minutes) &&
    candidate.minutes > 0 &&
    candidate.minutes <= 1440 &&
    typeof candidate.confidence === 'number' &&
    [1, 2, 3, 4, 5].includes(candidate.confidence as ConfidenceRating) &&
    typeof candidate.createdAt === 'number' &&
    Number.isFinite(candidate.createdAt)
  );
}

export function loadInitialSessions(): StudySession[] {
  try {
    const raw = window.localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (raw === null) {
      const seeded = buildSeedSessions();
      saveSessions(seeded);
      return seeded;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const seeded = buildSeedSessions();
      saveSessions(seeded);
      return seeded;
    }
    return parsed.filter(isValidSession);
  } catch {
    return buildSeedSessions();
  }
}

export function saveSessions(sessions: StudySession[]): void {
  try {
    window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadInitialGoal(): StudyGoal {
  try {
    const raw = window.localStorage.getItem(GOAL_STORAGE_KEY);
    if (raw === null) {
      saveGoal(DEFAULT_STUDY_GOAL);
      return DEFAULT_STUDY_GOAL;
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      typeof (parsed as StudyGoal).weeklyHours === 'number' &&
      Number.isFinite((parsed as StudyGoal).weeklyHours) &&
      (parsed as StudyGoal).weeklyHours > 0 &&
      (parsed as StudyGoal).weeklyHours <= 168
    ) {
      return { weeklyHours: (parsed as StudyGoal).weeklyHours };
    }
    saveGoal(DEFAULT_STUDY_GOAL);
    return DEFAULT_STUDY_GOAL;
  } catch {
    return DEFAULT_STUDY_GOAL;
  }
}

export function saveGoal(goal: StudyGoal): void {
  try {
    window.localStorage.setItem(GOAL_STORAGE_KEY, JSON.stringify(goal));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
