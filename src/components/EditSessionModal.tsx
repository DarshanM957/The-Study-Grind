import { useEffect } from 'react';
import { X } from 'lucide-react';
import { ConfidenceRating, StudySession } from '../types';
import { SessionForm } from './SessionForm';

interface EditSessionModalProps {
  session: StudySession | null;
  todayStr: string;
  existingSubjects: string[];
  onSave: (
    id: string,
    updated: {
      date: string;
      subject: string;
      topic?: string;
      minutes: number;
      confidence: ConfidenceRating;
    }
  ) => void;
  onClose: () => void;
}

export function EditSessionModal({
  session,
  todayStr,
  existingSubjects,
  onSave,
  onClose,
}: EditSessionModalProps) {
  useEffect(() => {
    if (!session) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session, onClose]);

  if (!session) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#181D1A]/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-session-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-lg bg-white border border-[#E2E6E2] rounded-xl shadow-lg overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="px-4 py-3.5 sm:px-5 border-b border-[#EEF1EE] flex items-center justify-between gap-4">
          <h2 id="edit-session-title" className="text-base font-semibold text-[#181D1A]">
            Edit Study Session
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit dialog"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#525B56] hover:text-[#181D1A] hover:bg-[#F5F6F4] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 sm:p-5">
          <SessionForm
            mode="edit"
            todayStr={todayStr}
            existingSubjects={existingSubjects}
            initialValues={{
              date: session.date,
              subject: session.subject,
              topic: session.topic ?? '',
              minutes: String(session.minutes),
              confidence: session.confidence,
            }}
            onSubmit={(cleaned) => onSave(session.id, cleaned)}
            onCancel={onClose}
          />
        </div>
      </div>
    </div>
  );
}
