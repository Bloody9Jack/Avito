import { ReactNode } from 'react';
import './PageFrame.scss';

type PageFrameProps = {
  children: ReactNode;
  compact?: boolean;
  className?: string;
};

export const PageFrame = ({
  children,
  compact = false,
  className,
}: PageFrameProps) => {
  const surfaceClassName = [
    'page-surface',
    compact ? 'page-surface--compact' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <main className="app-shell">
      <section className={surfaceClassName}>
        {children}
      </section>
    </main>
  );
};
