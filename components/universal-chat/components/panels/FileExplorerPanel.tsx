import { FileCode2, FileImage, FileText, FolderOpen, Plus, Search } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';

export function FileExplorerPanel({ files, onAddFiles }: { files: string[]; onAddFiles: (files: File[]) => void }) {
  const [query, setQuery] = useState(''); const inputId = 'workspace-file-picker';
  const visible = useMemo(() => files.filter(name => name.toLowerCase().includes(query.toLowerCase())), [files, query]);
  return <div className="file-explorer"><PanelHeading icon={<FolderOpen size={15}/>} eyebrow="LOCAL CONTEXT" title="File explorer"/><label className="panel-search"><Search size={14}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Filter files"/></label><div className="file-list">{visible.length ? visible.map((file, index) => <div className="file-row" key={`${file}-${index}`}>{fileIcon(file)}<span><b>{file}</b><small>Attached to this workspace</small></span><i/></div>) : <div className="file-empty"><FolderOpen size={24}/><b>{files.length ? 'No matching files' : 'No files yet'}</b><small>Files stay in this local preview.</small></div>}</div><label className="file-add" htmlFor={inputId}><Plus size={15}/> Add files<input id={inputId} type="file" multiple hidden onChange={e => { if(e.currentTarget.files) onAddFiles(Array.from(e.currentTarget.files)); e.currentTarget.value=''; }}/></label></div>;
}
function fileIcon(name: string) { const ext = name.split('.').pop()?.toLowerCase(); return ext && ['png','jpg','jpeg','gif','webp','svg'].includes(ext) ? <FileImage size={16}/> : ext && ['ts','tsx','js','jsx','json','css','html','py'].includes(ext) ? <FileCode2 size={16}/> : <FileText size={16}/>; }
function PanelHeading({ icon, eyebrow, title }: { icon: ReactNode; eyebrow: string; title: string }) { return <div className="panel-title"><span>{icon}</span><div><small>{eyebrow}</small><h2>{title}</h2></div></div>; }
