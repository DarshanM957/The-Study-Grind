import React, { useEffect, useId, useRef, useState } from 'react';
import {
  ConfidenceRating,
  SessionFormInput,
  SessionValidationErrors,
} from '../types';
import {
  CONFIDENCE_LABELS,
  CONFIDENCE_SHORT_LABELS,
  PRESET_SUBJECTS,
  normalizeSubjectName,
  validateSessionInput,
} from '../utils/analytics';

interface SessionFormProps {
  mode: 'create' | 'edit';
  todayStr: string;
  existingSubjects: string[];
  initialValues?: SessionFormInput;
  prefillSignal?: {
    nonce: number;
    subject?: string;
    minutes?: string;
  };
  onSubmit: (cleaned: {
    date: string;
    subject: string;
    topic?: string;
    minutes: number;
    confidence: ConfidenceRating;
  }) => void;
  onCancel?: () => void;
}

const CONFIDENCE_OPTIONS: ConfidenceRating[] = [1, 2, 3, 4, 5];
const QUICK_MINUTES = [25, 45, 60];

export function SessionForm({
  mode,
  todayStr,
  existingSubjects,
  initialValues,
  prefillSignal,
  onSubmit,
  onCancel,
}: SessionFormProps) {
  const formId = useId();
  const subjectInputRef = useRef<HTMLInputElement>(null);

  const [values, setValues] = useState<SessionFormInput>(
    initialValues ?? {
      date: todayStr,
      subject: '',
      topic: '',
      minutes: '',
      confidence: 3,
    }
  );
  const [errors, setErrors] = useState<SessionValidationErrors>({});
  const [submittedOnce, setSubmittedOnce] = useState(false);

  useEffect(() => {
    if (initialValues) {
      setValues(initialValues);
      setErrors({});
      setSubmittedOnce(false);
    }
  }, [initialValues]);

  useEffect(() => {
    if (!prefillSignal || prefillSignal.nonce === 0) return;
    setValues((prev) => ({
      ...prev,
      date: prev.date || todayStr,
      subject: prefillSignal.subject !== undefined ? prefillSignal.subject : prev.subject,
      minutes: prefillSignal.minutes !== undefined ? prefillSignal.minutes : prev.minutes,
    }));
    setErrors((prev) => ({
      ...prev,
      ...(prefillSignal.subject !== undefined ? { subject: undefined } : {}),
      ...(prefillSignal.minutes !== undefined ? { minutes: undefined } : {}),
    }));
    requestAnimationFrame(() => {
      subjectInputRef.current?.focus();
    });
  }, [prefillSignal, todayStr]);

  const subjectSuggestions = Array.from(
    new Set([...PRESET_SUBJECTS, ...existingSubjects])
  ).sort((a, b) => a.localeCompare(b));

  function updateField<K extends keyof SessionFormInput>(
    field: K,
    nextValue: SessionFormInput[K]
  ) {
    const next = { ...values, [field]: nextValue };
    setValues(next);
    if (submittedOnce) {
      setErrors(validateSessionInput(next, todayStr));
    } else if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmittedOnce(true);

    const validationErrors = validateSessionInput(values, todayStr);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const normalizedSubject = normalizeSubjectName(values.subject, existingSubjects);
    const trimmedTopic = values.topic.trim();
    const numericMinutes = Math.round(Number(values.minutes.trim()) * 10) / 10;

    onSubmit({
      date: values.date.trim(),
      subject: normalizedSubject,
      topic: trimmedTopic.length > 0 ? trimmedTopic : undefined,
      minutes: numericMinutes,
      confidence: Number(values.confidence) as ConfidenceRating,
    });

    if (mode === 'create') {
      setValues({
        date: todayStr,
        subject: '',
        topic: '',
        minutes: '',
        confidence: 3,
      });
      setErrors({});
      setSubmittedOnce(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Date */}
        <div>
          <label
            htmlFor={`${formId}-date`}
            className="block text-sm font-medium text-[#181D1A] mb-1.5"
          >
            Date <span className="text-rose-700">*</span>
          </label>
          <input
            id={`${formId}-date`}
            type="date"
            max={todayStr}
            value={values.date}
            onChange={(e) => updateField('date', e.target.value)}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? `${formId}-date-error` : undefined}
            className={`w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border bg-white text-[#181D1A] font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-700/20 ${
              errors.date
                ? 'border-rose-600 focus:border-rose-600'
                : 'border-[#D5DBD5] focus:border-teal-700'
            }`}
          />
          {errors.date && (
            <p
              id={`${formId}-date-error`}
              role="alert"
              className="mt-1.5 text-xs font-medium text-rose-700"
            >
              {errors.date}
            </p>
          )}
        </div>

        {/* Minutes studied */}
        <div>
          <label
            htmlFor={`${formId}-minutes`}
            className="block text-sm font-medium text-[#181D1A] mb-1.5"
          >
            Minutes studied <span className="text-rose-700">*</span>
          </label>
          <input
            id={`${formId}-minutes`}
            type="number"
            inputMode="numeric"
            min="1"
            max="1440"
            step="1"
            placeholder="e.g. 45"
            value={values.minutes}
            onChange={(e) => updateField('minutes', e.target.value)}
            aria-invalid={Boolean(errors.minutes)}
            aria-describedby={errors.minutes ? `${formId}-minutes-error` : undefined}
            className={`w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border bg-white text-[#181D1A] font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-700/20 ${
              errors.minutes
                ? 'border-rose-600 focus:border-rose-600'
                : 'border-[#D5DBD5] focus:border-teal-700'
            }`}
          />
          <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
            <span className="text-xs text-[#525B56]">Quick fill:</span>
            {QUICK_MINUTES.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => updateField('minutes', String(mins))}
                className="px-2 py-0.5 text-xs font-medium text-[#181D1A] bg-[#EEF1EE] hover:bg-[#E2E6E2] rounded transition-colors cursor-pointer"
              >
                {mins}m
              </button>
            ))}
          </div>
          {errors.minutes && (
            <p
              id={`${formId}-minutes-error`}
              role="alert"
              className="mt-1.5 text-xs font-medium text-rose-700"
            >
              {errors.minutes}
            </p>
          )}
        </div>
      </div>

      {/* Subject */}
      <div>
        <label
          htmlFor={`${formId}-subject`}
          className="block text-sm font-medium text-[#181D1A] mb-1.5"
        >
          Subject <span className="text-rose-700">*</span>
        </label>
        <input
          ref={subjectInputRef}
          id={`${formId}-subject`}
          type="text"
          list={`${formId}-subjects-list`}
          placeholder="Select or type a subject (e.g. Maths)"
          value={values.subject}
          onChange={(e) => updateField('subject', e.target.value)}
          aria-invalid={Boolean(errors.subject)}
          aria-describedby={errors.subject ? `${formId}-subject-error` : undefined}
          className={`w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border bg-white text-[#181D1A] focus:outline-none focus:ring-2 focus:ring-teal-700/20 ${
            errors.subject
              ? 'border-rose-600 focus:border-rose-600'
              : 'border-[#D5DBD5] focus:border-teal-700'
          }`}
        />
        <datalist id={`${formId}-subjects-list`}>
          {subjectSuggestions.map((subj) => (
            <option key={subj} value={subj} />
          ))}
        </datalist>

        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Preset subjects">
          {PRESET_SUBJECTS.map((subj) => {
            const isSelected = values.subject.trim().toLowerCase() === subj.toLowerCase();
            return (
              <button
                key={subj}
                type="button"
                onClick={() => updateField('subject', subj)}
                className={`min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-[#F5F6F4] text-[#181D1A] border-[#E2E6E2] hover:bg-[#EAECE9]'
                }`}
              >
                {subj}
              </button>
            );
          })}
        </div>

        {errors.subject && (
          <p
            id={`${formId}-subject-error`}
            role="alert"
            className="mt-1.5 text-xs font-medium text-rose-700"
          >
            {errors.subject}
          </p>
        )}
      </div>

      {/* Topic */}
      <div>
        <label
          htmlFor={`${formId}-topic`}
          className="block text-sm font-medium text-[#181D1A] mb-1.5"
        >
          Topic <span className="text-xs font-normal text-[#525B56]">(optional)</span>
        </label>
        <input
          id={`${formId}-topic`}
          type="text"
          placeholder="e.g. Algebra, Cell Biology, Essay Structure"
          value={values.topic}
          onChange={(e) => updateField('topic', e.target.value)}
          aria-invalid={Boolean(errors.topic)}
          aria-describedby={errors.topic ? `${formId}-topic-error` : undefined}
          className={`w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border bg-white text-[#181D1A] focus:outline-none focus:ring-2 focus:ring-teal-700/20 ${
            errors.topic
              ? 'border-rose-600 focus:border-rose-600'
              : 'border-[#D5DBD5] focus:border-teal-700'
          }`}
        />
        {errors.topic && (
          <p
            id={`${formId}-topic-error`}
            role="alert"
            className="mt-1.5 text-xs font-medium text-rose-700"
          >
            {errors.topic}
          </p>
        )}
      </div>

      {/* Confidence */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="block text-sm font-medium text-[#181D1A]">
            Confidence <span className="text-rose-700">*</span>
          </span>
          {values.confidence !== '' && (
            <span className="text-xs font-medium text-[#525B56]">
              {CONFIDENCE_LABELS[values.confidence]}
            </span>
          )}
        </div>

        <div
          className="grid grid-cols-5 gap-1.5"
          role="radiogroup"
          aria-label="Confidence rating from 1 to 5"
        >
          {CONFIDENCE_OPTIONS.map((rating) => {
            const selected = values.confidence === rating;
            return (
              <button
                key={rating}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={CONFIDENCE_LABELS[rating]}
                onClick={() => updateField('confidence', rating)}
                className={`min-h-[44px] flex flex-col items-center justify-center rounded-lg border px-1 py-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                  selected
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white text-[#181D1A] border-[#D5DBD5] hover:bg-[#F5F6F4]'
                }`}
              >
                <span className="text-sm font-semibold tabular-nums leading-none">{rating}</span>
                <span
                  className={`text-[10px] leading-tight mt-1 truncate max-w-full hidden sm:block ${
                    selected ? 'text-teal-100' : 'text-[#525B56]'
                  }`}
                >
                  {CONFIDENCE_SHORT_LABELS[rating]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-1 flex justify-between text-[11px] text-[#525B56] sm:hidden">
          <span>1 - Struggling</span>
          <span>5 - Confident</span>
        </div>

        {errors.confidence && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-rose-700">
            {errors.confidence}
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-4 py-2 text-sm font-medium text-[#181D1A] bg-white border border-[#D5DBD5] rounded-lg hover:bg-[#F5F6F4] transition-colors cursor-pointer whitespace-nowrap"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
        >
          {mode === 'create' ? 'Save Study Session' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
}
