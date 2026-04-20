export function createCroncall() {
  const jobs = [];
  return {
    register({ name, everyMs, task }) {
      jobs.push({ name, everyMs, task, lastRun: 0 });
    },
    async tick(now = Date.now()) {
      const ran = [];
      for (const job of jobs) {
        if (now - job.lastRun >= job.everyMs) {
          await job.task();
          job.lastRun = now;
          ran.push(job.name);
        }
      }
      return ran;
    },
  };
}
