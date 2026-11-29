# Sparkle Blocks ✨

A block puzzle game for the iPad (and iPhone), in pink, purple, silver and gold.

## How to play

- Drag one of the three pieces at the bottom onto the 8×8 board.
- Fill a whole row or column and it sparkles away for bonus points.
- Clear lines on back-to-back turns for a **combo** (the board lights up and the score turns rainbow).
- When all three pieces are used, three new ones arrive.
- The 👑 number is the best score ever. Tap it (or the big score) to hear the number read out loud.
- Beating the high score sets off a big show that stays until she taps: fireworks (round, ring, heart, star,
  golden willow and crackling glitter bursts) with whistles, booms and crackles, glitter and confetti rain,
  sparkles everywhere, a crowd "woooo!", and an excited voice: "Woo hoo! High score! (number)! You are amazing!"
- The voice is the iPad's built-in speech (works offline). It picks the nicest English voice installed; a
  downloaded "Premium" or "Enhanced" voice (Settings → Accessibility → Spoken Content → Voices) sounds much better.
- When no piece fits, it's game over: it shows her score and best, and **🌸 Play again** starts a new board.
  (A "Magic sweep & keep going" option is built in but switched off; set `magicSweep: true` in `js/data.js` to bring it back.)
- 🎲 picks a surprise color theme. ⚙️ has sounds, music (3 songs or 🔀 mix it up), color themes,
  her name, and New game (tap twice).

## Put it on the iPad

1. Open `https://gimann421.github.io/hgame2/` in **Safari**.
2. Tap **Share → Add to Home Screen → Add**.
3. It opens full screen with its own icon and works with no internet after the first visit.
   Updates install themselves the next time it's opened online.

No accounts, ads, tracking or network calls. Progress is saved on the iPad only.

## Which file holds what

| File | What's in it |
|---|---|
| `index.html` | Page layout + offline/auto-update setup |
| `style.css` | Look, layout and animations |
| `js/data.js` | The lists: block colors, piece shapes, themes, happy words, songs. Add content here. |
| `js/draw.js` | Drawing the blocks, sparkles and twinkly sky |
| `js/music.js` | Sound effects and music (made in code, no recordings) |
| `js/app.js` | Game rules, dragging, scoring, saving |
| `sw.js` | Offline copy + auto-updates. **Bump `VERSION` on every change that goes live.** |
| `manifest.webmanifest`, `icon*.png` | Home-screen app + icons |
| `make-icon.js` | Redraws the icons (`node make-icon.js`) |
| `make-preview.js` | Bundles everything into one HTML file for previews |
