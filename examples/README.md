# Results on real pages

Five public landing pages, measured on December 26, 2026 from Monterrey, Mexico, one at a time and with five speed runs each.

**How to read them:** they include only the 52 points the program measures, not the 28 judged ones. They are not a ranking or an opinion about the companies, which did not take part in the test. Pages change, and speed depends on where it is measured from.

| Page | Pass | Can improve | Fail | Mobile | Speed | SEO | Robots and AI | Accessibility | Technical |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Nubank](nubank/README.md) | 36 | 8 | 8 | 68 | 54 | 93 | 81 | 50 | 88 |
| [Clip](clip/README.md) | 41 | 5 | 4 | 78 | 75 | 100 | 100 | 80 | 96 |
| [Konfío](konfio/README.md) | 40 | 7 | 5 | 93 | 48 | 95 | 91 | 90 | 92 |
| [Linear](linear/README.md) | 36 | 5 | 8 | 78 | 46 | 93 | 81 | 60 | 100 |
| [Basecamp](basecamp/README.md) | 40 | 7 | 5 | 86 | 42 | 86 | 100 | 100 | 92 |

Each group score counts only its measured points.

## Nubank

<img src="nubank/desktop.jpg" alt="Nubank on desktop" width="560"> <img src="nubank/mobile.jpg" alt="Nubank on mobile" width="162"> <img src="nubank/menu.jpg" alt="Nubank menu open on mobile" width="162">

What to fix first:

- Code blocked the simulated phone for 2,000 ms on load (median of 5; between 1,889 ms and 2,528 ms). What runs longest: 98-3a963cecea1a1fe5.js (static.nubank.com.br), 1,553 ms; 865-196797a3e7ce5e36.js (static.nubank.com.br), 616 ms; 565-b6898d56371aefbb.js (static.nubank.com.br), 61 ms. *Point: it responds from the first tap.*
- 5 elements without a name: link to https://app.nubank.com.br/roubo/; link to https://denunciargolpes.nubank.com.br/pt/nubankdenuncias; link to /ajuda-e-seguranca/central-de-protecao; link to /contatos; and 1 more. *Point: buttons and fields have a name.*
- Hard to tap: a dot or icon without text (6×6 px) ×4; Ir para slide 1 (6×6 px); Ir para slide 2 (6×6 px); Ir para slide 3 (6×6 px); and 1 more. *Point: buttons are easy to tap.*

[All 52 points for Nubank](nubank/README.md)

## Clip

<img src="clip/desktop.jpg" alt="Clip on desktop" width="560"> <img src="clip/mobile.jpg" alt="Clip on mobile" width="162"> <img src="clip/menu.jpg" alt="Clip menu open on mobile" width="162">

What to fix first:

- Code blocked the simulated phone for 2,020 ms on load (median of 5; between 1,916 ms and 5,389 ms). What runs longest: js (www.googletagmanager.com), 789 ms; gtm.js (www.googletagmanager.com), 430 ms; main.MWRmN2RiOGY1OQ.js (analytics.tiktok.com), 351 ms. *Point: it responds from the first tap.*
- Low contrast: “Cobrar” (3.5:1 over an image or gradient, needs 4.5); “Gestionar” (3.33:1 over an image or gradient, needs 4.5); “Crecer” (2.43:1 over an image or gradient, needs 4.5); “Soporte” (1.93:1 over an image or gradient, needs 4.5); and 36 more. 23 texts could not be measured: “Inventario con IA”; “Pantalla HD”; “Conectividad total”; “Punto de venta móvil todo en uno”; “$999”; “$4,499”; and 17 more. *Point: text contrasts with its background.*
- Hard to tap: Ver Clip Ultra (6×6 px); Ver Clip Stand 2 (6×6 px); Ir al servicio 1 (10×10 px); Ir al servicio 2 (8×8 px); and 28 more. *Point: buttons are easy to tap.*

[All 52 points for Clip](clip/README.md)

## Konfío

<img src="konfio/desktop.jpg" alt="Konfío on desktop" width="560"> <img src="konfio/mobile.jpg" alt="Konfío on mobile" width="162"> <img src="konfio/menu.jpg" alt="Konfío menu open on mobile" width="162">

What to fix first:

- 4.2 s on a simulated phone with slow 4G (median of 5; between 4.2 s and 4.9 s). The main content is: the text “Los gastos de tu negocio”. Where the time goes: 0.2 s waiting for the server, 4.0 s until styles, fonts and code let it be painted. *Point: the main content appears quickly.*
- Code blocked the simulated phone for 3,932 ms on load (median of 5; between 3,046 ms and 4,897 ms). What runs longest: js (www.googletagmanager.com), 1,729 ms; gtm.js (www.googletagmanager.com), 1,210 ms; 1ycc5cmw7e1b\_.js (konfio.mx), 568 ms. *Point: it responds from the first tap.*
- 40.6 MB in 221 files, with everything open. The heaviest: kmx\_tickets\_v6.mp4 (17.0 MB). *Point: the page is light.*

[All 52 points for Konfío](konfio/README.md)

## Linear

<img src="linear/desktop.jpg" alt="Linear on desktop" width="560"> <img src="linear/mobile.jpg" alt="Linear on mobile" width="162"> <img src="linear/menu.jpg" alt="Linear menu open on mobile" width="162">

What to fix first:

- 12.0 s on a simulated phone with slow 4G (median of 5; between 9.5 s and 12.0 s). The main content is: an image from linear.app. Where the time goes: 0.2 s waiting for the server, 2.0 s before its file starts to download, 0.6 s downloading it (187 KB), 9.1 s until it is painted. *Point: the main content appears quickly.*
- Code blocked the simulated phone for 1,313 ms on load (median of 5; between 815 ms and 1,424 ms). What runs longest: wJG7TiQR.js (static.linear.app), 1,179 ms; B701YSJz.js (static.linear.app), 200 ms; CKo1p8dQ.js (static.linear.app), 179 ms. *Point: it responds from the first tap.*
- Low contrast: “→” (3.45:1, needs 4.5); “Powering more than 50,000 companies” (3.45:1, needs 4.5); “ENG-893” (4.25:1 over an image or gradient, needs 4.5); “ENG-895” (4.25:1 over an image or gradient, needs 4.5); and 4 more. 29 texts could not be measured: “Product”; “Now”; “Contact”; “Log in”; “Home”; “Pulse”; and 23 more. *Point: text contrasts with its background.*

[All 52 points for Linear](linear/README.md)

## Basecamp

<img src="basecamp/desktop.jpg" alt="Basecamp on desktop" width="560"> <img src="basecamp/mobile.jpg" alt="Basecamp on mobile" width="162"> <img src="basecamp/menu.jpg" alt="Basecamp menu open on mobile" width="162">

What to fix first:

- 14.4 s on a simulated phone with slow 4G (median of 5; between 11.3 s and 14.4 s). The main content is: website-redesign-project-dark-thumbnail.jpg. Where the time goes: 0.2 s waiting for the server, 0.1 s before its file starts to download, 14.1 s downloading it (141 KB). *Point: the main content appears quickly.*
- Code blocked the simulated phone for 1,268 ms on load (median of 5; between 710 ms and 2,202 ms). What runs longest: code inside the page, 549 ms; logoInteractive.js (basecamp.com), 505 ms; array.js (ph.basecamp.com), 194 ms. *Point: it responds from the first tap.*
- 50% of the text is smaller than 12 px. *Point: text is readable without zooming.*

[All 52 points for Basecamp](basecamp/README.md)
