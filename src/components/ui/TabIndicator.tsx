import { useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react';

/**
 * Subrayado que se desliza bajo la pestaña activa. Va como último hijo de un contenedor con role="tablist"
 * (que debe tener `relative`). Se mide con getBoundingClientRect y se recalcula con ResizeObserver.
 * Solo anima transform (translateX + scaleX sobre una barra de 1 px): nada de left/width.
 * aria-hidden: las pestañas siguen siendo los únicos elementos role="tab".
 */
export default function TabIndicator() {
  const ref = useRef<HTMLSpanElement>(null);

  const measure = () => {
    const bar = ref.current;
    const list = bar?.parentElement;
    if (!bar || !list) return;
    const active = list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (!active) {
      bar.style.opacity = '0';
      return;
    }
    const listRect = list.getBoundingClientRect();
    const tabRect = active.getBoundingClientRect();
    const x = tabRect.left - listRect.left - list.clientLeft + list.scrollLeft;
    bar.style.transform = `translateX(${x}px) scaleX(${tabRect.width})`;
    bar.style.opacity = '1';
  };

  // Sin dependencias: se vuelve a medir en cada render del padre (cambian pestaña activa o pestañas visibles).
  useLayoutEffect(() => {
    measure();
  });

  useEffect(() => {
    const list = ref.current?.parentElement;
    if (!list || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  const style: CSSProperties = {
    position: 'absolute',
    left: 0,
    bottom: 0,
    width: 1,
    height: 2,
    transformOrigin: 'left center',
    opacity: 0,
    transition: 'transform 250ms var(--ease-move)',
  };

  return <span ref={ref} aria-hidden="true" className="pointer-events-none bg-brand-orange" style={style} />;
}
