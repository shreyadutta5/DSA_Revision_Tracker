# DSA Revision Tracker

A clean, responsive web app for tracking coding-interview practice questions and their spaced-revision schedule. Pure HTML/CSS/JS — data is stored entirely in your browser's `localStorage`, so there's no backend or database to set up.

## Features
- Add questions with platform, tags, approach, time complexity, confidence (1–5), and mistake notes
- Auto-calculated **Next Revision Date** based on confidence (spaced-repetition style: 2 / 3 / 5 / 7 / 10 days)
- "Revise now" highlighting for overdue questions
- Search + filter by confidence, platform, and tag
- Dashboard: total solved, weak/strong counts, top weak topic, due-now count
- Click a row to view approach + mistake notes, with a "recurring weak topic" flag
- Edit / delete / "mark as revised" actions
- Sort by next revision, last revised, confidence, or name
- Dark mode (default) with a light mode toggle
- Fully responsive — table becomes a stacked card view on mobile

## Running locally
No build step needed — it's static HTML/CSS/JS.

```bash
# just open it directly
open index.html      # macOS
start index.html      # Windows

# or serve it locally (recommended, avoids some browser file:// restrictions)
npx serve .
# or
python3 -m http.server 8000
```

## Deploying

### GitHub Pages (recommended, free)
1. Push this project to a GitHub repository.
2. Go to **Settings → Pages** in your repo.
3. Under "Build and deployment", set **Source: Deploy from a branch**, branch `main`, folder `/ (root)`.
4. Your site will be live at `https://shreyadutta5.github.io/DSA_Revision_Tracker/`.

### Netlify / Vercel
Just import the GitHub repo — no build command needed, publish directory is the repo root.

## Notes
- All data lives in the browser's `localStorage`, scoped per-browser/device. It does not sync across devices and clearing browser data will erase it.
- No API keys, secrets, or environment variables are required anywhere in this project.
