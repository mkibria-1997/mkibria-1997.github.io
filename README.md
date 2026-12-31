# Personal website of Md Minhazul Kibria
The purpose of this website is to introduce myself, my research focus, and my interests in research and outside of research. 

A plain HTML, CSS, and JavaScript website. Nothing to install and nothing to build.

| What to change | Where |
|---|---|
| Text on the home page | `index.html` |
| Projects and their status | `index.html` and `research.html` |
| Papers | `publications.html` |
| CV page, CV file | `cv.html`, `files/Kibria_CV.pdf` |
| Photos and figures | `images/` |
| Add a photo to Memorable Moments | put it in `images/`, then follow the note under the last photo in `index.html` |
| Colors and fonts | the top of `css/style.css` |
| Clickable fields | `js/fields.js` (warming values are at the top) |
| Planted and fallowed drawing | `js/scene.js` |
| Drag-to-compare sliders | `js/swipe.js` |
| Dust animation | `js/dust.js` (map) and `js/road.js` (road picture) |
| Field Notes and Climate News: papers, news, weekly summary | `notes/`, one file for each week, named by its Friday. Papers show on `field-notes.html` and news on `climate-news.html` |
| Field Notes: reading suggestions and their meaning | the top of `js/notes.js` |
| Climate News: the four planet numbers | `notes/planet.py`, which GitHub runs every day (`.github/workflows/numbers.yml`) |
| Field Notes and Climate News: free backup when Claude is not running | `notes/backup.py` (settings and keywords are at the top) |
| Hours when GitHub runs the free programs | `.github/workflows/numbers.yml` and `.github/workflows/backup.yml` |
| Energy arrows on the planted and fallowed picture (width, color, movement) | the list at the top of `js/scene.js` |
| The 3D farm pictures | made with Blender from `tools/farm.py`, then finished with `tools/grade.py` |
| Visitor counting | `js/visits.js` (write your GoatCounter code there) |

To see it on your own computer, run `python3 -m http.server` in this folder and open http://localhost:8000.

To update the live site:

```bash
git add .
git commit -m "Describe what changed"
git push
```

After you edit a file in `notes/`, run `python3 notes/check.py` to find mistakes.

To make a new link open in a new tab, write it like this: `<a href="https://..." target="_blank" rel="noopener">text</a>`.

## Sources
- Warming values, field images and heat diagram: Kibria, Adebiyi & Abatzoglou, *Fallowed Heat Island*, preprint, https://doi.org/10.31223/X5CX6D
- Dust images: Adebiyi, Kibria et al. (2025), https://doi.org/10.1038/s43247-025-02306-0, CC BY 4.0, cropped. Satellite image from NASA Worldview.
- Fonts: Overpass and Source Serif 4, SIL Open Font License.
