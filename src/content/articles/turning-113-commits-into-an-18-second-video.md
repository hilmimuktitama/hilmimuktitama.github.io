---
title: "Turning 113 Commits Into an 18-Second Video"
description: "I spent too much time tweaking my personal site, and even more time turning its git history into an 18-second video. Here is what actually worked—and what broke—across capture, animation, music, and sound design."
pubDate: 2026-12-13T00:00:00+07:00
tags:
  - AI
  - building
  - motion
  - audio
---

I spent way too much time tweaking my personal site this year, and then even more time turning 113 commits of its git history into an 18-second video just for fun.

<figure style="margin: 2rem 0;">
  <video controls playsinline preload="metadata" aria-label="113 commits in 18 seconds" src="/videos/live-rebuild-16x9.mp4" style="width: 100%; display: block; border-radius: 4px; border: 1px solid var(--rule);"></video>
  <figcaption style="margin-top: 0.75rem; font-family: var(--mono); font-size: 0.75rem; color: var(--muted);">113 commits in 18 seconds (16:9, sound on).</figcaption>
</figure>

The idea was simple: one continuous shot on the screen. Start at the earliest version of the homepage, rebuild forward through each major design era—accelerating as it goes—land on the current layout, click into Writing, scroll, open an article, slide back home, and hold still.

Getting that 18-second clip to actually look and sound right took far more passes than I expected. Most of the real lessons had nothing to do with aesthetics. They came from subtle technical failures in capture, animation, music generation, and sound design—and from noticing how often a clean-looking build report hides something that feels wrong the moment you watch or listen to it.

## Capture real commits, animate per element

The fastest way to make a website evolution video feel generic is to crossfade full-screen screenshots or float them in a dark void. What makes it read like a *live rebuild* is keeping everything on one fixed `1920×1080` stage and animating elements where they actually live on the page.

To do that, I picked milestone commits representing each distinct visual era plus the current live site, captured full-bleed `1920×1080` screenshots, and sliced each era into independent regions—navigation, hero headline, rows, artwork, footer—placed at their exact `(x, y, w, h)` coordinates. For animated 3D artwork, capturing 18 frames and packing them into a vertical sprite sheet stepped on twos (two video frames per artwork frame) turned out to be much cleaner and more deterministic than trying to run live WebGL during frame-by-frame capture.

I tuned the timeline in HyperFrames and Anime.js using `npx @animatorkit/editor` so I could scrub frame-by-frame instead of guessing curves. Turning on `data-motion-blur="on"` with a `90` shutter gave fast slides a subtle smear without turning typography into mush. Treating UI regions like objects with different weights also mattered right away: short anticipation (`2–4` frames), faster exits than entrances (`40–50%` shorter), staggered starts across independent regions (`2–6` frames), and shorter era windows as the video accelerated toward the present.

A few visual bugs only showed up once I inspected individual frames. A tight hero crop quietly sliced the bottom bowl of a tilted headline. A naive sprite recoloring pass flood-filled subtle grey hairlines into stray black bars because it remapped every non-background pixel instead of only dark type. Earlier panels that exited by only 60–80 pixels lingered awkwardly at the edges of later eras until I moved them fully offscreen. And framing for both 16:9 and 4:5 exposed different edge cases—16:9 cropped tall bottom artwork, while 4:5 briefly flashed a blank frame during a horizontal page slide.

Once the silent picture was locked, I stopped touching the video encoder. Every audio iteration after that muxed onto the same H.264 stream with `-c:v copy`.

## Keep music and sound effects on separate stems

Mixing music and sound effects together in one pass makes every adjustment destructive. Splitting audio into two `48 kHz / 24-bit` stereo stems—`BGM.wav` and `SFX.wav`—mixing them into `Mix.wav`, and muxing onto the locked video saved hours:

```sh
ffmpeg -y -i source-video.mp4 -i Mix.wav \
  -map 0:v:0 -map 1:a:0 \
  -c:v copy -c:a aac -b:a 256k -ar 48000 -ac 2 \
  -movflags +faststart output.mp4
```

Putting each audio iteration in its own sibling folder (`final/`, `louder/`, `snappy/`, `snappy-v2/`) also meant I could compare takes side by side without clobbering a working version.

For the background music, I generated original takes locally with ACE-Step 1.5 Turbo. Two practical details made a real difference. First, checking the official Turbo inference guide caught that we were running `shift=1.0` instead of the recommended `3.0` (with 8 steps). Second, generating slightly longer takes with structured instrumental sections made it much easier to cut an 18-second arrangement that resolved on a natural final chord during the end hold. Auditioning multiple takes caught a weird digital glitch in the final second of one candidate, and saving the approved take into a `verified/` directory with a SHA-256 check stopped automated scripts from accidentally overwriting it during later runs.

## How paper foley turned into a horror movie

Sound effects were the funniest—and most useful—failure of the whole project.

Early on, we tried recorded foley: paper sliding, pages turning, cloth rubbing. It sounded too loud against the music, so we low-pass filtered the treble to make it "subtler." Stripping the high frequencies out of paper and cloth left a `140–350 Hz` low scraping texture that sounded like a horror movie instead of a computer interface.

The next pass over-corrected in the opposite direction: soft, rounded sine and marimba-like UI blips. They sounded polite in isolation, but under a guitar-and-drums track they disappeared completely on phone speakers.

What finally worked was synthesizing crisp `3–12 ms` micro-transients in the `2.5–6 kHz` pocket—where warm guitars and bass sit lower—paired with tight harmonic bodies where needed, and high-passing `SFX.wav` at 440 Hz so sub-350 Hz energy stayed under `0.05%`. Rather than adding more clicks during the fast era rebuild, we differentiated the *type* of sound on key interactions: single crisp clicks for era swaps, three ascending tonal taps for the homepage rows, a 9-tick mechanical scroll-wheel ratchet with natural deceleration during the Writing list scroll, and short (`90 ms`), strictly high-passed (`> 1.8 kHz`) directional airy flicks on page-to-page navigation slides. During the homepage hold and the final chord, `SFX.wav` stayed at exact `0.0` so the music could breathe.

We mastered the combined mix to `−16.5 LUFS` and `≤ −1.5 dBTP` with zero clipping, keeping SFX roughly `5–8 dB` below broadband music while maintaining `+3` to `+15 dB` SNR in the `2.5–6 kHz` band so the clicks still read on small speakers.

## Automated QA catches bugs, not taste

We wrote a `qa.py` script that checked more than 30 metrics on every build: bit-exact H.264 stream hashes, LUFS, true peak, `< 350 Hz` energy percentage, `2.5–6 kHz` SNR, non-overlapping cues, and exact silence holds. It caught real problems, including an accidental music overwrite and a limiter ducking a row tap.

What it could not tell us was whether the sound effects felt like a thriller trailer, a soft marimba, or a crisp interface. A clean `PASS 32/32` report is useful verification, not a substitute for watching the rendered MP4 and listening to both the isolated stem and the full mix on headphones and phone speakers.

## Separate craft pitfalls from personal taste

If you try a workflow like this for your own site, it helps to keep the boundary clear between technical pitfalls and style choices. Clipped crops, naive sprite flood-fills, incomplete offscreen exits, over-filtered foley turning into low-end rumble, phone-speaker masking, overwritten stems, and shipping without listening will hurt almost any video. Everything else—per-element rebuilds versus cuts, accelerating pacing, vintage groove versus ambient music, synthesized clicks versus organic foley, 16:9 versus 4:5—is just a starting default you should freely change to fit your own project.

If you want a reusable `SKILL.md` version of this workflow for your own agent, I published it as a [GitHub Gist](https://gist.github.com/hilmimuktitama/c761403c3af55dffda9eb64229162c48).
