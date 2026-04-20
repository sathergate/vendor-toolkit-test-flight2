export function createFloodgate({ rules }) {
  const store = new Map();
  return {
    check({ rule, key }) {
      const config = rules[rule];
      const now = Date.now();
      const windowMs = config.windowMs;
      const bucketKey = `${rule}:${key}`;
      const hits = (store.get(bucketKey) ?? []).filter((t) => now - t < windowMs);
      if (hits.length >= config.limit) {
        store.set(bucketKey, hits);
        return { allowed: false, remaining: 0 };
      }
      hits.push(now);
      store.set(bucketKey, hits);
      return { allowed: true, remaining: config.limit - hits.length };
    },
  };
}
