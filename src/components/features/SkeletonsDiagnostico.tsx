import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

/** Placeholders com o formato dos 4 cartões de insight (título + linhas de texto). */
export function SkeletonsDiagnostico() {
  return (
    <div className="flex flex-col gap-4" data-testid="skeletons-diagnostico">
      {[0, 1, 2, 3].map((indice) => (
        <div
          key={indice}
          data-testid="skeleton-cartao"
          className="rounded-lg border border-borda bg-superficie p-4"
        >
          <Skeleton width="40%" height={24} />
          <div className="mt-3">
            <Skeleton count={3} />
          </div>
        </div>
      ))}
    </div>
  );
}
