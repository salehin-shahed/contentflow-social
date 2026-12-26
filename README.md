# ContentFlow — Social Media Content Calendar & Caption Studio

**Live demo:** https://salehin-shahed.github.io/contentflow-social/

Most small businesses post on social media "when they remember" — then wonder why it brings no
enquiries. ContentFlow fixes that in one sitting: pick a business type, choose how often you can
realistically post, and it builds a balanced **30-day content calendar** with a ready-to-post
caption for every post.

## What it does

- **Four demo businesses** — dental clinic, cleaning company, hair salon and plumbing company,
  each with its own services, offer, audience and hashtags (all fictional).
- **30-day plan generator** — 3, 5 or 7 posts per week across Facebook, Instagram, TikTok and
  LinkedIn, balanced across six content pillars (Educate, Proof, Offer, Behind the scenes,
  Community, FAQ) using a target-share algorithm, so the feed never becomes all offers or all tips.
- **Visual month calendar** — colour-coded by pillar, click any post to open it in the studio.
- **Caption studio** — three caption options per post: scroll-stopping hook, pillar-matched body,
  goal-matched call to action (bookings / enquiries / trust / followers) and a hashtag set built
  from city + service + niche. One click copies and marks the post Drafted.
- **Post queue** — search and filter by pillar, platform and status; advance posts
  Idea → Drafted → Scheduled → Published.
- **Consistency score (0–100)** — transparent maths: posting frequency (40), pillar balance (30),
  drafted-ahead readiness (20), platform spread (10), with plain-English advice on what to fix next.
- **Planning estimates** — estimated monthly reach from follower count and format mix, clearly
  labelled as an estimate, plus pillar-balance chart and platform mix.
- **Take it with you** — CSV export, copy next 7 days (WhatsApp/email-ready), print stylesheet.
- **Saved locally** — your plan persists in `localStorage`; nothing leaves the browser.

## Tech

Pure HTML, CSS and JavaScript — no framework, no build step, no dependencies, no network calls,
no external fonts or images. The chart is hand-drawn on `<canvas>`. Fully responsive.

## Run it

Open `index.html` in any browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Why I built it

Part of my one-project-a-day series building real tools small businesses would pay for. ContentFlow
doubles as a FlowCraft Agency lead magnet and a sellable monthly content-planning service: the same
pillar system an agency uses, packaged so an owner can run it in minutes.

Built by [Salehin Shahed](https://github.com/salehin-shahed) — Freelance Webflow Developer,
Founder & CEO of FlowCraft Agency.
