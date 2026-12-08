function encode(object) {
  return btoa(JSON.stringify(object))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/** A login token for tests. Use a negative lifetime to get an expired one. */
export function makeToken(userId = "user1", lifetimeSeconds = 3600) {
  const exp = Math.floor(Date.now() / 1000) + lifetimeSeconds;
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: userId, exp })}.signature`;
}