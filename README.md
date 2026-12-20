# DragRaceWeek — v0.18
**Rookie Driver Creation & GitHub Cleanup**

A static, mobile-first drag-and-drive garage prototype. All new custom drivers start at rookie skill levels. Existing careers and the Goldstone Racing reference career remain available.

## One-time upgrade from any earlier version

1. In the current game, choose **More → Save & Settings → Export career**. Keep the JSON backup.
2. Extract the ZIP. The contents, not the ZIP itself, are the deployment files. KEEP the existing repository and main branch; don't recreate the repository or change your Pages URL.
3. In the root of the repository, upload `index.html` and `README.md`. Create the following four folders (if they don't already exist) and upload the corresponding extracted files into them. Prefer uploading all new subfolder files first and the changed index.html LAST, to avoid a temporarily broken deployment.
   - `game/`: app.js, data.js, model.js, style.css
   - `assets/cars/`: all 14 .webp vehicle artwork sheets
   - `assets/garages/`: home-garage.webp and pro-garage.webp
   - `assets/drivers/`: rookie-portraits.webp
   On GitHub's web interface you can create a folder by creating a file with a path such as `game/.gitkeep`. Then open that folder and use Upload files for that folder's files.
4. Keep GitHub Pages set to main, /(root). Wait for it to publish, refresh the existing game URL, and check the version is 0.18 and the cars and driver portraits appear.
5. ONLY AFTER confirming the new version works, delete the old root app.js, data.js, model.js, style.css and test-model.cjs (if present), and the old flat PNG files directly inside assets/. Do not delete the new nested asset folders, index.html, README.md, or your repository. Your existing Git history remains.
6. Existing browser saves are preserved at the same GitHub Pages URL. If needed, restore your JSON backup. To experience the new creation wizard, export the current career and use **More → Save & Settings → Start a new career**.

## Current folder structure

```
index.html
README.md
game/
  app.js
  data.js
  model.js
  style.css
assets/
  cars/       14 WebP sheets, original panel sizes
  garages/    2 WebP backgrounds
  drivers/    1 WebP portrait sheet
```

No build step, installation, test scripts, ZIP files or original PNGs are needed in GitHub. Future update-only packages contain changed files at their matching paths; unchanged artwork need not be re-uploaded.

## New in v0.18

- First-time setup: two screens; create a driver identity and then establish your team and garage. Use Back to preserve prior choices. Each new custom driver starts as a Rookie, regardless of garage/funds.
- Driver first/last name, age, hometown, state/province, country, optional competition number, initials, four fictional portrait options or your own photo. Photo is compressed to JPEG and held with the local save, not uploaded to a server.
- New My Driver page within the garage and More; rookie starting ratings (0–100) for reaction, car control, tuning, mechanical skill and reputation. Race-based progression is planned, not active yet. Age advances with career years. Existing driver data is not rewritten and the Goldstone reference preset is not assigned invented ratings.
- The previous finance/garage options are retained in the second setup screen; default custom start is $10,000 savings + $10,000 annual contribution, no starter car. Change them as desired. The selected starter price is deducted before entering the garage.
- Converted all existing car and garage illustrations to compressed WebP preserving original dimensions and composition. Images are loaded as the cards approach the visible area; older browsers fall back to normal loading.
- The same 26-driver roster, 29 real-car illustrations, 24 marketplace configurations, corrected Pro Mod wings, and existing garage simulation.

## Testing & scope

Open index.html locally on a desktop browser or host at the existing GitHub Pages URL. Autosave is stored locally in the browser; export/import JSON for backups. The version banner reads v0.18. Physical mobile testing remains necessary.

Real-time cockpit racing, starting-tree reaction and tilt steering, road events and checkpoints, trailer packing, opponents, points, sponsorships and results are upcoming modules, not functional yet. The reference cars, fictional budgets, prototype ratings, class estimates and brand representations are for private game development. Obtain any necessary asset/name permissions before public release.

Developer regression scripts remain outside the deployment folder. For the local sandbox, tap the version five times quickly, then use the previously supplied developer code to add funds.
