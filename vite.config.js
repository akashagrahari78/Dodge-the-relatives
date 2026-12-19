import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Injects an absolute site URL into the Open Graph / Twitter meta tags.
 * Uses VITE_SITE_URL when provided, otherwise Vercel's system URL, and falls
 * back to relative paths in local dev.
 */
function siteUrlPlugin(siteUrl) {
  return {
    name: 'inject-site-url',
    transformIndexHtml(html) {
      return html.replaceAll('%SITE_URL%', siteUrl);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const explicitSiteUrl = (env.VITE_SITE_URL || process.env.VITE_SITE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const vercelUrl =
    process.env.VERCEL_ENV === 'production'
      ? process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
      : process.env.VERCEL_URL;
  const siteUrl =
    explicitSiteUrl ||
    (vercelUrl
      ? `https://${vercelUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`
      : '');

  return {
    plugins: [react(), siteUrlPlugin(siteUrl)],
    server: {
      host: true,
      port: 5173,
    },
    test: {
      environment: 'node',
      include: ['src/**/*.test.js'],
    },
  };
});
