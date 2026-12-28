# Landing Page Inspector

<!-- On each release, change the number in badges/release.svg -->
[![Release](badges/release.svg)](https://github.com/s3r3n4t4/landing-page-inspector/releases/latest)
[![80 review points](badges/review.svg)](examples/README.md)
[![MIT license](badges/license.svg)](LICENSE)

[![Works with Claude Code and Codex](badges/works-with.svg)](#install)
[![Node 22 or later](badges/node.svg)](https://nodejs.org/en/download)
[![No dependencies](badges/dependencies.svg)](package.json)

Gives you back your landing page already improved, in three versions: **Hot**, **On fire** and **Lava**, from faithful to daring. It reviews 80 points, learns how your brand looks and moves, makes each version in a copy and shows them together with the page of today. If you like one, you use it; if you do not like one change, you leave it out. It is a skill for Claude Code and for ChatGPT / Codex, and it also runs from the terminal.

![A finished review of basecamp.com: the verdict, a first look, what this visitor would do, what already works, a map of the page and the first change, with its before and after](examples/report.jpg)

*Sample review of basecamp.com. It was asked for as the owner of a 12-person agency who wants to know what it costs. The judged points and the prediction are an AI's opinion. Basecamp did not take part.*

- **Three versions, always.** You do not have to choose before you see them:
  - **Hot** is your page, designed again today, with a few pieces that dare.
  - **On fire** tells the whole page with one idea.
  - **Lava** stops behaving like a page: one continuous take, made of something of yours that answers to the hand, and one rule of every website broken on purpose.
- **It studies you first.** Before it draws anything, it works out what your page has to get and what people need before they do it. It looks at what each colour, letter and picture of your brand is for, and reads about what you do and what people say of you. Each version is built on a different picture and a different phrase of yours.
- **All of them at once.** The first thing you open shows today and the three versions side by side. Press “Play” and they go down at the same time, on a computer and on a phone. “See the analysis” explains why.
- **Your page with the changes made.** You see each one whole, on a computer and on a phone, switch between today and improved, and untick what you do not like. Your page is not touched until you say so.
- **Hot ideas that are still your brand.** Before it changes anything, it studies your colours, letters, illustrations, icons and movement, here and on a few more pages of your site. Then it proposes from one to four pieces with motion, where your page needs them: faithful to who you are, and free from what every page of your kind does. One of them is the leap, the one that takes your brand out of its box. All of them are made with what you already have: no shoots, licences or new libraries. You play each one on your page and keep the ones you like.
- **Motion that behaves.** Each piece is filmed on a computer and on a phone. The headline and the main button cannot wait for it, it has to stop or have a pause button, and it stays still for people who ask for less movement.
- **Each version is walked from top to bottom** with the wheel of a mouse, stopping every half screen. The program says when a screen is empty, when nothing happens while people scroll, when words fall on top of other words and when the page is not right on the way back up.
- **The copy is measured again**, before and after in the same conditions, to see what was solved and whether something got worse.
- **It does not make things up.** If a price, a quote or a figure is missing, that text stays as it is and you get a list of what it needs from you.
- **52 measured points**, checked in a real browser: mobile, speed, SEO, what robots and AI can read, accessibility, links and security.
- **28 judged points**, evaluated by an AI that follows written criteria and quotes the page: offer, copy, attention, design and trust.
- **A map of the page** with a number where each change goes, and what already works, so nobody breaks it.
- **A before and after** of each change that can be seen, taken on the real page with the place marked. The site itself is never touched.
- **A first look without knowing the page.** Before anything is read, another AI sees only the first phone screen and says what it understood, who it is for, what it would press and what it is left wondering. If your assistant cannot start another one, it answers before it reads the rest, and the report says so.
- **Next to your competition, if you want.** Name one or two competitors when you ask, or add them when the review is finished. You see the first screens side by side, and who is ahead in business (offer, price, difference, proof, risk) and in experience (first screen, main button, steps, speed, reading). What you can learn from them goes into the same seven changes. The skill never chooses a competitor for you.
- **For one visitor, if you want.** Say who visits or what they want, and the page is reviewed through their eyes, with a prediction: they would act, look around or leave. If you do not say it, the review is general.
- **Where the main button leads.** It opens that page once, without filling in or sending anything, to see whether it keeps the promise and to take the price and the conditions from there. If a proposed text has a figure that is not on your site, it warns before building the report.
- **One HTML report** you can send to anyone. It opens with a few changes in order, each with its final text. Below, each group has its score and a “See details” button with its points and the evidence; the screenshots open the same way.

See the [results on real pages](examples/README.md).

## Install

You need Chrome, Edge or Chromium, and [Node](https://nodejs.org/en/download). Node 24 is recommended; 22 is the minimum. Whichever you use, install its latest update, which brings the security fixes. There are no dependencies to install.

Choose the assistant you use. The commands are the same in PowerShell, macOS and Linux.

### Claude Code

```
git clone https://github.com/s3r3n4t4/landing-page-inspector.git "$HOME/.claude/skills/landing-page-inspector"
```

### ChatGPT / Codex

Codex uses the same kind of skill in the terminal, in your editor and in the ChatGPT desktop app, and reads it from this folder:

```
git clone https://github.com/s3r3n4t4/landing-page-inspector.git "$HOME/.agents/skills/landing-page-inspector"
```

ChatGPT on the web is not covered: the skill runs a program and opens a browser on your computer.

These steps follow OpenAI’s documentation. A full review has not been tested inside Codex yet: if something fails, [tell me](https://github.com/s3r3n4t4/landing-page-inspector/issues).

### Update

The skill does not update itself. Run the command for your assistant, then open a new session.

Claude Code:

```
git -C "$HOME/.claude/skills/landing-page-inspector" pull
```

ChatGPT / Codex:

```
git -C "$HOME/.agents/skills/landing-page-inspector" pull
```

To see which version you have, use the same command with `describe --tags` instead of `pull`. If something follows the number, as in `v0.5.0-1-g1a2b3c4`, you also have changes made after that version.

To hear about new versions, choose **Watch → Custom → Releases** at the top of this repository.

## Use it

Open a new session in your assistant and ask for the review.

In Claude Code:

```
/landing-page-inspector Review my landing page https://example.com
```

In Codex:

```
$landing-page-inspector Review my landing page https://example.com
```

In the ChatGPT desktop app, type `@` and choose the skill instead of writing `$landing-page-inspector`. If it does not show up, restart the app.

Codex runs without internet access by default, so it will ask for your permission to open the page. Approve it: without it, nothing can be measured.

That gives you a general review. To review the page for someone in particular, say who visits, what they want, or both:

> Review https://example.com as the owner of a small bakery who wants to know the price

To compare it with a competitor, name it:

> Review https://example.com and compare it with https://competitor.com

## How to use the improved page

Open `proposals.html` with a double click.

1. Press “Play” to see the four pages going down together, on a computer or on a phone, and open the one you want to see whole. “See the analysis” and “See the proposals” go from one page to the other.
2. Inside, the switch goes through **Today**, **Hot**, **On fire** and **Lava**. “Show me” takes you to the place of each change, and “Play it” starts a piece from the beginning.
3. Untick what you do not like: the page changes at once.
4. Say “use Hot” to your assistant, or “use On fire without the 3 and the B”. The button of the page copies that message for you.

What happens then depends on what you gave it:

| You have | What you get |
| --- | --- |
| The code on your computer | The changes you chose are written in your project, exactly as you saw them. It does not publish anything, and “go back” leaves it as it was |
| Only the address of a simple page | An `index.html` with its files, which can replace the original |
| Only the address of a page made with React, Webflow or similar | A faithful copy to look at and approve, where menus and forms do not work. The changes are made afterwards where the page is edited |

`report.html` explains why: the changes in order, the score of each group and the evidence of each point. To compare with an earlier review, add `--before`.

## Use it without AI

From the project folder, this runs the 52 measurements and leaves the judged points pending. The changes are grouped by topic, without proposed texts:

```
node inspect.mjs https://example.com
```

| Option | What it does |
| --- | --- |
| `--out <folder>` | Chooses where to save the report. By default, `reports/` |
| `--mine` | Also looks for open private files. Use it only on sites you own |
| `--visitor "text"` | Says who visits the page. Without it, the review is general |
| `--goal "text"` | Says what people want to do there. Without it, the review is general |
| `--cta "text"` | Says which one is the main button |
| `--lang es` | Visits the page as someone who reads that language |
| `--report <folder>` | Builds the report again after you edit `judgments.json` |
| `--versus <address>` | Compares with a competitor. Repeat it for a second one. With `--report`, adds it to a finished review without measuring your page again |
| `--changes 1,2,5` | With `--report`, prints only those changes, ready to apply. `all` prints every one |
| `--before <folder>` | Compares with an earlier review |
| `--quick` | Measures speed only once. Good for testing, not for scoring |

You can also make the improved page by hand, once the changes are written in `judgments.json`:

| Command | What it does |
| --- | --- |
| `--improve <folder> --source <project>` | Copies the project next to the report. Without `--source`, saves the page from its address |
| `--improve <folder> --brand` | Studies the brand again. It is done by itself when the copy is made |
| `--improve <folder> --done 1` | Writes down what you changed in the copy as change 1. Hot ideas have letters: `--done A` |
| `--improve <folder> --undo 1` | Takes that change out of the copy |
| `--improve <folder> --level 2` | Starts the copy of On fire. Add it to the other steps to work with that copy |
| `--improve <folder> --level 3` | Starts the copy of Lava. Add it to the other steps to work with that copy |
| `--improve <folder> --today` | Saves the page of today again, with its movement, its videos and its tabs, and says how close it is to the site |
| `--improve <folder> --ideas` | Draws where the main idea starts, and shows what was made for other pages. With `--again`, it draws another time: use it if you want a different proposal |
| `--improve <folder> --check` | Measures the copy, films the pieces, goes down the whole page and builds `proposals.html` and the page of that version. Add `--url` if the project has to be run |
| `--improve <folder> --use 1,2,5` | Writes those changes in the project. `all` uses every one, and `none` leaves it as it was |

The report is in English. The page can be in any language; generic links, empty titles and form fields are recognized in English and Spanish.

## How it scores

Each point weighs from 1 to 5. A pass counts in full, "can improve" counts half and a fail counts nothing. Points that do not apply are left out. A critical failure, such as an exposed key or a broken image, caps its group at 40 and sets the verdict to "Do not publish yet".

The points, weights and criteria are in [`src/points.mjs`](src/points.mjs).

## How often it is right

An AI that did not see the rules wrote invented pages with an answer key: which points are fine and which have a problem, half of them hard to notice.

On the five pages that the program had never seen, it found **29 of 33 problems** and gave **2 false alarms in 191 points without a problem**. After fixing what the fifteen pages showed, it finds 98 of their 99 problems with no false alarms, but expect the first number on a page of your own: the program was corrected with these. Checking the five public [examples](examples/README.md) by hand showed five more false alarms, which are fixed too.

This covers 48 of the 52 measured points; the other four need a published site. It does not cover the judged points. The pages and their keys are in [`accuracy/`](accuracy), and you can repeat it:

```
node accuracy/measure.mjs
```

## Limits

- Speed is measured on a simulated phone and changes between runs. It does not replace data from real visits.
- The comparison covers what the pages say, not the companies behind them. “Not said” does not mean that they do not have it.
- The first look is one AI looking at one image. It shows what the screen fails to say, not what most people would think.
- Attention and what the visitor would do are predictions, not a study with people. The prediction does not change any score.
- The program can be wrong. Check each failure by hand before you trust it; you can correct it in `judgments.json`.
- It does not open pages behind a login, press buttons that are not links or submit forms.
- The “after” images of the report are previews. The improved page is the real result when the code is on your computer; otherwise, it is a copy of what people see.
- If the project has to be run, as with React, unticking a change does not show at once: it is left out when you use the page.
- It starts from the page you have, with its message and its facts. It does not invent a new offer.
- The three versions take time. In our last test, Lava alone took an assistant about an hour. Say it if you want fewer.
- So that two pages do not end up with the same idea, it writes down on your computer what it made for each one: the site, the folder and a few words about each idea, in `.landing-page-inspector/made.json`, inside your user folder. It is not sent anywhere, and you can delete it. It only knows what was made on that computer.
- The hot ideas are made by an AI that looked at your brand, not by your design team. Whoever looks after the brand should see them before they are published. On fire and Lava go further on purpose: use them to choose a direction, and try them with a few visits before you replace a page that already sells.
- It finds problems. It does not guarantee sales or Google rankings.

## Privacy

The program runs on your computer and has no account or server of its own. It opens the page you give it, opens once the page its main button leads to and its privacy notice, checks all of its links, opens it again to take the before and after, opens up to three more pages of the same site to learn the brand, and saves the report and the improved copy in a local folder. Files that usually hold keys, such as `.env`, are not copied. When you use it as a skill, your assistant reads the page text and the screenshots to judge the 28 points.

## Tests

```
npm test
```

## Thanks

The idea of walking a finished page to look for empty screens, words on top of others and stretches where nothing happens, and some of the advice about rhythm, come from [Taste Skill](https://github.com/Leonxlnx/taste-skill) by Leonxlnx (MIT). Its code is not used here. If you want to build a page from scratch instead of improving one you have, look at it.

## License

[MIT](LICENSE). Made by [Camilo Salazar Paris](https://github.com/s3r3n4t4).
