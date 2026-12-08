# Launch video fixes: demo widget, end tagline, longer pricing screen

Three changes to the two videos in Files. Nothing in the app, its tests or the published site changes. No new video files exist yet; the earlier work this turn was inspection only.

## What I found in the current videos

- Demo widget, demo video: the "Demo Mode" box with the "Create Free Account" button sits in the side menu under the logo. It shows in all five app scenes (Dashboard, Budget, Debt Strategy, Transactions, Reports), not only the home screen, including while each scene zooms in and while scenes fade into each other.
- Demo widget, launch video: the Dashboard scene opens on the full desktop screen, which has the same side menu. I have not yet checked it, or the phone screens, at full size. That check is step 1.
- End tagline, demo video: the last screen says "Calm plans. Steady progress." under the logo.
- End tagline, launch video: the last screen has no tagline line. It shows the logo, "Launching on Product Hunt", "December 15, 2026" and the web address. There is nothing to replace there.
- Pricing screen, demo video: it is on screen for about 3.2 seconds and its headline reads "Start free. Upgrade when you are ready."
- The app's side menu now says "My Plan" where the videos say "Journey".

## What I will do

1. Check every scene of the launch video at full size for the demo widget and for any tagline-style line, and list where they are.
2. Remove the demo widget everywhere it shows in both videos. The menu items move up to sit directly under the logo, the way the app looks for a signed-in user, with plain menu background below "Reports". The menu is rebuilt from a fresh picture of the same side menu with the widget hidden, placed to follow each scene's zoom, movement and fades. The label stays "Journey" so nothing else in the videos changes.
3. Demo end screen: replace "Calm plans. Steady progress." with "From balances due to a more balanced you" on one centered line, same font, color, size and fade as the line it replaces. No period.
4. Launch end screen: leave as is, since it has no tagline line. Say so in the report. (Adding the tagline there is listed under Optional.)
5. Demo pricing screen:
   - Headline becomes "Start free. Upgrade to link your bank accounts." in the same font, color and size, centered on one line, with the same entrance and exit.
   - The screen holds for about 2 seconds longer (about 5.2 seconds in total) by extending its still moment. Everything before and after keeps its own timing.
   - Prices stay $10 a month and $99 a year, as in the app.
6. Music for the demo video: the video becomes about 41.9 seconds, so the lo-fi track is cut again from the saved track (42.4 seconds long) to the new length, at the same loudness as now, with the same 2 second fade out. The launch video keeps its audio untouched.
7. Save as new files and leave every existing file alone:
   - videos/zero_hero_product_hunt_launch_v5.mp4
   - videos/zero_hero_product_demo_v6.mp4
8. Check and report:
   - every frame where an app screen with the side menu shows, in both videos, for any trace of the widget, a gap, a smear or a leftover edge
   - every frame of the demo end screen and pricing screen, including fades
   - both end cards still show the December 15 date, the opening tagline and "Ask Zoe" are unchanged
   - anything that still looks off

## What changes from your earlier instructions

- The demo video gets about 2 seconds longer, so "same length" and "copy the audio unchanged" can no longer both hold for that video. The music is the same track at the same level, just cut to the new length.
- Frames that are edited are saved again at near-lossless quality. Stretches with no edits are copied exactly. In the demo video most frames between the opening and the end are edited, because the widget is in every app scene.

## Optional

- Add "From balances due to a more balanced you" to the launch video's end screen, between the logo and "Launching on Product Hunt". This shifts that screen's layout, so it is not included unless you ask.
- Apply the same pricing headline to the launch video, which says "Start free. Upgrade when ready."

## Technical details

- Side menu layer: Playwright screenshots of the sidebar at 1440x900, 3x, demo data loaded, the demo badge hidden with injected CSS and the "My Plan" label set to "Journey" in the page only. Geometry already confirmed to match the video's menu at a scale of about 0.868.
- Per-frame placement: scale and offset of each scene's page tracked against that scene's last unzoomed frame; fades handled by solving for the mix between the two known still frames. Clipped to the window's rounded content area.
- Text: Inter variable font, weights and sizes measured from the existing lines, same compositing method as the earlier opening-tagline edit.
- Pricing hold: duplicate the static hold frames (1038 to 1081) to add 60 frames; headline swapped on frames 986 to about 1121 including entrance and exit.
- Encode: x264 near-lossless for edited ranges, stream copy for untouched ranges where keyframes allow; audio AAC 48 kHz 192 kbps stereo for the demo, loudness matched to -17.7 LUFS, peak checked.
