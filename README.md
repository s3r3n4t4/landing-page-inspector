# Landing Page Inspector

Revisa una landing page en 80 puntos, le pone nota a cada grupo y explica cómo arreglar lo que falla.

![Informe de una revisión](ejemplos/informe.jpg)

- **52 puntos medidos** en un navegador real: celular, velocidad, SEO, lectura por robots e IA, accesibilidad, enlaces y seguridad.
- **28 puntos de criterio** que evalúa una IA con reglas escritas y citando la página: oferta, textos, atención, diseño y confianza.
- **Un entregable en HTML**, en un solo archivo que puedes enviar: los 80 puntos con su evidencia, las capturas y todo lo que se puede arreglar listo para copiar.

## Qué puedes copiar del informe

| Texto | Para qué sirve |
| --- | --- |
| Plan completo | Pegarlo en Claude Code, Cursor u otra IA y corregir todo en orden |
| Lista de tareas | Llevar los arreglos a Notion, GitHub o tu gestor |
| Resumen | Enviar el resultado por correo o mensaje |
| Textos propuestos | Reemplazar títulos, botones o descripciones |
| Código de ejemplo | Resolver lo técnico: SEO, accesibilidad, velocidad y seguridad |
| Instrucción por punto o por grupo | Corregir solo una parte |

Los textos propuestos aparecen cuando una IA completa los puntos de criterio. Lo que está entre corchetes lo llenas tú.

Mira los [resultados con páginas reales](ejemplos/README.md).

## Usarlo

Necesitas Node 22 o más nuevo y Chrome, Edge o Chromium. No instala dependencias.

**Como skill de Claude Code:** copia esta carpeta en `~/.claude/skills/landing-page-inspector` y pide «revisa mi landing https://ejemplo.com».

**Solo las mediciones, sin IA:**

```
node revisar.mjs https://ejemplo.com
```

| Opción | Para qué sirve |
| --- | --- |
| `--es-mio` | Busca también archivos privados abiertos. Úsala solo en sitios tuyos |
| `--cta "texto"` | Indica cuál es el botón principal |
| `--idioma en` | Revisa como visitante en ese idioma |
| `--antes <carpeta>` | Compara con una revisión anterior |
| `--rapido` | Mide la velocidad una sola vez; sirve para probar |

## Cómo se califica

Cada punto pesa de 1 a 5. Pasar suma todo, mejorable suma la mitad y fallar no suma. Lo que no aplica no resta. Una falla grave, como una clave expuesta o una imagen rota, deja el grupo en 40 como máximo y el veredicto en «No publicar todavía».

Los puntos, pesos y criterios están en [`src/puntos.mjs`](src/puntos.mjs).

## Límites

- La velocidad se mide en un teléfono simulado y varía entre corridas. No reemplaza los datos de visitas reales.
- La atención es una estimación, no un estudio con personas.
- El programa puede equivocarse. Revisa a mano cada falla antes de darla por cierta; se puede corregir en `juicio.json`.
- No abre páginas que piden iniciar sesión ni envía formularios.
- Encuentra problemas; no garantiza ventas ni posiciones en Google.

## Pruebas

```
npm test
```

## Licencia

MIT
