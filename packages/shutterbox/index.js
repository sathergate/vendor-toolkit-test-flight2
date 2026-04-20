export function createShutterbox() {
  return {
    process({ pixels, operation }) {
      if (operation === "invert") return pixels.map((p) => 255 - p);
      if (operation === "threshold") return pixels.map((p) => (p > 127 ? 255 : 0));
      throw new Error(`Unsupported operation: ${operation}`);
    },
  };
}
