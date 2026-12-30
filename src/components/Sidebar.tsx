import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { chapterMap, lessonKey, parts, totalLessons } from '../data';
import type { Route } from '../types';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  route: Route;
  completed: Set<string>;
  onReset: () => void;
}

export function Sidebar({ open, onClose, route, completed, onReset }: SidebarProps) {
  const activeChapterSlug = route.name === 'home' ? null : route.chapterSlug;
  const activePartId = activeChapterSlug ? (chapterMap.get(activeChapterSlug)?.part.id ?? null) : null;
  const activeLessonKey =
    route.name === 'lesson' ? lessonKey(route.chapterSlug, route.lessonSlug) : null;

  const [openParts, setOpenParts] = useState<Set<string>>(
    () => new Set([activePartId ?? parts[0].id]),
  );

  useEffect(() => {
    if (!activePartId) return;
    setOpenParts((current) => {
      if (current.size === 1 && current.has(activePartId)) return current;
      return new Set([activePartId]);
    });
  }, [activePartId]);

  const overallPercent = totalLessons > 0 ? Math.round((completed.size / totalLessons) * 100) : 0;

  const partStats = useMemo(() => {
    const stats = new Map<string, { done: number; total: number }>();
    for (const part of parts) {
      let done = 0;
      let total = 0;
      for (const chapter of part.chapters) {
        for (const lesson of chapter.lessons) {
          total += 1;
          if (completed.has(lessonKey(chapter.slug, lesson.slug))) done += 1;
        }
      }
      stats.set(part.id, { done, total });
    }
    return stats;
  }, [completed]);

  const togglePart = (partId: string) => {
    setOpenParts((current) => {
      const next = new Set(current);
      if (next.has(partId)) {
        next.delete(partId);
      } else {
        next.add(partId);
      }
      return next;
    });
  };

  const handleReset = () => {
    if (window.confirm('Reset progress for all lessons? This cannot be undone.')) {
      onReset();
    }
  };

  return (
    <aside className={`sidebar ${open ? 'is-open' : ''}`} id="book-sidebar" aria-label="Book contents">
      <div className="sidebar-head">
        <div>
          <p className="sidebar-eyebrow">Contents</p>
          <p className="sidebar-progress-label">
            <strong>{completed.size}</strong> of {totalLessons} lessons complete
          </p>
        </div>
        <button type="button" className="icon-button sidebar-close" aria-label="Close contents" onClick={onClose}>
          <X size={20} />
        </button>
      </div>

      <div className="sidebar-progress">
        <div className="progress-track">
          <span style={{ width: `${overallPercent}%` }} />
        </div>
      </div>

      <nav className="sidebar-nav" aria-label="Chapters and lessons">
        {parts.map((part) => {
          const isOpen = openParts.has(part.id);
          const stats = partStats.get(part.id) ?? { done: 0, total: 0 };
          return (
            <div className={`sidebar-part ${isOpen ? 'is-open' : ''}`} key={part.id}>
              <button
                type="button"
                className="sidebar-part-toggle"
                aria-expanded={isOpen}
                aria-controls={`part-${part.id}`}
                onClick={() => togglePart(part.id)}
              >
                <span className="sidebar-part-num">{part.number}</span>
                <span className="sidebar-part-copy">
                  <span className="sidebar-part-label">{part.label}</span>
                  <span className="sidebar-part-title">{part.title}</span>
                </span>
                <span className="sidebar-part-count">
                  {stats.done}/{stats.total}
                </span>
                <ChevronDown size={16} className="sidebar-chevron" />
              </button>

              <div className="sidebar-chapters" id={`part-${part.id}`} hidden={!isOpen}>
                {part.chapters.map((chapter) => {
                  const chapterActive = activeChapterSlug === chapter.slug;
                  return (
                    <div className={`sidebar-chapter ${chapterActive ? 'is-active' : ''}`} key={chapter.slug}>
                      <a
                        className={`sidebar-chapter-link ${route.name === 'chapter' && chapterActive ? 'is-current' : ''}`}
                        href={`#/chapter/${chapter.slug}`}
                        onClick={onClose}
                      >
                        <span className="sidebar-chapter-code">{chapter.code}</span>
                        <span className="sidebar-chapter-title">{chapter.title}</span>
                      </a>
                      {chapter.lessons.map((lesson) => {
                        const key = lessonKey(chapter.slug, lesson.slug);
                        const isDone = completed.has(key);
                        const isCurrent = activeLessonKey === key;
                        return (
                          <a
                            key={key}
                            className={`sidebar-lesson-link ${isCurrent ? 'is-current' : ''} ${isDone ? 'is-done' : ''}`}
                            href={`#/lesson/${chapter.slug}/${lesson.slug}`}
                            aria-current={isCurrent ? 'page' : undefined}
                            onClick={onClose}
                          >
                            <span className="sidebar-lesson-marker">{isDone ? <Check size={12} /> : null}</span>
                            <span className="sidebar-lesson-title">{lesson.title}</span>
                          </a>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="sidebar-foot">
        <p>Independent study companion to Luke Barousse&apos;s dbt course.</p>
        {completed.size > 0 && (
          <button type="button" className="reset-button" onClick={handleReset}>
            Reset progress
          </button>
        )}
      </div>
    </aside>
  );
}
