import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.js");

const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  // Development: /api/v1/* (website accounts, requests, downloads) goes to the mobile API, so the
  // sign-in cookie is the website's own, as on the server (where nginx does this). WEBSITE_API_URL
  // empty: no rewrite (production).
  // /favicon.ico (browsers ask for it on their own) is the site's icon.
  async rewrites() {
    const api = process.env.WEBSITE_API_URL;
    return [
      { source: "/favicon.ico", destination: "/img/favicon.png" },
      ...(api ? [{ source: "/api/v1/:path*", destination: `${api.replace(/\/$/, "")}/api/v1/:path*` }] : []),
    ];
  },
};

export default withNextIntl(nextConfig);
