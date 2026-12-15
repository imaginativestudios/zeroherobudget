# Hard hero photo boundary on mobile and tablet

## Goal
Make the transition from the dark teal content area to the hero photo crisp on phones and tablets, matching the clean desktop split.

## Change
1. Remove the mobile/tablet-only gradient overlay at the top of the hero photo in `src/pages/Landing.tsx`.
2. Keep the existing stacked layout, photo crop, spacing, typography, and desktop presentation unchanged.
3. Do not add a visible border; the direct teal-to-photo edge supplies the hard line.

## Verification
- Check the landing page at phone and tablet widths below 1024px, confirming there is no fade above the photo.
- Check at 1024px and wider to confirm the desktop split is unchanged.
- Run the relevant landing-page checks and confirm the build passes.

## Technical details
- Only the gradient overlay and its outdated comment need removal.
- The existing 1024px `lg:` breakpoint remains the boundary between the stacked and side-by-side layouts.
- Nothing will be published.
