import { ChevronDown } from 'lucide-react';
import { Season } from '../../types/tmdb';

interface SeasonSelectProps {
  seasons: Season[];
  value: number;
  onChange: (season: number) => void;
}

export default function SeasonSelect({ seasons, value, onChange }: SeasonSelectProps) {
  if (seasons.length === 0) return <span className="font-bold">Season {value}</span>;
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label="Season"
        className="h-11 appearance-none rounded border border-[#4d4d4d] bg-[#242424] pl-4 pr-10 text-base font-bold transition-colors hover:bg-[#2f2f2f]"
      >
        {seasons.map((season) => (
          <option key={season.id} value={season.season_number}>Season {season.season_number}</option>
        ))}
      </select>
      <ChevronDown size={18} className="pointer-events-none absolute right-3 top-3.5" aria-hidden />
    </div>
  );
}
