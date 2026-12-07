import { useEffect, useRef } from "react";
import type { ReactNode, TouchEvent } from "react";

export type IconName =
  | "home"
  | "stock"
  | "chef"
  | "chart"
  | "leaf"
  | "plus"
  | "arrow"
  | "chevron"
  | "settings"
  | "clock"
  | "check"
  | "trash"
  | "edit"
  | "search"
  | "users"
  | "camera"
  | "upload"
  | "close"
  | "sun"
  | "help"
  | "logout"
  | "bread"
  | "egg"
  | "milk"
  | "carrot";
export function Icon({
  name,
  size = 22,
  ...props
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  const paths: Record<IconName, ReactNode> = {
    home: (
      <>
        <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z" />
      </>
    ),
    stock: (
      <>
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <path d="M4 10h16M8 6v1m0 6v3" />
      </>
    ),
    chef: (
      <>
        <path d="M7 16v5h10v-5M7 16h10l1-5a4 4 0 1 0-2-7 4 4 0 0 0-8 0 4 4 0 1 0-2 7zM9 17h6" />
      </>
    ),
    chart: (
      <>
        <path d="M4 3v18h17M8 16v-5m5 5V7m5 9V4" />
      </>
    ),
    leaf: (
      <>
        <path d="M20 3C9 2 3 6 5 14c2 8 15 7 15-11ZM4 21 15 9M9 15v-5m0 5h5" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    chevron: <path d="m7 9 5 5 5-5" />,
    settings: (
      <>
        <path d="m9 3-1 3-3 1-2 4 2 2v4l4 2 2-1 4 2 4-3v-4l2-2-2-4-3-1-1-3z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    trash: (
      <>
        <path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v6m4-6v6" />
      </>
    ),
    edit: (
      <>
        <path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14z" />
      </>
    ),
    search: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 5 5" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="7" r="3" />
        <path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 5v2" />
      </>
    ),
    camera: (
      <>
        <path d="m8 5 1-2h6l1 2h5v15H3V5z" />
        <circle cx="12" cy="12" r="4" />
      </>
    ),
    upload: (
      <>
        <path d="M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6" />
      </>
    ),
    close: <path d="m6 6 12 12M6 18 18 6" />,
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" />
      </>
    ),
    help: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9 8a3 3 0 0 1 6 1c0 2-3 2-3 5m0 3v.1" />
      </>
    ),
    logout: (
      <>
        <path d="M9 3H3v18h6m5-14 5 5-5 5M8 12h13" />
      </>
    ),
    bread: (
      <>
        <path d="M6 10C0 8 4 2 12 3s11 6 6 8v10H6Z" />
        <path d="m10 8 1-2m3 3 1-2" />
      </>
    ),
    egg: <path d="M19 15a7 7 0 0 1-14 0C5 9 9 2 12 2s7 7 7 13Z" />,
    milk: (
      <>
        <path d="M7 2h9v5l3 4v11H5V7zM7 7h9M5 11h14M9 15h6v4H9z" />
      </>
    ),
    carrot: (
      <>
        <path d="m6 8 10 7L3 22zm8 4 5-9m-3 10 6-6M14 6l-2-4" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}

export function SectionHead({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {action && (
        <button className="link" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  );
}
export function Button({
  children,
  onClick,
  variant = "primary",
  className = "",
  type = "button",
  disabled = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "outline" | "danger";
  className?: string;
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  return (
    <button type={type} onClick={onClick} className={`btn ${variant} ${className}`} disabled={disabled}>
      {children}
    </button>
  );
}
export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // The parent passes a new onClose on every render: keep the latest in a ref so
  // the effect below runs once per opening. (Re-running it on each keystroke
  // pulled focus out of the input after every letter.)
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const el = ref.current;
    // Keep an autoFocus field focused; otherwise focus the sheet itself.
    if (el && !el.contains(document.activeElement)) el.focus();
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab" && el) {
        const items = el.querySelectorAll<HTMLElement>(
          'button, input, select, a[href], [tabindex="0"]',
        );
        const first = items[0],
          last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", handler);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  // Drag the sheet down (from its top, when not scrolled) to close it.
  const drag = useRef<{ y: number; dy: number } | null>(null);
  const onTouchStart = (e: TouchEvent) => {
    const el = ref.current;
    if (!el || el.scrollTop > 0) return;
    drag.current = { y: e.touches[0].clientY, dy: 0 };
  };
  const onTouchMove = (e: TouchEvent) => {
    const el = ref.current;
    if (!drag.current || !el) return;
    const dy = Math.max(0, e.touches[0].clientY - drag.current.y);
    drag.current.dy = dy;
    el.classList.add("dragging");
    el.style.transform = `translateY(${dy}px)`;
  };
  const onTouchEnd = () => {
    const el = ref.current;
    const dy = drag.current?.dy ?? 0;
    drag.current = null;
    if (!el) return;
    el.classList.remove("dragging");
    el.style.transform = "";
    if (dy > 90) closeRef.current();
  };
  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div
        className="sheet"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={ref}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <Icon name="close" size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
