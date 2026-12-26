# Landing Page Inspector

Checks whether your landing page persuades and whether it works: 52 points measured in your own browser, 28 judged against written criteria, and one report with every fix ready to copy. It is a Claude Code skill, and it also runs from the terminal.

![A finished review of basecamp.com: the verdict, the first screens and what a visitor would do](examples/report.jpg)

*Sample review of basecamp.com. The visitor and the judged points are an AI's opinion. Basecamp did not take part.*

- **52 measured points**, checked in a real browser: mobile, speed, SEO, what robots and AI can read, accessibility, links and security.
- **28 judged points**, evaluated by an AI that follows written criteria and quotes the page: offer, copy, attention, design and trust.
- **One visitor.** Say who visits and what they want, and the review is made through their eyes. If you do not know, the skill proposes the most likely person and predicts what they would do: act, look around or leave.
- **One HTML report** you can send to anyone: all 80 points with their evidence, the screenshots, and every fix ready to copy.

See the [results on real pages](examples/README.md).

## Install

You need [Node](https://nodejs.org) 22 or newer and Chrome, Edge or Chromium. There are no dependencies to install.

```
git clone https://github.com/s3r3n4t4/landing-page-inspector.git "$HOME/.claude/skills/landing-page-inspector"
```

The same command works in PowerShell, macOS and Linux. Then open Claude Code and ask:

> Review my landing page https://example.com

You can add who visits and what they want:

> Review https://example.com as the owner of a small bakery who wants to know the price

If you leave out one or both, Claude asks once and, if you skip it, proposes them.

To update it, run `git -C "$HOME/.claude/skills/landing-page-inspector" pull`.

## What you can copy from the report

| Text | What it is for |
| --- | --- |
| Full plan | Paste it into Claude Code, Cursor or another AI and fix everything in order |
| Task list | Move the fixes to Notion, GitHub or your task manager |
| Summary | Send the result by email or message |
| Proposed texts | Replace headlines, buttons or descriptions |
| Sample code | Solve technical points: SEO, accessibility, speed and security |
| Instruction for one point or one group | Fix only one part |

Proposed texts appear once an AI has completed the judged points. You fill in whatever is in brackets.

## Use it without AI

From the project folder, this runs the 52 measurements and leaves the visitor and the judged points pending:

```
node inspect.mjs https://example.com
```

| Option | What it does |
| --- | --- |
| `--out <folder>` | Chooses where to save the report. By default, `reports/` |
| `--mine` | Also looks for open private files. Use it only on sites you own |
| `--visitor "text"` | Says who visits the page |
| `--goal "text"` | Says what that person wants to do there |
| `--cta "text"` | Says which one is the main button |
| `--lang es` | Visits the page as someone who reads that language |
| `--report <folder>` | Builds the report again after you edit `judgments.json` |
| `--before <folder>` | Compares with an earlier review |
| `--quick` | Measures speed only once. Good for testing, not for scoring |

The report is in English. The page can be in any language; generic links and form fields are recognized in English and Spanish.

## How it scores

Each point weighs from 1 to 5. A pass counts in full, "can improve" counts half and a fail counts nothing. Points that do not apply are left out. A critical failure, such as an exposed key or a broken image, caps its group at 40 and sets the verdict to "Do not publish yet".

The points, weights and criteria are in [`src/points.mjs`](src/points.mjs).

## Limits

- Speed is measured on a simulated phone and changes between runs. It does not replace data from real visits.
- Attention and what the visitor would do are predictions, not a study with people. The prediction does not change any score.
- The program can be wrong. Check each failure by hand before you trust it; you can correct it in `judgments.json`.
- It does not open pages behind a login or submit forms.
- It finds problems. It does not guarantee sales or Google rankings.

## Privacy

The program runs on your computer and has no account or server of its own. It opens the page you give it, checks up to 60 of its links and saves the report in a local folder. When you use it as a skill, Claude reads the page text and the screenshots to judge the 28 points and follow the visitor.

## Tests

```
npm test
```

## License

[MIT](LICENSE). Made by [Camilo Salazar Paris](https://github.com/s3r3n4t4).
