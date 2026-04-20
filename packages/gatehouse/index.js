export function createGatehouse({ roles }) {
  return {
    can({ role, permission }) {
      const visited = new Set();
      const queue = [role];
      while (queue.length) {
        const current = queue.shift();
        if (!current || visited.has(current)) continue;
        visited.add(current);
        const roleDef = roles[current] ?? {};
        if ((roleDef.permissions ?? []).includes(permission)) return true;
        queue.push(...(roleDef.inherits ?? []));
      }
      return false;
    },
  };
}
