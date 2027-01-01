# personal-site

My personal website: https://aryankumar.pages.dev

Plain HTML, CSS and a little JavaScript, with nothing to install. Open `index.html` to view it.
Pushing to `main` updates the live site through Cloudflare Pages.

The "Last changed" line at the bottom of each page is filled in by `build.sh` with the
date of the latest commit.

- `index.html`: about, work and projects
- `links.html`: things I've found on the internet
- `404.html`: shown for wrong addresses
- `style.css`: all the styling
- `piano.js`: the playable piano in the intro
- `leaves.js`: the leaf shadows, which follow the sun and move in the wind (add `?hour=15` to see another time)
- `rings.js`: the tree rings in the side margins, which color in near the cursor
- `build.sh`: fills in the "Last changed" line when the site goes live

The font is [Figtree](fonts/LICENSE.txt), used under the SIL Open Font License.
