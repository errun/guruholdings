import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import snapshot from '@/data-generated/snapshots/latest.json';
import check from '@/data-generated/freshness.json';
import { SharedMoves } from '@/components/consensus/SharedMoves';
import { localizedPath, shortManagerName, translate, type Locale } from '@/lib/i18n/site';
import { getViewFormatters } from '@/lib/sec13f-view';
import { getDataFreshness } from '@/lib/update-cadence';

const { sharedIncrease, sharedDecrease, quarter } = snapshot.consensus;

// Both lists can contain the same company. Each record already contains both sides.
const companies = new Map([...sharedIncrease, ...sharedDecrease].map(item => [item.companyId, item]));
const moves = Array.from(companies.values(), item => ({
  id: item.companyId,
  name: item.canonicalName || item.issuerName,
  code: item.canonicalTicker || 'CUSIP ' + (item.rawCusips.join(' / ') || item.cusip),
  changes: item.managers
    .filter(manager => manager.changeType !== 'unchanged')
    .map(manager => ({
      id: manager.managerId,
      action: manager.changeType,
      delta: manager.shareChange,
    })),
}));

export function HomePage({ locale }: { locale: Locale }) {
  const managers = snapshot.managers
    .filter(manager => manager.latestQuarter === quarter)
    .map(manager => ({ id: manager.id, name: manager.displayName, short: shortManagerName(locale, manager) }));
  const { formatQuarter, formatDateTime } = getViewFormatters(locale);
  const { checkedAt } = getDataFreshness(snapshot, check);

  return (
    <div className="shared-moves-home container pb-8 pt-6 sm:pt-10" data-testid="home-focus">
      <div className="mb-5">
        <p className="mb-2 font-mono text-xs font-medium tracking-wide text-primary">
          {formatQuarter(quarter)} · SEC 13F · {translate(locale, 'home.coverage', {
            current: managers.length, total: snapshot.managers.length,
          })}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
          {translate(locale, 'home.boardTitle')}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{translate(locale, 'home.boardRule')}</p>
      </div>

      <SharedMoves locale={locale} managers={managers} moves={moves} />

      <details id="tracked-managers" className="group mt-6 scroll-mt-20 border-y border-stone-300">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-4 font-medium marker:content-none">
          {translate(locale, 'home.search.managers')}
          <ChevronDown className="h-4 w-4 group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="grid gap-x-6 pb-4 sm:grid-cols-2 lg:grid-cols-3">
          {snapshot.managers.map(manager => (
            <Link key={manager.id} href={localizedPath(locale, '/live-13f/' + manager.id)} prefetch={false}
              className="flex items-center justify-between gap-3 border-t border-stone-200 py-3 text-sm text-primary hover:underline">
              {manager.displayName}
              <span className="shrink-0 font-mono text-xs text-muted-foreground">{formatQuarter(manager.latestQuarter)}</span>
            </Link>
          ))}
        </div>
      </details>
      <nav className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-primary">
        <Link prefetch={false} className="hover:underline" href={localizedPath(locale, '/live-13f?view=shared-increase#consensus-results')}>
          {translate(locale, 'home.consensus.viewAllIncrease')}
        </Link>
        <Link prefetch={false} className="hover:underline" href={localizedPath(locale, '/live-13f?view=shared-decrease#consensus-results')}>
          {translate(locale, 'home.consensus.viewAllDecrease')}
        </Link>
        <Link prefetch={false} className="hover:underline" href={localizedPath(locale, '/live-13f#explorer-search-title')}>
          {translate(locale, 'search.title')}
        </Link>
      </nav>
      <p className="mt-4 flex flex-wrap gap-x-4 text-xs leading-5 text-muted-foreground">
        <span>{translate(locale, 'signal.hero.generatedShort', { date: formatDateTime(snapshot.generatedAt) })}</span>
        {checkedAt && <span>{translate(locale, 'signal.hero.checkedShort', { date: formatDateTime(checkedAt) })}</span>}
      </p>
    </div>
  );
}
