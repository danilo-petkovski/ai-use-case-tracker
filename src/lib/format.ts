/** Hours as shown in lists and on the dashboard: at most 2 decimals, no trailing zeros. */
export function formatHours(hours: number): string {
  return Number(hours).toLocaleString(undefined, { maximumFractionDigits: 2 })
}
