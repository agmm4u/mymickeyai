export function Toggle({ value, onChange, label }: { value: boolean; onChange: (value: boolean) => void; label: string }) {
  return <button role="switch" aria-checked={value} aria-label={label} className={`toggle ${value ? 'toggle-on' : ''}`} onClick={() => onChange(!value)}><span /></button>;
}
