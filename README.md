# The Study Grind — Smart Study Planner

The Study Grind is a browser-based personal study tracker built for the **IAIB 2026** competition. It helps students log study sessions, spot neglected or low-confidence subjects, and track progress toward a weekly study-hours goal with zero login or backend setup.

## Features

- **Add Study Sessions (F1)**: Log date, subject (presets or custom), optional topic, minutes studied, and confidence rating (`1–5`), with strict client-side validation rejecting blanks, future dates, impossible calendar dates, and non-positive durations.
- **Saved History (F2)**: View all recorded sessions sorted newest first, persisted in `localStorage` across browser refreshes and reopens. Includes **Reset sample data** and **Clear all data** controls.
- **Edit & Delete (F3)**: Edit any record in place with full validation or delete sessions with one-click Undo. All dashboard totals, charts, progress bars, and alerts update immediately.
- **Filter & Search (F4)**: Filter saved history by subject, custom date range (`From` / `To` or quick `Last 7 days` / `All time` chips), and live keyword search across subjects and topics.
- **Weekly Goal & Dashboard (F5)**: Inline editable weekly study hours target, four scannable summary cards (7-day total hours, goal progress bar, weakest subject by lowest average confidence, and weekly session/subject counts), plus a responsive bar chart of study time per subject over the last 7 days.
- **Smart Revision & Goal Alerts (F6)**: Live alerts detecting inactive subjects (`>= 3` days since last studied, e.g., Science) and calculating remaining hours short of (or ahead of) the weekly goal.
- **Optional Focus Timer**: Collapsible Pomodoro / custom timer that pre-fills completed minutes into the study log form.

## Tools & Libraries Used

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4**
- **Recharts** (responsive bar chart)
- **Lucide React** (icons)
- Browser `localStorage` API (`studysprint_sessions_v1`, `studysprint_goal_v1`)
