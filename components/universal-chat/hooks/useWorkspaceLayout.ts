import { useCallback, useEffect, useState } from 'react';
import type { PanelKey, PanelState } from '../types';

const KEY = 'mickey-workspace-layout-v1';
type Layout = { panels: PanelState; leftWidth: number; rightWidth: number; topHeight: number; bottomHeight: number };
const defaults: Layout = { panels: { left: true, right: false, top: false, bottom: false }, leftWidth: 266, rightWidth: 292, topHeight: 104, bottomHeight: 116 };
function readLayout(): Layout {
  try { const saved = localStorage.getItem(KEY); return saved ? { ...defaults, ...JSON.parse(saved), panels: { ...defaults.panels, ...JSON.parse(saved).panels } } : defaults; }
  catch { return defaults; }
}

export function useWorkspaceLayout() {
  const [layout, setLayout] = useState<Layout>(() => {
    const saved = readLayout();
    return window.innerWidth <= 700 ? { ...saved, panels: { ...saved.panels, left: false, right: false } } : saved;
  });
  const [distractionFree, setDistractionFree] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(layout)); } catch { /* storage may be unavailable */ } }, [layout]);
  useEffect(() => { const update = () => setFullscreen(Boolean(document.fullscreenElement)); document.addEventListener('fullscreenchange', update); return () => document.removeEventListener('fullscreenchange', update); }, []);
  const togglePanel = useCallback((key: PanelKey) => setLayout(v => ({ ...v, panels: { ...v.panels, [key]: !v.panels[key] } })), []);
  const setPanel = useCallback((key: PanelKey, open: boolean) => setLayout(v => ({ ...v, panels: { ...v.panels, [key]: open } })), []);
  const resize = useCallback((key: PanelKey, value: number) => setLayout(v => key === 'left' ? { ...v, leftWidth: clamp(value, 230, 390) } : key === 'right' ? { ...v, rightWidth: clamp(value, 250, 420) } : key === 'top' ? { ...v, topHeight: clamp(value, 72, 220) } : { ...v, bottomHeight: clamp(value, 78, 230) }), []);
  const toggleDistractionFree = useCallback(() => setDistractionFree(v => !v), []);
  const toggleFullscreen = useCallback(async () => { try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen(); else await document.exitFullscreen(); } catch { /* browser may deny fullscreen */ } }, []);
  return { layout, togglePanel, setPanel, resize, distractionFree, toggleDistractionFree, fullscreen, toggleFullscreen };
}
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
