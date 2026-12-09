# Landing page top section: lifestyle photo behind the text

## Goal
Replace the product window added this session with a lifestyle photo of a person using Zero Hero. The photo fills the top section behind the text with a dark teal tint. The whole top section fits on the first screen, as it did before the product window.

## What visitors will see
- A full-width photo behind the headline: a relaxed person at home looking at the Zero Hero dashboard on a phone or laptop, in warm natural light.
- A dark teal tint over the photo so the white text stays easy to read.
- The same centered content as before, in the same order: headline, description, Get Started Free button and caption, data protection strip, Explore the demo link and caption, pricing card, Product Hunt badge, scroll cue.
- No product window or play button in the top section.
- In "See it in action", a small clickable preview that plays the demo video.

## Steps
1. Remove the product window from the top section and restore the earlier spacing, so the content height matches what it was before.
2. Generate the lifestyle photo in two crops: wide for desktop and tablet, tall for phones. Composite the real dashboard screenshot onto the device screen so the app shown is the real one, not an invented screen. Review faces, hands and the screen for defects and regenerate if needed.
3. Place the photo as the background of the top section with the teal tint. Keep the person off-center on desktop so the face is not under the headline; on phones keep the subject low in the frame, under the text.
4. Measure that the top section fits the first screen at 1677x1138 (your current view), 1440x900, 1280x800, 768x1024 and 393x800, and compare against the height before this session's change. Report any size where it did not fit before either.
5. Check text contrast against the tinted photo at its brightest point and darken the tint until it meets AA.
6. Demo video: no play button in the top section. In the "See it in action" section lower on the page, add a small clickable preview of the demo (a still from the video with a play symbol and "Watch the demo, 0:42"). Clicking it opens the 42-second video in the same pop-up built this session. The device pictures and calculator link already in that section stay.
7. Run the landing page tests, update the one added this session to click the preview in "See it in action", and save.

## Technical details
- Files: `src/pages/Landing.tsx`, `src/components/HeroShowcase.tsx` (renamed and reduced to the preview thumbnail plus video dialog; thumbnail is a real button with a 44px minimum target, lazy-loaded image, video fetched only on open), `e2e/first-visit.spec.ts`, new photo assets under `src/assets/product/` as CDN pointers, unused `dashboard-hero.webp` removed if nothing else uses it.
- Background as an `<img>` with `object-cover`, `alt=""` and `aria-hidden`, loaded eagerly with a `<picture>` source for phones; overlay uses the existing `primary-dark` token at partial opacity, no raw colors. The section keeps `bg-primary-dark` as the fallback while the image loads.
- WebP, target under 200 KB desktop and 90 KB phone, so first paint is not slowed.
- Existing test hooks stay: region names "Welcome to Zero Hero", "Data protection", "Plan pricing", the single "Explore the demo" button, and `ScrollCue`.
- No changes to sign-up, demo data, pricing, metadata or any other page. Nothing is published.

## Risks
- A generated person can look artificial. If no result looks natural, the fallback is a photo with hands and device only, no face.
- A busy photo competes with the text. The tint will be fairly strong, so the photo reads as atmosphere rather than a sharp picture.
