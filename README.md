# Hessam Shahbazi Portfolio

This is a static GitHub Pages portfolio for quantum optics, materials design, and interface characterization for batteries and energy. It is inspired by the visual structure of the memQ resources page and does not require a build step.

## Files

Each tab in the top menu is its own page:

- `index.html` - Home (intro, highlights, contact links)
- `research.html` - Research (research focus)
- `work.html` - Work (featured projects and papers)
- `news.html` - News and interviews
- `industry.html` - Industrial experience
- `publications.html` - Selected publications
- `contact.html` - Contact links
- `gallery.html` - Gallery of event photos with captions
- `styles.css` - shared styles for all pages (pages load CSS and scripts with `?v=YYYYMMDD`; change that date in every page when you edit a CSS or JS file, so browsers fetch the new copy)
- `script.js` - mobile navigation and the animated header network
- `immersive.js`, `immersive.css` - the Home page's scroll-driven 3D section (falls back to the plain hero if 3D cannot load); test a scroll point with `index.html?im=0.4`, or the fallback with `index.html?plain`
- `vendor/three/` - pinned, minified copy of three.js r180 (MIT) used by the 3D section
- `gallery.html`, `gallery.js`, `images/gallery/` - photo gallery with an in-page viewer (web copies, location data removed); `images/industry/` - Tesla photos on the Industry page
- `images/portrait-*.jpg` - Contact portrait in three sizes (`portrait-glow.jpg` is its blurred light layer)
- `images/hero/` - side-fade header photos for Research, Work, News and Publications (three sizes + a blurred glow each)
- `images/news/` - 16:9 card photos for the News page; `images/logos/` - host-university logos for invited-talk cards (from each university's own website)
- `404.html` - page shown for a missing address; `favicon.svg` - tab icon; `images/share.jpg` - link-preview image

The header and footer are repeated in every page; a change to the menu must be made in all seven files.

## Upload to GitHub Pages

1. Open the `hessamshahbazi.github.io` repository on GitHub.
2. Upload all `.html` pages, `styles.css`, `script.js`, `immersive.js`, `immersive.css`, the `vendor/` folder, and `README.md` to the repository root.
3. In repository settings, open **Pages** and publish from the main branch root if it is not already enabled.
4. Visit `https://hessamshahbazi.github.io/` after GitHub finishes deploying.

## Quick Edits

- Update email links by searching for `hshahb4@uic.edu`.
- Update project cards in `work.html` and the publication list in `publications.html`.
- Update news cards in `news.html`.
- Update social links in the `Let's Connect` section of `index.html` and `contact.html`.
