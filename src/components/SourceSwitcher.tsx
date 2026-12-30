import { ChevronDown } from 'lucide-react';
import { SourceId, SOURCES } from '../lib/sources';

interface SourceSwitcherProps {
  activeSource: SourceId;
  onSourceChange: (id: SourceId) => void;
}

export default function SourceSwitcher({ activeSource, onSourceChange }: SourceSwitcherProps) {
  return (
    <div className="flex items-center gap-3">
      <span className="hidden text-sm text-white/60 lg:inline">Not playing? Try another source</span>
      <div className="relative">
        <select
          value={activeSource}
          onChange={(event) => onSourceChange(event.target.value as SourceId)}
          className="h-10 appearance-none rounded border border-white/30 bg-[#1a1a1a] pl-3 pr-9 text-sm font-semibold transition-colors hover:border-white"
          aria-label="Video source"
        >
          {SOURCES.map((source) => (
            <option key={source.id} value={source.id}>{source.name}</option>
          ))}
        </select>
        <ChevronDown size={16} className="pointer-events-none absolute right-3 top-3" aria-hidden />
      </div>
    </div>
  );
}
