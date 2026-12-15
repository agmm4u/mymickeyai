import { useRef } from 'react';
import type { PointerEvent } from 'react';
import type { PanelKey } from '../../types';

export function ResizeHandle({ panel, resize }: { panel: PanelKey; resize: (panel: PanelKey, size: number) => void }) {
  const start = useRef({ coordinate: 0, size: 0 });
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId);
    start.current = { coordinate: panel === 'left' || panel === 'right' ? event.clientX : event.clientY, size: event.currentTarget.parentElement?.getBoundingClientRect()[panel === 'left' || panel === 'right' ? 'width' : 'height'] ?? 0 };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const coordinate = panel === 'left' || panel === 'right' ? event.clientX : event.clientY;
    const sign = panel === 'left' || panel === 'top' ? 1 : -1;
    resize(panel, start.current.size + (coordinate - start.current.coordinate) * sign);
  };
  return <div className={`resize-handle resize-${panel}`} role="separator" aria-label={`Resize ${panel} panel`} aria-orientation={panel === 'left' || panel === 'right' ? 'vertical' : 'horizontal'} onPointerDown={onPointerDown} onPointerMove={onPointerMove} />;
}
