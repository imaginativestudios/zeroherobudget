# Landing page top section: split layout on desktop

## Goal
On desktop, show the copy on the left and the lifestyle photo on the right, clear and untinted. Everything in the top section fits on the first screen.

## What visitors will see on desktop (1024px and wider)
```text
+--------------------------------------------------------------+
| Logo                                      Pricing   Sign In  |
+--------------------------------------------------------------+
| From balances due to            |                            |
| a more balanced you             |      lifestyle photo       |
| Description                     |   (woman on sofa with      |
| [Get Started Free]              |    Zero Hero on laptop)    |
| caption                         |      rounded corners       |
| Explore the demo  + caption     |                            |
+--------------------------------------------------------------+
| Data protection strip (one line)      | Pricing card         |
+--------------------------------------------------------------+
```
- Left column: headline, description, Get Started Free with its caption, then Explore the demo with its caption. Text is left-aligned.
- Right column: the photo in full color with rounded corners, no teal tint, on the solid dark teal background.
- Below both columns: the data protection strip and the pricing card, so the left column stays short.
- Product Hunt badge and scroll cue stay.

## Phones and tablets (under 1024px)
Unchanged from now: the photo stays behind the centered text with the teal tint. Say so if you would rather have the photo below the button there.

## Steps
1. Rebuild the top section as two columns from 1024px up, keeping the current stacked, tinted version below that.
2. Left-align the copy on desktop and scale the headline to fit the narrower column on two lines.
3. Crop the existing wide photo to a portrait-leaning frame centered on the woman and laptop. Because the photo is no longer tinted, place the real dashboard screenshot onto the laptop screen so the app text is exact, and check the result up close.
4. Move the data protection strip and pricing card into a row under the columns on desktop.
5. Measure that the whole section fits the first screen at 1677x1138, 1440x900 and 1280x800, and tighten spacing until it does. Report any size that still does not fit.
6. Recheck phone and tablet views are unchanged, check contrast, and update the landing page tests for the new arrangement.

## Technical details
- Files: `src/pages/Landing.tsx`, `e2e/first-visit.spec.ts`, one new photo asset (CDN pointer) for the desktop crop. The tinted background `<picture>` and overlay get `lg:hidden`; the right-column image gets `hidden lg:block`, with `alt` describing the scene.
- Grid: `lg:grid lg:grid-cols-2 lg:items-center lg:gap-12`, container stays `max-w-6xl`, 8-point spacing.
- Existing hooks stay: region names "Welcome to Zero Hero", "Data protection", "Plan pricing", the single "Explore the demo" button, `ScrollCue`. The 1024px test that expects the trust strip on one line should still hold since the strip keeps a full-width row.
- Node Playwright has no browser in this sandbox, so checks run through the Python browser check as last time.
- The "See it in action" demo preview, sign-up, pricing and other pages are untouched. Nothing is published.

## Risks
- At 1024 to 1279px wide the two columns are narrow; if the headline or photo feels cramped there, the split can start at 1280px instead.
- Placing the real screenshot on the laptop screen must match the photo's angle and lighting. If it looks pasted on, the fallback is a light blur on the screen area.
