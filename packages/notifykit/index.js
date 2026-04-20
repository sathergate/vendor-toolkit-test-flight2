export function createNotifier({ transports }) {
  return {
    async send({ channel, to, message }) {
      const transport = transports[channel];
      if (!transport) throw new Error(`Unknown channel: ${channel}`);
      return transport({ to, message });
    },
  };
}
