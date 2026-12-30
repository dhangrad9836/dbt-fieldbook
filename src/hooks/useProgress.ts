import { useCallback, useEffect, useState } from 'react';

const PROGRESS_KEY = 'dbt-fieldbook-progress-v1';
const LAST_LESSON_KEY = 'dbt-fieldbook-last-lesson-v1';

function readProgress(): Set<string> {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(PROGRESS_KEY) ?? '[]');
    return Array.isArray(parsed) ? new Set(parsed.filter((item): item is string => typeof item === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function readLastLesson(): string | null {
  try {
    return window.localStorage.getItem(LAST_LESSON_KEY);
  } catch {
    return null;
  }
}

export function useProgress() {
  const [completed, setCompleted] = useState<Set<string>>(readProgress);
  const [lastLesson, setLastLessonState] = useState<string | null>(readLastLesson);

  useEffect(() => {
    try {
      window.localStorage.setItem(PROGRESS_KEY, JSON.stringify([...completed]));
    } catch {
      // The book still works when storage is blocked.
    }
  }, [completed]);

  const toggleLesson = useCallback((key: string) => {
    setCompleted((current) => {
      const next = new Set(current);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }, []);

  const resetProgress = useCallback(() => {
    setCompleted(new Set());
  }, []);

  const setLastLesson = useCallback((key: string | null) => {
    setLastLessonState(key);
    try {
      if (key) {
        window.localStorage.setItem(LAST_LESSON_KEY, key);
      } else {
        window.localStorage.removeItem(LAST_LESSON_KEY);
      }
    } catch {
      // Ignore storage failures.
    }
  }, []);

  return { completed, toggleLesson, resetProgress, lastLesson, setLastLesson };
}
