import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const openModalStack = [];

/**
 * Reusable accessible dialog/drawer wrapper:
 * - role="dialog" & aria-modal="true" & aria-labelledby
 * - Escape key dismissal (only topmost stacked modal closes)
 * - Keyboard focus trap (Tab / Shift+Tab cycle inside dialog)
 * - Backdrop click dismissal
 * - Body scroll lock while any modal is open
 * - Moves focus into the dialog and restores focus on close
 */
export default function AccessibleModal({
  isOpen,
  onClose,
  labelledBy,
  ariaLabel,
  variant = 'modal', // 'modal' | 'drawer'
  zIndex = 100,
  contentClassName = 'modal-content auth-modal',
  contentStyle,
  children
}) {
  const contentRef = useRef(null);
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const modalTokenRef = useRef(Symbol('modal'));

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const token = modalTokenRef.current;
    openModalStack.push(token);

    previousFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = requestAnimationFrame(() => {
      if (contentRef.current && !contentRef.current.contains(document.activeElement)) {
        const focusable = contentRef.current.querySelector(FOCUSABLE_SELECTOR);
        if (focusable && typeof focusable.focus === 'function') {
          focusable.focus({ preventScroll: true });
        } else {
          contentRef.current.focus({ preventScroll: true });
        }
      }
    });

    const handleKeyDown = (e) => {
      const isTopmost = openModalStack[openModalStack.length - 1] === token;
      if (!isTopmost) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current?.();
        return;
      }

      if (e.key === 'Tab' && contentRef.current) {
        const focusables = Array.from(contentRef.current.querySelectorAll(FOCUSABLE_SELECTOR))
          .filter((el) => el.offsetParent !== null || el === document.activeElement);
        if (focusables.length === 0) {
          e.preventDefault();
          contentRef.current.focus({ preventScroll: true });
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !contentRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus({ preventScroll: true });
          }
        } else if (document.activeElement === last || !contentRef.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus({ preventScroll: true });
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      const idx = openModalStack.lastIndexOf(token);
      if (idx !== -1) openModalStack.splice(idx, 1);
      if (openModalStack.length === 0) {
        document.body.style.overflow = prevOverflow;
      }
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus({ preventScroll: true });
      }
    };
  }, [isOpen]);

  const isDrawer = variant === 'drawer';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="modal-overlay"
          style={{ zIndex }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            ref={contentRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            aria-label={!labelledBy ? ariaLabel : undefined}
            tabIndex={-1}
            className={isDrawer ? 'modal-content cart-modal' : contentClassName}
            style={
              isDrawer
                ? {
                    marginLeft: 'auto',
                    marginRight: 0,
                    height: '100dvh',
                    maxHeight: '100dvh',
                    borderRadius: '20px 0 0 20px',
                    maxWidth: '400px',
                    ...contentStyle
                  }
                : contentStyle
            }
            initial={isDrawer ? { x: '100%' } : { y: 24, opacity: 0 }}
            animate={isDrawer ? { x: 0 } : { y: 0, opacity: 1 }}
            exit={isDrawer ? { x: '100%' } : { y: 24, opacity: 0 }}
            transition={isDrawer ? { type: 'spring', damping: 25, stiffness: 200 } : { duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
