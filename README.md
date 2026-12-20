# DragRaceWeek — v0.19
**Expanded Car Marketplace**

A static, mobile-first drag-and-drive garage prototype. All new custom drivers start at rookie skill levels. Existing careers and the Goldstone Racing reference career remain available.

## v0.19 update from v0.18 (existing GitHub Pages repository)

1. Export a backup of your current career from **More → Save & Settings → Export career**.
2. Extract the update ZIP. Upload the three new WebP sheets to **assets/cars/** first. Keep every existing artwork file.
3. Upload and replace all four files in **game/** with the update versions.
4. Upload and replace **index.html** and **README.md** in the repository root last.
5. Let GitHub Pages deploy, then reopen the game. The banner should show **v0.19**. Existing saved careers automatically gain the additional models, with no change to previously owned cars, current funds, driver, or jobs.

This update-only package does not contain the unchanged artwork from v0.18. Do not delete or replace your repository, assets folder, or browser data. No build step is needed.

## New in v0.19

- 48 dealer configurations (47 in Goldstone mode); 24 new configurations include 12 new street/project body styles, 6 new Pro Mods and 6 corresponding rollers. Availability and prices still cycle in-game weekly.
- New artwork: 18 original model illustrations, three compact WebP sheets. New Pro Mods have low integrated drag-race deck wings. Rollers intentionally use a completed body preview, with installed components clearly marked in their listing details.
- Rookie-friendly default price sorting and a quick within-budget filter; category navigation with counts; make, maximum-price, chassis tire size and affordability filtering; search; sort by price, condition, estimated ET, model year or name.
- Compact list view, gallery view, actual pagination (8 or 6 cards per page), visible condition and pricing, and purchase details including post-purchase cash. Unaffordable purchases and purchases when there is no garage space are disabled.
- New Pontiac 400 and Ford 4.6L engine assemblies and Ford 4R70W automatic with applicable compatibility checks.
- Existing careers migrate from v0.18 without changing their balance, owned cars, driver identity or work orders. Prices and builds are game values.
- Visual body customization (paint, graphics and parts-driven changes) is not implemented yet. The images currently illustrate model/body configurations, not exact installed components.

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
  cars/       17 WebP sheets, original panel sizes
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
- The same 26-driver roster, 29 real-car illustrations, then-current 24 marketplace configurations, corrected Pro Mod wings, and existing garage simulation.

## Testing & scope

Open index.html locally on a desktop browser or host at the existing GitHub Pages URL. Autosave is stored locally in the browser; export/import JSON for backups. The version banner reads v0.19. Model and simulated UI tests pass; visual mobile testing remains necessary.

Real-time cockpit racing, starting-tree reaction and tilt steering, road events and checkpoints, trailer packing, opponents, points, sponsorships and results are upcoming modules, not functional yet. The reference cars, fictional budgets, prototype ratings, class estimates and brand representations are for private game development. Obtain any necessary asset/name permissions before public release.

Developer regression scripts remain outside the deployment folder. For the local sandbox, tap the version five times quickly, then use the previously supplied developer code to add funds.
