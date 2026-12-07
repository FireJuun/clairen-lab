import { useEffect, useRef } from 'react';
import { LogOut } from 'lucide-react';

interface ExitConfirmDialogProps {
  open: boolean;
  onStay: () => void;
  onConfirmExit: () => void;
}

/**
 * Native <dialog> exit confirmation prompt shown when pressing phone Back on the Main page.
 * Safe action ("Stay") receives initial focus; backdrop/Esc dismiss cancels safely.
 */
export function ExitConfirmDialog({ open, onStay, onConfirmExit }: ExitConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stayBtnRef = useRef<HTMLButtonElement>(null);
  const closeReasonRef = useRef<'none' | 'stay' | 'exit'>('none');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      closeReasonRef.current = 'none';
      dialog.showModal();
      stayBtnRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Light-dismiss fallback for browsers without native closedby="any" (e.g., Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = e.target === dialog && isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && e.target === dialog && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const handleStayClick = () => {
    closeReasonRef.current = 'stay';
    onStay();
  };

  const handleExitClick = () => {
    closeReasonRef.current = 'exit';
    onConfirmExit();
  };

  const handleNativeClose = () => {
    const reason = closeReasonRef.current;
    closeReasonRef.current = 'none';
    if (reason === 'none') {
      onStay();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      id="exitConfirmDialog"
      data-exit-confirm="true"
      aria-labelledby="exitConfirmTitle"
      aria-describedby="exitConfirmDesc"
      onClose={handleNativeClose}
      className="lab-dialog w-full max-w-sm"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="p-5 space-y-4">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 flex items-center justify-center shrink-0">
            <LogOut className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-1">
            <h1 id="exitConfirmTitle" className="text-base font-extrabold text-slate-100">
              Exit Clairen Lab?
            </h1>
            <p id="exitConfirmDesc" className="text-xs text-slate-400 leading-relaxed">
              Are you sure you want to leave the app?
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            ref={stayBtnRef}
            type="button"
            autoFocus
            onClick={handleStayClick}
            className="min-h-[42px] px-4 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/50 text-cyan-100 text-xs font-extrabold transition cursor-pointer"
          >
            Stay
          </button>
          <button
            type="button"
            onClick={handleExitClick}
            className="min-h-[42px] px-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/45 text-rose-200 text-xs font-extrabold transition cursor-pointer"
          >
            Exit App
          </button>
        </div>
      </div>
    </dialog>
  );
}
