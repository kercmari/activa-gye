import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi, afterEach } from 'vitest';
import TabIndicator from './TabIndicator';

function rect(left: number, width: number): DOMRect {
  return { left, right: left + width, top: 0, bottom: 40, width, height: 40, x: left, y: 0, toJSON: () => ({}) } as DOMRect;
}

afterEach(() => { vi.restoreAllMocks(); });

describe('TabIndicator', () => {
  it('no añade pestañas ni cambia sus roles: el subrayado es aria-hidden', () => {
    render(
      <div role="tablist" aria-label="Demo">
        <button role="tab" aria-selected="true" type="button">Uno</button>
        <button role="tab" aria-selected="false" type="button">Dos</button>
        <TabIndicator />
      </div>,
    );
    expect(screen.getAllByRole('tab')).toHaveLength(2);
    const bar = document.querySelector('[role="tablist"] > span');
    expect(bar).toHaveAttribute('aria-hidden', 'true');
  });

  it('se desliza con transform (translateX + scaleX) hasta la pestaña activa', () => {
    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      if (this.getAttribute('aria-selected') === 'true') return rect(180, 90);
      if (this.getAttribute('role') === 'tab') return rect(100, 70);
      if (this.getAttribute('role') === 'tablist') return rect(100, 300);
      return rect(0, 0);
    });
    const { container } = render(
      <div role="tablist" aria-label="Demo">
        <button role="tab" aria-selected="false" type="button">Uno</button>
        <button role="tab" aria-selected="true" type="button">Dos</button>
        <TabIndicator />
      </div>,
    );
    expect(spy).toHaveBeenCalled();
    const bar = container.querySelector<HTMLElement>('[role="tablist"] > span');
    expect(bar?.style.transform).toBe('translateX(80px) scaleX(90)');
  });
});
