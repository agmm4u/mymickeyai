import { BarChart3, Braces, Compass, FileSearch, WandSparkles } from 'lucide-react';

const tools = [
  { icon: WandSparkles, name: 'Idea spark', detail: 'Generate a first step' },
  { icon: Braces, name: 'Code workspace', detail: 'Structure a technical task' },
  { icon: FileSearch, name: 'Document review', detail: 'Explore an attached file' },
  { icon: Compass, name: 'Research map', detail: 'Organize questions to explore' },
  { icon: BarChart3, name: 'Data companion', detail: 'Plan an analysis' },
];
export function ContextualToolsPanel({ onNotify }: { onNotify: (message: string) => void }) {
  return <div className="context-tools"><div className="panel-title"><span><WandSparkles size={15}/></span><div><small>WORKSPACE EXTENSIONS</small><h2>Contextual tools</h2></div></div><p className="panel-intro">Local UI cards ready for future feature mapping.</p>{tools.map(({ icon: Icon, name, detail }) => <button className="context-tool" key={name} onClick={() => onNotify(`${name} is a frontend placeholder.`)}><span><Icon size={15}/></span><span><b>{name}</b><small>{detail}</small></span><i>↗</i></button>)}</div>;
}
