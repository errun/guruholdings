type Filing = { reportDate: string; filingDate: string };

// SEC Form 13F FAQ 25. Use published US dates only (weekends and holidays shift deadlines).
export const filingCalendarUrl = 'https://www.sec.gov/rules-regulations/staff-guidance/frequently-asked-questions-about-form-13f';
const deadlines: Record<string, string> = {
  '2026Q1': '2026-05-15', '2026Q2': '2026-08-14', '2026Q3': '2026-11-16', '2026Q4': '2027-02-16',
  '2027Q1': '2027-05-17', '2027Q2': '2027-08-16', '2027Q3': '2027-11-15', '2027Q4': '2028-02-14',
  '2028Q1': '2028-05-15', '2028Q2': '2028-08-14', '2028Q3': '2028-11-14', '2028Q4': '2029-02-14',
};

export function nextFilingDeadline(quarter: string) {
  const parts = /^(\d{4})Q([1-4])$/.exec(quarter);
  if (!parts) return null;
  const q = Number(parts[2]);
  const year = Number(parts[1]) + (q === 4 ? 1 : 0);
  return deadlines[`${year}Q${q % 4 + 1}`] ?? null;
}
type Snapshot = { latestQuarter: string; generatedAt: string; dataFingerprint: string;
  managers: { latestQuarter: string; latestFiling: Filing }[] };
type Check = { checkedAt: string; dataFingerprint: string; latestQuarter: string; verifiedManagerCount: number };

// A scheduled date is an intention. Only successful, matching source verification
// may be presented as evidence that the site's holdings were checked.
export function getDataFreshness(snapshot: Snapshot, check: Check) {
  const currentManagers = snapshot.managers.filter(m => m.latestQuarter === snapshot.latestQuarter);
  const filings = currentManagers.map(m => m.latestFiling.filingDate).filter(Boolean).sort();
  const matches = check.dataFingerprint === snapshot.dataFingerprint && check.latestQuarter === snapshot.latestQuarter &&
    check.verifiedManagerCount === snapshot.managers.length && Number.isFinite(Date.parse(check.checkedAt)) &&
    Date.parse(check.checkedAt) >= Date.parse(snapshot.generatedAt);
  return {
    checkedAt: matches ? check.checkedAt : null,
    reportDate: currentManagers[0]?.latestFiling.reportDate || null,
    filingStart: filings[0] || null,
    filingEnd: filings.at(-1) || null,
    currentManagerCount: currentManagers.length,
    managerCount: snapshot.managers.length,
  };
}
