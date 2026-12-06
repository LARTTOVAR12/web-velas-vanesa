import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Reusable accessible dialog/drawer wrapper:
 * - role="dialog" & aria-modal="true" & aria-labelledby
 * - Escape key dismissal
 * - Backdrop click dismissal
 * - Body scroll lock while open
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

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = requestAnimationFrame(() => {
      if (contentRef.current && !contentRef.current.contains(document.activeElement)) {
        const focusable = contentRef.current.querySelector(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable && typeof focusable.focus === 'function') {
          focusable.focus({ preventScroll: true });
        } else {
          contentRef.current.focus({ preventScroll: true });
        }
      }
    });

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current?.();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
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
