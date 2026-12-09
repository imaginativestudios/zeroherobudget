# Fill “See it in action” with the demo video

## Changes
- Remove the desktop and phone screenshot mockups from this section only.
- Replace the small clickable preview and pop-up playback with one inline demo video, centered and filling the section’s existing `max-w-5xl` content width.
- Use a responsive 16:9 player with native play, pause, volume, seek and fullscreen controls. Start playback only when the visitor chooses to play, with inline playback on phones.
- Reuse the current demo video and its poster as the player’s initial frame, not as a separate screenshot card.
- Preserve the section heading, description, calculator link, surrounding spacing and every other part of the page.

## Technical scope
- Update `Landing.tsx` to remove the mockup import and section placement.
- Update `DemoVideoPreview.tsx` to render the inline player instead of a preview button and dialog.
- Keep the existing media files unchanged and use `preload="metadata"` to avoid downloading the entire video immediately.

## Verification
- Check desktop, tablet and phone sizing, including 320px width, for overflow and a correctly proportioned player.
- Play and pause the demo through the visible controls and confirm it stays in the section, without opening a dialog.
- Run relevant existing tests and check the preview for errors. Do not publish.
