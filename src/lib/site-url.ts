/**
 * The public address of the site, for canonical links, the sitemap and robots.txt.
 * Set NEXT_PUBLIC_SITE_URL once you have your own domain; until then a Vercel
 * deployment uses the address Vercel gives the project.
 */
export function siteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}
