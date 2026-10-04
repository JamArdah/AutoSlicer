import { useEffect, useRef, type ReactNode } from 'react';

// Native dialogs provide focus containment, a modal top layer, and inert background UI.
export function Modal({ children, label, onClose }: { children: ReactNode; label: string; onClose?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    const previous = document.activeElement as HTMLElement | null;
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-modal-autofocus]')?.focus();
    return () => { dialog.close(); if (previous?.isConnected) previous.focus(); };
  }, []);
  return <dialog ref={ref} className="app-dialog" aria-label={label} onCancel={event => { event.preventDefault(); onClose?.(); }} onKeyDown={event => { if (event.key !== 'Escape') event.stopPropagation(); }}>{children}</dialog>;
}
