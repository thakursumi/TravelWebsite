import { useId, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight, LoaderCircle, X } from 'lucide-react';
import { EASE_EDITORIAL } from '../../lib/motion';

export { ToastProvider, useToast } from './Toast';

export type ButtonVariant = 'primary' | 'secondary' | 'gold' | 'light' | 'ghost' | 'danger';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
}

const variantClass: Record<ButtonVariant, string> = {
  primary: 'button-primary',
  secondary: 'button-outline',
  gold: 'button-gold',
  light: 'button-light',
  ghost: 'button-ghost',
  danger: 'button-danger',
};

export function Button({ variant = 'primary', loading = false, disabled, className = '', children, type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`button ${variantClass[variant]} ${className}`}
      {...props}
    >
      {loading && <LoaderCircle className="spin" size={15} aria-hidden="true" />}
      {children}
    </button>
  );
}

export function IconButton({ className = '', type = 'button', children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={`button-icon ${className}`} {...props}>
      {children}
    </button>
  );
}

export type BadgeVariant = 'ivory' | 'ocean' | 'gold' | 'success' | 'warning' | 'error' | 'info';

export function Badge({ variant = 'ivory', className = '', children }: { variant?: BadgeVariant; className?: string; children: ReactNode }) {
  return <span className={`ui-badge ui-badge-${variant} ${className}`}>{children}</span>;
}

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function Breadcrumb({ items, light = false }: { items: BreadcrumbItem[]; light?: boolean }) {
  return (
    <nav aria-label="Breadcrumb" className={`ui-breadcrumb ${light ? 'is-light' : ''}`}>
      <ol>
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`}>
              {item.to && !isLast ? (
                <Link to={item.to}>{item.label}</Link>
              ) : (
                <span aria-current={isLast ? 'page' : undefined}>{item.label}</span>
              )}
              {!isLast && <ChevronRight size={12} aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function FilterChip({ label, onRemove, active = true }: { label: string; onRemove: () => void; active?: boolean }) {
  return (
    <button type="button" className={`ui-chip ${active ? 'is-active' : ''}`} onClick={onRemove} aria-label={`Remove filter: ${label}`}>
      <span>{label}</span>
      <X size={13} aria-hidden="true" />
    </button>
  );
}

export interface TabOption {
  id: string;
  label: string;
}

export function Tabs({ tabs, activeId, onChange, label }: { tabs: TabOption[]; activeId: string; onChange: (id: string) => void; label: string }) {
  const layoutId = useId();
  return (
    <div className="ui-tabs-list" role="tablist" aria-label={label}>
      {tabs.map((tab) => {
        const selected = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            className="ui-tab"
            onClick={() => onChange(tab.id)}
          >
            {tab.label}
            {selected && <motion.span layoutId={layoutId} className="ui-tab-indicator" transition={{ duration: 0.25, ease: EASE_EDITORIAL }} />}
          </button>
        );
      })}
    </div>
  );
}

export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span
      className="ui-tooltip-wrap"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      aria-describedby={open ? id : undefined}
    >
      {children}
      {open && (
        <span id={id} role="tooltip" className="ui-tooltip">
          {text}
        </span>
      )}
    </span>
  );
}

export function Skeleton({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  return <span className={`ui-skeleton ${className}`} aria-hidden="true" style={style} />;
}

export function PageSkeleton() {
  return (
    <div className="page-skeleton" role="status" aria-live="polite" aria-label="Loading page">
      <Skeleton className="page-skeleton-hero" />
      <Skeleton style={{ width: '42%', height: 28 }} />
      <div className="page-skeleton-grid">
        <Skeleton className="page-skeleton-card" />
        <Skeleton className="page-skeleton-card" />
        <Skeleton className="page-skeleton-card" />
      </div>
      <span className="sr-only">Loading content…</span>
    </div>
  );
}

export function EditorialFrame({ ratio = '3 / 2', className = '', children }: { ratio?: string; className?: string; children: ReactNode }) {
  return (
    <div className={`ui-frame ${className}`} style={{ aspectRatio: ratio }}>
      {children}
    </div>
  );
}

export function InfoCard({ eyebrow, title, copy, action }: { eyebrow?: string; title: string; copy: string; action?: ReactNode }) {
  return (
    <article className="ui-info-card">
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h3>{title}</h3>
      <p>{copy}</p>
      {action}
    </article>
  );
}

export function AccommodationCard({
  image,
  name,
  location,
  category,
  summary,
}: {
  image: string;
  name: string;
  location: string;
  category: string;
  summary: string;
}) {
  return (
    <article className="ui-stay-card">
      <div className="ui-stay-card-media">
        <img src={image} alt={`${name} in ${location}`} loading="lazy" decoding="async" />
      </div>
      <div className="ui-stay-card-body">
        <span className="eyebrow">{location} · {category}</span>
        <h3>{name}</h3>
        <p>{summary}</p>
      </div>
    </article>
  );
}
