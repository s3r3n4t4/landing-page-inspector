// Código de ejemplo para los puntos que se arreglan casi igual en cualquier página.
// {url} se cambia por la dirección revisada. Lo que va entre corchetes lo completa cada quien.
export const CODIGO = {
  "diseno-linea": `p { max-width: 65ch; }`,
  "conversion-formulario": `<label for="correo">Correo</label>
<input id="correo" name="correo" type="email" autocomplete="email" required>`,
  "celular-pantalla": `<meta name="viewport" content="width=device-width, initial-scale=1">`,
  "celular-dedos": `a.boton, button { min-height: 44px; min-width: 44px; }`,
  "celular-letra": `body { font-size: 16px; }
small { font-size: 14px; }`,
  "celular-teclado": `<input type="email" autocomplete="email">
<input type="tel" autocomplete="tel">`,
  "velocidad-saltos": `<img src="[foto.webp]" width="[ancho real]" height="[alto real]" alt="[qué se ve]">`,
  "velocidad-imagenes": `<img src="[foto-800.webp]" srcset="[foto-800.webp] 800w, [foto-1600.webp] 1600w" sizes="(max-width: 640px) 100vw, 800px" width="800" height="[alto]" alt="[qué se ve]">`,
  "velocidad-cache": `Cache-Control: public, max-age=31536000, immutable`,
  "velocidad-bloqueantes": `<script src="[archivo.js]" defer></script>

@font-face {
  font-family: "[Nombre]";
  src: url("/fuentes/[archivo].woff2") format("woff2");
  font-display: swap;
}`,
  "seo-canonica": `<link rel="canonical" href="{url}">`,
  "seo-mapa": `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>{url}</loc></url>
</urlset>`,
  "seo-idioma": `<html lang="es">
<link rel="alternate" hreflang="es" href="{url}">
<link rel="alternate" hreflang="[en]" href="[dirección en ese idioma]">
<link rel="alternate" hreflang="x-default" href="{url}">`,
  "robots-datos": `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "[nombre]",
  "url": "{url}",
  "logo": "[dirección completa del logo]",
  "sameAs": ["[perfil público]"]
}
</script>`,
  "robots-compartir": `<meta property="og:title" content="[título]">
<meta property="og:description" content="[descripción]">
<meta property="og:url" content="{url}">
<meta property="og:image" content="[dirección completa de una imagen de 1200×630]">
<meta name="twitter:card" content="summary_large_image">`,
  "accesibilidad-nombres": `<a href="[destino]" aria-label="[a dónde lleva]">…</a>`,
  "accesibilidad-teclado": `:focus-visible { outline: 3px solid currentColor; outline-offset: 3px; }`,
  "accesibilidad-alternativos": `<img src="[foto]" alt="[qué se ve y por qué importa]">
<img src="[adorno]" alt="">`,
  "accesibilidad-movimiento": `@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
}`,
  // La política de contenido empieza en modo de prueba: activada de golpe puede romper la página.
  "tecnica-cabeceras": `Strict-Transport-Security: max-age=31536000
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Content-Security-Policy-Report-Only: default-src 'self'; img-src 'self' data:; frame-ancestors 'self'`,
};
