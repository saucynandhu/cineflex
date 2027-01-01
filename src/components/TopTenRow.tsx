import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { RowError } from './MediaRow';
import Row from './Row';
import { useRowData } from '../hooks/useRowData';
import { getDetailPath, getMediaType, getTitle } from '../lib/media';
import { getImageUrl } from '../lib/tmdb';
import { MediaBase } from '../types/tmdb';

/** Ten titles with their rank drawn behind the poster. */
export default function TopTenRow({ title, fetchFn }: { title: string; fetchFn: () => Promise<MediaBase[]> }) {
  const sectionRef = useRef<HTMLElement>(null);
  const { data, failed, retry } = useRowData(sectionRef, fetchFn);
  const items = data?.filter((item) => item.poster_path).slice(0, 10);

  if (items?.length === 0) return null;
  return (
    <Row title={title} contentKey={data} busy={!items} sectionRef={sectionRef} className="media-row--top" notice={failed ? <RowError onRetry={retry} /> : undefined}>
      {items
        ? items.map((item, i) => <TopTenCard key={`${item.media_type}-${item.id}`} item={item} rank={i + 1} />)
        : Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="top-card" aria-hidden><div className="top-card__poster animate-pulse bg-[#1f1f1f]" /></div>
        ))}
    </Row>
  );
}

function TopTenCard({ item, rank }: { item: MediaBase; rank: number }) {
  const type = getMediaType(item);
  return (
    <article className="top-card">
      <Link to={getDetailPath(type, item.id)} className="absolute inset-0 rounded" aria-label={`${rank}. ${getTitle(item)}`}>
        <svg viewBox={rank === 10 ? '0 0 124 150' : '0 0 90 150'} className="top-card__rank" aria-hidden>
          <text x="50%" y="146" textAnchor="middle">{rank}</text>
        </svg>
        <span className="top-card__poster sheen">
          <img src={getImageUrl(item.poster_path, 'w342')} alt="" loading="lazy" decoding="async" />
          <span className="card__shade" />
          <span className="card__info"><span className="card__name">{getTitle(item)}</span></span>
        </span>
      </Link>
    </article>
  );
}
