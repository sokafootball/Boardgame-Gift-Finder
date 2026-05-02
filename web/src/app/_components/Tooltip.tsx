import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export function Tooltip(props: { content: string; children: React.ReactNode }) {
  const id = useId();
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const tipRef = useRef<HTMLSpanElement | null>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  useEffect(() => {
    if (!open) return;

    const compute = () => {
      const trigger = triggerRef.current;
      const tip = tipRef.current;
      if (!trigger || !tip) return;

      const triggerRect = trigger.getBoundingClientRect();
      const tipRect = tip.getBoundingClientRect();

      const padding = 12;
      const gap = 8;

      const preferredLeft = triggerRect.left + triggerRect.width / 2;
      const minLeft = padding + tipRect.width / 2;
      const maxLeft = window.innerWidth - padding - tipRect.width / 2;
      const clampedLeft = Math.max(minLeft, Math.min(maxLeft, preferredLeft));

      const belowTop = triggerRect.bottom + gap;
      const aboveTop = triggerRect.top - gap - tipRect.height;
      const placeAbove =
        belowTop + tipRect.height > window.innerHeight - padding &&
        aboveTop >= padding;

      setPos({
        left: clampedLeft,
        top: placeAbove ? aboveTop : belowTop,
      });
    };

    // Compute on next frame so the portal node has dimensions.
    const raf = requestAnimationFrame(compute);

    const onScrollOrResize = () => compute();
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open]);

  return (
    <>
      <span
        ref={triggerRef}
        className='inline-flex cursor-pointer'
        tabIndex={0}
        aria-describedby={id}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        {props.children}
      </span>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <span
            ref={tipRef}
            id={id}
            role='tooltip'
            className='pointer-events-none fixed z-50 w-max max-w-[min(22rem,calc(100vw-2rem))] whitespace-normal rounded-2xl border border-zinc-200 bg-white px-3 py-2 text-left text-xs leading-snug text-zinc-700 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200'
            style={
              pos
                ? {
                    left: pos.left,
                    top: pos.top,
                    transform: 'translateX(-50%)',
                  }
                : { left: -9999, top: -9999 }
            }
          >
            {props.content}
          </span>,
          document.body,
        )}
    </>
  );
}
