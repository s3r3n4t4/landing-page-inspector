# What can be done now

The person is asking for the best page that can be made today, not for the best one of three years ago. This is what the web can do at the end of 2026, how people use what they see, and what is already worn out. **The concept goes first, always.** Come here with it written, and look for what makes it possible. Never the other way round.

This list gets old. If you can search the web, spend a few minutes on what browsers brought this year and on what the best studios are publishing now. Look at what a page *does to people*, not at how it looks: you take the relation (the picture answers, the product is tried before it is explained), never the composition, the letters or the code.

## People first

Every version, also the most daring one, is a page where somebody has something to do.

- **Three questions before the first movement:** what is this, is it for me, what do I do now. In the first screen, in five seconds, without touching anything.
- **One question per screen.** What does whoever is here need to know next? That is the next screen. If two neighbours could change places, there is no order yet.
- **Show it working.** A small piece of the product that people use with their hand convinces more than any paragraph about it: choose, write a figure, move, compare. With an example already inside, so that it never starts empty.
- **What is important is not hidden** behind a hover, a tab, a carousel or an animation that has to finish.
- **Do not take the wheel from people.** Studies with people see it again and again: when the page decides how fast or in which direction one goes down, most get lost, and on a phone it is worse. Hold a screen only while each turn of the wheel tells something new, never for text that has to be read, and always with the menu at hand.
- **Never say the same thing twice.** The message of a page can be only one, but its words change all the time: each screen says the next thing. The headline is not said again further down, nor in the last screen before the button, nor under another title. A text that people have already read tells them that there is nothing left to discover, and they go. What insists is the idea, with another proof, another example, another step. Only the main button repeats its words.
- **A phone is shorter than its box.** The bars of the browser leave about 390 × 600. The first screen, and every scene that is held, has to fit there: nothing under the menu, nothing under a button that stays. `--check` goes down the page at that size too.
- **Fewer words, bigger.** About 40 for each screen. Cut sentences before you cut ideas. A list of theirs that has to be whole (uses, plans) may go over it: then a few words are big, the rest is small, and it takes one screen, not four. Never as a paragraph: more than 60 words in one piece is a wall, and `--check` says so.
- **The form and the price are design too.** It is where people decide, and where most pages stop being designed.

## How it answers

A page feels made today when what is touched answers as something with weight.

- **At once.** Something changes in less than a tenth of a second when it is pressed, even if the rest takes longer.
- **Continuous.** What people drag stays under the finger, goes on with the speed it had when they let go, and can be caught again half way. An animation that has to finish before it listens feels broken.
- **From where it was touched.** What opens comes out of what was pressed, and goes back into it. The same object travels from one state to the other; it does not disappear and appear.
- **With an end.** It fits, closes, fills, lands. People have to notice that they did something.
- **It can be guessed.** What can be dragged looks draggable. One gesture, learned in the first screen, used until the end.
- **Everyone.** Finger, mouse and keyboard. What moves on its own can be stopped. For whoever asks for less movement, the same content in a composition thought for being still.

## The tools

Written after trying them in Chrome 159 (December 2026). Where it says that other browsers may not have it, use it inside `@supports` or after asking for it in the code, on top of a page that is already finished without it. Check anything you doubt with `CSS.supports()`.

**Movement tied to people, without code**

- `animation-timeline: view()` or `scroll()`, with `animation-range`: the movement follows the scroll, also backwards. In all the main browsers since October 2026. It replaces almost everything that used to need a library.
- `timeline-trigger` and `animation-trigger`: starts an animation when something is reached, and plays it back when it leaves. Not everywhere yet.
- `@container scroll-state(...)`: an element knows whether it is stuck, or whether people go up or down.
- `linear()` writes any curve, also a spring with its rebound. `@property` lets a colour, an angle or a figure of a gradient be animated.
- `@starting-style` and `transition-behavior: allow-discrete`: what appears and disappears, with its way in and its way out. `interpolate-size: allow-keywords`: to open up to the real height.

**The same object, from one state to the other**

- `document.startViewTransition()`, and `element.startViewTransition()` for only one part of the page (not everywhere yet). A photo of a list becomes the whole screen, an order becomes another order, a figure becomes a chart.

**Shapes that are not boxes**

- `clip-path: shape(...)` and `path()`: windows with any outline, made with sizes that adapt, and animated. `corner-shape`: corners that are cut, scooped or squircle. `border-shape`: the border follows the shape. The last one, not everywhere.
- `offset-path`: things that travel along a line. Masks with gradients, and `mix-blend-mode`, so that letters and pictures touch each other.

**Letters as material**

- Variable letters, if theirs is one: weight and width move with people. `text-fit: grow` fills the line exactly (not everywhere: leave a size written before it). `text-box: trim-both cap alphabetic` takes out the air above and below, so that a letter really touches the edge. `text-wrap: balance`. SVG for letters with a picture inside or along a curve.

**Real HTML inside a canvas**

- `<canvas content="drawable">` with an element marked `drawable` inside: in its `paint` event, `ctx.drawElementImage(element, x, y)` draws the living element, and in WebGL `texElementSubImage2D`. The words, the links and the buttons can be bent, melted or cut by the material and are still words that are read, selected and pressed. `canvas.updateElementGeometry()` says where they are when the shape is another one. Only in Chrome since version 157: elsewhere, the same HTML is seen, without the material.

**Material that is calculated**

- WebGL 2 and a shader of one page are enough for cloth, metal, water, paper, light. A 2D canvas is enough for hundreds of pieces with weight. One of these on a page, never two.

**Order**

- `sibling-index()`: each one waits its turn without writing it by hand. `random()`: each one a bit different, as if made by hand. Grid with `subgrid`, container sizes (`cqi`) and `anchor()`, so that what goes next to something stays next to it.

## What is worn out

It was new once, and today it says "template". If your page has two of these, you are not looking at the brand:

- The headline on the left, the picture on the right, and three cards under it. Boxes of different sizes like a lunch box. Everything with the same round corners and the same shadow.
- Text that fades in from below, section by section. Words that light up one by one while people go down. Figures that count up. Logos that go by in a line.
- A blob, a gradient or some particles that follow the mouse. A round cursor. Buttons that run towards the cursor. Glass over everything.
- A counter to 100 before the page opens. "Scroll to explore". Small labels in capitals over each title. 01, 02, 03.
- A 3D object turning in the middle with nothing to say.

## Craft

- **The scale changes.** Something enormous, something tiny, an empty screen. The page of today with everything at a middle size is what makes a page look old.
- **The edge is part of the drawing.** Pictures that are cut by the screen, letters that touch it. What floats in the centre with the same air all around looks like a slide.
- **One light, one ground.** Everything stands on the same world: the shadow falls to the same side, the background of one scene is where the next one stands.
- **The pictures work.** Cut out, very close, from edge to edge, with the words going behind the person. The same photo in a box with round corners is the last option.
- **One thing nobody expects**, and only one. The rest of the page prepares it and lets it be heard.
- **Try something that you have not seen.** Join two things of this list that nobody puts together, because the concept asks for it. Make it apart, small, in half an hour. If it works, you have something that was not there before. If it does not, you have lost half an hour.
