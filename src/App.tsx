import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { chapterMap, lessonKey, lessonMap } from './data';
import { useHashRoute } from './hooks/useHashRoute';
import { useProgress } from './hooks/useProgress';
import { ChapterPage } from './components/ChapterPage';
import { HomePage } from './components/HomePage';
import { LessonPage } from './components/LessonPage';
import { SearchDialog } from './components/SearchDialog';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';

function NotFound() {
  return (
    <main className="page not-found" id="main-content">
      <p className="eyebrow-small">404 · Page not found</p>
      <h1>This page is off the DAG.</h1>
      <p>The chapter or lesson you asked for does not exist in this edition of the book.</p>
      <a className="btn btn-primary" href="#/">
        Back to the book
      </a>
    </main>
  );
}

export default function App() {
  const route = useHashRoute();
  const { completed, toggleLesson, resetProgress, lastLesson, setLastLesson } = useProgress();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const openSearch = useCallback(() => setSearchOpen(true), []);

  // On navigation: close the mobile drawer, jump to the top, and remember the lesson.
  useEffect(() => {
    setSidebarOpen(false);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    if (route.name === 'lesson') {
      const key = lessonKey(route.chapterSlug, route.lessonSlug);
      if (lessonMap.has(key)) setLastLesson(key);
    }
  }, [route, setLastLesson]);

  // Global shortcuts: Cmd/Ctrl+K or "/" opens search.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if ((event.metaKey || event.ctrlKey) && key === 'k') {
        event.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const target = event.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) return;
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Escape closes the contents drawer on small screens.
  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  let page: ReactNode;
  if (route.name === 'chapter') {
    const entry = chapterMap.get(route.chapterSlug);
    page = entry ? <ChapterPage entry={entry} completed={completed} /> : <NotFound />;
  } else if (route.name === 'lesson') {
    const entry = lessonMap.get(lessonKey(route.chapterSlug, route.lessonSlug));
    page = entry ? <LessonPage entry={entry} completed={completed} onToggle={toggleLesson} /> : <NotFound />;
  } else {
    page = <HomePage completed={completed} lastLesson={lastLesson} />;
  }

  return (
    <div className="app">
      <TopBar onMenu={() => setSidebarOpen(true)} onSearch={openSearch} completedCount={completed.size} />

      <Sidebar
        open={sidebarOpen}
        onClose={closeSidebar}
        route={route}
        completed={completed}
        onReset={resetProgress}
      />

      {sidebarOpen && <div className="sidebar-backdrop" role="presentation" onClick={closeSidebar} />}

      <div className="app-content">{page}</div>

      <SearchDialog open={searchOpen} onClose={closeSearch} />
    </div>
  );
}
