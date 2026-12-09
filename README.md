# Agentic Development

The take-home page for my workshop "Agentic Development: From Prompts to Powerful Skills and Workflows" at
Monmouth University on December 9, 2026. The QR code at the end of the talk points here.

Live: https://chris-buzz.github.io/agentic-development/

It covers what an AI agent is and the three habits from the talk (context, skills and workflows), with diagrams,
prompts to copy, starter files, the people worth learning from and further reading.

## What's in the repository

| File | What it does |
| --- | --- |
| `index.html` | The whole page, including the four diagrams drawn as inline SVG |
| `styles.css` | The look, phone first, with a sticky contents list from 1080px wide |
| `copy.js` | The Copy buttons, and the contents link that marks the section being read |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are, without running Jekyll |
| `docs/screenshots/` | The page at phone (390px) and desktop (1440px) width |

There is no build step. GitHub Pages serves the files from the `main` branch.

## Design brief

For CS students and faculty who scan a QR code at the end of a talk, so most open it on a phone, and for anyone
who finds it from my resume. It should feel calm and clear, like good course notes. It uses the deck's look: a paper
ground (#F7F4ED), near-black ink (#141311) and one color per act (Context #2F5BFF, Skills #0F8F63, Workflows
#E2560F), in Plus Jakarta Sans with JetBrains Mono for code. The reference is the workshop deck itself, with its
full-color act openers and a colored marker for each act. Small text in an act's color uses a darker shade so it
stays readable on paper.

## Run it locally

Open `index.html` in a browser, or serve the folder:

```
python -m http.server 8000
```

Views are my own, not IBM's or Monmouth University's.
