'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, ChevronDown, SlidersHorizontal } from 'lucide-react';
import { localizedPath, translate, type Locale } from '@/lib/i18n/site';
import { getViewFormatters } from '@/lib/sec13f-view';
import { MarketPrices, type MarketSnapshot } from './MarketPrices';

type Manager = { id: string; name: string; short: string; filed: string };
type Change = { id: string; action: string; delta: number; previous: number };
type Move = { id: string; name: string; code: string; changes: Change[] };
type Category = 'increase' | 'decrease' | 'divergent';
const directions = ['increase', 'decrease'] as const;
const pageSize = 8;

function sides(move: Move) {
  return {
    flat: move.changes.filter(change => change.action === 'unchanged'),
    increase: move.changes.filter(change => change.action === 'increase' || change.action === 'new'),
    decrease: move.changes.filter(change => change.action === 'decrease' || change.action === 'exit'),
  };
}

export function SharedMoves({ locale, managers, moves, market }: {
  locale: Locale;
  managers: Manager[];
  moves: Move[];
  market?: MarketSnapshot;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [view, setView] = useState<Category | 'all'>('all');
  const [limit, setLimit] = useState(pageSize);
  // Keep price markup out of the initial HTML. The snapshot is already local.
  const [showPrices, setShowPrices] = useState(false);
  const { changeName, formatSignedNumber, formatNumber, formatPercent } = getViewFormatters(locale);
  const names = new Map(managers.map(manager => [manager.id, manager.short]));
  const fullNames = new Map(managers.map(manager => [manager.id, manager.name]));
  const filed = new Map(managers.map(manager => [manager.id, manager.filed]));
  const sharesPct = (delta: number, previous: number) => {
    if (!previous) return delta > 0 ? changeName('new') : '—';
    const value = 100 * delta / previous;
    if (value && Math.abs(value) < 0.01) return (value < 0 ? '−' : '+') + '<0.01%';
    return value ? formatPercent(value) : '0%';
  };
  const matches = (changes: Change[]) => changes.length >= 2 &&
    selected.every(id => changes.some(change => change.id === id));

  // Selection narrows the stock universe, never the evidence used for classification.
  const results = moves.map(move => {
    const groups = sides(move);
    const up = groups.increase.length;
    const down = groups.decrease.length;
    const category: Category = up && down ? 'divergent' : up ? 'increase' : 'decrease';
    const rank = Math.max(matches(groups.increase) ? up : 0, matches(groups.decrease) ? down : 0);
    return { move, groups, category, rank };
  }).filter(row => row.rank > 0).sort((a, b) => b.rank - a.rank);
  const filters = [
    { key: 'all', label: translate(locale, 'common.all') },
    { key: 'increase', label: translate(locale, 'home.onlyUp') },
    { key: 'decrease', label: translate(locale, 'home.onlyDown') },
    { key: 'divergent', label: translate(locale, 'home.split') },
  ] as const;
  const visible = view === 'all' ? results : results.filter(row => row.category === view);

  function selectManagers(ids: string[]) {
    setSelected(ids);
    setLimit(pageSize);
  }

  return (
    <section aria-label={translate(locale, 'home.consensus.title')} data-analytics-section="consensus">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-slate-400">
        <div className="grid w-full grid-cols-4 items-stretch gap-1 sm:flex sm:w-auto sm:gap-6">
          {filters.map(filter => (
            <button key={filter.key} type="button" aria-pressed={view === filter.key}
              onClick={() => { setView(filter.key); setLimit(pageSize); }}
              className="border-b-[3px] border-transparent py-2 text-xs font-semibold sm:py-3 sm:text-sm text-slate-600 hover:text-primary aria-pressed:border-primary aria-pressed:text-primary">
              {filter.label} <span className="mt-1 block font-mono text-sm sm:mt-0 sm:inline sm:text-xs">
                {filter.key === 'all' ? results.length : results.filter(row => row.category === filter.key).length}
              </span>
            </button>
          ))}
        </div>
        <details className="group w-full pb-2 sm:w-auto sm:pb-0 sm:open:w-full">
          <summary className="flex w-fit cursor-pointer list-none items-center gap-2 py-2 text-sm font-medium text-primary marker:content-none">
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            {selected.length ? selected.map(id => names.get(id)).join(' · ') : translate(locale, 'home.pickManagers')}
            <ChevronDown className="h-4 w-4 shrink-0 group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="mb-3 border-t border-stone-200 pt-3">
            <p className="mb-2 text-xs leading-5 text-muted-foreground">{translate(locale, 'home.pickHint')}</p>
            <div className="grid grid-cols-2 gap-x-4 lg:grid-cols-4">
              {managers.map(manager => (
                <label key={manager.id} title={manager.name} className="flex cursor-pointer items-center gap-2 py-2 text-sm">
                  <input type="checkbox" className="h-4 w-4 accent-primary" checked={selected.includes(manager.id)}
                    onChange={event => selectManagers(event.target.checked
                      ? [...selected, manager.id] : selected.filter(id => id !== manager.id))} />
                  {manager.short}
                </label>
              ))}
            </div>
            <button type="button" disabled={!selected.length} className="py-2 text-sm font-medium text-primary underline disabled:opacity-40"
              onClick={() => selectManagers([])}>{translate(locale, 'search.clear')}</button>
          </div>
        </details>
      </div>
      <p className="py-2 text-xs leading-5 text-muted-foreground">{translate(locale, 'home.rule')}</p>
      <div className="hidden grid-cols-[1.2fr_1fr_0.9fr_1.7fr_1rem] gap-5 border-t border-stone-200 px-4 py-3 text-xs font-medium text-slate-600 lg:grid">
        <span>{translate(locale, 'common.company')}</span>
        <span>{translate(locale, 'home.breadth')}</span>
        <span>{translate(locale, 'home.impact')}</span>
        <span>{translate(locale, 'common.managers')}</span>
      </div>
      <div className="divide-y divide-stone-200 border-b border-stone-300 bg-white">
        {visible.slice(0, limit).map(({ move, groups, category }) => {
          // Filtering selects companies, never a subset of their total holdings.
          const up = groups.increase.length;
          const down = groups.decrease.length;
          const active = up + down;
          const previous = move.changes.reduce((sum, c) => sum + c.previous, 0);
          const net = move.changes.reduce((sum, c) => sum + c.delta, 0);
          const mismatch = (up - down) * net < 0;
          const p = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 })
            .format(Math.max(up, down) / active);
          const tone = (n: number) => n > 0 ? 'text-emerald-700' : n < 0 ? 'text-red-700' : 'text-slate-700';
          return (
            <details key={move.id} data-consensus-company={move.id}
              onToggle={showPrices ? undefined : event => {
                if (event.currentTarget.open) setShowPrices(true);
              }}
              data-consensus-category={category} data-analytics-signal={`shared_${category}`}
              data-analytics-entity={move.id} className="group">
              <summary className="grid cursor-pointer list-none grid-cols-[1.2fr_1fr_1rem] items-center gap-x-2 gap-y-3 px-3 py-4 marker:content-none hover:bg-stone-50 group-open:bg-slate-50 lg:grid-cols-[1.2fr_1fr_0.9fr_1.7fr_1rem] lg:gap-5 lg:px-4">
                <span className="col-span-2 min-w-0 lg:col-span-1">
                  <span className="block break-words text-[15px] font-semibold leading-5 text-slate-950">{move.name}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">{move.code}</span>
                    {category === 'divergent' && view === 'all' && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900">{translate(locale, 'home.split')}</span>
                    )}
                  </span>
                </span>
                <span>
                  <span data-direction className={'block font-semibold tabular-nums ' + tone(up - down)}>
                    {up === down ? translate(locale, 'home.tie') : translate(locale, up > down ? 'home.rise' : 'home.fall', { p })}
                  </span>
                  <span aria-hidden="true" className="my-1.5 flex h-1.5 w-full max-w-40 overflow-hidden rounded-full">
                    <span className="bg-emerald-600" style={{ width: (up * 100 / active) + '%' }} />
                    <span className="flex-1 bg-red-500" />
                  </span>
                  <span className="block text-xs leading-5 text-slate-600">
                    {translate(locale, 'home.tally', { up, down, flat: groups.flat.length })}
                  </span>
                </span>
                <span className="col-span-2 text-right lg:col-span-1 lg:text-left">
                  <span className="block text-xs text-muted-foreground lg:hidden">{translate(locale, 'home.impact')}</span>
                  <span data-net className={'block text-lg font-semibold tabular-nums ' + tone(net)}>{sharesPct(net, previous)}</span>
                  {mismatch
                    ? <span data-divergence className="inline-block rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900">{translate(locale, 'home.mixed')}</span>
                    : <span className="block font-mono text-xs text-slate-600">{formatSignedNumber(net)}</span>}
                </span>
                <span className="col-span-3 space-y-1 lg:col-span-1">
                  {directions.map(side => {
                    const positive = side === 'increase';
                    const Icon = positive ? ArrowUpRight : ArrowDownRight;
                    const changes = groups[side];
                    if (!changes.length) return null;
                    return (
                      <span key={side} className="flex items-start gap-2 text-sm leading-5">
                        <span className={'flex shrink-0 items-center gap-1 font-medium ' + tone(positive ? 1 : -1)}>
                          <Icon className="h-4 w-4" aria-hidden="true" />
                          {translate(locale, positive ? 'change.increase' : 'change.decrease')}
                        </span>
                        <span className="text-slate-700">
                          {changes.map((change, index) => (
                            <span key={change.id}>
                              {index > 0 && <span className="text-stone-400"> · </span>}
                              <span title={fullNames.get(change.id)} className={selected.includes(change.id) ? 'font-semibold text-primary underline' : ''}>{names.get(change.id)}</span>
                            </span>
                          ))}
                        </span>
                      </span>
                    );
                  })}
                </span>
                <ChevronDown className="col-start-3 row-start-1 h-4 w-4 text-slate-500 group-open:rotate-180 lg:col-start-5" aria-hidden="true" />
              </summary>
              <div className="border-t border-stone-200 bg-slate-50 px-3 pb-3 pt-2 lg:px-4">
                <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2 text-sm font-medium tabular-nums">
                  <span>{translate(locale, 'home.totals')}　{formatNumber(previous)} → {formatNumber(previous + net)}</span>
                  <span>{translate(locale, 'home.net')}　{formatSignedNumber(net)}</span>
                </div>
                {market && showPrices && (
                  <MarketPrices market={market} company={move.id} locale={locale} />
                )}
                <div className="hidden grid-cols-[minmax(0,1fr)_8rem_8rem_8rem_9rem] gap-3 pb-2 text-right text-xs text-muted-foreground md:grid">
                  <span className="text-left">{translate(locale, 'common.managers')}</span>
                  <span>{translate(locale, 'common.filingDate')}</span>
                  <span />
                  <span>{translate(locale, 'home.pct')}</span>
                  <span>{translate(locale, 'common.shareChange')}</span>
                </div>
                {[...groups.increase, ...groups.decrease].map(change => (
                  <div key={change.id} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-2 gap-y-1 border-t border-slate-200 py-2 text-right text-sm md:grid-cols-[minmax(0,1fr)_8rem_8rem_8rem_9rem] md:gap-3">
                    <Link prefetch={false} href={localizedPath(locale, '/live-13f/' + change.id)}
                      className="col-span-2 text-left text-primary underline underline-offset-4 md:col-span-1">{fullNames.get(change.id)}</Link>
                    <time className="text-xs tabular-nums text-slate-600" dateTime={filed.get(change.id)}>{filed.get(change.id)}</time>
                    <span className="text-left md:text-right">{changeName(change.action)}</span>
                    <span data-relative className={'font-semibold tabular-nums ' + tone(change.delta)}>{change.previous ? sharesPct(change.delta, change.previous) : '—'}</span>
                    <span className="font-mono text-xs sm:text-sm">{formatSignedNumber(change.delta)}</span>
                  </div>
                ))}
              </div>
            </details>
          );
        })}
      </div>
      {visible.length === 0 && (
        <p role="status" className="py-8 text-center text-sm text-muted-foreground">
          {translate(locale, 'home.noMatches')}
          <button type="button" className="ml-3 text-primary underline" onClick={() => { selectManagers([]); setView('all'); }}>
            {translate(locale, 'search.clear')}
          </button>
        </p>
      )}
      {visible.length > limit && (
        <button type="button" onClick={() => setLimit(limit + pageSize)}
          className="w-full py-4 text-sm font-medium text-primary hover:underline">
          {translate(locale, 'home.showMore', { count: Math.min(visible.length - limit, pageSize) })}
        </button>
      )}
    </section>
  );
}
