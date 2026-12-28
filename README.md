# personal-site

My personal website: https://aryankumar.pages.dev

Plain HTML, CSS and a little JavaScript, with nothing to install. Open `index.html` to view it.
Pushing to `main` updates the live site through Cloudflare Pages.

The "Last changed" line at the bottom of each page is filled in by `build.sh` from the
latest commit message, so write that message for visitors to read.

- `index.html`: about, work and projects
- `links.html`: things I've found on the internet
- `404.html`: shown for wrong addresses
- `style.css`: all the styling
- `piano.js`: the playable piano in the intro
- `leaves.js`: the leaf shadows, which follow the sun and the wind (add `?hour=15` to see another time)
- `functions/wind.js`: gets the wind in Ithaca from [Open-Meteo](https://open-meteo.com/)
- `build.sh`: fills in the "Last changed" line when the site goes live

The font is [Figtree](fonts/LICENSE.txt), used under the SIL Open Font License.
