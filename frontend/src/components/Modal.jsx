import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  wide = false,
  lightDismiss = true,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose?.();
    };

    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  const isOutside = (e) => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      closedby={lightDismiss ? 'any' : 'closerequest'}
      className={wide ? 'dialog-wide w-full' : 'w-full'}
      onPointerDown={(e) => {
        if (lightDismiss) pressedOutsideRef.current = isOutside(e);
      }}
      onPointerUp={(e) => {
        if (lightDismiss && pressedOutsideRef.current && isOutside(e)) {
          dialogRef.current?.close();
        }
      }}
    >
      {open && (
        <div className="flex flex-col max-h-[90dvh]">
          <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#EEDFCC] bg-[#FDF7F0] rounded-t-[1.25rem]">
            <div>
              <h1 id={titleId} className="text-lg font-bold text-[#2A1810]">
                {title}
              </h1>
              {subtitle && <p className="text-xs text-[#6B4C3B] mt-0.5">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close dialog"
              className="p-2 rounded-lg text-[#6B4C3B] hover:text-[#2A1810] hover:bg-[#F5E9DA] transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-6 overflow-y-auto overscroll-contain">{children}</div>
        </div>
      )}
    </dialog>
  );
}
