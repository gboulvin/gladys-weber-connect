// Shared fixtures: a Weber cloud answer and a client that never touches the network.
export const CLOUD_DEVICES = [
  {
    id: 'ABC123',
    name: 'Weber Connect Smart Grilling Hub',
    online: true,
    battery: 80,
    ambient_temperature: 180,
    probes: [
      { temperature: 40, target: 74 },
      { temperature: null, target: null },
    ],
  },
];

export const clone = (value) => JSON.parse(JSON.stringify(value));

export const fakeClient = (answers) => {
  const queue = [...answers];
  return {
    calls: 0,
    async fetchDevices() {
      this.calls += 1;
      const next = queue.length > 1 ? queue.shift() : queue[0];
      if (next instanceof Error) throw next;
      return next;
    },
    async testConnection() {
      return (await this.fetchDevices()).length;
    },
  };
};
