import type { Locale } from '@/lib/i18n/site';

type Price = { symbol: string; source?: string; low: number; high: number; estimate: number };
export type MarketSnapshot = {
  quarter: string;
  quotes: Record<string, Price[]>;
};

const labels = {
  zh: {
    range: '季度价格区间', reference: '季度参考价（估算）',
    note: '参考价按每日收盘价和成交量加权估算，不代表机构买入成本。',
    missing: '暂无可核实的当季行情', source: '东方财富',
  },
  en: {
    range: 'Quarterly range', reference: 'Est. quarter price',
    note: 'Daily closes weighted by trading volume. Actual fund purchase prices are undisclosed.',
    missing: 'No verified prices for this quarter', source: 'Eastmoney',
  },
  ja: {
    range: '四半期の値幅', reference: '参考価格（推定）',
    note: '参考価格は日々の終値を出来高で加重平均した推定値です。機関の購入価格は開示されていません。',
    missing: '今期の価格データは未確認です', source: 'Eastmoney',
  },
  ko: {
    range: '분기 가격 범위', reference: '분기 참고가(추정)',
    note: '일별 종가를 거래량으로 가중평균한 추정치이며 기관의 실제 매입가는 공개되지 않습니다.',
    missing: '해당 분기 시세 미확인', source: 'Eastmoney',
  },
};

function usd(n: number) {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function MarketPrices({ market, company, locale }: {
  market: MarketSnapshot; company: string; locale: Locale;
}) {
  const rows = market.quotes[company];
  const t = labels[locale];
  if (!rows?.length) return <p className="mb-3 text-xs text-slate-500">{t.missing}</p>;

  const fields = [market.quarter, t.range, t.reference];
  return (
    <div className="mb-4 mt-1 rounded-md border border-slate-200 bg-white px-3 py-2.5 text-sm tabular-nums" data-market>
      <div className="hidden grid-cols-[0.65fr_1.25fr_1fr] gap-x-3 text-right text-xs text-slate-500 md:grid">
        {fields.map((label, i) => <span key={label} className={i === 0 ? 'text-left' : ''}>{label}</span>)}
      </div>
      {rows.map(({ symbol, low, high, estimate }) => (
        <div key={symbol} data-price-symbol={symbol}
          className="grid gap-x-3 gap-y-1.5 py-1.5 md:grid-cols-[0.65fr_1.25fr_1fr] md:items-baseline md:text-right">
          <div className="flex items-center justify-between text-left font-semibold text-primary">
            {symbol}<span className="text-xs font-normal text-slate-500 md:hidden">{market.quarter}</span>
          </div>
          {[usd(low) + ' – ' + usd(high), '≈ ' + usd(estimate)].map((value, i) => (
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 md:block" key={fields[i + 1]}>
              <span className="text-xs text-slate-500 md:hidden">{fields[i + 1]}</span>
              <span className="font-medium text-slate-900">{value}</span>
            </div>
          ))}
        </div>
      ))}
      <p className="mt-1 border-t border-slate-100 pt-1.5 text-xs leading-5 text-slate-500">
        {t.note}
        <span className="ml-1">{rows[0].source === 'yahoo' ? 'Yahoo Finance' : t.source}</span>
      </p>
    </div>
  );
}
