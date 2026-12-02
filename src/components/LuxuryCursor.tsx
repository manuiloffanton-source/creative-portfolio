import { useEffect, useRef } from 'react';

interface LuxuryCursorProps {
  disabled: boolean;
}

export function LuxuryCursor({ disabled }: LuxuryCursorProps) {
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (disabled) return;
    if (typeof window === 'undefined') return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    const ring = ringRef.current;
    const dot = dotRef.current;
    const labelEl = labelRef.current;
    if (!ring || !dot || !labelEl) return;

    let targetX = -100;
    let targetY = -100;
    let curX = -100;
    let curY = -100;
    let visible = false;
    let rafId = 0;
    let running = false;

    const render = () => {
      const dx = targetX - curX;
      const dy = targetY - curY;
      curX += dx * 0.18;
      curY += dy * 0.18;

      ring.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0)`;
      dot.style.transform = `translate3d(${targetX.toFixed(1)}px, ${targetY.toFixed(1)}px, 0)`;

      if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15) {
        rafId = requestAnimationFrame(render);
      } else {
        running = false;
      }
    };

    const kick = () => {
      if (!running) {
        running = true;
        rafId = requestAnimationFrame(render);
      }
    };

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetX = e.clientX;
      targetY = e.clientY;

      if (!visible) {
        visible = true;
        curX = targetX;
        curY = targetY;
        ring.classList.add('is-visible');
        dot.classList.add('is-visible');
      }

      const target = e.target as HTMLElement | null;
      const interactive = target?.closest<HTMLElement>(
        'a, button, [data-cursor-label]',
      );

      if (interactive) {
        const customLabel = interactive.dataset.cursorLabel || '';
        ring.classList.add('is-interactive');
        ring.classList.toggle('has-label', Boolean(customLabel));
        dot.classList.add('is-interactive');
        if (labelEl.textContent !== customLabel) {
          labelEl.textContent = customLabel;
        }
      } else {
        ring.classList.remove('is-interactive', 'has-label');
        dot.classList.remove('is-interactive');
        if (labelEl.textContent) labelEl.textContent = '';
      }

      kick();
    };

    const handleLeave = () => {
      visible = false;
      ring.classList.remove('is-visible', 'is-interactive', 'has-label');
      dot.classList.remove('is-visible', 'is-interactive');
    };

    const handleDown = () => ring.classList.add('is-pressed');
    const handleUp = () => ring.classList.remove('is-pressed');

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave, { passive: true });
    window.addEventListener('pointerdown', handleDown, { passive: true });
    window.addEventListener('pointerup', handleUp, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [disabled]);

  if (disabled) return null;

  return (
    <>
      <div ref={ringRef} className="luxury-cursor-ring" aria-hidden="true">
        <span ref={labelRef} className="luxury-cursor-label" />
      </div>
      <div ref={dotRef} className="luxury-cursor-dot" aria-hidden="true" />
    </>
  );
}
