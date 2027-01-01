import { Link } from 'react-router-dom';
import Row from './Row';
import { SERVICES } from '../lib/discover';
import { getImageUrl } from '../lib/tmdb';

/** Shortcuts to what each streaming service offers. */
export default function ServicesRow() {
  return (
    <Row title="Browse by Streaming Service" className="media-row--services">
      {SERVICES.map((service) => (
        <Link key={service.slug} to={`/service/${service.slug}`} className="service-tile">
          <img src={getImageUrl(service.logo, 'w185')} alt="" loading="lazy" className="h-11 w-11 rounded-lg md:h-14 md:w-14" />
          <span className="truncate text-xs font-semibold md:text-sm">{service.name}</span>
        </Link>
      ))}
    </Row>
  );
}
