/** Turns an Axios/FastAPI error into a message a person can read. */
export function getErrorMessage(err, fallback = "Something went wrong. Try again.") {
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg.replace(/^Value error, /, "");
  return fallback;
}