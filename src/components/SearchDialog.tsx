import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowUpRight, FileText, Search } from 'lucide-react';
import { searchIndex, searchLessons, type SearchEntry } from '../data';
import { navigate } from '../hooks/useHashRoute';

const SUGGESTED_KEYS = [
  'welcome/read-this-first',
  'what-is-dbt/what-is-dbt',
  'models/first-models',
  'dependencies-and-jinja/refs-jinja-and-selectors',
  'tests-part-1/tests-part-1',
  'snapshots/remember-how-terms-change',
];

interface SearchDialogProps {
  open: boolean;
  onClose: () => void;
}

export function SearchDialog({ open, onClose }: SearchDialogProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const suggestions = useMemo(
    () =>
      SUGGESTED_KEYS.map((key) => searchIndex.find((entry) => entry.key === key)).filter(
        (entry): entry is SearchEntry => Boolean(entry),
      ),
    [],
  );

  const trimmed = query.trim();
  const results = useMemo(
    () => (trimmed ? searchLessons(trimmed, 10) : suggestions),
    [trimmed, suggestions],
  );

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 30);
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const openEntry = (entry: SearchEntry) => {
    navigate(`#/lesson/${entry.key}`);
    onClose();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, Math.max(results.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      const entry = results[activeIndex];
      if (entry) {
        event.preventDefault();
        openEntry(entry);
      }
    }
  };

  return (
    <div
      className="search-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="search-dialog" role="dialog" aria-modal="true" aria-label="Search the book">
        <div className="search-input-row">
          <Search size={20} className="search-input-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            placeholder="Search lessons, commands, exercises…"
            aria-label="Search the book"
            aria-activedescendant={results[activeIndex] ? `search-option-${activeIndex}` : undefined}
            autoComplete="off"
            spellCheck={false}
          />
          <button type="button" className="search-esc" onClick={onClose}>
            Esc
          </button>
        </div>

        <div className="search-results-head">
          <span>{trimmed ? `Results for “${trimmed}”` : 'Popular starting points'}</span>
          {trimmed && results.length > 0 && (
            <span className="search-results-count">
              {results.length} {results.length === 1 ? 'lesson' : 'lessons'}
            </span>
          )}
        </div>

        <div className="search-results" role="listbox" aria-label="Search results">
          {results.length > 0 ? (
            results.map((entry, index) => (
              <a
                key={entry.key}
                id={`search-option-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                href={`#/lesson/${entry.key}`}
                className={`search-result ${index === activeIndex ? 'is-active' : ''}`}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={onClose}
              >
                <span className="search-result-marker">
                  <FileText size={16} />
                </span>
                <span className="search-result-copy">
                  <span className="search-result-meta">
                    {entry.chapterCode} · {entry.chapterTitle}
                  </span>
                  <span className="search-result-title">{entry.lessonTitle}</span>
                  <span className="search-result-summary">{entry.summary}</span>
                </span>
                <ArrowUpRight size={16} className="search-result-arrow" aria-hidden="true" />
              </a>
            ))
          ) : (
            <div className="search-empty">
              <Search size={24} />
              <p>
                No lessons match <strong>“{trimmed}”</strong>.
              </p>
              <span>Try a broader word like models, tests, snapshots, or salary.</span>
            </div>
          )}
        </div>

        <div className="search-footer">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> to navigate
          </span>
          <span>
            <kbd>↵</kbd> to open
          </span>
          <span>
            <kbd>esc</kbd> to close
          </span>
        </div>
      </div>
    </div>
  );
}
