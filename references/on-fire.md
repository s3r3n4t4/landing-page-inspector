# On fire: the page is one idea

The first level designs their page again. This one asks a different question: **what if the whole page were a single idea?** Not more effects on the same page: another way of telling it, made with the same brand, the same message and the same facts.

It is a second version, next to the first. People see Today, Hot, On fire and Lava together, and that is what shows them where the edge is: most of them do not know until they see it. The first level is already the prudent answer; if this one is prudent too, it is worth nothing. It is still a page that people go down and read. The one that breaks that is `lava.md`.

## What stays and what is yours to change

**Stays, exactly:**

- The identity: colours, letters, shapes, photos and drawings, icons, tone. Read `always` and `never` again. Cover the logo: it still has to be them.
- The message: what is offered, to whom and why. The headline can be staged in another way, but it says the same.
- The facts: every figure, price, condition and legal text, with its words. You do not add any.
- The main action: seen in the first screen, and at hand all the way.
- Everything people could find: each link, plan, question and legal text has a place. The program says which links are missing.

**Yours:** everything else. The order. How many sections there are, or whether there are any. The size of things. The menu. Which way the page goes, and what scrolling means. Whether there is a hero. What people do here. Those are habits, all of them.

## 1. Find it

Read the concept that you wrote for this version in the study (`study.md`, section 5), with its picture and its phrase, and `now.md`. The program does not accept the picture or the phrase of another version. Read the ten ideas in `brand/ideas.md`, and leave the leap of the first level out: it is already made. This is not that one, longer. Read also what the program says was made for other pages: that is used up. Then run `--improve <folder> --ideas --level 2`: it draws again where to start, with other things of the brand than the first level. The idea of the page comes out of there.

Write six in `brand/on-fire.md`, each one with this sentence, complete:

> The page is a ___ where people ___, and at the end ___.

If the sentence needs the words "scroll", "animation", "sections", "3D" or "immersive", there is no idea yet, only a technique. Good ones sound like something you could tell a friend, and the friend would guess the brand. There are no examples here, on purpose: you would make them again.

Take the six from different families, not six versions of one:

- **A place.** The page is somewhere, always the same place, and people walk around it. What is sold is in its rooms, its shelves, its streets.
- **An instrument.** The page is the product working, at full size. People do not read about it: they use it from the first second, and each argument appears because of something they did.
- **A story in time.** A day, a trip, an order from the kitchen to the door. The light changes, one person or one object goes through it, and each argument happens when it is needed.
- **One object.** A single thing of theirs, enormous, that opens, turns, fills or comes apart. Everything that is said is said on it.
- **The words.** Almost no pictures. Their letters, at a size nobody uses, do what they say.
- **A document of their world.** A receipt, a ticket, a map, a menu, a statement, a label. The page takes that shape honestly, with everything it implies.
- **A conversation or a question.** The page asks one thing first, and everything else answers what the person chose.

Then judge the six:

1. **Is it theirs?** Put a competitor's logo on it. If it works, it falls.
2. **Is it true?** The form has to say what the brand says. A bank "without borders" can be a place without edges. A slow craft cannot be a race.
3. **Does it carry the whole page?** Go through every section of today and say what it becomes. If half of them have to be piled up underneath as they were, it is an opening, not a page: back to the first level.
4. **Can it be made here?** With their pictures, their letters, CSS, SVG and code that one person can keep. No shoot, no 3D artist, no licence, no new library. Being poor in means is what makes ideas good.
5. **Does the hurried person win too?** In five seconds they know what it is and how to get it, even if they do not play.
6. **Does it worry you a little?** Between two that pass everything, take the one you would hesitate to present.

**Do not choose from the sentences alone.** Make three as still sketches: a simple HTML page with their real colours, letters and pictures, with the first screen and one moment in the middle, on a computer and on a phone. Take a picture of each and put them together with the page of today and with the first level. Choose the one that is furthest from those two and still, without any doubt, theirs. Save that sheet as `brand/on-fire.jpg` and write in `brand/on-fire.md` why you chose it.

## 2. Tell it in scenes

Make a list with everything today's page has, from top to bottom, and next to each thing, where it lives now. Put them in the order that `goals` asks for: understand, believe, act. What repeats another thing joins it: **on this page each thing is said once.** Never close it with everything again as a list, as text or as a summary. Nothing disappears without a reason written there.

Then divide the page in scenes, from three to seven. Each one is a different moment of the same idea, says one thing, and changes something that the next one inherits: if you could shuffle them, it is still a list of sections. Give them a rhythm: loud, quiet, loud. At least one has to be almost empty, and one, about half way, is where the idea goes further than people expected. The last one closes what the first one opened, with the main button inside it.

**Think of it as a film that people move with their finger**, not as a pile of blocks:

- Each scene has a job: show one thing so big that it does not fit, say one sentence with letters the size of the screen, prove something, let people breathe, help them decide. Two scenes in a row do not have the same job, nor the same composition.
- The scale changes. If the biggest thing of every screen has the same size, it is a list, however good each part is. In half of the screens, what is big is not a headline.
- What is held on the screen earns it: each turn of the wheel brings something new. A whole screen of wheel with nothing new is a page that got stuck.
- A scene does not end at its edge: it hands something to the next one. The same object goes on, the background becomes the next ground, one thing covers the other. Choose one or two ways and repeat them; five different ones are a catalogue.
- People stop anywhere, also half way through a change. There, words never sit on top of other words, and there is always something to look at.
- The part with the prices, the form and the questions is also a scene, with the same ground and the same letters. It is where most pages give up and put a white block.

Write it in `judgments.json`:

```
"fire": { "title": "", "idea": "", "breaks": "", "keeps": "", "takes": "", "risk": "", "layout": "", "reaches": "", "picture": "", "phrase": "", "mark": { "from": "", "image": "", "people": "", "moves": "", "ends": "" }, "scenes": [{ "title": "", "place": "opening", "sells": "", "how": "" }] }
```

`title` is the name you would give to the page. `idea` is your sentence, in 30 words or fewer: people read it next to the page, in the first view, `keeps` what of the brand stays, `takes` what it costs their team, and `risk` what could go wrong and how to try it with a small part of the visits. `layout` says in one sentence what fills the first screen and how the scale changes, `reaches` how the page gets the main goal of `brand.json`, and `picture` and `phrase` are the ones of `brand.json` that it is built on. `mark` is the one of `hot.md`, for the whole idea: it can share one of its four words with the main idea of another page or of the first level, and no more. A scene that people touch says how in `try`, like the pieces of `hot.md`.

`place` is `opening`, `section`, `journey` or `footer`. `texts` works as in the changes. Keep new words few: whatever you write that is not theirs, they have to approve. The first scene is A.

## 3. Make it

```
node "<skill>/inspect.mjs" --improve <folder> --level 2
```

It makes the second copy in `on-fire/site`: today's page with the corrections and without the new design or the hot ideas. The first version, in `improved`, is not touched. Work with `--level 2` in every command: `--level 2 --done A`, `--level 2 --check`.

- **Everything of section 4 of `hot.md` still applies**: the finished picture first, real people as they are, no code needed to read, less movement for whoever asks for it, names of your own, nothing that masks a file, the weight. Two things change: here you may rewrite the structure of the page, and you may hold people for more than three screens, if something happens in each one.
- **Build the skeleton first, as scene A**: the order, the sizes, what goes behind everything, the menu, the opening. Still. Look at it on a computer, on a phone and at 320, 768 and 1024 px before anything moves. Then write it down and go on with the next scene. You can write down a scene again as many times as you need.
- Take the old section out when its content already lives in a scene, in the same step. Never leave both, and never hide the old one with CSS: whoever listens to the page would hear everything twice.
- Each scene has its own outer element with its `data-motion`. The scenes that need A will say that they go with it: here that is fine. Still, whoever leaves out one of the others must find a page that makes sense.
- **On a phone it is staged again**, by hand if `phone.html` exists: vertical, with the thumb, with fewer things at once. It has to be as daring as on a computer. Most people will only see this one.
- **The scroll belongs to people.** It can mean something else (hours, floors, distance), but one turn of the wheel always moves something, forwards and backwards, and nobody gets stuck. What can be dragged, pressed or typed is also reached with the keyboard.
- **Always an exit.** The main button and the way to the plain facts (prices, help, entering the account) are visible at any moment, without having finished the story.
- One idea, one mechanism. Learn it in the first scene and use it to the end. Two clever mechanisms are a puzzle.
- All the code you write, together, under 120 KB. The pictures, only the ones that are seen, at the size they are seen, and the ones further down with `loading="lazy"`.
- Below the last scene comes the footer, with its links and its legal text, easy to read. It can take part in the idea; it cannot be sacrificed to it.

## 4. Look at it

`--level 2 --check` measures it, films each scene in `on-fire/check/motion`, goes down the whole page on a computer and on a phone, and builds `on-fire.html`. Open first `on-fire/check/walk-computer.jpg` and `walk-phone.jpg`, and `walk-short-phone.jpg`, what the bars of the browser leave: they are the whole page, half a screen at a time. Look at them small, as one drawing: the rhythm, the empty places and the scenes that repeat each other are seen there and nowhere else. Then look at every image of the film, answer the questions of `hot.md` and then these:

1. Tell the page to someone in one sentence. Is it the sentence you wrote, or did you have to say "and then there is a section with…"?
2. Open `proposals.html` and go down all the pages at once. With the logo covered, are they the same brand? With the brand covered, are they different pages? Both have to be yes.
3. For the main goal of `goals`: which scene makes people understand, which one makes them believe, and where do they act? Which scene does nothing for any goal? Take it out.
4. Go down fast, without stopping, as whoever is in a hurry. Do you still understand what it is and how to get it?
5. Is there a scene that is a normal section with a nice background? That is where the idea gave up. Think it again.
6. Does it get better towards the end, or was it all spent in the opening?
7. Open `on-fire.html` with a double click and go through it with the wheel of a mouse, and on the phone view. Does it get stuck, jump, or leave an empty screen?

If 2 fails on the first half, you left their identity: go back to `always`. If it fails on the second, you were shy: go back to the six ideas, not to the effects.

Then tell the person the truth about it: this version is to open the conversation. What it could cost them, and what to try before publishing it, is in `risk`.
