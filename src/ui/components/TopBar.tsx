import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from './Icon';

export function TopBar({ title, back, actions }: { title?: string; back?: string | true; actions?: ReactNode }) {
  const navigate = useNavigate();
  return (
    <header className="topbar">
      {back && (
        <button
          className="icon-button"
          aria-label="Volver"
          onClick={() => (back === true ? navigate(-1) : navigate(back))}
        >
          <Icon name="back" />
        </button>
      )}
      {title && <h1 className="topbar__title">{title}</h1>}
      <div className="topbar__actions">{actions}</div>
    </header>
  );
}
