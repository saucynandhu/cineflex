import { useMemo } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import BrowsePage from '../components/BrowsePage';
import { getService, serviceParams } from '../lib/discover';
import { getImageUrl } from '../lib/tmdb';

/** Everything on one streaming service. */
export default function Service() {
  const service = getService(useParams().slug);
  const base = useMemo(() => service && serviceParams(service), [service]);
  if (!service) return <Navigate to="/" replace />;
  return (
    <BrowsePage
      key={service.slug}
      type="tv"
      switchable
      title={service.name}
      heading={(
        <div className="flex items-center gap-4">
          <img src={getImageUrl(service.logo, 'w185')} alt="" className="h-12 w-12 rounded-lg" />
          <div>
            <h1 className="text-2xl font-bold md:text-4xl">{service.name}</h1>
            <p className="text-xs text-white/60">Based on the US catalogue</p>
          </div>
        </div>
      )}
      base={base}
      hideFilters={['service']}
    />
  );
}
