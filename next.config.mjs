const isProd = process.env.NODE_ENV === "production";

// Content Security Policy. Strict where it can be; Next.js needs inline scripts and styles to work.
// Images allow https: because pictures in your notes can come from other sites.
// If something you add later fails to load, the browser console names the blocked rule.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { serverActions: { bodySizeLimit: "4.4mb" } }, // room for a screenshot
  outputFileTracingIncludes: { "/search": ["./data/search-index.json"] },
  async headers() {
    const common = [
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "same-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ];
    const prodOnly = isProd
      ? [
          { key: "Content-Security-Policy", value: csp },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ]
      : [];
    return [{ source: "/:path*", headers: [...common, ...prodOnly] }];
  },
};

export default nextConfig;
