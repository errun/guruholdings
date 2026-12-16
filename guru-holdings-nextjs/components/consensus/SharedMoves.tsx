'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, ChevronDown, SlidersHorizontal } from 'lucide-react';
import { localizedPath, translate, type Locale } from '@/lib/i18n/site';
import { getViewFormatters } from '@/lib/sec13f-view';

type Manager = { id: string; name: string; short: string };
type Change = { id: string; action: string; delta: number };
type Move = { id: string; name: string; code: string; changes: Change[] };
type Side = 'increase' | 'decrease';
const directions = ['increase', 'decrease'] as const;
const pageSize = 8;

function sides(move: Move) {
  return {
    increase: move.changes.filter(change => change.action === 'increase' || change.action === 'new'),
    decrease: move.changes.filter(change => change.action === 'decrease' || change.action === 'exit'),
  };
}

export function SharedMoves({ locale, managers, moves }: {
  locale: Locale;
  managers: Manager[];
  moves: Move[];
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [view, setView] = useState<Side | 'all'>('all');
  const [limit, setLimit] = useState(pageSize);
  const { changeName, formatSignedNumber } = getViewFormatters(locale);
  const names = new Map(managers.map(manager => [manager.id, manager.short]));
  const fullNames = new Map(managers.map(manager => [manager.id, manager.name]));
  const matches = (changes: Change[]) => changes.length >= 2 &&
    selected.every(id => changes.some(change => change.id === id));

  // Match every selected manager on the same side. Keep the other side visible for context.
  const results = moves.map(move => {
    const groups = sides(move);
    const increase = matches(groups.increase) ? groups.increase.length : 0;
    const decrease = matches(groups.decrease) ? groups.decrease.length : 0;
    return { move, groups, increase, decrease, all: Math.max(increase, decrease) };
  });
  const filters = [
    { key: 'all', label: translate(locale, 'common.all') },
    { key: 'increase', label: translate(locale, 'home.sharedIncrease') },
    { key: 'decrease', label: translate(locale, 'home.sharedDecrease') },
  ] as const;
  const visible = results.filter(row => row[view] > 0).sort((a, b) => b[view] - a[view]);

  function selectManagers(ids: string[]) {
    setSelected(ids);
    setLimit(pageSize);
  }

  return (
    <section aria-label={translate(locale, 'home.consensus.title')} data-analytics-section="consensus">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-slate-400">
        <div className="flex max-w-full items-stretch gap-3 sm:gap-6">
          {filters.map(filter => (
            <button key={filter.key} type="button" aria-pressed={view === filter.key}
              onClick={() => { setView(filter.key); setLimit(pageSize); }}
              className="border-b-[3px] border-transparent py-3 text-sm font-medium text-slate-600 hover:text-primary aria-pressed:border-primary aria-pressed:text-primary">
              {filter.label} <span className="font-mono text-xs">{results.filter(row => row[filter.key]).length}</span>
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
      <div className="hidden grid-cols-[1fr_1.3fr_1.3fr_1rem] gap-5 px-4 py-3 text-xs font-medium text-slate-600 md:grid">
        <span>{translate(locale, 'common.company')}</span>
        <span>{translate(locale, 'home.upLabel')}</span>
        <span>{translate(locale, 'home.downLabel')}</span>
      </div>
      <div className="divide-y divide-stone-200 border-b border-stone-300 bg-white">
        {visible.slice(0, limit).map(({ move, groups, increase, decrease }) => (
          <details key={move.id} data-consensus-company={move.id}
            data-analytics-signal={view === 'decrease' || (view === 'all' && decrease > increase) ? 'shared_decrease' : 'shared_increase'}
            data-analytics-entity={move.id} className="group">
            <summary className="grid cursor-pointer list-none grid-cols-[1fr_1rem] items-start gap-x-3 gap-y-2 px-3 py-4 marker:content-none hover:bg-stone-50 group-open:bg-slate-50 md:grid-cols-[1fr_1.3fr_1.3fr_1rem] md:gap-5 md:px-4">
              <span className="min-w-0">
                <span className="block break-words text-[15px] font-semibold leading-5 text-slate-950">{move.name}</span>
                <span className="mt-1 block font-mono text-xs text-muted-foreground">{move.code}</span>
              </span>
              {directions.map(side => {
                const up = side === 'increase';
                const Icon = up ? ArrowUpRight : ArrowDownRight;
                const changes = groups[side];
                return (
                  <span key={side} className="col-span-2 flex items-start gap-2 empty:hidden md:col-span-1 md:empty:block">
                    {changes.length > 0 && <>
                      <span className={'flex min-w-10 shrink-0 items-center gap-0.5 font-mono font-semibold ' + (up ? 'text-emerald-700' : 'text-red-700')}>
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        <span className="text-xs font-medium md:sr-only">{translate(locale, up ? 'change.increase' : 'change.decrease')}</span>
                        {changes.length}
                      </span>
                      <span className="text-sm leading-6 text-slate-700">
                        {changes.map((change, index) => (
                          <span key={change.id}>
                            {index > 0 && <span className="text-stone-400"> · </span>}
                            <span title={fullNames.get(change.id)} className={selected.includes(change.id) ? 'font-semibold text-primary underline' : ''}>{names.get(change.id)}</span>
                          </span>
                        ))}
                      </span>
                    </>}
                  </span>
                );
              })}
              <ChevronDown className="col-start-2 row-start-1 h-4 w-4 text-slate-500 group-open:rotate-180 md:col-start-4" aria-hidden="true" />
            </summary>
            <div className="border-t border-stone-200 bg-slate-50 px-3 pb-3 pt-1 md:px-4">
              <div className="mb-1 text-right text-xs text-muted-foreground">{translate(locale, 'common.shareChange')}</div>
              {[...groups.increase, ...groups.decrease].map(change => (
                <div key={change.id} className="grid grid-cols-[1fr_auto_auto] items-center gap-3 border-t border-slate-200 py-2 text-sm md:grid-cols-[1fr_10rem_10rem]">
                  <Link prefetch={false} href={localizedPath(locale, '/live-13f/' + change.id)}
                    className="text-primary underline underline-offset-4">{fullNames.get(change.id)}</Link>
                  <span>{changeName(change.action)}</span>
                  <span className="text-right font-mono text-xs sm:text-sm">{formatSignedNumber(change.delta)}</span>
                </div>
              ))}
            </div>
          </details>
        ))}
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
