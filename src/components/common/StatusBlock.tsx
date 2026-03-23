import { ReactNode } from 'react';
import './StatusBlock.scss';

type StatusBlockProps = {
  title: string;
  description: string;
  tone?: 'loading' | 'error' | 'empty';
  action?: ReactNode;
};

export const StatusBlock = ({
  title,
  description,
  tone = 'loading',
  action,
}: StatusBlockProps) => {
  return (
    <section className={`status-block status-block--${tone}`}>
      <span className="status-block__marker" aria-hidden="true" />
      <h2 className="status-block__title">{title}</h2>
      <p className="status-block__description">{description}</p>
      {action}
    </section>
  );
};
