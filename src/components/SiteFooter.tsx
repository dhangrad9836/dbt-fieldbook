import { BrandMark } from './BrandMark';

export function SiteFooter({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <footer className="site-footer site-footer-compact">
        <span>dbt, end to end · Field book</span>
        <span>Progress is saved in this browser.</span>
      </footer>
    );
  }

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-brand">
          <BrandMark size={38} />
          <div>
            <strong>dbt, end to end</strong>
            <p>A field book for data engineers who learn by building.</p>
          </div>
        </div>
        <p className="footer-note">
          An independent study companion inspired by the course outline of Luke Barousse&apos;s dbt course. Not
          affiliated with or endorsed by Luke Barousse or dbt Labs. dbt is a trademark of dbt Labs, Inc.
        </p>
        <p className="footer-copy">Static site, ready for GitHub Pages. No accounts, no tracking. Your progress stays in this browser.</p>
      </div>
    </footer>
  );
}
