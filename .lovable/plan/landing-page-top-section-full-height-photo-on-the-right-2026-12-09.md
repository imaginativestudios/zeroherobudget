# Landing page top section: full-height photo on the right

## Goal
On desktop the photo fills the whole right half of the first screen, from just under the navigation to the bottom edge and out to the right edge of the window. All text and cards sit on the left. Tablet and phone get a stacked layout that suits each size.

## Desktop (1024px and wider)
```text
+--------------------------------------------------------------+
| Logo                                      Pricing   Sign In  |
+-------------------------------+------------------------------+
| From balances due to          |                              |
| a more balanced you           |                              |
| Description                   |        lifestyle photo       |
| [Get Started Free]            |    fills the full height     |
| caption                       |    and reaches the right     |
| Explore the demo + caption    |    edge, no rounded card     |
| Data protection points        |                              |
| Pricing card                  |                              |
+-------------------------------+------------------------------+
```
- The top section is exactly one screen tall (minus the navigation) and split 50/50.
- Left half: everything that is text, left-aligned and vertically centered: headline, description, Get Started Free and caption, Explore the demo and caption, the data protection points, the pricing card, and the Product Hunt badge when it is live.
- The data protection strip becomes a compact block that fits the left half (points in two columns with the link beneath) instead of one long line.
- The pricing card narrows to the left half's width with the same content.
- Right half: the photo, edge to edge, no tint, no border or shadow.
- The scroll cue stays at the bottom, centered over the left half so it does not sit on the photo.

## Tablet (768 to 1023px)
- Stacked: centered copy and button first, then the photo as a wide band across the full width, then the data protection points and pricing card.
- Solid dark teal behind the text. The tinted photo behind the text goes away so the same clear photo is used at every size.

## Phone (under 768px)
- Stacked in this order: headline, description, full-width Get Started Free and caption, photo (full width, roughly 4:3, showing the laptop and the woman), Explore the demo and caption, data protection points, pricing card.
- Buttons and links keep 44px touch targets, and nothing scrolls sideways down to 320px.

## Steps
1. Prepare the photo for a tall frame: recrop the existing photo (with the real dashboard on the laptop) so the laptop and the woman stay in view in a tall half-screen shape. If the crop loses too much of her, extend the photo upward and downward rather than making a new one.
2. Rebuild the top section as a full-bleed two-half layout on desktop, with the left half's content vertically centered.
3. Refit the data protection points and pricing card to the left half.
4. Build the tablet and phone stacked layouts and remove the tinted background version.
5. Measure on 1677x1138, 1440x900, 1280x800 and 1024x768 that the photo spans the full height under the navigation and that all left-half content fits without scrolling. Tighten spacing and headline size on short screens until it does, and report any size that does not fit.
6. Check 768x1024, 393x800 and 320x640 for order, spacing, touch targets and sideways scrolling.
7. Update the landing page tests: the 1024px check that expects the data protection strip on one line changes to expect it inside the left half.

## Technical details
- Files: `src/pages/Landing.tsx`, `e2e/first-visit.spec.ts`, photo assets under `src/assets/product/` (new tall crop as a CDN pointer; the tinted wide and tall background pointers are deleted from the page and from storage if nothing else uses them).
- Desktop: section `lg:grid lg:grid-cols-2 lg:h-[calc(100vh-4.5rem)] lg:min-h-[640px]`; left cell is a flex column with `justify-center` and its own padding aligned to the header's left padding; right cell holds an `<img>` with `h-full w-full object-cover` and an object position that keeps the laptop in frame.
- One `<img>` for all sizes, moved by layout rather than duplicated, with descriptive `alt`, explicit width and height, and eager loading since it is the main visual.
- Region names "Welcome to Zero Hero", "Data protection" and "Plan pricing", the single "Explore the demo" button and `ScrollCue` stay.
- Node Playwright has no browser here, so checks run through the Python browser check as before.
- Sign-up, demo data, pricing logic, the "See it in action" preview and other pages are untouched. Nothing is published.

## Risks
- On short laptop screens (1280x800) the left half holds a lot. If it cannot all fit comfortably, the first thing to shrink is the headline, then spacing; the pricing card is the last resort to move below the fold, and that would be reported.
- A tall crop of a wide photo is lower resolution on large monitors. If it looks soft, the photo is regenerated in a tall shape with the real dashboard placed on the screen again.
