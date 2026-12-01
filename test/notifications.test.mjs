import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { registerHooks } from "node:module"
import test from "node:test"
import { transformSync } from "@babel/core"
import typescript from "@babel/preset-typescript"
import solid from "babel-preset-solid"

registerHooks({
  load(url, context, nextLoad) {
    if (!url.endsWith("/tui.tsx")) return nextLoad(url, context)
    const filename = new URL(url).pathname
    const { code } = transformSync(readFileSync(new URL(url), "utf8"), {
      filename, configFile: false, babelrc: false,
      presets: [[solid, { moduleName: "@opentui/solid", generate: "universal" }], typescript],
    })
    return { format: "module", source: code, shortCircuit: true }
  },
})

const { default: tui } = await import("../tui.tsx")

test("settings toggle notifications and usage results produce toasts", async () => {
  const toasts = []
  let command
  let switchCredential
  let result = { status: "ready", hourly: { usedPercent: 41, resetsAt: 2_000_000_000 } }
  let selections = []
  const ctx = {
    client: { rpc: () => ({ read: async () => result }) },
    location: {},
    storage: {
      memory: (_key, { initial }) => [initial, (update) => update(initial)],
      store: (_key, { initial }) => [initial, async (update) => update(initial)],
    },
    keymap: { layer: (create) => { command = create().commands[0] } },
    ui: {
      toast: { show: (toast) => toasts.push(toast) },
      dialog: { select: async () => selections.shift() },
      slot: () => () => {},
    },
    data: { on: (_name, callback) => { switchCredential = callback; return () => {} } },
  }
  const stop = tui.setup(ctx)
  const flush = () => new Promise((resolve) => setImmediate(resolve))
  try {
    await flush()
    assert.deepEqual(toasts, [])
    selections = ["notifications", "done"]
    await command.run()
    assert.match(toasts.at(-1).message, /enabled/i)

    switchCredential({ data: { integrationID: "openai" } })
    await flush()
    assert.equal(toasts.at(-1).variant, "warning")
    assert.match(toasts.at(-1).message, /hourly.*59%/i)
    const count = toasts.length
    result = { status: "stale", hourly: { usedPercent: 80 } }
    switchCredential({ data: { integrationID: "openai" } })
    await flush()
    assert.equal(toasts.length, count)
    selections = ["notifications", "done"]
    await command.run()
    assert.match(toasts.at(-1).message, /disabled/i)
  } finally {
    stop()
  }
})
