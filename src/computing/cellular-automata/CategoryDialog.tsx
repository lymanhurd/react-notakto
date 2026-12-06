import { useEffect, useRef, type ReactNode } from 'react';
import type { Category } from './categories';

/** A modal popup with one category's explanation. */
export function CategoryDialog({ category, rule, onClose, onTry, extra }: {
  category: Category;
  rule: number;
  onClose: () => void;
  onTry: (rule: number) => void;
  extra?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // Focus goes back to the button that opened the popup when it closes.
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (typeof dialog.showModal === 'function' && !dialog.open) dialog.showModal();
    else dialog.setAttribute('open', '');
    closeRef.current?.focus();
    return () => {
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  const applies = category.applies(rule);
  return (
    <dialog
      ref={ref}
      className="ca-dialog"
      aria-labelledby="ca-dialog-title"
      onCancel={e => { e.preventDefault(); onClose(); }}
      onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); onClose(); } }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="ca-dialog-head">
        <h2 id="ca-dialog-title">{category.label}</h2>
        <button ref={closeRef} type="button" className="ca-dialog-close" aria-label="Close" onClick={onClose}>×</button>
      </div>
      <p className={`ca-verdict${applies ? ' yes' : ''}`}>
        <span aria-hidden="true">{applies ? '✓ ' : '✗ '}</span>{category.verdict(rule)}
      </p>
      {category.body}
      {extra}
      <p className="ca-dialog-try">Try:</p>
      <div className="ca-dialog-examples">
        {category.examples.map(r => (
          <button key={r} type="button" className="btn-theme" aria-pressed={r === rule} onClick={() => onTry(r)}>
            Rule {r}
          </button>
        ))}
      </div>
    </dialog>
  );
}
