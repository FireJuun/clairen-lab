import { useLabStore } from '../store/useLabStore';

export function ToastContainer() {
  const toasts = useLabStore((s) => s.toasts);

  return (
    <div
      id="toastContainer"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-5 right-4 lg:right-5 z-[100] flex flex-col gap-2 pointer-events-none max-w-[90vw]"
    >
      {toasts.map((toast) => {
        const toneCls =
          toast.tone === 'error'
            ? 'bg-rose-950/95 border-rose-500/60 text-rose-100'
            : 'bg-slate-900/95 border-cyan-500/50 text-slate-100';
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto px-4 py-2.5 rounded-xl border text-sm font-medium shadow-2xl tab-animate ${toneCls}`}
          >
            {toast.message}
          </div>
        );
      })}
    </div>
  );
}
