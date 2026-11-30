import assert from "node:assert/strict"
import test from "node:test"
import { isPollDue, normalizeSettings } from "../settings.ts"

const polling = await import("../polling.ts")

test("server request interval accepts five seconds and preserves the 15-second legacy default", () => {
  const configured = polling.requestIntervalSeconds({ pollIntervalSeconds: 5 })
  assert.equal(configured, 5)
  assert.equal(isPollDue(10_000, 14_999, configured), false)
  assert.equal(isPollDue(10_000, 15_000, configured), true)

  const legacy = polling.requestIntervalSeconds({})
  assert.equal(legacy, 15)
  assert.equal(isPollDue(10_000, 24_999, legacy), false)
  assert.equal(isPollDue(10_000, 25_000, legacy), true)
  assert.equal(polling.requestIntervalSeconds({ pollIntervalSeconds: 6 }), 15)
})

test("poll scheduler waits for the initial request before starting its interval", async () => {
  const scheduled = []
  let finish
  let refreshes = 0
  const scheduler = polling.createPollScheduler(
    () => { refreshes += 1; return new Promise((resolve) => { finish = resolve }) },
    (callback, delay) => {
      const timer = { callback, delay }
      scheduled.push(timer)
      return timer
    },
    () => {},
  )

  scheduler.restart(5)
  assert.equal(scheduled.length, 0)
  assert.equal(refreshes, 1)
  finish()
  await new Promise(setImmediate)
  assert.equal(scheduled[0].delay, 5_000)
  scheduler.dispose()
})

test("interval changes serialize refreshes and disposal prevents further scheduling", async () => {
  const scheduled = []
  const cleared = []
  const pending = []
  const forces = []
  const scheduler = polling.createPollScheduler(
    (force) => {
      forces.push(force)
      return new Promise((resolve) => pending.push(resolve))
    },
    (callback, delay) => {
      const timer = { callback, delay }
      scheduled.push(timer)
      return timer
    },
    (timer) => cleared.push(timer),
  )

  scheduler.restart(90)
  scheduler.restart(normalizeSettings({ pollIntervalSeconds: 5 }).pollIntervalSeconds)
  assert.deepEqual(forces, [false])
  assert.equal(scheduled.length, 0)
  pending.shift()()
  await new Promise(setImmediate)
  assert.deepEqual(forces, [false, true])
  assert.equal(scheduled.length, 0)
  pending.shift()()
  await new Promise(setImmediate)
  assert.equal(scheduled[0].delay, 5_000)
  scheduler.restart(15)
  assert.deepEqual(cleared, [scheduled[0]])
  assert.deepEqual(forces, [false, true, true])
  pending.shift()()
  await new Promise(setImmediate)
  assert.equal(scheduled[1].delay, 15_000)
  scheduled[1].callback()
  assert.deepEqual(forces, [false, true, true, true])
  scheduler.dispose()
  pending.shift()()
  await new Promise(setImmediate)
  assert.equal(scheduled.length, 2)
  scheduler.restart(15)
  assert.equal(forces.length, 4)
})
