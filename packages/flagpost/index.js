function hashToPercent(input) {
  let hash = 0;
  for (const ch of input) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return hash % 100;
}

export function createFlagpost({ flags }) {
  return {
    evaluate(name, ctx = {}) {
      const flag = flags[name];
      if (!flag) return false;
      const bucket = hashToPercent(String(ctx.userId ?? "anon"));
      for (const rule of flag.rules ?? []) {
        if (bucket < rule.percentage) return rule.value;
      }
      return flag.defaultValue;
    },
  };
}
