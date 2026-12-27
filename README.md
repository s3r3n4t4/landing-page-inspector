# Landing Page Inspector

[![Release](https://img.shields.io/github/v/release/s3r3n4t4/landing-page-inspector?style=for-the-badge&logo=github&label=release&color=2448ff)](https://github.com/s3r3n4t4/landing-page-inspector/releases/latest)
[![80 review points](https://img.shields.io/badge/review-80%20points-0078D4?style=for-the-badge)](examples/README.md)
[![MIT license](https://img.shields.io/badge/license-MIT-3DA639?style=for-the-badge)](LICENSE)

[![Works with Claude Code and Codex](https://img.shields.io/badge/works%20with-Claude%20Code%20%C2%B7%20Codex-D97757)](#install)
[![Node 22 or later](https://img.shields.io/badge/Node-22%2B-5FA04E?logo=nodedotjs&logoColor=white)](https://nodejs.org/en/download)
[![No dependencies](https://img.shields.io/badge/dependencies-none-6E5494)](package.json)

Checks whether your landing page persuades and whether it works: 52 points measured in your own browser, 28 judged against written criteria, and one short list of changes, in order and ready to copy. It is a skill for Claude Code and for ChatGPT / Codex, and it also runs from the terminal.

![A finished review of basecamp.com: the verdict, a first look, what this visitor would do, what already works, a map of the page and the first change, with its before and after](examples/report.jpg)

*Sample review of basecamp.com. It was asked for as the owner of a 12-person agency who wants to know what it costs. The judged points and the prediction are an AI's opinion. Basecamp did not take part.*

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

To see which version you have, use the same command with `describe --tags` instead of `pull`. If something follows the number, as in `v0.4.0-1-g1a2b3c4`, you also have changes made after that version.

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

## How to use the report

1. Read the changes. There are seven or fewer, each one is a single task, and the first one matters most. Under each title you see its impact, how long it takes and who can do it. Minor fixes are together at the end.
2. Untick the ones you do not want.
3. Press the only button. It copies the ticked changes, with their final texts and sample code.
4. Paste them into Claude Code, Codex, Cursor or another AI that can edit your page. The copied text names the exact files and elements of each measured problem, and the AI will ask you for whatever is in brackets.
5. If you asked for the review from the project of your page, you do not need to copy anything: say “apply 1, 2 and 5”. It changes only those, and does not publish anything.
6. Run the review again with `--before` to compare the scores.

You can also copy a single text by hand: press “See the new texts” in a change, and one click selects one whole.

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
- The “after” images are previews. The real result depends on how the page is built.
- It finds problems. It does not guarantee sales or Google rankings.

## Privacy

The program runs on your computer and has no account or server of its own. It opens the page you give it, opens once the page its main button leads to and its privacy notice, checks all of its links, opens it again to take the before and after, and saves the report in a local folder. When you use it as a skill, your assistant reads the page text and the screenshots to judge the 28 points.

## Tests

```
npm test
```

## License

[MIT](LICENSE). Made by [Camilo Salazar Paris](https://github.com/s3r3n4t4).
