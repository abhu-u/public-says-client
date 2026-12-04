import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

const SIZE_CLASSES = {
  md: 'px-3.5 py-2.5 text-sm',
  sm: 'px-3 py-2 text-sm',
  xs: 'px-3 py-2 text-xs',
  compact: 'px-2.5 py-1.5 text-xs font-semibold',
};

const VARIANT_CLASSES = {
  white: 'bg-white',
  surface: 'bg-surface',
};

const OPTION_TEXT_CLASSES = {
  md: 'text-sm',
  sm: 'text-sm',
  xs: 'text-xs',
  compact: 'text-xs',
};

/**
 * CustomSelect — Accessible, portal-rendered dropdown matching the PublicSays design system.
 */
export default function CustomSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Select...',
  className = '',
  triggerClassName = '',
  size = 'md',
  variant = 'white',
  disabled = false,
  ariaLabel,
  id,
}) {
  const generatedId = useId();
  const controlId = id || generatedId;
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [menuStyle, setMenuStyle] = useState(null);

  const selectedIndex = options.findIndex(
    (opt) => String(opt.value) === String(value ?? '')
  );
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;
    const estimatedHeight = Math.min(options.length * 38 + 16, 256);
    const spaceBelow = viewportHeight - rect.bottom - 8;
    const spaceAbove = rect.top - 8;
    const openUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    const maxWidth = Math.max(rect.width, Math.min(340, viewportWidth - 16));
    let left = rect.left;
    if (left + rect.width > viewportWidth - 8) {
      left = Math.max(8, viewportWidth - rect.width - 8);
    }

    setMenuStyle({
      position: 'fixed',
      left,
      minWidth: rect.width,
      maxWidth,
      ...(openUp
        ? { bottom: viewportHeight - rect.top + 6 }
        : { top: rect.bottom + 6 }),
      maxHeight: Math.min(256, openUp ? spaceAbove : spaceBelow),
      zIndex: 100,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, options.length]);

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleScrollOrResize = (e) => {
      if (menuRef.current?.contains(e.target)) return;
      updatePosition();
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Tab') {
        setOpen(false);
        if (e.key === 'Escape') triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
    }
  }, [open, selectedIndex]);

  const moveHighlight = (step) => {
    if (options.length === 0) return;
    let next = highlightedIndex;
    for (let i = 0; i < options.length; i += 1) {
      next = (next + step + options.length) % options.length;
      if (!options[next]?.disabled) {
        setHighlightedIndex(next);
        break;
      }
    }
  };

  const handleSelect = (opt) => {
    if (!opt || opt.disabled) return;
    onChange?.(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (e) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        moveHighlight(1);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        moveHighlight(-1);
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else if (highlightedIndex >= 0 && options[highlightedIndex]) {
        handleSelect(options[highlightedIndex]);
      }
    }
  };

  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.white;
  const optionTextClass = OPTION_TEXT_CLASSES[size] || OPTION_TEXT_CLASSES.md;

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        id={controlId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((v) => !v)}
        onKeyDown={handleTriggerKeyDown}
        className={`w-full flex items-center justify-between gap-2 rounded-md border text-left transition-all focus:outline-none ${sizeClass} ${variantClass} ${
          open
            ? 'border-brand ring-2 ring-brand/15'
            : 'border-border hover:border-brand/50 focus:border-brand focus:ring-2 focus:ring-brand/15'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${triggerClassName}`}
      >
        <span
          className={`truncate ${
            selectedOption ? 'text-ink' : 'text-caption'
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-brand' : 'text-caption'
          }`}
        />
      </button>

      {open &&
        menuStyle &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-labelledby={controlId}
            style={menuStyle}
            className="bg-white border border-border rounded-md shadow-[0_12px_32px_-8px_rgba(15,13,30,0.16)] py-1.5 overflow-y-auto"
          >
            {options.length === 0 ? (
              <div className={`px-3.5 py-2 text-caption ${optionTextClass}`}>
                No options available
              </div>
            ) : (
              options.map((opt, idx) => {
                const isSelected = String(opt.value) === String(value ?? '');
                const isHighlighted = idx === highlightedIndex;
                return (
                  <button
                    key={`${String(opt.value)}-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleSelect(opt)}
                    className={`w-full px-3.5 py-2 text-left flex items-center justify-between gap-2.5 transition-colors ${optionTextClass} ${
                      opt.disabled
                        ? 'opacity-40 cursor-not-allowed'
                        : isSelected
                          ? 'bg-brand-wash text-brand-dark font-semibold'
                          : isHighlighted
                            ? 'bg-surface text-ink'
                            : 'text-ink hover:bg-surface'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-brand shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
