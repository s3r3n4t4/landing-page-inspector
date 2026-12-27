# Results on real pages

Five public landing pages, measured on December 26, 2026 from Monterrey, Mexico, one at a time and with five speed runs each.

**How to read them:** they include only the 52 points the program measures, not the 28 judged ones. They are not a ranking or an opinion about the companies, which did not take part in the test. Pages change, and speed depends on where it is measured from.

| Page | Pass | Can improve | Fail | Mobile | Speed | SEO | Robots and AI | Accessibility | Technical |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Nubank](nubank/README.md) | 35 | 9 | 8 | 68 | 54 | 93 | 81 | 43 | 88 |
| [Clip](clip/README.md) | 39 | 5 | 6 | 78 | 75 | 100 | 88 | 65 | 96 |
| [Konfío](konfio/README.md) | 38 | 8 | 6 | 93 | 48 | 95 | 91 | 73 | 92 |
| [Linear](linear/README.md) | 34 | 6 | 9 | 78 | 46 | 93 | 69 | 53 | 100 |
| [Basecamp](basecamp/README.md) | 40 | 7 | 5 | 86 | 42 | 86 | 100 | 100 | 92 |

Each group score counts only its measured points.

## Nubank

<img src="nubank/desktop.jpg" alt="Nubank on desktop" width="560"> <img src="nubank/mobile.jpg" alt="Nubank on mobile" width="162"> <img src="nubank/menu.jpg" alt="Nubank menu open on mobile" width="162">

What to fix first:

- Code blocked the simulated phone for 2,626 ms on load (median of 5; between 2,370 ms and 4,962 ms). What runs longest: 98-3a963cecea1a1fe5.js (static.nubank.com.br), 1,575 ms; 865-196797a3e7ce5e36.js (static.nubank.com.br), 617 ms; 565-b6898d56371aefbb.js (static.nubank.com.br), 57 ms. *Point: it responds from the first tap.*
- 5 elements without a name: link to https://app.nubank.com.br/roubo/; link to https://denunciargolpes.nubank.com.br/pt/nubankdenuncias; link to /ajuda-e-seguranca/central-de-protecao; link to /contatos; and 1 more. *Point: buttons and fields have a name.*
- Hard to tap: a dot or icon without text (6×6 px) ×4; Ir para slide 1 (6×6 px); Ir para slide 2 (6×6 px); Ir para slide 3 (6×6 px); and 1 more. *Point: buttons are easy to tap.*

[All 52 points for Nubank](nubank/README.md)

## Clip

<img src="clip/desktop.jpg" alt="Clip on desktop" width="560"> <img src="clip/mobile.jpg" alt="Clip on mobile" width="162"> <img src="clip/menu.jpg" alt="Clip menu open on mobile" width="162">

What to fix first:

- Code blocked the simulated phone for 2,161 ms on load (median of 5; between 2,153 ms and 2,265 ms). What runs longest: js (www.googletagmanager.com), 793 ms; gtm.js (www.googletagmanager.com), 504 ms; main.MWRmN2RiOGY1OQ.js (analytics.tiktok.com), 352 ms. *Point: it responds from the first tap.*
- Low contrast: “Cobrar” (3.5:1 over an image or gradient, needs 4.5); “Gestionar” (3.33:1 over an image or gradient, needs 4.5); “Crecer” (2.42:1 over an image or gradient, needs 4.5); “Soporte” (1.93:1 over an image or gradient, needs 4.5); and 36 more. 23 texts could not be measured: “Inventario con IA”; “Pantalla HD”; “Conectividad total”; “Punto de venta móvil todo en uno”; “$999”; “$4,499”; and 17 more. *Point: text contrasts with its background.*
- Hard to tap: Ver Clip Total 3 (6×6 px); Ver Clip Plus 2 (40×6 px); Ver Clip Ultra (6×6 px); Ver Clip Stand 2 (6×6 px); and 30 more. *Point: buttons are easy to tap.*

[All 52 points for Clip](clip/README.md)

## Konfío

<img src="konfio/desktop.jpg" alt="Konfío on desktop" width="560"> <img src="konfio/mobile.jpg" alt="Konfío on mobile" width="162"> <img src="konfio/menu.jpg" alt="Konfío menu open on mobile" width="162">

What to fix first:

- 4.3 s on a simulated phone with slow 4G (median of 5; between 4.2 s and 5.0 s). The main content is: the text “Los gastos de tu negocio”. Where the time goes: 0.3 s waiting for the server, 4.0 s until styles, fonts and code let it be painted. *Point: the main content appears quickly.*
- Code blocked the simulated phone for 2,832 ms on load (median of 5; between 2,770 ms and 3,100 ms). What runs longest: js (www.googletagmanager.com), 1,141 ms; gtm.js (www.googletagmanager.com), 858 ms; 1ycc5cmw7e1b\_.js (konfio.mx), 518 ms. *Point: it responds from the first tap.*
- 36.7 MB in 213 files, with everything open. The heaviest: kmx\_tickets\_v6.mp4 (17.0 MB). *Point: the page is light.*

[All 52 points for Konfío](konfio/README.md)

## Linear

<img src="linear/desktop.jpg" alt="Linear on desktop" width="560"> <img src="linear/mobile.jpg" alt="Linear on mobile" width="162"> <img src="linear/menu.jpg" alt="Linear menu open on mobile" width="162">

What to fix first:

- 12.0 s on a simulated phone with slow 4G (median of 5; between 10.3 s and 12.1 s). The main content is: an image from linear.app. Where the time goes: 0.2 s waiting for the server, 1.7 s before its file starts to download, 0.1 s downloading it (187 KB), 10.0 s until it is painted. *Point: the main content appears quickly.*
- Code blocked the simulated phone for 835 ms on load (median of 5; between 783 ms and 1,110 ms). What runs longest: wJG7TiQR.js (static.linear.app), 642 ms; Beww80Xg.js (static.linear.app), 306 ms; BA1sHnex.js (static.linear.app), 142 ms. *Point: it responds from the first tap.*
- Low contrast: “→” (3.45:1, needs 4.5); “Powering more than 50,000 companies” (3.45:1, needs 4.5); “ENG-893” (4.25:1 over an image or gradient, needs 4.5); “ENG-895” (4.25:1 over an image or gradient, needs 4.5); and 4 more. 29 texts could not be measured: “Product”; “Now”; “Contact”; “Log in”; “Home”; “Pulse”; and 23 more. *Point: text contrasts with its background.*

[All 52 points for Linear](linear/README.md)

## Basecamp

<img src="basecamp/desktop.jpg" alt="Basecamp on desktop" width="560"> <img src="basecamp/mobile.jpg" alt="Basecamp on mobile" width="162"> <img src="basecamp/menu.jpg" alt="Basecamp menu open on mobile" width="162">

What to fix first:

- 14.4 s on a simulated phone with slow 4G (median of 5; between 11.3 s and 14.6 s). The main content is: website-redesign-project-dark-thumbnail.jpg. Where the time goes: 0.2 s waiting for the server, 0.1 s before its file starts to download, 14.1 s downloading it (141 KB). *Point: the main content appears quickly.*
- Code blocked the simulated phone for 791 ms on load (median of 5; between 753 ms and 1,189 ms). What runs longest: code inside the page, 436 ms; array.js (ph.basecamp.com), 174 ms; application.js (basecamp.com), 128 ms. *Point: it responds from the first tap.*
- 50% of the text is smaller than 12 px. *Point: text is readable without zooming.*

[All 52 points for Basecamp](basecamp/README.md)
