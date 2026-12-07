"use client";
/**
 * Componentes de interface compartilhados: botões, campos, modal, toasts, tema.
 * Inspirado no layout de cards arredondados com barra de navegação escura.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";

/* ---------- Ícones simples (SVG inline) ---------- */
export function Icon({ name, className = "h-5 w-5" }: { name: string; className?: string }) {
  const p: Record<string, ReactNode> = {
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
    moon: <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />,
    plus: <path d="M12 5v14M5 12h14" />,
    x: <path d="M18 6 6 18M6 6l12 12" />,
    check: <path d="m5 13 4 4L19 7" />,
    print: <><path d="M6 9V3h12v6" /><rect x="6" y="14" width="12" height="7" rx="1" /><path d="M6 17H4a1 1 0 0 1-1-1v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a1 1 0 0 1-1 1h-2" /></>,
    download: <path d="M12 3v12m0 0-4-4m4 4 4-4M4 21h16" />,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
    link: <><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></>,
    trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
    edit: <path d="M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4" />,
    doc: <><path d="M6 3h8l5 5v13H6z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>,
    box: <><path d="M3 8l9-5 9 5v8l-9 5-9-5z" /><path d="M3 8l9 5 9-5M12 13v8" /></>,
    users: <><circle cx="9" cy="8" r="3.5" /><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6M17 5a3.5 3.5 0 0 1 0 7M22 20c0-2.5-1.5-4.5-4-5.5" /></>,
    building: <><path d="M4 21V4h10v17M14 9h6v12M8 8h2M8 12h2M8 16h2M4 21h16" /></>,
    out: <path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9" />,
    tag: <><path d="M3 12V3h9l9 9-9 9z" /><circle cx="7.5" cy="7.5" r="1.5" /></>,
    chev: <path d="m6 9 6 6 6-6" />,
    img: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></>,
    wa: <path d="M3 21l1.6-5A9 9 0 1 1 8 19.4zM9 9c0 3 3 6 6 6l1.5-1.5-2-1-1 .8c-1-.4-2-1.400-2.400-2.400l.8-1-1-2z" />,
    lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
    shield: <path d="M12 3 4 6v6c0 5 3.500 8 8 9 4.500-1 8-4 8-9V6z" />,
    list: <path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.500 2.300c-.9.400-1 1-1 1.700M12 17h.01" /></>,
    phone: <><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18h2" /></>,
    pen: <path d="M4 20l4-1 11-11-3-3L5 16l-1 4zM14 6l3 3" />,
    flower: <><circle cx="12" cy="9" r="2.5" /><path d="M12 6.5C12 4 14.500 3 15.500 5s-1 3.500-3.500 3.500M12 6.500C12 4 9.500 3 8.500 5s1 3.500 3.500 3.500M12 11.500v9M12 16c2-2 4.500-2 5.500-1M12 18c-2-2-4.500-2-5.500-1" /></>,
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {p[name]}
    </svg>
  );
}

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return <span className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${className}`} />;
}

/* ---------- Botões ---------- */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "dark" | "ghost" | "danger" | "soft";
  loading?: boolean;
  size?: "sm" | "md";
};
export function Btn({ variant = "ghost", loading, size = "md", className = "", children, disabled, ...rest }: BtnProps) {
  const v = {
    primary: "bg-accent text-accent-ink hover:brightness-95 font-semibold",
    dark: "bg-nav text-nav-ink hover:brightness-110",
    ghost: "border border-line bg-card text-ink hover:bg-soft",
    soft: "bg-soft text-ink hover:brightness-95",
    danger: "bg-danger/10 text-danger hover:bg-danger/20",
  }[variant];
  const s = size === "sm" ? "h-8 px-3 text-xs" : "h-10 px-5 text-sm";
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full transition disabled:cursor-not-allowed disabled:opacity-60 ${s} ${v} ${className}`}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

/* ---------- Campos ---------- */
const inputCls =
  "w-full rounded-2xl border border-line bg-soft/60 px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-accent-strong focus:bg-card focus:ring-2 focus:ring-accent/50";

export function Field({ label, children, className = "" }: { label?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1 block text-xs font-medium text-muted">{label}</span>}
      {children}
    </label>
  );
}
export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputCls} ${props.className ?? ""}`} />;
}
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={`${inputCls} resize-y ${props.className ?? ""}`} />;
}
export function Select({ children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={`${inputCls} ${props.className ?? ""}`}>
      {children}
    </select>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="inline-flex items-center gap-2 text-sm">
      <span className={`relative h-6 w-11 rounded-full transition ${checked ? "bg-accent-strong" : "bg-line"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? "left-5.5" : "left-0.5"}`} />
      </span>
      {label}
    </button>
  );
}

/* ---------- Cartão / Badge ---------- */
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-[28px] border border-line/60 bg-card p-5 shadow-[0_1px_0_rgba(15,31,51,0.03)] ${className}`}>{children}</section>;
}

export function Badge({ tone = "soft", children }: { tone?: "soft" | "ok" | "warn" | "danger"; children: ReactNode }) {
  const t = {
    soft: "bg-soft text-muted",
    ok: "bg-ok/15 text-ok",
    warn: "bg-amber-400/20 text-amber-600 dark:text-amber-300",
    danger: "bg-danger/15 text-danger",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${t}`}>{children}</span>;
}

/* ---------- Modal ---------- */
export function Modal({
  open,
  onClose,
  title,
  children,
  size = "md",
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open || typeof document === "undefined") return null;
  const w = { sm: "max-w-md", md: "max-w-2xl", lg: "max-w-4xl", xl: "max-w-6xl" }[size];
  // Portal no <body>: o modal nunca fica preso dentro de cartões/containers da página.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#06101c]/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`anim-in flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-[28px] border border-line bg-card shadow-2xl sm:rounded-[28px] ${w}`}>
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="text-base font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Fechar" className="grid h-9 w-9 place-items-center rounded-full bg-soft text-muted hover:text-ink">
            <Icon name="x" className="h-4 w-4" />
          </button>
        </header>
        <div className="scroll-thin flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}

/* ---------- Toasts ---------- */
type Toast = { id: number; msg: string; tone: "ok" | "erro" };
const ToastCtx = createContext<(msg: string, tone?: "ok" | "erro") => void>(() => undefined);
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((msg: string, tone: "ok" | "erro" = "ok") => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, msg, tone }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4">
        {list.map((t) => (
          <div key={t.id} className={`anim-in pointer-events-auto flex items-center gap-2 rounded-full px-4 py-2.5 text-sm shadow-xl ${t.tone === "ok" ? "bg-nav text-nav-ink" : "bg-danger text-white"}`}>
            <Icon name={t.tone === "ok" ? "check" : "x"} className="h-4 w-4" />
            {t.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- Tema Claro/Escuro ---------- */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("vg_theme", next ? "dark" : "light");
  }
  return (
    <button onClick={toggle} aria-label="Alternar tema claro/escuro" title={dark ? "Modo claro" : "Modo escuro"} className={`grid h-9 w-9 place-items-center rounded-full bg-white/10 text-nav-ink hover:bg-white/20 ${className}`}>
      <Icon name={dark ? "sun" : "moon"} className="h-4 w-4" />
    </button>
  );
}

/** Marca do sistema: Arca Gestão. Símbolo = "A" geométrico com barra estendida (sem referência religiosa). */
export const NOME_SISTEMA = "Arca Gestão";
export function LogoSimbolo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="16" fill="#17283d" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="6">
        <path d="M14 50 L32 14 L50 50" stroke="#a8d5f7" />
        <path d="M20 38 H51" stroke="#4f9fe0" />
      </g>
    </svg>
  );
}
export function Marca({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} aria-label={NOME_SISTEMA}>
      <LogoSimbolo className="h-8 w-8 flex-none" />
      <span className="font-bold">Arca</span>
      <span className="-ml-1 font-normal opacity-70">Gestão</span>
    </span>
  );
}
