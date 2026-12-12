import { withPayload } from "@payloadcms/next/withPayload"
import { NextConfig } from "next"
import { securityHeaderRoutes } from "./src/lib/security/securityHeaderRoutes"

const isDev = process.env.NODE_ENV === "development"

const nextConfig: NextConfig = {
    output: "standalone",
    // sharp's native binding loads its libvips libraries at runtime (on Windows the DLLs next to the .node file), which
    // file tracing cannot see. Without them the standalone server fails with ERR_DLOPEN_FAILED on every image request.
    outputFileTracingIncludes: {
        "/*": ["./node_modules/@img/sharp-*/lib/**/*"],
    },
    experimental: {
        // The landing root layout sits in the dynamic `[locale]` segment; see src/app/global-not-found.tsx.
        globalNotFound: true,
        // Pictor's barrel re-exports its dynamic `Icon`, which namespace-imports entire icon libraries. Without this,
        // any named import from the barrel keeps those libraries in the client bundle.
        optimizePackageImports: ["@code0-tech/pictor"],
    },
    async headers() {
        return securityHeaderRoutes()
    },
    images: {
        dangerouslyAllowLocalIP: isDev,
        remotePatterns: isDev
            ? [
                  {
                      protocol: "http",
                      hostname: "localhost",
                      port: "3000",
                      pathname: "/api/media/**",
                  },
                  {
                      protocol: "http",
                      hostname: "127.0.0.1",
                      port: "3000",
                      pathname: "/api/media/**",
                  },
              ]
            : [],
    },
}

export default withPayload(nextConfig)
