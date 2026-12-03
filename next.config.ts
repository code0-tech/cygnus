import { withPayload } from "@payloadcms/next/withPayload"
import { NextConfig } from "next"
import { staticSecurityHeaders } from "./src/lib/security/staticSecurityHeaders"

const isDev = process.env.NODE_ENV === "development"

const nextConfig: NextConfig = {
    output: "standalone",
    experimental: {
        // The landing root layout sits in the dynamic `[locale]` segment; see src/app/global-not-found.tsx.
        globalNotFound: true,
    },
    async headers() {
        return [
            {
                source: "/:path*",
                headers: staticSecurityHeaders,
            },
        ]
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
