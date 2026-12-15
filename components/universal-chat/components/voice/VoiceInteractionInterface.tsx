import { useState } from 'react';
import { AudioLines, Mic, MicOff, X } from 'lucide-react';
import { IconButton } from '../ui/IconButton';

export function VoiceInteractionInterface({ onClose, onNotify }: { onClose: () => void; onNotify: (message: string) => void }) {
  const [active, setActive] = useState(false);
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><section className="voice-window" role="dialog" aria-modal="true" aria-labelledby="voice-title"><header><span className="voice-mark"><AudioLines size={17}/></span><div><small>VOICE INTERFACE</small><h2 id="voice-title">Speak freely.</h2></div><IconButton label="Close voice interface" onClick={onClose}><X size={17}/></IconButton></header><div className={`voice-orbit ${active ? 'voice-active' : ''}`}><i/><i/><i/><span><AudioLines size={28}/></span></div><p>{active ? 'Listening preview · no audio is sent' : 'Voice interaction is ready for your integration.'}</p><button className={`voice-toggle ${active ? 'voice-stop' : ''}`} onClick={() => { setActive(v => !v); onNotify(active ? 'Voice preview stopped' : 'Voice preview activated — microphone integration comes later'); }}>{active ? <MicOff size={17}/> : <Mic size={17}/>} {active ? 'Stop preview' : 'Start voice preview'}</button><small className="voice-footnote">LOCAL UI PREVIEW · NO RECORDING OR NETWORK CONNECTION</small></section></div>;
}
