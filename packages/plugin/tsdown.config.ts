import { dynamicImportVarsPlugin, importGlobPlugin } from "rolldown/experimental"
import { defineConfig } from "tsdown"

// One build for both entries: with `unbundle` every module lands in `dist` once, so the plugin
// and the components share one copy of the core instead of each bundling its own
export default defineConfig({
  entry: ["./lib/index.ts", "./lib/components/server/index.ts"],
  platform: "node",
  outDir: "./dist",
  dts: true,
  tsconfig: "./tsconfig.build.json",
  unbundle: true,
  css: {
    inject: true,
    target: false,
  },
  checks: {
    moduleLevelDirective: false,
    pluginTimings: false,
  },
  // Language files load with a template `import()`; these turn it into one import per file
  plugins: [dynamicImportVarsPlugin(), importGlobPlugin()],
})
