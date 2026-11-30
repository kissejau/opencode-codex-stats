import { POLL_INTERVAL_SECONDS } from "./settings.ts"

export function requestIntervalSeconds(input: { pollIntervalSeconds?: number } | undefined) {
  return input?.pollIntervalSeconds !== undefined && POLL_INTERVAL_SECONDS.includes(input.pollIntervalSeconds)
    ? input.pollIntervalSeconds
    : 15
}

export function createPollScheduler(refresh: (force: boolean) => Promise<void>, set = setTimeout, clear = clearTimeout) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let seconds = 0
  let running = false
  let rerun = false
  let disposed = false

  async function run(force = true) {
    if (disposed) return
    if (timer !== undefined) clear(timer)
    timer = undefined
    if (running) {
      rerun = true
      return
    }
    running = true
    do {
      rerun = false
      try {
        await refresh(force)
      } catch {
        // The next scheduled poll can retry a failed refresh.
      }
      force = true
    } while (rerun && !disposed)
    running = false
    if (!disposed) timer = set(() => void run(), seconds * 1000)
  }

  return {
    restart(interval: number) {
      const force = seconds !== 0
      seconds = interval
      void run(force)
    },
    refresh: run,
    dispose() {
      disposed = true
      if (timer !== undefined) clear(timer)
    },
  }
}
