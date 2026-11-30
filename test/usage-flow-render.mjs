import assert from "node:assert/strict"
import { registerHooks } from "node:module"
import { readFileSync } from "node:fs"
import { transformSync } from "@babel/core"
import typescript from "@babel/preset-typescript"
import solid from "babel-preset-solid"

registerHooks({
  load(url, context, nextLoad) {
    if (!url.endsWith("/tui.tsx")) return nextLoad(url, context)
    const filename = new URL(url).pathname
    const { code } = transformSync(readFileSync(new URL(url), "utf8"), {
      filename,
      configFile: false,
      babelrc: false,
      presets: [[solid, { moduleName: "@opentui/solid", generate: "universal" }], typescript],
    })
    return { format: "module", source: code, shortCircuit: true }
  },
})

const { testRender } = await import("@opentui/solid")
const { createStore, produce } = await import("solid-js/store")
const { default: server } = await import("../server.ts")
const { default: tui } = await import("../tui.tsx")

let request
globalThis.fetch = async (url, options) => {
  request = { url, options }
  return Response.json({
    rate_limit: {
      primary_window: { limit_window_seconds: 18_000, used_percent: 37 },
      secondary_window: { limit_window_seconds: 604_800, used_percent: 61 },
    },
    rate_limit_reset_credits: { available_count: 3 },
  })
}

let read
const stopServer = await server.setup({
  integration: { connection: {
    active: async () => ({ type: "credential", id: "test-connection" }),
    resolve: async () => ({ type: "oauth", access: "test-token", metadata: { accountID: "test-account" } }),
  } },
  rpc: { register: async (_schema, handlers) => {
    read = handlers.read
    return { dispose() {} }
  } },
})

let slot
let applied
const updated = new Promise((resolve) => { applied = resolve })
const ctx = {
  client: { rpc: () => ({ read: (input, options) => read(input, options) }) },
  location: {},
  storage: {
    memory: (_name, { initial }) => {
      const [state, setState] = createStore(initial)
      return [state, (update) => { setState(produce(update)); applied() }]
    },
    store: (_name, { initial }) => [initial, () => {}],
  },
  theme: { text: { muted: "#aaaaaa", base: "#ffffff", feedback: {
    error: { base: "#ff0000" }, warning: { base: "#ffff00" },
  } } },
  keymap: { layer: () => {} },
  ui: {
    slot: ({ render }) => { slot = render; return () => {} },
    model: { current: () => ({ providerID: "openai" }) },
  },
  data: {
    session: { get: () => ({ model: { providerID: "openai" } }) },
    on: () => () => {},
  },
}

const stopTui = tui.setup(ctx)
try {
  await updated
  assert.equal(request.url, "https://chatgpt.com/backend-api/wham/usage")
  assert.equal(request.options.headers.Authorization, "Bearer test-token")
  assert.equal(request.options.headers["ChatGPT-Account-Id"], "test-account")
  const view = await testRender(() => slot({ sessionID: "test" }), { width: 40, height: 10 })
  try {
    await view.renderOnce()
    const frame = view.captureCharFrame()
    assert.match(frame, /hourly\s+63%/)
    assert.match(frame, /weekly\s+39%/)
    assert.match(frame, /resets\s+3/)
  } finally {
    await view.dispose()
  }
} finally {
  stopTui()
  stopServer()
}
