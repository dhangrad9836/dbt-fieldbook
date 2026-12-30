import { useEffect, useState } from 'react';
import { Menu, Search } from 'lucide-react';
import { totalLessons } from '../data';
import { BrandMark } from './BrandMark';

function ReadingProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(scrollable > 0 ? Math.min(100, Math.max(0, (window.scrollY / scrollable) * 100)) : 0);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div className="reading-progress" aria-hidden="true">
      <span style={{ width: `${progress}%` }} />
    </div>
  );
}

function ProgressRing({ value }: { value: number }) {
  const radius = 10;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(1, Math.max(0, value));
  return (
    <svg className="progress-ring" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <circle cx="14" cy="14" r={radius} className="ring-track" fill="none" strokeWidth="3" />
      <circle
        cx="14"
        cy="14"
        r={radius}
        className="ring-value"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - clamped)}
        transform="rotate(-90 14 14)"
      />
    </svg>
  );
}

interface TopBarProps {
  onMenu: () => void;
  onSearch: () => void;
  completedCount: number;
}

export function TopBar({ onMenu, onSearch, completedCount }: TopBarProps) {
  const [isMac, setIsMac] = useState(true);

  useEffect(() => {
    setIsMac(/Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent));
  }, []);

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="topbar-left">
          <button type="button" className="icon-button menu-button" aria-label="Open contents" onClick={onMenu}>
            <Menu size={21} />
          </button>
          <a className="brand" href="#/" aria-label="dbt, end to end — home">
            <BrandMark size={34} />
            <span className="brand-text">
              <span className="brand-title">dbt, end to end</span>
              <span className="brand-subtitle">field book</span>
            </span>
          </a>
        </div>

        <button
          type="button"
          className="search-trigger"
          onClick={onSearch}
          aria-label="Search the book"
          aria-keyshortcuts={isMac ? 'Meta+K' : 'Control+K'}
        >
          <Search size={17} />
          <span className="search-trigger-text">Search lessons, commands, exercises…</span>
          <kbd className="search-trigger-key">{isMac ? '⌘ K' : 'Ctrl K'}</kbd>
        </button>

        <div className="topbar-right">
          <div
            className="progress-chip"
            title={`${completedCount} of ${totalLessons} lessons complete`}
            aria-label={`${completedCount} of ${totalLessons} lessons complete`}
          >
            <ProgressRing value={totalLessons > 0 ? completedCount / totalLessons : 0} />
            <span className="progress-chip-text">
              <strong>{completedCount}</strong>
              <span> / {totalLessons}</span>
            </span>
          </div>
        </div>
      </div>
      <ReadingProgressBar />
    </header>
  );
}
