import { useEffect, useState } from 'react';
import type { Route } from '../types';

export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#\/?/, '');
  const parts = clean.split('/').filter(Boolean).map(decodeURIComponent);

  if (parts[0] === 'lesson' && parts[1] && parts[2]) {
    return { name: 'lesson', chapterSlug: parts[1], lessonSlug: parts[2] };
  }
  if (parts[0] === 'chapter' && parts[1]) {
    return { name: 'chapter', chapterSlug: parts[1] };
  }
  return { name: 'home' };
}

export function routeHref(route: Route): string {
  switch (route.name) {
    case 'chapter':
      return `#/chapter/${route.chapterSlug}`;
    case 'lesson':
      return `#/lesson/${route.chapterSlug}/${route.lessonSlug}`;
    default:
      return '#/';
  }
}

export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return route;
}

export function navigate(href: string): void {
  if (window.location.hash === href) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  window.location.hash = href;
}
