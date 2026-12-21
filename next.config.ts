import { withCygnus } from "@code0-tech/cygnus-cms/config"
import { NextConfig } from "next"
import { securityHeaderRoutes } from "./src/lib/security/securityHeaderRoutes"

const isDev = process.env.NODE_ENV === "development"

const nextConfig: NextConfig = {
    output: "standalone",
    agentRules: false,
    experimental: {
        // The landing root layout sits in the dynamic `[locale]` segment; see src/app/global-not-found.tsx.
        globalNotFound: true,
    },
    async rewrites() {
        return [
            { source: "/api/payload_blog", destination: "/api/blog" },
            { source: "/api/payload_actions", destination: "/api/actions" },
        ]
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

export default withCygnus(nextConfig)
