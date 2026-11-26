# Unwind together

Gentle partner massage routines for desk workers, used in the evening before sleep.
Tap where it hurts, answer a quick safety check, do an optional warm-up, then follow guided steps with drawings, timers and YouTube links.

**For relaxation and wellbeing only. Not a medical treatment.**

## Try it on GitHub Pages (free)

1. Create a new repository on GitHub, for example `unwind-together` (public, so Pages is free).
2. Click **Add file → Upload files** and drag in **everything in this folder** (`index.html`, `style.css`, `sw.js`, `manifest.webmanifest`, `README.md`, and the `js/` and `icons/` folders). Commit.
3. Go to **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, branch **main**, folder **/ (root)**. Save.
4. After about a minute, the site is at `https://<your-username>.github.io/unwind-together/`.
5. On your phone, open that address in Chrome and choose **Add to Home screen**. It then opens like an app and works offline.

## Run it on your computer

No build step. From this folder run `python3 -m http.server 8000` and open http://localhost:8000.
(Opening `index.html` directly works too, but offline mode and the home-screen install need a server.)

## Files

| File | What it is |
| --- | --- |
| `index.html` | Page shell and bottom navigation |
| `style.css` | All styles and the technique animations |
| `js/data.js` | Techniques, 20 body areas with their sequences, warm-up poses, video links, body-map points |
| `js/body.js` | Body silhouette for the map |
| `js/app.js` | Screens, routine builder, timers, log |
| `sw.js` | Offline cache. **Change `VERSION` after editing any file**, or phones keep the old copy |
| `manifest.webmanifest`, `icons/` | Home-screen install |

## Changing videos

Video IDs live in `js/data.js` (`techniques[n].video` and `poses[n].video`). They are candidates from the planning spreadsheet; mark them *Approved* there after watching them, and replace any that are wrong.
Videos are only linked and open in YouTube, never embedded.

## Privacy

No accounts, no tracking, no external fonts or scripts. The session log is stored only in the browser on your phone (`localStorage`).

## Known limits

- Only the upper-shoulders steps have their own drawings. Other areas show the general technique drawing.
- 10 of the 14 warm-up poses have no drawing yet; they show the video link instead.
- Content should be reviewed by a physiotherapist before sharing the app with other people.
