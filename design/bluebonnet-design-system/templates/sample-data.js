// Sample data for the Bluebonnet templates. Invented wildflower field reports, not real observations.
// Day-of-year values are for a non-leap year: 86 is Mar 27, 96 is Apr 6.

export const YEARS = Array.from({ length: 27 }, (_, i) => 2000 + i);
const PEAK = [97, 95, 99, 94, 96, 93, 101, 95, 98, 92, 96, 104, 99, 103, 100, 94, 91, 95, 97, 93, 92, 96, 94, 90, 91, 92, 86];
const SPREAD = [6, 7, 5, 6, 8, 6, 7, 5, 6, 7, 6, 9, 8, 9, 7, 6, 5, 6, 7, 6, 5, 6, 6, 5, 6, 5, 6];
/** Median peak-bloom day each spring, with the middle half of county reports (lo–hi). */
export const peakByYear = YEARS.map((year, i) => ({ id: String(year), year, doy: PEAK[i], lo: PEAK[i] - SPREAD[i], hi: PEAK[i] + SPREAD[i] + 1 }));
export const NORMAL_DOY = 96; // average of 2000–2020 in this sample

export const COUNTIES = [
  // county, region, reports 2025, reports 2026, peak day 2025, peak day 2026, route miles, share of route in bloom at peak, preliminary
  ["Llano", "Hill Country", 118, 164, 95, 85, 38.2, 0.71, false],
  ["Burnet", "Hill Country", 97, 141, 96, 86, 21.0, 0.64, false],
  ["Washington", "Brazos Valley", 104, 122, 94, 86, 44.7, 0.66, false],
  ["Gillespie", "Hill Country", 88, 109, 97, 87, 26.3, 0.58, false],
  ["Blanco", "Hill Country", 61, 83, 95, 86, 17.9, 0.55, false],
  ["Brazos", "Brazos Valley", 72, 80, 95, 88, 31.5, 0.52, false],
  ["Ellis", "North Texas", 66, 71, 101, 93, 12.5, 0.41, false],
  ["Kendall", "Hill Country", 40, 58, 96, 88, 15.6, 0.49, true],
  ["Hays", "Central", 44, 57, 93, 86, 11.0, 0.47, false],
  ["Williamson", "Central", 47, 52, 95, 89, 14.1, 0.36, false],
  ["Travis", "Central", 53, 49, 93, 87, 9.4, 0.38, false],
  ["Navarro", "North Texas", 38, 44, 102, 95, 18.0, 0.33, false],
].map(([county, region, r2025, r2026, peak2025, peak2026, miles, bloom, prelim]) => ({ id: county, county, region, r2025, r2026, peak2025, peak2026, miles, bloom, prelim }));

export const REGIONS = ["Hill Country", "Brazos Valley", "North Texas", "Central"];
export const WEEKS = ["Feb 23", "Mar 2", "Mar 9", "Mar 16", "Mar 23", "Mar 30", "Apr 6", "Apr 13", "Apr 20", "Apr 27"];
const WEEKLY = {
  "Hill Country": [8, 21, 46, 88, 131, 118, 74, 41, 22, 6],
  "Brazos Valley": [4, 12, 25, 47, 61, 33, 11, 5, 2, 2],
  "North Texas": [1, 3, 7, 14, 22, 30, 22, 9, 5, 2],
  Central: [6, 15, 29, 41, 32, 18, 8, 5, 3, 1],
};
export const weekly = REGIONS.flatMap((region) => WEEKLY[region].map((n, i) => ({ id: `${region}-${WEEKS[i]}`, region, week: WEEKS[i], i, reports: n })));

/** Reports per region, 2025 and 2026. */
export const regionTotals = REGIONS.map((region) => {
  const rows = COUNTIES.filter((c) => c.region === region);
  return { region, r2025: rows.reduce((s, c) => s + c.r2025, 0), r2026: rows.reduce((s, c) => s + c.r2026, 0) };
});

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Day of year (non-leap) to "Mar 27". */
export function doyLabel(doy) {
  const d = new Date(2025, 0, doy);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}
