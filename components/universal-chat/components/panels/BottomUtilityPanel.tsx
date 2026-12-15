import { Activity, AudioLines, CircleCheck, Clock3, Gauge, Signal } from 'lucide-react';
import type { ReactNode } from 'react';

export function BottomUtilityPanel({ messageCount, busy, onVoice }: { messageCount: number; busy: boolean; onVoice: () => void }) {
  return <div className="bottom-utility-panel"><div className="activity-heading"><span><Activity size={15}/></span><div><small>WORKSPACE TELEMETRY</small><b>Session activity</b></div></div><div className="activity-metrics"><Metric icon={<CircleCheck size={14}/>} label="Frontend" value="Ready" tone="green"/><Metric icon={<Clock3 size={14}/>} label="Messages" value={String(messageCount).padStart(2,'0')} tone="cyan"/><Metric icon={<Gauge size={14}/>} label="Assistant" value={busy ? 'Working' : 'Idle'} tone="violet"/><Metric icon={<Signal size={14}/>} label="Connection" value="Local" tone="amber"/></div><div className="activity-end"><button onClick={onVoice}><AudioLines size={15}/> Voice interface</button><span><i/>No external services connected</span></div></div>;
}
function Metric({ icon, label, value, tone }: { icon: ReactNode; label: string; value: string; tone: string }) { return <div className={`activity-metric metric-${tone}`}><span>{icon}</span><small>{label}</small><b>{value}</b></div>; }
