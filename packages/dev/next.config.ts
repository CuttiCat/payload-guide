import { withPayload } from "@payloadcms/next/withPayload"
import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Standalone build checks the guide recipe: the plugin reads Markdown at runtime, so the files
  // reach `.next/standalone` only through `outputFileTracingIncludes`
  output: "standalone",
  outputFileTracingIncludes: {
    "/admin/**": ["./guides/**/*.md"],
  },
  // Keep project docs in documents/; don't auto-write AGENTS.md/CLAUDE.md
  agentRules: false,
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
