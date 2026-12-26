// Sample code for the points that are fixed almost the same way on any page.
// {url} is replaced with the address reviewed. Whatever is in brackets is for each person to fill in.
export const SNIPPETS = {
  "design-line-length": `p { max-width: 65ch; }`,
  "conversion-form": `<label for="email">Email</label>
<input id="email" name="email" type="email" autocomplete="email" required>`,
  "mobile-viewport": `<meta name="viewport" content="width=device-width, initial-scale=1">`,
  "mobile-tap-targets": `a.button, button { min-height: 44px; min-width: 44px; }`,
  "mobile-text-size": `body { font-size: 16px; }
small { font-size: 14px; }`,
  "mobile-keyboard": `<input type="email" autocomplete="email">
<input type="tel" autocomplete="tel">`,
  "speed-shifts": `<img src="[photo.webp]" width="[real width]" height="[real height]" alt="[what it shows]">`,
  "speed-images": `<img src="[photo-800.webp]" srcset="[photo-800.webp] 800w, [photo-1600.webp] 1600w" sizes="(max-width: 640px) 100vw, 800px" width="800" height="[height]" alt="[what it shows]">`,
  "speed-cache": `Cache-Control: public, max-age=31536000, immutable`,
  "speed-render-blocking": `<script src="[file.js]" defer></script>

@font-face {
  font-family: "[Name]";
  src: url("/fonts/[file].woff2") format("woff2");
  font-display: swap;
}`,
  "seo-canonical": `<link rel="canonical" href="{url}">`,
  "seo-sitemap": `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>{url}</loc></url>
</urlset>`,
  "seo-language": `<html lang="[en]">
<link rel="alternate" hreflang="[en]" href="{url}">
<link rel="alternate" hreflang="[es]" href="[address in that language]">
<link rel="alternate" hreflang="x-default" href="{url}">`,
  "robots-structured-data": `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "[name]",
  "url": "{url}",
  "logo": "[complete address of the logo]",
  "sameAs": ["[public profile]"]
}
</script>`,
  "robots-sharing": `<meta property="og:title" content="[title]">
<meta property="og:description" content="[description]">
<meta property="og:url" content="{url}">
<meta property="og:image" content="[complete address of a 1200×630 image]">
<meta name="twitter:card" content="summary_large_image">`,
  "accessibility-names": `<a href="[destination]" aria-label="[where it goes]">…</a>`,
  "accessibility-keyboard": `:focus-visible { outline: 3px solid currentColor; outline-offset: 3px; }`,
  "accessibility-alt-text": `<img src="[photo]" alt="[what it shows and why it matters]">
<img src="[ornament]" alt="">`,
  "accessibility-motion": `@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
}`,
  // The content policy starts in report-only mode: switching it on all at once can break the page.
  "technical-headers": `Strict-Transport-Security: max-age=31536000
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Content-Security-Policy-Report-Only: default-src 'self'; img-src 'self' data:; frame-ancestors 'self'`,
};
