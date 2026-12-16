import { StudyGoal, StudySession } from '../types';
import { addDaysToLocalDate, getLocalTodayDateString } from '../utils/analytics';

export function buildSeedSessions(todayStr: string = getLocalTodayDateString()): StudySession[] {
  const now = Date.now();
  return [
    {
      id: 'seed-maths-today',
      date: todayStr,
      subject: 'Maths',
      topic: 'Algebra',
      minutes: 45,
      confidence: 3,
      createdAt: now - 1000 * 60 * 30,
    },
    {
      id: 'seed-cs-1d',
      date: addDaysToLocalDate(todayStr, -1),
      subject: 'Computer Science',
      topic: 'Arrays & Recursion',
      minutes: 45,
      confidence: 4,
      createdAt: now - 1000 * 60 * 60 * 24,
    },
    {
      id: 'seed-history-1d',
      date: addDaysToLocalDate(todayStr, -1),
      subject: 'History',
      topic: 'Industrial Revolution',
      minutes: 30,
      confidence: 3,
      createdAt: now - 1000 * 60 * 60 * 26,
    },
    {
      id: 'seed-english-2d',
      date: addDaysToLocalDate(todayStr, -2),
      subject: 'English',
      topic: 'Essay Structure',
      minutes: 30,
      confidence: 5,
      createdAt: now - 1000 * 60 * 60 * 48,
    },
    {
      id: 'seed-science-3d',
      date: addDaysToLocalDate(todayStr, -3),
      subject: 'Science',
      topic: 'Chemical Reactions',
      minutes: 30,
      confidence: 2,
      createdAt: now - 1000 * 60 * 60 * 72,
    },
    {
      id: 'seed-maths-9d',
      date: addDaysToLocalDate(todayStr, -9),
      subject: 'Maths',
      topic: 'Linear Equations',
      minutes: 40,
      confidence: 4,
      createdAt: now - 1000 * 60 * 60 * 216,
    },
  ];
}

export const DEFAULT_STUDY_GOAL: StudyGoal = {
  weeklyHours: 10,
};
