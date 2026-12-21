import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';

export const num = (v: string): number | null => {
  const s = v.replace(',', '.').trim();
  return s === '' || Number.isNaN(Number(s)) ? null : Number(s);
};

export function Bar({ pct, thick }: { pct: number; thick?: boolean }) {
  return (
    <div class={'bar' + (thick ? ' thick' : '')} role="presentation">
      <i style={{ width: `${Math.max(0, Math.min(100, pct * 100))}%` }} />
    </div>
  );
}

/** Number field that keeps what the user is typing (e.g. "82.") and reports parsed values. */
export function NumInput(props: {
  value: number | null | undefined;
  onChange: (v: number | null) => void;
  label?: string;
  id?: string;
  placeholder?: string;
  decimal?: boolean;
  class?: string;
}) {
  const [text, setText] = useState(props.value == null ? '' : String(props.value));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setText(props.value == null ? '' : String(props.value));
  }, [props.value, focused]);
  return (
    <input
      id={props.id}
      class={props.class}
      type="text"
      inputMode={props.decimal === false ? 'numeric' : 'decimal'}
      autocomplete="off"
      aria-label={props.label}
      placeholder={props.placeholder}
      value={text}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onInput={(e) => {
        const v = (e.currentTarget as HTMLInputElement).value;
        setText(v);
        props.onChange(num(v));
      }}
    />
  );
}

export function Stepper(props: {
  value: number | null;
  step: number;
  onChange: (v: number | null) => void;
  label: string;
  placeholder?: string;
  decimal?: boolean;
}) {
  const bump = (d: number) => {
    const next = Math.max(0, Math.round(((props.value ?? 0) + d) * 100) / 100);
    props.onChange(next);
  };
  return (
    <div class="stepper">
      <button type="button" aria-label={`Less ${props.label}`} onClick={() => bump(-props.step)}>
        −
      </button>
      <NumInput value={props.value} onChange={props.onChange} label={props.label} placeholder={props.placeholder} decimal={props.decimal} />
      <button type="button" aria-label={`More ${props.label}`} onClick={() => bump(props.step)}>
        +
      </button>
    </div>
  );
}

export function Pills(props: { value: number | null | undefined; onChange: (v: number | null) => void; label: string }) {
  return (
    <div class="pills" role="group" aria-label={props.label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button type="button" aria-pressed={props.value === n} onClick={() => props.onChange(props.value === n ? null : n)}>
          {n}
        </button>
      ))}
    </div>
  );
}

export function Sheet(props: { title: string; onClose: () => void; children: ComponentChildren }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && props.onClose();
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, []);
  return (
    <div class="sheet-bg" onClick={(e) => e.target === e.currentTarget && props.onClose()}>
      <div class="sheet" role="dialog" aria-modal="true" aria-label={props.title}>
        <div class="row between" style={{ marginBottom: '8px' }}>
          <h2 style={{ margin: 0 }}>{props.title}</h2>
          <button class="ghost icon" aria-label="Close" onClick={props.onClose}>
            ✕
          </button>
        </div>
        {props.children}
      </div>
    </div>
  );
}

/** Button that needs a second tap to confirm a destructive action. */
export function ConfirmButton(props: { label: string; confirm?: string; onConfirm: () => void; class?: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      class={armed ? 'warn' : props.class ?? 'ghost'}
      onClick={() => {
        if (armed) {
          setArmed(false);
          props.onConfirm();
        } else setArmed(true);
      }}
    >
      {armed ? props.confirm ?? 'Tap again to confirm' : props.label}
    </button>
  );
}

let toastSet: ((s: string | null) => void) | null = null;
export const toast = (msg: string) => toastSet?.(msg);

export function Toaster() {
  const [msg, setMsg] = useState<string | null>(null);
  toastSet = setMsg;
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2600);
    return () => clearTimeout(t);
  }, [msg]);
  return msg ? (
    <div class="toast" role="status">
      {msg}
    </div>
  ) : null;
}
