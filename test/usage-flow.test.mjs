import { execFileSync } from "node:child_process"
import test from "node:test"

test("controlled usage response reaches the sidebar", {
  skip: Number(process.versions.node.split(".")[0]) < 26 ? "OpenTUI native rendering requires Node 26" : false,
}, () => {
  execFileSync(process.execPath, ["--conditions=browser", new URL("./usage-flow-render.mjs", import.meta.url).pathname], {
    encoding: "utf8",
    timeout: 20_000,
    stdio: "pipe",
  })
})
