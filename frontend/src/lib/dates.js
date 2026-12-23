function pad(n) {
  return String(n).padStart(2, "0");
}

/** A local date as YYYY-MM-DD, which is what date inputs and the API use. */
export function toDateString(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayISO() {
  return toDateString(new Date());
}

export function daysAgoISO(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toDateString(date);
}