/** One way to write a date everywhere: 1 Mar 2026 */
export const shortDate = (date: string) =>
  new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
