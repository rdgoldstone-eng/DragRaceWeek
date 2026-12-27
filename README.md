# DragRaceWeek — v0.68

## Living competition

Install over v0.67. Export your career first. Replace **game/data.js, game/model.js, game/app.js, README.md**, add **game/competition.css**, and upload **index.html last**. Keep all existing styles, scripts, logos and artwork, including game/live-event.css and game/relationships.css. The banner should read V0.68.

- Every AI entry that submits a valid daily slip now has its own simulated street journey. Teams depart when their daily race plan is finished, use fuel, stop at both photo checkpoints, travel through the shared generated weather/road zones, and may experience genuine mechanical trouble. Competitors that retire do not magically return.
- On a street leg, **Competition on the road → View road board** shows the field's most recent reports: at the track, driving, refueling, checkpoint, roadside repair, arrived, or DNF. Open a racer for their report history. Reports only appear when the game's clock reaches them; there is no real-time network simulation.
- A nearby racer with an actual simulated fault can ask for assistance. If they have their own spare, you can lend labor when there is sufficient time. If they are missing a kit, donating or selling a matching packed kit can get their car moving again and prevent a street DNF. The repair uses your real trailer inventory and road time. It does not guarantee they will survive subsequent race passes. You can always decline.
- AI arrival time, weather, street wear, fatigue and overnight rest now affect next-day car condition, conservative versus aggressive strategy, pass count and readiness. Late teams may have fewer attempts; teams missing the cutoff receive a DNF. Race Control and racer week details show arrival reports. Faster teams and healthy cars can chase position; preserving equipment often results in fewer passes and earlier departure.
- Between-event development adds modest experience-driven pace and reliability gains. Existing car selection compares class competition, remaining preparation time and reliability, including recent mechanical trouble. Real references and class assignments remain unchanged; modifications, incidents, behavior and results are fictional simulation.
- The same AI street simulation applies to unattended/background events. Existing results and current submitted day or active street leg are preserved on migration; living competition starts on the next eligible day. A claimed DNF or finished event is preserved. No old event awards, times, custom photos or relationship records are overwritten.
- The route board is a generated report feed, not a live GPS map. Pit labor favors remain relationship actions; roadside repair favors directly influence AI results. The initial probabilities and time costs are balance choices.

### Verification

- Passed v0.67 migration with an active submitted day/road leg, and migration of a claimed legacy DNF with its archived future days intact.
- Validated all 12 background events (1,008 entrant starts; on a fixed Normal-failure seed, 63 street/cutoff DNFs).
- Tested deterministic weather, travel and reporting; no future reports shown. Targeted test positioned the player at an actual simulated breakdown and verified that a matching donated kit changed a street DNF into a valid next-day timeslip without changing the prior day's submitted field.
- Completed all 12 playable events (46 street legs, 7,395 miles, 184 fuel stops, 20 player roadside incidents) using legal simulated timeslips and real model repair actions; 28 naturally generated AI aid requests, 24 assisted, 8 roadside saves. Event claims, home returns and validation passed. These were scripted simulations, not recorded manual driving.
- Simulated DOM checks passed for the road board, individual racer reports, consequential aid confirmation and save. Real iPhone Safari and Xcode simulator/device testing remain outstanding.

### Transition to Xcode

This is the baseline for the iOS development build. Keep the complete GitHub repository (including every existing asset) and export a career backup from Save & Settings. This ZIP is an incremental website update, **not** an Xcode project or an installable app. Next, bundle the complete HTML/JS/CSS and assets in an iOS project using a local WebView as a first bridge; test loading without network access, career import/export, touch/tilt controls, persistent storage and safe-area layout. Retain the gameplay/data model as a reference when replacing individual systems with native or 3D components. Keep the browser version available during the transition.

---

# DragRaceWeek — v0.67

## Racer relationships and rivalries

Install over v0.66. Export your career first. Replace **game/data.js, game/model.js, game/app.js, README.md**, add **game/relationships.css**, and upload **index.html last**. Keep existing scripts/styles, including game/live-event.css, and all existing artwork. The banner should read V0.67.

- Open **Driver Roster → Relationships** at home, or **Talk to racers** in Race Control at an event. You can also open a relationship from live standings, the service panel or your Test & Tune opponent. Friendships develop from actions and persist in the career; close same-class completed event averages form rivalries independently of friendship.
- Visit a racer in the pits to discuss builds, race strategy or the schedule. A conversation uses 15 minutes and can occur once per racer per race day. You can offer labor for an observed repair (25 minutes).
- Sell packed repair kits or suitable owned spares, or swap repair kits with event racers. Exchanges consume actual inventory, update funds and trailer capacity, and use 15 minutes. Available exchanges are limited per racer per day.
- Stronger contacts are more likely to offer assistance, and friendly contacts may lend a paid repair kit. Borrowed kits are consumed immediately to repair your component; the outstanding loan can be settled with cash or a replacement kit through Relationships while home or when the racer is available in the pits.
- Occasionally, a racer requests roadside assistance during a street leg. Stop to help, donate or sell a packed kit, or keep driving without penalty. Helping costs road time, which can reduce overnight rest. The current roadside request persists across reloads; it must be answered before the next route action.
- At Test & Tune, select a racer and challenge them to a match. Your next attempt records a win, loss or tie using reaction time plus elapsed time (an invalid pass loses). Challenges are limited to one per driver per test day and do not award championship points.
- All conversations, favors, supplies, and friendships are simulated gameplay, not real claims about the named racers. Helping an AI racer does **not** rewrite their precomputed event ET or DNF; this keeps result-based performance and standings consistent. The social history keeps the latest 100 interactions while lifetime counters remain. The numerical trust thresholds and time costs are initial balance choices.

### Verification

Scripted tests passed for v0.66 career migration, unchanged AI event outcomes across all 12 events, pit conversations and trade limits, actual inventory/funds and time accounting, borrowing and cash repayment (targeted friendly-contact fixture), a complete 145-mile street leg including a roadside favor and real simulated repair, and Test & Tune match persistence. Simulated DOM tests passed for relationship dialogs and pit conversation clicks, street help and skip, and match challenge restoration after reload. Actual iPhone Safari playtesting and relationship balance are still outstanding.

---

# DragRaceWeek — v0.66

## Live event experience

Install over v0.65. Export your career first. Replace **game/data.js, game/model.js, game/app.js, README.md**, add **game/live-event.css**, and upload **index.html last**. Keep all other existing scripts and assets (including street.js, street.css, storage.js and all art). The banner should read V0.66.

- Race Control tracks the in-game session clock. Competitors' passes, failed attempts, recoverable repairs, final submissions and DNFs appear as time advances through racing, servicing, changing tunes, waiting or visiting the pits. Their existing calibrated daily ETs, MPHs and results remain the basis of the simulation. No wall-clock timers or internet connection are required.
- Open **Live standings** to see the current class and overall results, ranked by provisional week-average among competitors with a valid slip today. Select any competitor to see the car and their observed activity. Earlier passes may be slower or invalid; some racers make a later attempt but keep their earlier faster slip.
- Race-day interruptions include oil-down cleanup, track preparation, crash/incident delays and rain drying. Closures affect the staging-lane time estimate and track preparation can change during the session. In the pits, you can wait 30 minutes, visit other teams for 20 minutes, or wait for a currently closed track to reopen. Time advances only from player actions.
- Your co-driver gives live advice based on class position, other racers' times, build potential, condition and time remaining. Another pass could move you up, but submitting early protects the car and gives you more street/overnight time. Opponents in the cockpit are selected from the other class racers' valid runs scheduled within your simulated pass cycle; pairing is a simplified game approximation.
- After submitting, the live panel continues updating during your street leg as road time passes. Previously completed days stay final; current provisional results are shown separately to avoid revealing unreached submissions. At final event completion, the rest of the field is simulated through the cutoff. Existing v0.65 submitted days and road legs finish with their original rules; live race-day functionality starts on the next unsubmitted day.
- Also fixed validation of specialty roadside vendor kits (belts, charging and ignition), so their service receipts can be saved correctly. Existing career, race controls, class assignments, paint and roadside repair state are retained.
- Pit visits show observed competitors and conditions; deeper conversations/relationships are reserved for a future update. The timeline is generated from the existing AI race simulation, not simultaneous real-time racing or real-world event results.

### Verification

Passed scripted model tests across all twelve events: 1,008 competitor entries in twelve sample sessions, 1,488 valid simulated rival passes, 457 multi-valid-pass competitors, 11 recoverable trackside faults, 9 DNFs and 13 track closures. Checked partial standings, exact original final ETs, deterministic reloads, road updates, session cutoff and existing save migration. Also completed all twelve events from start to finish (58 race days, 46 street legs / 7,395 miles; 17 roadside incidents) with normal simulated repairs and no test-fixture restoration of failures. Tested the live board, racer detail, pit actions, pass completion, submission, road updates, and save/reload in a simulated DOM. Actual mobile browser layout and gameplay are still to be tested; local Chromium was unavailable.

---

# DragRaceWeek — v0.65

## Roadside repairs

Install over v0.64. Export your career first. Replace **game/data.js, game/model.js, game/app.js, game/street.css and README.md**; upload **index.html last**. Keep all other installed scripts and assets, including game/street.js and game/storage.js. The banner should read V0.65.

- A roadside warning or breakdown now triggers a short diagnosis-and-repair screen when cruising or driving. The co-driver identifies the actual simulated fault and recommends a repair. Diagnosis takes road time; closing the popup does not bypass the stop.
- Specific packed kits address coolant, hose/belt, fuel-pump, ignition, charging, wiring and oil faults. Repairs use the actual packed and owned supplies, not unlimited inventory. A compatible packed replacement or parts vendor / racer help can address larger car failures.
- Minor faults can sometimes be temporarily stabilized without a kit, at the cost of condition and the possibility of the fault returning later in the same road leg. Serious faults cannot be dismissed this way.
- Trailer tires and wiring can fail; trailer components also accumulate wear. A trailer spare wheel or electrical kit can resolve the corresponding fault; mobile trailer service costs funds and road time. Review trailer condition and packed supplies anytime during the street leg.
- Only your traveling co-driver affects diagnosis and repair time. Rain, night and the weather-protection kit affect time. All service time counts toward the road schedule and next-day rest.
- Existing career, garage and event data remain intact. Faults already pending from v0.64 keep their old resolution flow. Repairs and crew advice are abstract gameplay, not real-world mechanical instructions.

### Verification

Model and simulated DOM tests passed: v0.64 migration including an active trip, all twelve AI event outcomes unchanged, nine targeted kit scenarios, temporary fixes and compatible spares, mobile service, outside parts deliveries, diagnosis/repair trip gating, DNF, and saved/reopened repair dialogs. Completed 46 scheduled road legs across all twelve events (7,395 simulated miles; 183 fuel stops; 17 incidents) with actual repair actions and no fixture-restored failures in these runs. Controlled fault scenarios used test fixtures to exercise uncommon failures. Actual mobile Safari playtesting and balancing remain outstanding.

---

# DragRaceWeek — v0.64

## Highways, country roads, towns and traffic lights

Install over v0.63.1. Export your career first. Replace game/data.js, game/model.js, game/app.js, game/street.js, game/street.css and README.md; upload index.html last. Keep every other installed script and asset, including game/storage.js and the race cockpit artwork. The banner should read V0.64.

- **Cruise to stop** simulates the full road sector, including fuel usage, weather, driver stress, part wear, elapsed time and roadside incidents. **Drive section** opens a short playable sample of the same route sector. A cruise cannot skip the two checkpoint photos, required fuel stops or unresolved road issues.
- Road sectors now use generated town streets, divided highways or two-lane country roads. Distinct scenery includes town buildings, sidewalks, crosswalks, streetlights, intersections, divided highway medians, passing-lane traffic, road markings and country vegetation. Rain and night effects and the v0.63.1 control layout remain.
- Highway speed limits and fuel consumption differ from town stop-and-go driving. Town intersections have a visible cycling red/yellow/green signal, stop line, queued lead traffic, and an approaching-light HUD prompt. Brake and wait for green. Red-light violations lower the driving score. The manual sample usually takes about 15–35 seconds, depending on conditions and driver behavior; the route itself advances by simulated miles.
- Mechanical and traffic incidents can interrupt a cruise or a manual drive mid-sector. A saved roadside-interruption dialog offers checks, cooling down or waiting for weather/traffic; a major failure offers packed compatible parts and roadside assistance. Closing the dialog does not bypass an unresolved problem or undo recorded miles.
- Existing fuel stations, checkpoint progress, funds, road miles, past timeslips, career storage and race controls are preserved. Road environments and stations are generated gameplay locations rather than exact representations of real route directions.

### Verification

Ran all 47 road legs covering all twelve scheduled events (7,540 simulated miles) using both cruise and manual results; 187 fuel stops, 18 incidents, and all three road types were exercised. Ran 60 additional 3.5-mpg high-failure nighttime legs to verify reachable stations and route completion (322 fuel stops, 63 incidents). Test fixtures restored failed components where necessary to isolate road progression; the actual minor and major popup branches, save persistence, resolution and repair choices were also exercised in a simulated DOM. Tested the existing-save migration, twelve unchanged AI event simulations, day and rain/night scenes, careful vs reckless driving, stopping on red and proceeding on green, red-light violation scoring, and playable section cancellation. iPhone/Safari testing remains outstanding. These are distinct procedural road scenes, not full real-time trips or a complete 3D city.

---

# DragRaceWeek — v0.63.1

## Street cockpit perspective and control layout

Install over v0.63. Export your career first. Replace game/data.js, game/model.js, game/street.js, game/street.css and README.md; upload index.html last. Retain every other script and asset. The banner should read V0.63.1.

- Windshield wiper switch moved from the right to the left, above the headlights switch. Steering arrows remain on the lower left. Green gas and red brake are stacked vertically on the right, gas above brake. Speed, speed limit, fuel and progress remain centered.
- Street camera now uses a low 1.03 m eye-height and metre-based perspective. Normal-size sedan roofs are above the driver's eye level; wheels, road width, lane markings, posts and trees share the same projection. Improved skyline silhouettes, vehicle shading, road texture and night lighting. Existing cockpit and hood artwork are retained.
- Street route, fuel consumption, road/weather mechanics, driving scoring, event/race controls, race graphics and physics are unchanged. Current street progress and career saves are preserved.
- Rendered day, rain/twilight and rain/night at mobile aspect ratios. Tested the perspective relationship, safe/reckless driving and active route migration with identical road actions. Real-device iPhone/Safari layout and touch testing remain outstanding; the street scenery is still procedural, not full 3D.
 
---

# DragRaceWeek — v0.63

## Interactive street driving

Install over v0.62.1. Export your career first. Upload the updated game/data.js, game/model.js, game/app.js, game/race.js, **NEW game/street.js**, **NEW game/street.css**, and README.md. Upload index.html last. Keep all existing scripts and assets. The banner should read V0.63.

- The two mandatory checkpoint photos remain. Fuel stations are independent generated stops, generally every 19–26 simulated miles. The 12-gallon street tank now consumes fuel based on power, streetability, weather, road surface, traffic and driving. Plan reachable stops, pay for actual fills and wait 12 minutes at the pump; emergency delivery is available if the car cannot reach a normal stop.
- Each destination opens a playable first-person cockpit section with hold-to-steer buttons, gas/brake pedals, traffic, speed limits, potholes, headlights, wipers and a destination approach. Desktop arrow keys/WASD also work. Smooth driving and slowing for the stop improve the driving score; speeding, lane departures, tailgating, poor visibility and hitting rough spots increase time, fuel use and mechanical stress. Canceling does not record road mileage. Each short section represents a longer simulated road sector; this is not a full real-time journey or a fully modeled 3D street environment.
- Rain, wet pavement, uneven roads, traffic, daylight, twilight and night are computed for each section. Time of departure and travel delays affect night driving and next-day fatigue. Conditions, current fuel, coolant, driving score and roadside incidents appear on the road dashboard.
- Road trouble can interrupt a drive before its intended destination: coolant, fuel pressure, electrical issues, tire pressure, rough road vibration, traffic delays and real component failures. Use the existing packed spares, repair kits, vendors and racer assistance for significant damage; small issues take roadside inspection time. The co-driver's mechanic ability and the game's failure setting influence the risks.
- Existing career autosave and portable backup format are retained. An already-started street leg uses its old rules to completion to avoid invalidating saved progress; the following leg uses v0.63. Race timing, competition roster, class rules and AI event outcomes are unchanged. Road station positions and fuel prices are fictional gameplay values, not real navigation information.

### Verification

Validated every action on 47 road legs covering all twelve scheduled events (7,540 simulated miles); the low-failure fixture made 170 fuel stops and recorded 19 incidents. A separate high-failure test made 166 fuel stops and recorded 43 incidents including four major failures (test fixture restored failed parts to isolate route progression). Tested completed legacy road migration, next-day arrival, all twelve unchanged AI simulations, safe vs reckless driving scores, day/rain/night cockpit rendering and simulated app interaction and save writes. Real-device iPhone/Safari touch testing remains outstanding. The street graphics are intentionally simple procedural scenery reusing the existing cockpit art. More detailed road environments and urban traffic signals are future work.

---

# DragRaceWeek — v0.62.1

## Career storage and autosave fix

**Important:** If the previous build has been reporting "Browser storage unavailable," export your current career **before refreshing the page or replacing the game files**. That export includes the in-memory progress even if the previous autosave failed. Do not clear browser website data.

Install over v0.62. Upload game/data.js, game/model.js, **game/storage.js (new)**, game/app.js, and README.md; upload index.html last. Keep all previous game scripts and artwork. The banner should read V0.62.1.

- Replaces the small localStorage career save with an asynchronous, transactional IndexedDB career database on the same browser and site origin. This addresses the size limit for long careers and custom photos, not just photo upload.
- Automatically migrates the last successfully saved career, including car photos, results, funds, owned cars and custom paint. The original localStorage snapshot is replaced by a tiny database marker only after the database transaction commits.
- If you exported a more recent career from v0.62 after autosave began failing, import that backup in Save & Settings after installing this update to restore your latest progress. Import/export remains the same portable, complete JSON format.
- Saves are ordered so rapid actions cannot let an older snapshot overwrite a newer one. Save & Settings reports Saving, On, or Off; a failed save displays a persistent Export backup/Retry save warning. If a database is unavailable on startup, the game will not silently start a new career over a known migrated save.
- The one-device browser database has a larger quota but is not unlimited, is not cloud sync, and can still be cleared by the browser/user. Keep periodic backups. A browser without available IndexedDB uses the existing localStorage fallback if a safe local save exists. Do not use an older build on the same browser after migration; export and import if a rollback is needed.

### Verification
Model and application/storage integration tested using a simulated browser DOM and IndexedDB transactions. Tested a three-year v0.62 career (26 archived events), migration from nearly full localStorage, an 8.86-million-character career with photos, ordered saves, failed commit and retry, missing database recovery, portable JSON compatibility and explicit reset. Actual iPhone/Safari testing remains outstanding. No racing, car, event or economy changes.

---

# DragRaceWeek — v0.62

## Paint shop: material rendering

Install over v0.61. Export your career first. Replace **game/paint.js**, game/data.js, game/model.js, and README.md. Upload index.html last. The game banner should read V0.62. Retain all previous scripts and artwork, including both track scripts. No new or duplicate car image files are needed.

- Replaces the bright-color overlay behavior with linear-light pigment, diffuse shading, and a separate clearcoat reflection. Solid colors are opaque on body panels; ghost flames use a translucent candy pigment beneath the same lighting model.
- Traces the body, glass, lights, wheel openings, bumper and rocker contours specifically for the **1996 Oldsmobile Cutlass Supreme**, **1953 Studebaker Commander Pro Mod**, and **1970 Oldsmobile Cutlass Pro Mod** in the catalog. Calibrates hood stripe paths, side graphics and lettering guides against those images. Existing legacy hand-traced body masks remain in use.
- Other white catalog cars use an improved connected-body mask that recovers shaded edges, replacing the prior lightness-as-opacity method. These automatic masks and approximate older graphics guides are not perfect; individual models may still need refinement.
- The same renderer is used in the live paint preview and garage. Original artwork, purchased colors, graphics, decals, cost rules, car builds, career and race mechanics are unchanged.

### Verification
Render-tested the 60 catalog models in black and reviewed contact sheets; tested a range of solid colors, ghost flames and hood stripes on selected models. Migrated a v0.61 career with saved custom colors, graphics and lettering, confirming zero cost to keep the existing design and no changes to the career state except version and notice. All twelve event simulations matched v0.61. Physical iPhone/Safari testing is still needed. This is an improved 2D material renderer rather than a 3D paint simulation.

---

# DragRaceWeek — v0.61

## All track environments

Install over v0.60.1. Export your career first. Upload the updated game/data.js, game/model.js, game/race.js, **NEW game/track-expansion.js**, and README.md; upload index.html last. Banner: V0.61. Retain game/track-data.js and all previously installed assets and other files. No separate artwork files are necessary.

**42 dedicated venue environments:** the five from v0.60 plus 37 original, compressed venue-specific WebP plates embedded in the single new script. Each plate is calibrated to the live lane geometry and uses an individually tuned facility silhouette, distance anchor, horizon, lighting spacing and scenery. The continuous track renderer from v0.60.1 is used for every venue: no switch from a staging image to a different downtrack scene.

New venues, grouped by the existing game calendar (repeated visits reuse the venue):
- Carolina Drag Cruise: Shadyside, Mooresville.
- The Circuit: Tulsa, Thunder Valley.
- Back to the Streets: Wabash Valley, Wagler, Brown County, Bunker Hill.
- Rocky Mountain Race Week: SRCA, Kearney, Pueblo.
- Sick Summer: Byron, Cordova, Tri-State, Great Lakes.
- Big Sky Race Week: Yellowstone, Lost Creek, Helena, Lewistown, Hi-Line.
- Miles of Mayhem: RAD Torque, Central Alberta, Medicine Hat, Saskatchewan International, Area 53.
- Sick Michigan Miles: Mid-Michigan, Northern Michigan, Ubly, Lapeer.
- HOT ROD Drag Week: National Trail, Indianapolis Raceway Park, Milan (US 131 already dedicated).
- Sick 66: Mo-Kan, Bonne Terre, Midstate.
- Race Week 2.0: all venues covered by the new art above.
- Additional Test & Tune venues: Texas Motorplex and Tucson Dragway.

Artwork is venue-inspired and approximate, not a surveyed reproduction or an exact model of real-life buildings, dimensions, operational status or race distances. A custom home track not in the game catalog still uses a regional fallback. No changes to calendar, rules, track prep values, conditions, cars, rivals, timing, controls, race physics, cars' class assignments or career progression.

### Verification
All 51 scheduled and practice track name spellings resolve to 42 dedicated, distinct image profiles. All 12 event simulations (84 rival entries each) matched v0.60.1 with identical test seeds. Career migration preserves the test state except for version and notice. All 37 new staging scenes and sample downtrack sequences were visually reviewed. All 42 venues passed 630 fixed-camera distance renders with identical central skyline pixels and 168 extreme steering/wheelie renders with no transparent gaps. Physical iPhone/Safari testing remains outstanding.

---

# DragRaceWeek — v0.60.1

## Continuous track rendering

Install over v0.60. Export your career as usual, replace game/data.js, game/model.js, game/race.js and README.md, then index.html last. Keep all prior art and other game files, especially game/track-data.js. Banner: V0.60.1.

- Removes the start-photo-to-moving-road crossfade observed on launch, along with the moving skyline crop. The same photographic pavement and lane markings are used in staging, the run and shutdown.
- Calibrates the photograph to the live projected road edges; uses overscan during steering to avoid exposing the underlying base. Maintains genuine wheelstand pitch, steering and chassis motion.
- Starting grandstands and timing buildings use photo-derived silhouettes with fixed roadside anchors and clear the window without ghosting or breaking into enlarged columns. Far vegetation, clouds and hills remain fixed relative to forward travel.
- Fixed timing blocks, Christmas tree, barriers, lamps and finish boards continue to use the car's distance. No changes to car physics, slips, rivals, controls or AI. The approach remains a photo-based approximation rather than a fully modeled 3D track.

Verified all ten existing visual profiles from staging through shutdown, including sky-region pixel equality at 13 travel distances with an otherwise identical camera pose, and rendered wheelie, left/right steering and shake. Visually inspected consecutive downtrack frames and steering overscan. Compared four deterministic quarter-mile passes, all 12 event simulations and v0.60 career migration. Only the version and new notice differ in migrated test state. Physical iPhone/Safari testing remains outstanding.

---

# DragRaceWeek — v0.60

## Track environments: first venue group

Install over v0.59.1. Export your career first. Upload the updated game/data.js, game/model.js, game/race.js, NEW game/track-data.js and README.md, then index.html last. The version banner should read V0.60. Keep all previous files and assets in place. No separate image files to organize: the nine new compressed WebP backgrounds are included in track-data.js.

### Dedicated track artwork
- Gainesville Raceway — large stands/control building and a flat Florida setting.
- South Georgia Motorsports Park — larger covered timing/VIP structure and rural Southern trees.
- Bradenton Motorsports Park — compact control facilities and a subtropical landscape.
- Orlando Speed World — lower facilities, bleachers and palms.
- US 131 Motorsports Park — large stands and a wooded Michigan setting.

These are original, venue-inspired game illustrations, not surveyed or exact reproductions. The first four follow the existing Sick Week day-by-day itinerary (including the return to Gainesville); US 131 is used both for Test & Tune and Drag Week. The other tracks resolve to generic woodland, plains, subtropical, arid or mountain scenery, with the old mountain plate retained for mountain settings. More individually modeled venues can be added without changing the race engine.

During a pass the renderer maintains the local sky and vegetation, uses the location-specific road/ground and barrier colors and lighting spacing, and frames past the starting facilities as the car moves downtrack. The existing cockpit, starting tree, timing markers, opponent rendering, controls, physics, track performance, event schedule and times are unchanged.

### Verification
- Tested resolution of every scheduled track and selectable test track, including aliases and the complete five-day Sick Week and US 131 home practice.
- Rendered all ten visual profiles at staging, 20, 200 and 1000 feet using the existing cockpit and canvas renderer. Inspected staging and moving scene compositions at a mobile portrait size. The moving scene is still a hybrid photo/projected-road approximation, not full 3D geometry.
- Validated v0.59.1 save migration: all state other than the version and added notice is identical. Compared all 12 season event fields and simulated results with v0.59.1; identical.
- JavaScript syntax and archive integrity checks. Physical iPhone/Safari testing remains outstanding.

---

# DragRaceWeek — v0.59.1

## Owned-car menu cleanup

Install over v0.59. Export your career first, replace game/data.js, game/model.js, game/app.js and README.md, then index.html last. No new images or assets.

- A sale clears the sold vehicle's live/future season-plan reference and resets outstanding car-selection drafts. Historical events, results, earlier season plans, and vehicle history remain intact.
- During loading, stale selections are cleared. A duplicate garage record is reconciled only when the identical vehicle ID, model, installed part IDs, sale-history prefix and recorded sale payment match one active previous-owner listing. No duplicate payment or new sale is performed. Different car IDs are never deleted simply because the models match. Active event entrants, test cars and workshop cars are protected.
- The editable season planner no longer offers sold vehicles. The My Cars page lists owned vehicle instances only. A sold vehicle remains available in the marketplace and can be repurchased normally.
- If saving fails (for example browser storage is full), a sale or other action will no longer replace the warning with a success toast.
- All v0.59 AI behavior and historical event version markers are retained.

Verified with the legacy 1973 AMC Javelin Pro Mod and 1987 Chevrolet Camaro IROC-Z models, ordinary purchase and sale, existing stale plans, a confirmed same-ID duplicate, and a separate owned car of the same model. Checked repurchase, cash and sale history preservation, old-save migration, owned-card rendering, and identical v0.59 AI event fields. Exact cause in the player's actual save remains unverified; if the cars still appear after the update, export the career from Save & Settings for targeted diagnosis.

---

# DragRaceWeek — v0.59

## Living AI competitors

Install over v0.58. Export your career backup first, replace game/model.js, game/data.js, game/app.js and README.md, then upload index.html last. The version banner should read V0.59. All existing car artwork and other assets stay in place.

- Four stable, fictional racing strategy archetypes (pace hunter, balanced racer, endurance specialist and track specialist). Individual launch/reaction, consistency and repair tendencies affect game behavior, not the real drivers' biographies.
- Opponents assess the same-class standings from completed previous days, including the player's submitted times, and choose balanced, chase position, protect lead, preserve equipment, or index tune. Current-day passes do not change their decision. Strategy influences pace, wear and mechanical risk. Street competitors continue to target the correct 8.50 index.
- Teams can experience a recoverable roadside or trackside mechanical incident and submit a slower recovery slip instead of immediately retiring. Wrecks and unrecoverable failures still result in DNF.
- Each individual car develops across seasons based on how often it has actually raced in prior years, with bounded improvements (up to 0.110 s and eight reliability-rating points before the rating cap). Index specialists do not gain ET below their baseline. A recent DNF and short repair window lower starting condition and affect multi-car selection. These are simulated upgrades, not real-world mechanical claims.
- Every new event freezes each selected car and its career-specific plan at arrival. Daily tactics, slips and condition can be reviewed in event details. Background archives use compact ratings and tactic records to limit save growth. New events retain all 84 named racers and their assigned car classes.
- Driver Roster > View build shows the original result-based reference beside current in-game strategy, ET target, reliability, previous-season starts and offseason development. Championship > Career rivalries shows same-class completed event matchups with at least one average within 0.150 seconds; your wins, losses, ties and closest finish. No fictional off-track animosity.
- Existing active events and recorded results retain their historical version marker and are not recalculated. No changes to player cockpit controls, event rules or reference artwork.

### Verification

- 48 new fields and 232 race days across four simulated seasons, all 84 named entrants without filler. All five tactics, recoveries, retirements and index submissions exercised. Among cars with at least eight first-season samples, the mean absolute departure from reference targets was approximately 0.020 s in the final test run (largest approximately 0.084 s). Later seasons deliberately develop.
- Compared 108 historical event fields and 522 daily fields with v0.58 across markers 54, 542, 55, 56, 57 and 58; identical. Tested deterministic field reload, pre-update active event migration, and existing completed career migration.
- Ran full five-day arrival, tech, racing, slip submissions, street legs with photos and fuel, event results, award validation and return home, plus DNF and background events. Tested roster build profile and archived week detail rendering using model/DOM tests.
- All JavaScript syntax checks passed. Physical iPhone/Safari testing remains outstanding. Always export periodic backups as long careers grow.

---

# DragRaceWeek — v0.58

## Street Class and completed real-racer roster

Install over v0.57: back up your career, replace game/data.js, game/model.js, game/app.js, game/roster-data.js, game/race.js, README.md and finally index.html. No separate image uploads. Banner: V0.58.

Street is our simplified 8.50-second-and-slower class, based on real Sick Street Race and Street Race 275 entrants. Existing player eligibility still uses projected ET, not a new breakout penalty. Close-to-index AI opponents now tune and aim their submitted slips at the 8.50 number; slower entrants use their individual result-calibrated pace. No Street AI slip can be quicker than 8.500. All prior events retain their previously recorded fields and pace versions.

### 12 new racers (2026 completed event averages)

- Eric Bjerketvedt — 2000 Chevrolet Camaro Z28: 8.50850 s average / 8.500 s best submitted (Sick Summer 2026, Sick Street Race).
- Jeremy Ortiz — 1995 Nissan 240SX: 8.51175 s average / 8.502 s best submitted (Sick Summer 2026, Street Race 275).
- Randy Seward — 1991 Ford Mustang: 8.51375 s average / 8.508 s best submitted (Sick Week 2026, Street Race 275).
- Brian Acton — 1970 Chevrolet Nova: 8.52100 s average / 8.502 s best submitted (Sick Summer 2026, Sick Street Race).
- Matt Lamphier — 1991 Mazda Miata: 8.54800 s average / 8.514 s best submitted (Sick Week 2026, Street Race 275).
- Cameron Alley — 1997 Ford Mustang Cobra: 8.55225 s average / 8.517 s best submitted (Sick Summer 2026, Sick Street Race).
- Richard Guido — 1965 Pontiac GTO: 8.56725 s average / 8.503 s best submitted (Sick Week 2026, Street Race 275).
- Nick Capobianco — 1969 Chevrolet Camaro: 8.92275 s average / 8.900 s best submitted (Sick Week 2026, Street Race 275).
- KJ Kroeger — 1994 Chevrolet S-10: 9.10500 s average / 8.891 s best submitted (Sick Summer 2026, Street Race 275).
- Mark Mathey — 2016 Dodge Challenger Hellcat: 9.48875 s average / 9.438 s best submitted (Sick Summer 2026, Sick Street Race).
- Joe Fritz — 2018 Chevrolet Camaro SS: 9.50750 s average / 9.417 s best submitted (Sick Summer 2026, Street Race 275).
- Jay Hansen — 2008 Jeep Grand Cherokee SRT8: 10.77175 s average / 10.393 s best submitted (Sick Summer 2026, Sick Street Race).

12 new original game-style garage portraits and distinct approximate cockpit models. Mechanical details that cannot be verified are left unconfirmed or identified as historical or factory-platform references; sim HP, weight and tire type are estimates. Every new ET anchor comes from a completed quarter-mile average in the two 2026 final-results PDFs. Richard Guido is assigned to Street based on his actual 2026 Street Race 275 finish, not duplicated in Stick Shift.

### Completed roster

84 named racers / 90 cars total: Unlimited 19, Ultimate Iron 23, Small Tire 12, Naturally Aspirated 12, Stick Shift 12, Street 12. A driver with multiple cars can bring only one assigned car per event. Provided the player is not a named competitor, each new event has all 84 named entrants and no fictional filler racers. Prior save archives and active fields stay intact.

### Verification

- Ran 60 new event fields and 290 simulated race days across five seasons. All fields contained 84 named racers (12 Street) with no filler. Each of the 12 Street targets was within 0.03 seconds of its simulated mean (maximum difference 0.0291 s); all valid Street slips obeyed the 8.500-second floor.
- Checked 300 historical event fields and 1,450 race days against v0.57 across roster markers 54, 542, 55, 56 and 57; outputs matched exactly. The test save migration changed only the version number.
- Verified 62 embedded WebP portraits (12 new, 50 preserved), all six class tabs, new build dialogs and cockpit body registrations. JavaScript syntax passed. Real-device Safari testing remains outstanding.

---

# DragRaceWeek — v0.57

## Stick Shift roster

Install over v0.56: back up your career, then replace game/data.js, game/model.js, game/app.js, game/roster-data.js, game/race.js, README.md and finally index.html. No separate image uploads. Banner: V0.57.

Stick Shift admits hand-shifted manual gearboxes; any engine/power-adder configuration is allowed in this simplified game class. All 12 new entries are documented Stick Shift racers in the provided official results. AI target = completed reference quarter-mile average; best potential = quickest submitted reference pass. Manual racers may miss a shift or make a fallback pass. Existing player manual controls and tech eligibility are unchanged.

- Darin Hendricks — 1993 Ford Mustang Cobra: 8.23550 s average / 8.138 s quickest submitted (Sick Week 2026).
- Bryan Crane — 2003 Ford Mustang SVT Cobra: 8.31850 s average / 7.930 s quickest submitted (Sick Summer 2026).
- Bob Gruber — 1994 Ford Mustang: 8.56825 s average / 8.519 s quickest submitted (Sick Week 2026).
- Chris Hein — 1933 Factory Five Coupe: 8.82725 s average / 8.580 s quickest submitted (Sick Week 2026).
- Damon Elff — 1995 Toyota Supra: 9.36950 s average / 8.629 s quickest submitted (Sick Week 2026).
- Tess Wood — 1973 Ford Maverick: 9.40225 s average / 9.306 s quickest submitted (Sick Week 2026).
- Daniel Watts — 2003 Ford SVT Cobra: 9.54475 s average / 9.434 s quickest submitted (Sick Summer 2026).
- Tyler Smith — 1990 Nissan Skyline GT-R: 10.17925 s average / 9.700 s quickest submitted (Sick Week 2026).
- Robert Sidley — 2011 Chevrolet Corvette: 10.23700 s average / 9.980 s quickest submitted (Sick Summer 2026).
- Skip Frizzelle — 1992 GMC Sonoma: 10.53775 s average / 10.142 s quickest submitted (Sick Week 2026).
- Josh Gilmer — 1951 Chevrolet 3600: 10.96100 s average / 10.578 s quickest submitted (Sick Summer 2026).
- Bryan Sparacino — 1990 Honda Civic Si: 11.30600 s average / 10.880 s quickest submitted (Sick Summer 2025).

12 original game-style portraits are embedded, and cockpit models are stylized approximations. Unknown mechanical specs are intentionally left unconfirmed; simulated power, weight, tire type and reliability are game values. All ET references are completed averages; Daniel Watts's one implausible trap speed is excluded from the game MPH baseline, and Bryan Sparacino uses his representative 2025 average. Historic and existing active events retain their version marker and their saved data. New events replace fictional Stick Shift locals with these 12 drivers. 72 named racers / 78 cars overall. Street remains next.

### Verification

- Ran 60 new event fields across five simulated seasons; each included all 12 Stick Shift entries and no fictional Stick Shift locals.
- Checked 240 historical event fields and 1,160 historical race days against v0.56; identical outputs. Existing save migration changed only the version.
- Tested all roster cards, build dialogs and embedded WebP payloads; each new opponent has a registered cockpit body family. All JavaScript files passed syntax checks.
- All 12 simulated mean ETs were within 0.03 s of their reference targets in the test sample (maximum difference 0.0295 s). Real-device Safari testing remains outstanding.

---

# DragRaceWeek — v0.56

## Naturally Aspirated + results-based AI pace

Install over v0.55. Export your career backup first. Replace game/app.js, data.js, model.js, roster-data.js and README.md at their existing paths, then upload index.html last. No separate artwork files are needed. After redeploy, the banner reads V0.56.

### New Naturally Aspirated roster (all 12 reference averages are timed quarter-mile event averages)

- Ed Ensor — 1985 Ford Mustang Convertible: 7.09600 s (Sick Week 2025 · final results (user PDF))
- Randy Fuller — 1988 Ford Mustang: 7.72025 s (Sick Week 2026 · final results (user PDF))
- Jeremiah Kirby — 1972 Chevrolet Chevelle: 7.80680 s (HOT ROD · Drag Week record book)
- Scott Miller — 1968 Ford Mustang: 7.96940 s (HOT ROD Drag Week 2025 · final results)
- Glen Sheeley — 1962 Chevrolet Corvette: 8.37200 s (Drag Drive Repeat · 2025 Drag Week class records)
- Phil Tobin — 1993 Chevrolet Corvette: 8.51180 s (DIYAutoTune · 2025 All Motor Big Block class winner)
- Jason Tabscott — 1970 Chevrolet Camaro: 8.54975 s (Sick Week 2026 · final results (user PDF))
- Craig Ridenour — 1968 Chevrolet Chevy II: 9.37980 s (Sick Week 2025 · final results (user PDF))
- Keith Seaman — 1970 Chevrolet Chevelle: 9.44800 s (Sick Week 2026 · final results (user PDF))
- Rick Maguire — 1968 Chevrolet Nova: 9.50425 s (Sick Week 2026 · final results (user PDF))
- Joshua Norris — 1967 Chevrolet Nova: 9.66300 s (Sick Summer 2026 · final results (user PDF))
- Mckenzy Foley — 1973 Plymouth Duster: 9.78050 s (Sick Summer 2026 · final results (user PDF))

- 12 original garage illustrations embedded into roster-data.js alongside 26 prior images. All are stylized approximations of real cars, not actual photographs. Newly supported cockpit opponents use approximated existing body models and matching paint colors.
- Real-world result-based pace layer covers the complete named roster. Sources include four user-uploaded 2025–26 Sick Week and Sick Summer final-results PDFs, published HOT ROD Drag Week results, historical features and other event reports. The roster shows each car’s reference average/pass, evidence type and game target. Race performance is sampled around that target, with prep, heat, condition, random variation, occasional problem slips and fictional career-year progression.
- The same vehicle/build must match the reference. A DNF’s valid submitted passes can establish an estimated target, but never a fictitious completed average. Incomplete and eighth-mile-only performance is labeled and estimated; unknown specs are identified. New calibration is used only for new game events; earlier events retain their original roster/pace version and save results. Historical configurations are not claimed as present-day builds.
- The Naturally Aspirated class replaces fictional locals with 12 drivers. Small Tire, Unlimited, Ultimate Iron and other class assignments unchanged. Multi-car drivers still bring one distinct assigned class per event.

---

# DragRaceWeek — v0.55

## Small Tire roster

Install over v0.54.2. Export a career backup first. Replace the included game files and README.md in your GitHub Pages repository, then upload index.html last. Leave all other files and assets alone. Confirm the banner reads V0.55.

Small Tire now has 12 named drivers / 12 cars:

- Bryant Goldstone — 1970 Chevrolet Chevelle
- Frank Webb — 1978 Ford Fairmont Futura
- Bob Hess Jr. — 1982 Ford Mustang
- Bradley Arnold — 1987 Buick Regal T-Type
- Corey Thompson — 1967 Chevrolet Chevelle
- Richard Flint — 2000 Honda S2000
- Jordan Boudreaux — 2002 Ford Mustang
- Blayne Stark — 1990 Ford Mustang
- Kevin Smith — 1979 Chevrolet Camaro (Soccer Mom)
- Jamie Doller — 1971 Chevrolet Camaro
- Eric Yost — 1968 Chevrolet Camaro
- David Diehl — 1994 Ford Mustang

- Eleven new matching generated garage illustrations are embedded alongside the 15 existing ones. No asset-folder uploads are necessary.
- All 12 cars have separately labeled reference builds, sources and fictional game performance estimates. Unknown or changing specifications are marked for confirmation. Historical builds and eighth-mile event figures are not represented as current specs or measured quarter-mile performance.
- David Diehl now has an Ultimate Iron Phoenix and a Small Tire blue Mustang. Bryant retains his three classes. Multi-car drivers still choose one car per event using competition, road reliability and preparation status. Depending on their choices, not all 12 Small Tire drivers appear at every event.
- The new roster replaces fictional local Small Tire competitors in future event fields. Other classes are unchanged. Active event fields and past results retain their original roster version and original scoring.
- New cockpit opponents use approximate existing body models and tailored colors (not exact 3D models); the garage art is generated and not a reference photograph. Class eligibility is a simplified game rule and does not establish eligibility in a real event.

---

# DragRaceWeek — v0.54.2

## Bryant Goldstone — three distinct classes

Install over v0.54.1 (or v0.54; the prior image fix is included). Back up your career. Replace the included files in the existing GitHub Pages repository, uploading index.html last. No assets need to be uploaded. All other files stay unchanged. Confirm V0.54.2 after redeploy.

- 1953 Chevrolet Corvette — Unlimited.
- 1973 AMC Javelin — Ultimate Iron.
- 1970 Chevrolet Chevelle — Small Tire.

Every named AI driver's available cars now have distinct class assignments. Drivers continue to select just one car for each event, accounting for event priorities, projected opponents (including local class entrants), performance and reliability. The Chevelle retains its existing historical build data and performance ratings, with small radials assumed for the new game class. This is a fictional game classification, not a claim about actual tire size or real event eligibility. Previously registered event fields, completed results, finances, and player-owned car assignments remain unchanged. Player-owned cars remain freely configurable.

The 15 embedded Ultimate Iron illustrations from v0.54.1 are preserved; no separate image upload is needed.

---

# DragRaceWeek — v0.54.1

## Ultimate Iron image-loading hotfix

Install over v0.54. Export a career backup first, replace the four included game JavaScript files at their existing paths, replace README.md, then upload index.html last. Confirm the game header shows V0.54.1 after GitHub Pages redeploys. All other files and assets stay untouched. **No image uploads are needed.**

All 15 new Ultimate Iron illustrations from v0.54 are included as embedded WebP data in game/roster-data.js. The card and build popup now use that embedded artwork directly, rather than relying on files in assets/cars/. Previously existing illustrations and brand logos retain their established paths. No gameplay or roster data has been changed. The patch upgrades the saved version marker only; there are no changes to funds, vehicles, registrations, active race fields or results.

---

# DragRaceWeek — v0.54

## Ultimate Iron roster and consistent car artwork

**Install over v0.53.2.** Export your career backup first. Extract the ZIP and merge the contents with the matching folders in your existing GitHub Pages repo. Replace the included files in game/, replace README.md, add the 15 new WebP illustrations inside assets/cars/, then replace index.html last. Do not delete older assets or other game files. Confirm that the header shows V0.54 after deployment. The archive contains only changed files and new artwork.

- Ultimate Iron has 23 named drivers, 24 cars, and 24 build profiles. New entrants: Joe Barry, Steven Spiess, Chris Ingle, Neil Torbett, Jessie Harris and Carl Stancell. They participate in future events and background championship races, and are available at Test & Tune.
- Will Fair's solid-red RedBull Bel Air is now separate from Glenn Hunter's red-and-white Bel Air. The three old source photographs (Hunter, David Armentrout, Sheldon Root) no longer appear on roster cards or build details. New matching garage-style illustrations are included for all four of those drivers, Doug Cook, Shayne Propst, Alan Whitaker, Larry Larson's alternate Nova, Jeff Lutz's alternate steel Bel Air, and all six new entrants. Other existing game illustrations are unchanged. Each new image is a separate WebP asset, and all 15 are square with a common garage scene.
- Artwork is original game illustration based on references, model descriptions, and documented paint colors; decals, exact body details and some race configurations remain approximate. This does not claim authorization or a licensed likeness from racers or their sponsors. Cockpit opponent appearance uses existing schematic models, not the new roster image as a track sprite.
- Build profiles separate source-backed real specifications, race results, incomplete fields and fictional game performance. Historic configurations are indicated. Jessie Harris's C10 follows the 2025 entry-sheet year; a later feature gives a different year. Some build and graphics details still need confirmation. Ultimate Iron is the game's simplified class, not an assertion of current eligibility for each real event.
- The new field version applies to new events. Existing event fields, official event results, finances, vehicles and saved class designations remain unchanged.

### Verification
- JavaScript syntax checks, fresh/migrated save validation, 36 legacy event fields and 174 legacy race days compared byte-for-byte against v0.53.2; 36 new event fields and 174 simulated new race days checked. All six new racers present once per field. All 24 Iron cards and build popups tested in a rendering-logic harness; all 15 new image paths exist and 24 cars have artwork and profiles.
- Full live browser/physical iPhone testing and GitHub deployment have not been performed. The remaining four class rosters still need twelve real competitors apiece.

---

# DragRaceWeek — v0.53.2

## Class assignments & team specialists

**Install over v0.53.1.** Export a career backup, then merge this update into the existing GitHub Pages repository. Replace the included game/*.js and README.md, add game/team.css, and upload index.html last. Verify the v0.53.2 header once GitHub Pages redeploys. All other game files (including race.js, roster.css, engine-data.js, part-data.js, paint.js and the existing style sheets) and all assets remain unchanged. No artwork is included.

### Car classes
- Corrected Tom Bailey's Sick Seconds 1.0 to Ultimate Iron; 2.0 remains Unlimited. New event selection uses the corrected class, but archived and active event fields are not changed.
- My Cars is organized by assigned class, with an Unassigned group. Use Assign/Change on any car or in Car Builder to set one assignment. Designations save with the car across sessions and seasons. Existing cars start unassigned so player preferences are not guessed.
- Example: assign your Studebaker to Unlimited and your 442 to Ultimate Iron. This then automatically selects and locks that class at registration. The car may be designated before it qualifies, but cannot enter until operational and eligible under the game's existing simplified class rules.
- Existing conflicting registrations must be edited/withdrawn before changing to a new class. You can clear an assignment at home, edit its event registration, then set a new designation. Assignments cannot change during a trip, at the test track or at PRI. Future saved season plans for the same car follow its assignment. Sales clear the team designation.
- No changes to official results, balances, owned parts, or preexisting entries on migration.

### Crew
- Crew have distinct specialist positions: Mechanic, Tuner, Shop Technician (the previous All-rounder), Engine Builder, Transmission Specialist, Chassis & Suspension Specialist, and Crew Chief. Existing hires retain identity, wages and stats. The four new fictional staff can be hired at weekly wages; first week is paid on hire, as before. Any active crew member may be assigned as co-driver.
- Crew > Build advice allows selecting an owned car. Car Builder shows an expandable Crew build advice panel. Advice depends on the car's assigned class, current condition, installed engine/power adder, drivetrain and chassis, expected class pace at the next event, parts inventory, and available funds.
- Recommendations include compatible existing catalog parts, projected game output/ET/reliability, estimated purchase and installation costs, and inventory-aware actions. In supported engine families, an engine builder can propose an editable custom engine recipe (block, crank, rods, pistons, heads, cam), open the existing custom engine builder prefilled, and assist in-house engine assembly. Advice never spends funds or places orders automatically. SMX and other unsupported custom-engine families retain their complete package options.
- Specialists accelerate relevant workshop jobs without stacking discounts; a hired engine builder improves in-house engine build skill. Old mechanic/technician and co-driver benefits remain intact. Advice is entirely a gameplay abstraction, not real mechanical advice.
- No automated car purchases or crew hires. Full class roster expansion and dedicated historical car artwork remain separate work.

### Verification
- Model and rendering-logic tests checked 48 event fields and Bailey's corrected class, class persistence and eligibility, active registration locks, season plans, sale cleanup, all seven hires, saved-career migration, unchanged legacy race fields, and actions in My Cars, Builder, Crew, registration and roster.
- Tested advice against all 60 current marketplace models: compatible part recommendations and editable custom-engine recipes with matching game quotes. Tests included low budget, incomplete builds, Small Tire, Naturally Aspirated and Stick Shift.
- JavaScript syntax checks passed. Browser visual and physical iPhone/Safari testing were unavailable in this environment; GitHub deployment remains to be performed by the user.

---

# DragRaceWeek — v0.53.1

## Event-specific multi-car teams

Install over v0.53. Export your career backup first, extract this ZIP, then replace the included files at the matching paths in your existing GitHub repository. Upload index.html last. Keep game/roster.css, all other game files, and all assets. The header should display v0.53.1 after GitHub Pages refreshes.

- Bryant Goldstone: 1953 Corvette (Unlimited), 1973 Javelin and 1970 Chevelle (Ultimate Iron).
- Tom Bailey: Sick Seconds 2.0 and 1.0 (Unlimited).
- Larry Larson: S10 (Unlimited) and 1966 Chevy II Nova (Ultimate Iron).
- Jeff Lutz: Mad Max Camaro (Unlimited) and original steel-bodied 1957 Bel Air (Ultimate Iron), not the fiberglass Evil Twin.
- The historic cars are available in the fictional game, not a statement of their current ownership/activity or a claim of modern class legality. In-game Iron classification is provisional for the historic cars.
- New build profiles include documented historical specifications where available, links, and separately labeled gameplay estimates. The Chevelle uses its documented 2011 configuration as a baseline, pending confirmation of its latest build.
- Before each new event, teams compare their available cars to their projected competition in each class and overall, accounting for track prep, heat, race days, road mileage, pace, reliability, simulated service windows and prior-event breakdowns/turnaround. Player entries, where registered, inform the forecast. Premier events emphasize overall contention; Sick Summer is given a more class-focused strategy; endurance and regional events prioritize class contention and finishing. The car choice is deterministic for that event, season and settled history; only one entry per driver. Every car is available for manual selection in Test & Tune.
- Expand Event schedule > Entry list to see the selected car, class and simulated selection rationale. Choice and class remain fixed throughout the event, and future background championship events use the same logic. Existing events and archived results retain their stored entries and timing rules.
- No Cleetus or inactive Josh Davis convertible added. Existing artwork is reused where available; the two historic alternate cars use schematic cockpit opponent models (distinct body styles) until their dedicated roster artwork is approved. Javelin/Chevelle also have approximated model appearances, not replicas of the actual liveries. No image files are included.
- Verification: JavaScript syntax, 96 simulated event fields across eight years (all nine cars used), unique entrants, stable field and car ID across race days and DNF, event and background consistency, roster and practice options, no self-opponents, migrated save balances/vehicles/market/archives, and unchanged v0.53 in-progress rival passes. Physical phone and GitHub Pages deployment have not been tested.

---

# DragRaceWeek — v0.53

## Unlimited roster and car-specific profiles (Phase 1)

**Install over v0.52.** Export your career backup first. Merge this ZIP into the root of the existing GitHub repository:
- Replace index.html, README.md, game/data.js, game/model.js and game/app.js.
- Add game/roster-data.js and game/roster.css.
- **Keep all other files and artwork.** No car images, logos, racing assets or other unchanged files are included. Verify V0.53 in the game header after GitHub Pages updates.

### Driver roster
- More > Driver Roster now has all six class tabs and a brief description of each class.
- Unlimited includes 19 drivers and 20 build profiles (Tom Bailey's two Camaros each have their own profile). Existing artwork is reused.
- Tap View build to see documented engine, builder, power adder, transmission, tires, horsepower, weight and other information where known, source links, plus separately labeled fictional game performance. Missing real-world specifications are marked for confirmation. Profiles describe specific documented configurations; they are not representations of every driver's newest setup.
- Existing suitable drivers including Nick Rinehart, David Diehl, Glenn Hunter, Alan Whitaker, Doug Cook and Sheldon Root are classified under Ultimate Iron for new events. Bryant's Javelin and Chevelle appear as alternate cars in the roster (Chevelle's eligibility still needs confirmation). These two cars are not yet selected as AI event entries. Six additional Ultimate Iron drivers and historical alternate cars remain planned, along with the missing artwork.
- Brand logos already in the game are reused when available, otherwise manufacturer names are displayed as text. No new brand imagery or affiliation claims.

### Racing
- New events and simulated future championship events invite the existing named field in all six classes. For now the smaller four classes retain their current fictional competitors. The planned 12 real drivers per smaller class are not yet implemented.
- Opponent performance now uses the selected Unlimited vehicle's simulated power/weight, tire category, clean-pass target, peak potential, consistency, trap-speed estimate and reliability; track prep, weather and week form still matter. Tune balance and outcomes are fictional gameplay, not driver or car claims.
- Tom Bailey sometimes brings Sick Seconds 1.0 instead of 2.0; the car is chosen deterministically per event and remains stable across all days. Both are separately selectable in Test & Tune.
- Existing in-progress events retain their old field and performance rules; archived results and cars, inventories and career progress are preserved. A driver only participates once per event. The current player remains excluded from their own opponent list.
- Cockpit art is reused. Other dedicated track-view car artwork remains a later phase.

### Verification
- Model tests checked migration from v0.52 (cash, cars, market, ledger and archives unchanged), 19 Unlimited drivers / 20 car profiles, 13 primary Iron entries, unique competitors, both Bailey car variants over multiple events, consistent car ID across race days, exclusion of the player, and identical results for an existing legacy event.
- A DOM rendering-logic harness checked all six class tabs, 20 Unlimited cards, all 20 build modals and source links, and upcoming class status. JavaScript syntax checks passed.
- Full visual browser testing was unavailable because this execution environment lacks a working Chromium binary. Actual GitHub Pages deployment, artwork rendering and iPhone layout still require a user test.

---

# DragRaceWeek — v0.52

## Racing physics: tire shake and wheelstands

**Install over v0.51.1.** Export a career backup first. Merge this update into your existing GitHub repository, replacing index.html, README.md, game/data.js, game/model.js, game/app.js and game/race.js. Keep all other scripts, styles and existing assets. No new assets are included. Confirm V0.52 in the garage once GitHub Pages finishes deploying.

- Tire shake is now a recoverable loss of traction under load. It depends on the car's power-to-weight ratio, launch/tune, track grip, tire type/condition, burnout heat and difficulty. A strong tire-shake episode reduces acceleration and steering authority. The windshield view shakes and the dash displays TIRE SHAKE · LIFT. Briefly release the gas, then ease back into it. On a very poor surface or with an aggressive setup, a second episode is possible.
- Wheelstands are more pronounced on powerful builds that hook well. The view pitches upward, lowering the horizon, while front-end lift compromises steering. A large wheelstand displays WHEELIE · EASE GAS. A brief throttle reduction brings the front end back down. Ordinary street cars are much less affected. The steering slider and all touch buttons remain stationary.
- The existing gas pedal displays its commanded percentage when pressed. Hold normally for full throttle; slide downward while holding to reduce it. Release and press again for full throttle. No new race buttons.
- Pass analysis includes tire-shake duration, episode count and peak front-lift index. Checkpoint data adds SHAKE and LIFT columns; older logs remain readable. The percentages are game indices, not real-world measurements.
- Tire shake adds modest transmission/rear-end wear during official event passes. Test & Tune retains its existing non-competitive practice wear rules.
- The manual-only blue shifter and nitrous-only orange button still work as before. The existing burnout/stage/tree, automatic shifting, chutes, saves and career/event structure are preserved. Reduced-motion preferences soften the visual shake without removing the physics.
- This is the first stage of the racing overhaul. Engine sound, track evolution and replay improvements remain future updates. Racer and car roster expansion is planned next, not included in this patch.

### Verification

- Compared the same 3,119-hp Corvette on a low-grip practice surface: held full throttle (6.961 s, 3.17 s of shake) versus a brief lift and progressive reapplication (6.659 s, 0.21 s of shake), using the same initial setup and assisted steering. Results are illustrative simulated tests, not guaranteed times.
- A well-prepped Corvette completed a 6.129 s pass with more front-end lift; a lower-powered Chevelle reproduced its v0.51.1 ET. Easing the gas reduced peak wheelstand severity.
- All four manual/automatic and nitrous/non-nitrous combinations completed passes and shutdown in a simulated cockpit event-handler and rendering-logic test. Tested the new gas percentage and pointer-drag behavior. Validated migration of an existing practice slip and data log, new pass/log saving, and reloading.
- Actual graphical rendering, live GitHub Pages deployment and actual iPhone feel still require a user test. No real-world car setup advice is implied.

---

# DragRaceWeek — v0.51.1

## Manual-only gear controls

**Install over v0.51.** Back up your career, then merge this update into the existing GitHub repository. Replace index.html, README.md, game/data.js, game/model.js and game/race.js. Keep every other file and asset, including game/cockpit-controls.css. No new assets are needed. Verify V0.51.1 in the garage after GitHub Pages deploys.

- Blue gear-shift arrows and the gear readout appear only with a manual transmission.
- Automatic transmissions always shift automatically; the manual override setting and keyboard shift override are removed for automatic cars.
- Manual transmissions retain functional up/down arrows and keyboard shifts (E/Shift and Q).
- The orange nitrous button still appears only on nitrous-equipped cars. All other cockpit controls are unchanged.
- Existing saves migrate without changing your cars, parts, orders, funds or career progress.

Verification: all four transmission/nitrous combinations completed passes in a simulated cockpit test. Compared automatic non-nitrous physics against v0.51 and verified identical results; verified save migration. A live browser/iPhone check of this patch remains outstanding.

---

# DragRaceWeek — v0.51

## Cockpit controls

**Install over v0.50.** Export a career backup first. Merge this update at the root of your existing GitHub repository, replacing index.html, README.md, game/data.js, game/model.js, game/app.js and game/race.js. Add game/cockpit-controls.css. Keep all other scripts and all original artwork, including assets/racing/strip-v035.webp, assets/racing/cockpit-v035.webp and all car/brand images. No previously released assets are included. Verify V0.51 in the garage after GitHub Pages deploys.

### New layout based on the annotated cockpit screenshot

- Yellow round button on the left of the steering wheel: PRE-STAGE, then hold BUMP, then hold the TRANSBRAKE while pressing gas. Release yellow when green on a transbrake launch. The full original tree sequence is retained.
- Green gas pedal on the upper-right side and red brake pedal below it. Gas remains pressure-by-hold with the existing slide-down partial-throttle behavior. Brake remains hold-to-brake, including shutdown.
- Blue up/down shifts at the lower left. Current gear and AUTO/MAN mode appear between the arrows. A stick-shift car uses manual gear changes. Automatic transmissions remain automatic unless Manual is selected from cockpit settings or a valid manual shift is requested during the pass; that switches the current run to manual control. Downshifts are blocked when they would over-rev the selected lower gear. On-screen shift arrows are only active during the timed pass.
- Orange round N₂O button at the top center of the wheel is present only on a nitrous-equipped car. Hold N₂O with gas during the timed pass to use the simulated nitrous boost. Release it to return to naturally aspirated output; a nitrous build's projected full-power ET includes nitrous. Pass analysis records nitrous use in seconds. This is a game mechanic, not real-world tuning advice.
- Steering slider, tilt/assist, settings and CHUTES stay in their original positions. The same cockpit is used for Test & Tune and event races.
- Keyboard: Space gas, B stage/transbrake, D brake, E or Shift upshift, Q downshift, N hold nitrous, C chutes. Arrow keys remain steering commands.

### Saves and compatibility

Existing cars, installed parts, custom engine and parts orders, career/event history and market listings are preserved. Only nitrous-equipped car passes and manually requested shifts change the race physics. Automatic non-nitrous passes use exactly the same physics as v0.50. New cockpit gear mode selection is per pass; it does not overwrite transmission specifications or saved career settings.

### Verification

- Local 390 × 658 portrait Chromium used the original cockpit and drag-strip art and checked both turbo and nitrous layouts, staging, simultaneous held yellow/gas inputs, green-light release, up/down shifts, active nitrous, and chute/brake shutdown. Completed a valid nitrous pass and recorded/reloaded its timeslip.
- Model tests checked unchanged automatic non-nitrous simulation, nitrous power-on/off, invalid and over-rev shift rejection, and migration from v0.50 with cars, custom build orders, market, time and funds retained.
- Actual iPhone hardware and live GitHub Pages deployment still require your test.

---

# DragRaceWeek — v0.50

## Complete branded parts shops & custom assemblies

**Install over v0.49.** Export a career backup from Save & Settings first. Merge this ZIP into your existing GitHub repository. Replace index.html, README.md, game/app.js, game/data.js and game/model.js. Add game/part-data.js, game/parts.css and the new files under assets/brands/. Leave game/style.css, game/race.js, game/paint.js, game/engine-data.js, game/engines.css and all older artwork and assets in place. Wait for GitHub Pages to update and check V0.50 in the game header and footer.

### Parts store

- Marketplace > Parts store now opens a simple 14-category directory. Choose a category, then a manufacturer, then a complete package. The Engine Shop remains available. The original searchable, sortable marketplace is accessible with All parts / filters.
- 117 new complete packages in the 13 non-engine categories: power adders, transmissions, race tires, street tires, suspension, fuel systems, ECUs, dashes, rear ends, cooling, brakes, oil, and headers. Previous items are retained.
- 42 new local manufacturer logo images; existing logos are reused. Generic product labels and the few brands without usable logo artwork remain readable text. M&M Transmission is included by name but no reliable standalone logo was obtained. See PARTS-LOGO-SOURCES.md for source references. All marks belong to their respective owners, no affiliation is implied, and public redistribution rights should be verified.
- View the selected car's fit, capacity warnings, estimated projected performance and used/new pricing before purchase. All prices, ratings, capacities, build recipes and compatibility are fictional simulated gameplay values, not verified real-world technical specifications.

### Build your own

- Eight additional custom assembly types: turbo systems, automatic race transmissions, suspension, fuel systems, rear ends, cooling, brakes and headers. In each, choose three branded component groups, a configuration, and self/local/professional assembly. Tires, oil, ECU and dash are complete-package purchases rather than custom internal builds.
- Live price, quality, component capacity, fit, estimated performance and build time. Power adders influence rated engine output, transmissions and fuel/rear packages have simulated capacity limits, rear ratio affects the race profile, and component quality affects modeled reliability. Suspension, cooling and brake specs are integrated with existing gameplay. Quality improvements apply to newly added parts without modifying old assemblies.
- Order a custom part, reserve one inventory slot, and advance the career clock to complete the build. One custom non-engine order can be active at once independently of the engine order. Completed parts go into inventory and still require a separate install job. Workshop and Advance Time manage both custom orders. Individually modeled internal wear and detailed real-world interchange are not included.
- Saved custom-build information follows its assembly through purchase, installation, removal and export. Existing engine builds, cars, previous owners' listings, race history and career saves are preserved. In-progress engine jobs migrate unchanged.

### Verification

Automated model checks covered 117 new packages and 546 custom component/configuration combinations, all eight assembly types, original v0.49 career migration, identical legacy vehicle performance, order payment, inventory reservation, completion, install, and reload. Local portrait Chromium tested manufacturer browsing, buying a complete transmission, choosing branded internals, ordering, finishing and inspecting the custom transmission after reload. Prior car/garage artwork is not part of this patch (the local test fixture lacks some pre-existing artwork); actual iPhone and GitHub Pages deployment still require your test.

---

# DragRaceWeek — v0.49

## Engine Shop & Build Your Own

**Install over v0.48.1.** Export a career backup from Save & Settings first. Merge the ZIP into your existing game repository, replacing index.html, README.md, game/data.js, game/model.js and game/app.js, and adding game/engine-data.js, game/engines.css and the new files in assets/brands/. Keep game/style.css, game/paint.js, game/race.js and all existing assets. The 60 marketplace car pictures remain directly in assets/cars/. No previously released images are included. Wait for Pages deployment and verify V0.49 in the game header/footer.

### Complete engine shop

- Garage > Engine Shop, Car Builder > Engine Shop, or Marketplace > Engine Shop.
- Complete engines: browse 41 builder/vehicle-manufacturer categories, including 37 new complete race assemblies. Choose a manufacturer, review a package, preview an optional compatible power adder and purchase the engine into inventory. The existing used/new parts store remains available.
- Includes Steve Morris SMX/SML/BBC, Pro Line and Noonan Hemi/481X, Musi, Visner, AJPE, BAE, Sonny's, Fulton, Buck, BES, FFRE, LME, Texas Speed and more. New generic SME assemblies are not attributed to independent assemblers; the original Goldstone reference remains unchanged.
- Power adders, other assemblies and installation are separate transactions. The preview is an estimate, not included in the engine price.

### Build your own

- Seven custom families: BBC, Hemi, LS, Coyote, SBC, SBF and 2JZ; choose displacement, block material, block manufacturer, crankshaft, connecting rods, pistons, heads and camshaft(s). 44 compatible internal-component choices across the families, with real manufacturer reference names and assets.
- See base power, selected power-adder potential, weakest-component power ceiling, engine quality, fit preview against the selected car, item prices and total build cost. Choose self assembly, local engine shop or professional builder; skill, quality, equipment and fees affect build time and ratings.
- Confirm the order: components and labor are paid once, a storage slot is reserved, and one custom build can be active at a time. Advance time in the Engine Shop or Workshop. Other career jobs and expenses continue and event registration deadlines still apply. The finished engine enters your inventory; install it using the existing Car Builder or Inventory. Building on an engine stand does not occupy a vehicle work bay.
- Build details persist with the actual engine SKU through save/export, installation, removal, and sale. Newly acquired engines track passes, street miles, and services from acquisition. Existing engine wear and diagnostic estimates continue to operate. Self-assembly increases rookie mechanical skill.
- New custom engine specs, component choices and brands affect the modeled power limit, quality and race wear. Individual-internal wear and individual rebuild jobs are not yet modeled separately: service restores the assembly as a whole.

### Brand artwork

63 new local WebP reference marks in assets/brands/; all previous logos are retained. Manufacturer marks are reused in the new shop, configured component selections and engine details. Ultra Tech has no verified logo asset and uses text; the generic Aftermarket category is intentionally text-only. Some logos are cropped from genuine photographed signs, printed garments or catalog artwork. See assets/brands/ENGINE-LOGO-SOURCES.md. All brand and performance information is illustrative game data; real manufacturers own their respective marks, no endorsement is implied, and public redistribution permissions should be verified.

### Verification

Model tests verified all seven families and their compatible component selections, power ceilings, order payment/storage reservation, saved in-progress orders, completion, installation, diagnostics, repairs, skill progression, all 60 marketplace cars, and migration from v0.48.1 with existing reference car specs and vehicle metrics unchanged. Local 390px portrait Chromium tests exercised the complete package preview and purchase, full custom build, advance-to-completion, autosave reload and component/history display with no horizontal overflow or JavaScript errors. Actual iPhone and GitHub Pages deployment still require your test. Pricing and fit are simplified fictional gameplay rules rather than a verified parts-ordering system.

---

# DragRaceWeek — v0.48.1

## Car image folder fix

Install over v0.48. Replace index.html, README.md, game/data.js and game/model.js. Keep all existing assets and other game files. This patch points all 60 new car illustrations directly to assets/cars/ (not assets/cars/catalog/). Ensure the uploaded images are the WebP files with the exact filenames from the v0.48 update. No images are included in this patch. Existing saves, purchases and marketplace listings are preserved.

Verified via automatic checks of all 60 marketplace image paths and matching paint-renderer paths, model readiness and v0.48 save migration. Live GitHub deployment was not tested.

---

# DragRaceWeek — v0.48

## 60-car Marketplace Overhaul

Install over v0.47.5. Export a career backup from Save & Settings first. Merge the ZIP into the existing game repository, replacing the six included files and adding the new assets/cars/catalog folder. Keep all other files, legacy artwork, and AI opponent artwork. Verify v0.48 on the game header when deployment completes.

- 60 curated marketplace cars: 24 Factory, 20 Race, 16 Pro Mod. Dealer inventory uses the new catalog and refreshes its condition and prices each week; previous-owner listings remain separate. Category is shown separately from the model name.
- Each image has a matching lowercase, hyphen-separated name ending in -factory.webp, -race.webp or -promod.webp. Original user PNGs are not modified; game-ready WebP assets reduce the update size.
- Each new vehicle has a complete, compatible starting build. Prices, weights, powertrain configurations, and performance are approximate game-balanced values, not verified real-world specs. Import-specific part families and compatible factory/race powertrains have been added.
- Existing owned cars, custom photos, paint designs, installed components, cash, race history, and careers retain their original model IDs and definitions. Old dealer stock is replaced on migration. Existing reference and opponent artwork is preserved.
- All new models support live recoloring and layered graphics using initial white-body masks and approximate panel guides. Chrome, wheel arches, reflections and graphics may need individual model refinements; legacy precise paint masks are unchanged. Original white artwork remains available.
- Validated all 60 images, starting-build compatibility, initial and weekly catalog counts, starter purchase, old-save migration, marketplace UI search and categories, and 60 canvas repaint/graphics renders. Browser launch was unavailable here; actual phone/GitHub Pages interaction remains unverified.

---

# DragRaceWeek — v0.47.5

## Black paint and Cutlass 442 finish refinement

Install over v0.47.4. Export a career backup in Save & Settings first. Replace the five included files: index.html, README.md, game/data.js, game/model.js and game/paint.js. Keep game/app.js, game/style.css, game/race.js and all existing assets. Wait for Pages deployment and verify v0.47.5 on the header.

- Dark paint on older vehicle illustrations uses a continuous lighting curve and a small, mask-limited reflection filter rather than an aggressive high-pass highlight. Smooth reflections keep panel shape instead of creating bright, pixelated outlines.
- The 1970 Cutlass 442 receives targeted gold paint recovery around its headlight surrounds, roof, wheel arches and lower panels. Protected lamps, grilles, glass and chrome stay in place.
- Hand-fitted hood and side flames extend onto the door and taper rearward. The colored ghost finish on this car is more responsive to captured reflections. All existing paint designs and prices remain unchanged. High-resolution new illustrations, including the Studebaker and 1970 Cutlass Pro Mod, retain their previous finish.
- Verified with actual canvas renders of 42 distinct models, original-view pixel equality, protected pixels, neutral solid resprays, visible decal styles, prior-save migration, unchanged vehicle metrics, paint-shop interaction and car-sale regression. The mobile browser could not be launched here; iPhone/GitHub deployment not tested.
- Original Cutlass 442 art is a 362-pixel tile; the renderer improves it but cannot recreate missing photographic detail. A few original trim/reflection color artifacts can remain. No new assets are required.

---

# DragRaceWeek — v0.47.4

## Solid repaint / original paint bleed-through fix

Install over v0.47.3. Export a career backup from Save & Settings first. Replace the five included files: index.html, README.md, game/data.js, game/model.js and game/paint.js. Keep game/app.js, game/style.css, game/race.js and all existing assets. Verify v0.47.4 on the header after GitHub Pages deploys.

Solid repaint now replaces the underlying paint color across the full painted panel, keeping the captured lighting and narrow specular highlights. Updated legacy body masks include missed painted edges, while protected lights, glass, wheels and trim remain outside the measured masks. Contrasting factory paint on selected older cars is neutralized before applying a custom repaint; detectable donor-color floor reflections are also corrected. Original factory artwork remains unchanged when the factory finish is selected. Saved custom finishes render automatically with no extra charge, and existing decals, including candy-red ghost flames, remain supported.

Verified with automated checks on all distinct paintable models, protected apertures, original factory artwork, decal visibility, previous save migration, candy red paint shop UI, and vehicle sales. Visual comparisons rendered with actual game assets. iPhone and GitHub deployment not verified. Older baked-in factory graphics, reflections, and approximate early vehicle masks can still require per-car refinement. This update is appearance-only; it changes neither performance nor paint prices.

---

# DragRaceWeek — v0.47.3

## Candy red ghost flames

Install over v0.47.2. Export a career backup first. Replace the six included files (index.html, README.md, game/app.js, game/data.js, game/model.js and game/paint.js). Retain existing game/style.css, game/race.js and all assets. Verify v0.47.3 on the header after publishing.

In the Paint Shop, select Black paint, Ghost flames, and the new Candy red swatch (#b91e30). The translucent colored pigment preserves the black clear coat's highlights, follows the existing flame shape and fades toward the doors. Custom saturated colors on dark paint use the same blending. Neutral ghost flames, ghost flames on lighter paint, all classic decals, pricing and car sales are unchanged. Stored designs use the new renderer automatically without another charge. Cockpit tint follows the selected ghost color; no new artwork or racing assets.

Automated checks passed for all distinct paintable models: red hue, subdued contrast, protected areas, unchanged gray ghost flames and other decal styles, save migration, UI select/preview/apply/reload, and car sale regression. Visual preview rendered using actual game assets; phone/GitHub deployment not verified.

---

# DragRaceWeek — v0.47.2

## Body-line decals & car sales

Install over v0.47.1. First export a backup from Save & Settings. Replace the seven included files (index.html, README.md, game/app.js, game/data.js, game/model.js, game/paint.js and game/style.css). Keep the existing game/race.js and all artwork/assets. No new assets are required. Verify v0.47.2 on the game header after Pages updates.

- Body stripes now use the visible panel shoulder/character line, including measured guides for Studebaker, Cutlass, Javelin, Mustang and IROC. Two-tone paint uses a continuous character-line division. Sweeps curve and taper rather than filling a generic rectangular area.
- Re-measured curved hood projections on Studebaker, Cutlass and Javelin; narrower, centered twin stripes, center stripe and twin pinstripes. Door names fit the panel, with slope derived from the car's body line. Existing independent body/hood/lettering layers and classic/ghost flames remain available. Saved paint choices render with the revised shapes; no repaint charge or changed vehicle performance.
- My Cars shows the current sale value and a direct Sell car button. Confirmation previews proceeds and cash afterward. The entire car (installed components, paint and history) moves to the used market; stored parts remain in inventory. Sales are blocked away from home, during active workshop work or with a current event registration.
- Automated tests: old career migration, resale and ledger, blocked sales, UI confirmation/cancel, original art, ghost flames unchanged, and seven other decal options on all distinct paintable models. Visual checked representative cars; older images with approximate paint masks may still need manual calibration. Real iPhone/GitHub deployment not tested.

---

# DragRaceWeek — v0.47.1
**Classic flames & ghost flames**

## Install
Export a career backup in Save & Settings. Install over v0.47. Replace seven files: index.html, README.md, game/data.js, game/model.js, game/app.js, game/paint.js and game/style.css. Keep game/race.js and all your existing assets. No new artwork or assets are required. Verify the v0.47.1 banner after GitHub Pages deploys.

## Paint shop
In Paint & Graphics, select a paintable owned car. Choose Black, then Body graphics > Ghost flames ($750 simulated cost); the default smoky charcoal tint is applied automatically. Choose any custom tint to vary the ghost color. The translucent effect follows the existing body and its highlights, with a fade toward the trailing flame tips. Classic flames ($600) uses the same flowing geometry at full color. Existing purchased flames remain selected and receive the updated shape without a charge. The Studebaker uses dedicated curves fitting its nose, hood, front fender and door, and other cars use adjustable existing surface guides. Dark paint no longer inherits the broad diffuse brightness of the white donor image; narrow highlights and trim are retained. Existing unpainted vehicle artwork is unchanged. You can combine flames with existing hood decals and lettering. The cockpit reflects the selected flame tint in its simplified hood renderer. The effect is appearance-only; there is no performance change.

## Verification
Automated v0.47 save migration, price, save/reload, original artwork, unchanged performance, contrast limits, all current paintable models, live preview, tint selection, compare, apply, marketplace and PRI regression checks passed. Real iPhone and GitHub deployment not verified. Legacy body contours can still need individual refinement; the in-game renderer approximates the reference design rather than reproducing its separate photorealistic image.

---

# DragRaceWeek — v0.47
**Manufacturers, branding & 1953 Studebaker Pro Mod**

## Install
Export a career backup in Save & Settings. Install over v0.46. Replace these eight files: index.html, README.md, game/data.js, game/model.js, game/app.js, game/paint.js, game/race.js and game/style.css. Upload the new assets/brands folder and assets/cars/studebaker53-pro.webp, merging into your existing assets folder (do not delete other assets). Wait for GitHub Pages to deploy and confirm v0.47. The update contains no previously released vehicle artwork.

## Manufacturers & branding
Marketplace > Parts store > Shop by brand opens a compact manufacturer directory with logos and counts of available items. Choose a manufacturer to view its catalog across departments, then use existing category, price, compatibility and sorting controls. Clear the active brand to return to all parts. The search and filter dropdown still work. Manufacturer marks also appear on part listings, details, installed assemblies, inventory, installation selections, sponsor offers and current agreements, and PRI booths/product previews. A single lightweight local WebP asset is shared wherever a manufacturer appears. 22 distinct marks; brands without suitable images remain text-only, including Rossler and Stainless Diesel. Real brand names and artwork are reference use; contracts, part specifications, prices and sponsorships are fictional gameplay. See assets/brands/SOURCES.md for logo provenance; verify permission before distributing publicly. Sponsor decals and vehicle graphics are not automatically changed.

## 1953 Studebaker Pro Mod
Marketplace > Car market > Pro Mod, or search Studebaker. White 1953 Studebaker body, shaved/chopped drag-racing silhouette, closed hood, integrated rear wing and big rear slicks. Fully built, 3,500 HP rated SMX/twin-turbo/TH400 preset, 2,675 lb, Unlimited class, $305,000 nominal dealer price (weekly prices vary). These are game-balance values, not real-car specifications. Includes a dedicated paint/graphics mask and cockpit hood profile. Existing Cutlass and other car artwork are unchanged. Older saves receive a new Studebaker dealer listing without spending money or replacing any owned cars.

## Verification
Automated model tests and simulated UI flows passed: save migration including an active test outing, new listing and purchase, reload, weekly stock, paint/default art and cockpit, a simulated pass, brand directory and filtering, part details and purchase, installed assembly marks, sponsor menus and terms, PRI, championship and prior tuning/parts regressions. Actual iPhone rendering and live GitHub Pages deployment have not been verified.

---

# DragRaceWeek — v0.46
**Parts expansion & organized marketplace**

## Install
Export a career backup in Save & Settings. Install over v0.45. Replace these seven files: index.html, README.md, game/data.js, game/model.js, game/app.js, game/race.js and game/style.css. Keep all other files and assets. Wait for GitHub Pages to deploy; confirm the v0.46 banner. No new artwork or other assets are required.

## Marketplace
Car Market and Parts Store have separate, compact navigation. Car categories scroll horizontally, with a search field, optional filters, sort, budget toggle and existing list/gallery views. The inventory and garage-space summaries remain visible. The Parts Store has five departments: All parts, Powertrain, Chassis & tires, Fuel & electronics, and Cooling & service. Search by brand, model, category or specification, filter by category or brand, sort by price, quality, power rating or name, and optionally hide unaffordable new parts. Nine parts per page. Select any owned car for fit checks without changing your active garage car. Fits only hides incompatible parts and power-rating warnings. Part detail shows current vs projected output, ET and reliability for a new part, plus fit and power ratings, new/used prices and available inventory space. Purchases still go into inventory and must be installed separately.

## Expanded parts catalog
67 new items (136 total including the naturally aspirated placeholder, 129 purchasable in Year 1). More short-block and complete engine choices, nitrous, single and twin turbos, centrifugal and positive-displacement superchargers, automatic and manual transmissions including Powerglide, race and street tires, suspension and brakes, rear axle/gear combinations, fuel systems, cooling, ECU/dash and service components. New parts have simulated ratings and prices. New engine power ceilings, transmission capacity, and rear axle and fuel system ratings constrain builds. New transmissions supply their gear count, new rear ends influence effective gearing, and new power adders influence early power delivery. Existing parts and stock preset physics are preserved; no automatic upgrades or price changes to existing saved parts. The specifications are illustrative game balance, not verified real-world product specs.

## Verification
Automated save migration, original-car metrics, existing race tuning/data logs, new-part fit checks, new and used purchases, installation, gear count/ratio, simulated passes, market navigation/search/filter/sort/detail/fit/pagination and builder shortcut tests passed. PRI, championship and sponsor regression tests passed. Live iPhone rendering and GitHub deployment have not been verified.

---

# DragRaceWeek — v0.45
**Advanced tuning & pass data logs**

## Install
Export a career backup in Save & Settings first. Install over v0.44. Replace exactly seven files: index.html, README.md, game/data.js, game/model.js, game/app.js, game/race.js and game/style.css. Keep all other files and assets. Wait for GitHub Pages to finish deploying; check the v0.45 banner. No new artwork.

## Advanced tuning
Open Build > Race tune > Advanced tuning, or the same panel at Test & Tune / in the event pits. The Conservative, Balanced and Aggressive presets still select the car's potential and reliability. The new calibration is saved per car, without changing the preset. Restore preset removes the calibration. Unmodified cars retain the prior physics.

- Launch RPM and boost are per-car overrides of the existing launch settings when a transbrake-equipped automatic and boosted build support them.
- Power ramp: 65–100% of the preset's available power at the launch, midtrack and top end, blended between the specified distances. Lower early demand may reduce wheelspin; limiting power downtrack can sacrifice ET and trap speed. No additional peak horsepower.
- Effective gearing: Short / Standard / Tall. Alters acceleration, speed and shift points.
- Suspension: Soft / Neutral / Firm. Changes launch grip and high-speed behavior; the benefit depends on track prep.
- Save in the garage or at Test & Tune. Event changes use 12 minutes of available session time before the daily slip is submitted. Standard class and tech restrictions still apply. Existing home/track launch preferences are respected unless overridden. These are normalized gameplay settings, not real vehicle tuning or mechanical advice.

## Data logs
New simulated passes, including invalid/partial passes, record actual modeled values at reached 60, 330, 660, 1000 and 1320 ft timing blocks. The log stores the car, preset, calibration, elapsed times, speed, RPM, gear, commanded power percentage, grip and wheelspin indices, pedal input, and track conditions. Existing launch and driver feedback is included when captured by the cockpit. Select Data logs or View data log, then choose two passes in that car's history to compare ET deltas, trap speed and settings. A warning identifies mismatched track conditions, power or driving difficulty. The latest 60 logs across the fleet are retained, separate from existing pass histories. Older slips aren't retroactively synthesized. Official records, points, race wear, DNF rules, seasonal testing and opponent pace are unchanged.

## Verification
Automated model and mocked UI tests passed for v0.44 save migration including an active winter outing, exact default preset parity in a controlled simulation, per-car adjustments, setup persistence, power ramp, launch overrides, test and competition logs, clock, submission and return to the street, comparison, reset, reload, PRI, sponsorship and championship regressions. Live mobile browser rendering could not be tested in this environment (Chromium executable unavailable). Live GitHub deployment is not performed.

---

# DragRaceWeek — v0.44
**Seasonal Test & Tune — choose your track**

## Install
Export a career backup in Save & Settings. Install over v0.43.1. Replace exactly these five files: index.html, README.md, game/data.js, game/model.js and game/app.js. Keep all other game files and assets (including the Cutlass artwork and paint.js from v0.43.1). No new assets. Verify v0.44 after GitHub Pages deploys.

## Choose a destination
Open Test & Tune from the Garage. Your configured home track remains available in the dropdown, alongside 13 named destinations (the duplicate home-track listing is hidden). Northern venues including US 131 are open April–October; Shadyside and Tulsa are open March–November; South Georgia, Florida, Texas and Tucson are open year-round under the simplified simulation schedule. Closures are checked on the first available session date, not just today's date. Choose a warmer venue in winter.

- Review each destination's seasonal status and typical temperature. Distances are approximate one-way towing miles from Elkhart, Indiana; adjust them as needed. For other home locations, enter the estimated towing distance before departure.
- Review round-trip transport cost (fuel and lodging), expected arrival, first test session and earliest return before leaving. Long trips include overnight rests. Transport is prepaid and return towing time still advances the calendar.
- At the track, the existing six-attempt daily cap, session hours (09:00–17:00) and one hour per attempt remain. Stay overnight with a quoted lodging charge or return home. The next competition deadline is checked for departure, each test attempt and stays. Offseason testing can consume days before Year 2.
- Existing home-track settings, past test slips, and career data are preserved. In-progress outings from older versions retain their original travel rules; the new rules take effect on the next trip. Practice does not award official points, records or reputation, or add part wear.

The seasonal opening windows, temperatures, travel times and costs are game estimates, not actual track schedules or live weather. No changes to the racing physics or opponent assets.

## Verification
Automated checks passed for December testing after PRI, migration, January closure at US 131, winter towing to Florida, travel funds, six attempts, returning home, overnight stays, seasonal boundary checks, registration deadline, custom towing distance, legacy active outings, save reload and Year 2 rollover. UI automation checked selection, mileage edits, purchase of the new Cutlass in the existing marketplace, travel quotes and departure, practice pass, overnight and return. PRI, championship and sponsor regression tests passed. Live iPhone and GitHub Pages deployment are not tested.

---

# DragRaceWeek — v0.43.1
**1970 Oldsmobile Cutlass 442 Pro Mod**

## Install
Export a career backup in Save & Settings first. Install over v0.43. Replace index.html, README.md, game/data.js, game/model.js, game/app.js and game/paint.js. Add assets/cars/cutlass70-pro.webp to your existing cars folder. Keep the other files and assets. Wait for GitHub Pages to deploy and check the v0.43.1 version banner. Do not start a new career.

## New car
Find the white 1970 Oldsmobile Cutlass 442 Pro Mod in Market > Car market by searching “1970 Cutlass”. This is an additional car; the 1970 street Cutlass and 1987 Cutlass Pro Mod are unchanged. Existing saves get a new $295,000 listing immediately, unless they already own the model or have a listing. It remains available through weekly market refreshes (normal price variation applies). The car is not automatically purchased.

- 2,700 lb big-tire Pro Mod, 3,500 rated hp, SMX with Stainless Diesel twin 98 mm turbos, Rossler TH400, existing top-end running gear.
- Solid white body, factory-style twin-scoop hood, no exposed blower, integrated rear wing. New dedicated artwork in the market, garage and builder; model-specific paint and decal guides, white twin-scoop Cutlass cockpit profile.
- Price, weight and drivetrain are simulation design estimates; actual times depend on existing physics, tune, prep and condition. No changes to race physics, AI pace, class rules or championship scoring.

## Verification
Tested migration from an actual v0.43 save after PRI, preservation of cars, funds, standings and sponsors, Year 2 rollover, marketplace purchase, operational build, cockpit color/body family, paint renderer and original-art reset. Automated PRI, season, sponsor and marketplace UI checks passed. Paint masks and the cockpit are approximations; live iPhone/GitHub Pages testing remains.

---

# DragRaceWeek — v0.43
**PRI Show & offseason**

## Install
Export a career backup from Save & Settings first. Install over v0.42. Replace exactly these five files: index.html, README.md, game/data.js, game/model.js and game/app.js. Keep all other game files and assets. No new artwork. Verify v0.43 after GitHub Pages deploys.

## Attend PRI
Finish or settle all twelve scheduled racing events and return home. Open PRI & Offseason from the Garage, More, Calendar or Championship. The Indianapolis show is December 10–12. Travel to PRI automatically advances the clock to show opening if necessary, then adds two simulated travel hours. There is no admission or travel charge in this version; regular clock-based crew expenses, jobs and market updates continue. Return home after the show; attendance is optional. Skipping does not erase titles or results.

- Review the season: overall position, counted points, starts, finishes, DNFs, wins and class standings. The existing best-eight scoring, competition difficulty and archived results remain unchanged.
- Attend the ten-award ceremony. Reveal the six class champions, quickest pass, quickest completed weekly average, endurance award (most completed events, then counted points), and the overall World Champion. Awards use the game's recorded results. No extra cash or repeated award payouts.
- Visit sponsor booths. Current reputation, category exclusivity, available slots and prior-year contract commitments determine eligibility. Reserve next year's contracts; cancel before leaving PRI. Contracts and signing payments activate on January 1, not at the show. Existing sponsor deals expire normally.
- Visit the product showcase. Six fictional in-game parts are introduced in pairs on January 1 of Years 2, 3 and 4. Preview them at the previous PRI, then buy through the regular marketplace when released. They have modest quality improvements rather than new engine power. Real brands are used as references; these are not actual product announcements or offers.
- Plan the next season: choose an owned (or future) project, target class, goal and planned events. Planning is free and does not register or pay for entries. A planned owned, operational car is preselected for planned events when eligible. Normal registration still applies. The plan remains saved after rollover.
- Return home, finish garage preparation and explicitly start the next year. Normal annual income, weekly expenses, workshop orders and sponsor activation are processed during the time advance. Prior results, championship titles, cars and saved progress carry forward.

## Verification
Automated model and UI tests passed for v0.42 migration, frozen results, eligibility, ceremony, time progression, contract review/reserve/cancel, sponsor restrictions, save/resume at PRI, scheduled parts releases, season planning, January 1 activation, optional skipping and next-season registration defaults. Previous championship and sponsor regression checks passed. The live iPhone layout and GitHub Pages deployment were not tested.

---

# DragRaceWeek — v0.42
**World championship standings & PRI awards**

## Install
Export your career from Save & Settings first. Install over v0.41.2. Replace index.html, README.md, game/data.js, game/model.js and game/app.js. Keep game/race.js, game/style.css, game/paint.js and all existing assets. No new artwork. Verify v0.42 after GitHub Pages deploys.

## Championships
Open Championship from the Garage, Calendar, Career Results, More, or the Points tab at the track. Choose Overall or any of the six classes, and switch between career years.
- The best eight of twelve event scores count. Major, endurance and regional events retain their existing weighted points. The overall title uses all event points (including class podium bonuses); a class title counts only events entered in that specific class. Points ties use counted-event wins, podiums, finishes, then alphabetical driver name. Changing cars or classes does not reset a driver's overall score.
- All AI racers run on the scheduled calendar, even if the player skips a race. When the scheduled end date passes, the event uses the same seeded v0.41.2 daily pace, weather, reliability and attrition simulation as a new attended race. Previously completed races are never regenerated. DNF racers retain earned daily points but receive no completion or class-podium bonus. A skipped event gives the player zero points; practice does not count.
- Click a driver to see their car, season-by-season results, counted/dropped points, starts, finishes, DNFs, wins, best ET, best event average and championship titles. Click individual events to see the complete finishing order and daily slips, including red DNF rows.
- The PRI / World Championship Awards panel shows the overall and six class champions after all twelve races settle; titles are formally recorded once the in-game date reaches December 10. Earlier seasons remain available. This is a standings/awards screen, not a separate ceremony minigame or cash payout.
- New attended and skipped events use a consistent named field plus fictional supporting drivers in Small Tire, Naturally Aspirated, Stick Shift and Street. Regional events have fewer entries than majors. Fictional support cars and simulated results are not claims about real racers.
- Background event slips and complete averages participate in the pass/weekly benchmark and track record books. New official event record bonuses compare with previous settled background results as well as official archives. Earlier player points and results stay intact.
- Existing v0.41.2 saves import automatically. Earlier skipped races are reconstructed using the saved pace seed and current difficulty/failure settings (exact historical settings cannot be recovered). Previously submitted days, active event fields, cash, contracts and cars are unchanged. Background results are frozen once saved. No new vehicle or cockpit artwork.

## Verification
Automated tests passed for calendar-triggered simulation, matching attended/skipped rival results, all six classes, player archive and point preservation, record points after a skipped race, DNF scoring, best-eight selection, stable results after setting changes, old save migration, PRI awards, year rollover, day-by-day results, year/class filters, driver profiles, and UI navigation. Browser-based mobile layout and live GitHub deployment have not been tested.

---

# DragRaceWeek — v0.41.2
**Breakable pass and weekly-average benchmarks**

## Install
Export your career from Save & Settings first. Install over v0.41.1. Replace index.html, README.md, game/data.js, game/model.js and game/app.js. Keep game/race.js, style.css, paint.js and all other files and assets. No new artwork. Verify v0.41.2 after GitHub Pages deploys.

## Changes
- Career Results tracks the supplied 5.940 quickest event-pass benchmark and the supplied 6.030 quickest weekly-average benchmark separately. Both are beatable from Year 1, by the player or an AI rival. The records show the best documented result in the career and its driver, car, event or track, and year.
- A weekly average requires a completed, finalized five- or six-day event. Shorter events still have their own sub-six event milestone; they do not qualify for the weekly benchmark. DNF or partial player averages don't qualify; valid individual passes still count immediately. The first qualifying sub-six weekly average is listed permanently in the career history.
- Elite AI drivers now have persistent setup form across an event. Strong/exceptional setups may submit several quick passes, but track prep, temperature, wear, fallback slips and mechanical failure still apply. A saved career-specific seed keeps results stable on reload. Rare record-breaking weeks are possible from Year 1 without forcing a record or enforcing a 6.000, 6.030 or 5.940 time floor. Later years continue to allow gradual rival improvements.
- Restores the original top-end player garage potential by removing the below-5.90 compression introduced in v0.41.1. Normal/slower vehicle estimates and cockpit controls are unchanged, and a quick potential is not a guaranteed timeslip. No new performance parts or player-specific technology progression.
- Existing completed events and submitted rival fields remain unchanged, including unrealistic older results. Unsubmitted days use the new pace. All benchmarks and milestones are reconstructed from archived results. New competition simulations are fictional, not real racer performance claims.

## Verification
In 120 seeded Year 1 careers with normal AI failure frequency, 72 careers had at least one AI pass quicker than 5.940, only 118 out of 35,445 successful elite submissions beat the benchmark (0.33%), 11 careers had a weekly average quicker than 6.030 and 4 had a sub-six weekly average. The quickest early sample was 5.907. A later Year 15 sample reached the mid-fives. The actual cockpit physics were tested at Sick Week with a fully serviced 3,500 hp Camaro Pro Mod, assisted steering, successful launches, and normal road/race wear between all five passes: 5.998, 6.026, 5.908, 5.944 and 5.970 (5.9692 average). Tests also covered weekly vs short events, exact match vs break, DNF and live-pass handling, migration, one-and-done timing, sponsor economy, UI and opponent artwork. Live iPhone testing remains.

---

# DragRaceWeek — v0.41.1
**Realistic rival pace & historic milestones**

## Install
Export your career from Save & Settings first. Install over v0.41. Replace index.html, README.md, game/data.js, game/model.js and game/app.js. Keep game/race.js, style.css, paint.js, and all other existing files and assets. No new assets. Verify v0.41.1 after GitHub Pages deploys.

## Changes
- The supplied 5.940-second fastest event pass is the starting simulation benchmark, not an enforced speed limit. Seven elite rivals (Bailey, Bryant Goldstone, Dunphy, Larson, Miller, LaSala and Schroeder) have separate normal pace, exceptional-pass potential and consistency ratings. Normal daily submissions are generally low-to-mid sixes. High fives are rare when prep, condition, tune and luck align.
- Conservative and fallback slips, daily car condition and existing attrition make endurance matter. Racer week details show the new simulated strategy and condition, where recorded. New pace applies to Test & Tune opponents as well.
- Rival progress begins in Year 4 and is gradual, with bounded improvements to typical pace and exceptional potential. Mid-five-second passes are not part of early-career typical performance. There is no artificial 6.000 average floor. The first completed sub-six average is a historic milestone, not a guaranteed result on a specific date.
- Career Results now shows the starting 5.940 benchmark, the quickest logged player or rival pass, and the first finalized sub-six event average (all achievers at that event). Individual passes still count immediately, even after a DNF; a partial event average does not qualify. Earlier results and already-submitted fields are preserved even if they used old pace assumptions.
- Only exceptionally fast player garage ET estimates below 5.90 are slightly compressed; ordinary build estimates, launch/steering controls and existing slips are unchanged. Rival progression is simulated; new player performance parts and technology progression are not included.

All rival pace and progression ratings are gameplay estimates, not real drivers’ confirmed records. The 5.940 benchmark was supplied by the user.

## Verification
Automated tests sampled 24 simulated seasons: during Years 1–3 each of the seven elite rivals recorded occasional high-five-second submissions, with no completed sub-six event averages. Later seasons produced sub-six averages without a hard floor. Tested immediate records, finalized milestones, DNF exclusion from personal average milestones, old v0.41 save and submitted field preservation, day clocks, fatigue, sponsor payments, simulated UI and cockpit artwork regressions. Live iPhone testing remains.

---

# DragRaceWeek — v0.41
**Live records, realistic rival pace & one-and-done**

## Install
Export your career from Save & Settings first. Install over v0.40. Replace index.html, README.md, game/data.js, game/model.js and game/app.js. Keep all other files, including game/race.js and existing assets. No new assets are required. Verify v0.41 after GitHub Pages deploys.

## Changes
- All 32 named racers now have individually estimated simulation pace targets, informed by the supplied 2025 and 2026 event standings where available. Other racers' targets are estimated. Daily variation, track prep, difficulty, mechanical trouble and retirements remain. Fast competitors no longer receive arbitrary roster-order pace penalties. Slower real-world combinations retain slower targets. Already-submitted fields and completed event results remain unchanged.
- Valid official 1/4-mile timeslips immediately update personal best ET and MPH, pass counts, per-car / track / track-and-class records and milestones in Career Results. This includes unsubmitted valid passes and passes from events later retired. Red lights, incomplete passes, practice slips and shop estimates do not count as official records. Simulated overall and class track records also include the frozen rival daily submissions. Event averages, payouts, reputation and championship points still finalize at event completion.
- The race-day session clock now determines street departure time. A daily slip may be submitted after the first good pass; a 30-minute pack-up is included. The at-track departure preview and street-leg page show departure, estimated or actual arrival, rest opportunity, up to eight hours of restorative rest, and next-morning fatigue. Checkpoints, fuel and repairs affect the actual arrival time.
- Staying later, arriving in the evening and insufficient sleep raise fatigue. Next day's preparation takes modestly longer and steering control is slightly reduced. Arriving too late for morning setup can cut into the next session. No automatic DNF or arbitrary ET penalty from fatigue. Previous legs without timing receipts are left unchanged. Event-local timing is separate from the home calendar; final return dates and event payout logic are unchanged.
- Career results can be viewed directly from the track's timeslips. Existing saves, sponsors and vehicles are retained.

## Verification
Passed automated model and simulated UI tests covering valid/invalid records, unsubmitted slips, DNF and archive deduplication, actual early/late street legs, late arrivals, persisted fatigue, career milestones, track records, and existing sponsorship economy. Sampled 12 simulated seasons to check named rival pace. Actual iPhone playtesting remains. Pace targets and fatigue effects are gameplay estimates, not exact real-life measurements.

---

# DragRaceWeek — v0.40
**Sponsors & Reputation**

## Install
Export your career from Save & Settings first. Install over v0.39.5.1. Replace index.html, README.md, game/data.js, game/model.js and game/app.js, keeping all other existing files and assets. No new artwork or folders are required. Verify v0.40 after GitHub Pages deploys.

## How to use
- In the garage, open Sponsors (also available under More) to see your reputation, unlocked offers, active contracts, commitments, earnings and parts savings.
- Rookies start at 0 reputation; the established Goldstone Racing career starts at 35. Existing official event results contribute to reputation on migration, without retroactive sponsor payments. Reputation progresses through five ranks and unlocks additional offers and contract slots.
- Review and sign eligible season-long contracts at home. There are 11 initial offers. Some provide signing money, appearance or finishing bonuses, class-win bonuses and/or parts discounts. Product sponsors can require their equipment on the event car. One sponsor per category keeps contracts exclusive.
- New parts and newly purchased trailer spares receive the best eligible discount; discounts do not stack, and used or trackside parts are excluded.
- Official event completion settles the earned rewards once. Qualifying DNFs can count as appearances but cannot earn finish or class-win bonuses. Practice runs do not earn reputation or sponsor rewards.
- Contracts expire at the end of the year and are renewed manually. Failure to meet the minimum event commitment prevents renewal with that sponsor for the following season.
- Your event summary and finance ledger show sponsor payouts. Your driver profile reflects career reputation. Saved cars, event standings, prior cash and race gameplay are retained.

All sponsorship terms and amounts are fictional game mechanics, not actual offers or endorsements. Negotiation, free parts deliveries and visible sponsor decals are not included in this first sponsorship release.

## Verification
Passed sponsorship economy and save migration tests, simulated UI interaction tests, and existing practice opponent and cockpit view regressions. An older v0.32 test hits the same race-session time limit on both the previous release and this one. Live iPhone playtesting remains.

---

# DragRaceWeek — v0.39.5.1
**Stable opponent viewpoint and lane positioning**

## Install
Export your career from Save & Settings first. Install over v0.39.5. Replace index.html, README.md, game/data.js, game/model.js and game/race.js. Keep game/app.js, all existing assets, and all other files. No new artwork or folders are needed. Verify v0.39.5.1 after GitHub Pages deploys.

## Changes
- In-cockpit opponent art now uses the camera-to-car bearing, not abrupt relative-distance thresholds. The recognizable rear-quarter angle persists throughout close racing; side views occur near or behind the driver, and straight rear views only well downtrack.
- All sprite views share a projected rear axle anchor and smoothly evolving scale. Perspective transitions blend registered artwork rather than snapping the car to a different position or size. The blended body remains opaque.
- Applies to the existing Bryant Goldstone Corvette, Tom Bailey Camaro and Ned Dunphy Viper. Generic opponent rendering is unchanged.
- Practice opponent selection, race physics, ET, steering, career progress and event standings are unchanged.

## Verification
Rendered a sequence of close races and long leads; verified continuous scale, angle weights and axle registration, all three car identities, both renderers, unchanged simulation and existing save migration. Images remain discrete illustrated viewpoints blended in the 2D cockpit, not a true 3D model. Live iPhone playtesting remains.

---

# DragRaceWeek — v0.39.5
**Choose your opponent at Test & Tune**

## Install
Export your career in Save & Settings first. Install over v0.39.4.1. Replace index.html, README.md, game/data.js, game/model.js and game/app.js. Keep all other files, including assets/racing and game/race.js. There are no new assets in this update. Verify v0.39.5 after GitHub Pages deploys.

## How to use
- Open Test Track, choose your car and depart for the track.
- At the track, use Choose opponent. Select Bryant Goldstone (1953 Corvette), Tom Bailey (Sick Seconds 2.0), Ned Dunphy (Viper), another roster driver, or Solo pass.
- Start practice pass. Change opponents between attempts. Your choice is remembered across reloads.
- The practice timeslip includes the selected opponent's car, simulated ET, reaction time, and a finish comparison when valid.
- The full 32-driver roster is selectable. Bryant, Bailey and Ned use their existing dedicated race artwork; other cars use the model-based graphics already in the game.
- Travel, one hour per attempt, six attempts per day, staying overnight, and returning home work as before. Official event matchmaking, standings and career scoring are unchanged.

## Verification
Passed model, simulated UI interaction, existing sprite-frame and opponent regressions, and save migration tests. The browser executable was unavailable for a live mobile-sized test, so actual Safari cockpit playtesting is still needed. Opponent ETs are simulated rather than verified real-world passes.

---

# DragRaceWeek — v0.39.4.1
**Bryant Goldstone — corrected Corvette racing artwork**

## Install
Export your career from Save & Settings first. Install over v0.39.4 (or v0.39.3 if the first Corvette patch was skipped). Replace index.html, README.md, game/data.js, game/model.js and game/race.js. Overwrite assets/racing/bryant-goldstone-corvette.webp (add it if skipped). Keep Bailey's and Ned's existing artwork and all other files. Verify v0.39.4.1 after GitHub Pages deploys.

## Changes
- Replaces all four Corvette racing views with the approved photo-based artwork: lower roof, sharper rear, proper integrated wing, wider parachute placement, dark side exhaust and long wheelie bars.
- Adjusts the Corvette-specific image anchors so the tires, not the wheelie bar wheels, define the car's ground contact and its body scale.
- No changes to garage artwork, opponent selection, race physics, performance, controls or career progress. Bailey and Ned retain their existing sprites.
- Artwork is an artistic rendering, not a measured 3D model; angle changes and tire placement are approximate. Real-device playtesting remains.

## Verification
Checked all four frame crops, cockpit renders and Corvette-specific event-roster binding. Bailey, Ned, general opponent and save-migration regressions passed. Simulation results unchanged.

---

# DragRaceWeek — v0.39.4
**Bryant Goldstone — 1953 Corvette racing artwork**

## Install
Export your career from Save & Settings first. Install over v0.39.3. Replace index.html, README.md, game/data.js, game/model.js and game/race.js. Add assets/racing/bryant-goldstone-corvette.webp. Keep Ned's and Bailey's assets and all other existing files. Verify v0.39.4 after GitHub Pages deploys.

## Changes
- Bryant's 1953 Corvette receives dedicated four-angle transparent race-view artwork based on the existing garage illustration, including red-and-black flames, slicks, side exhaust, a low integrated drag wing and dual parachute packs.
- The artwork is bound to the exact Corvette event car, not Bryant's Javelin or Chevelle. Ned and Bailey retain their dedicated artwork.
- Race times, opponent selection, physics, controls and saved progress are unchanged.
- Rear details are an artistic interpretation rather than a verified rear photograph. The four discrete sprite angles approximate rotation.

## Verification
Checked all four angle selections, exact live event-roster binding, fallback rendering, Corvette cockpit previews, Bailey and Ned regression tests, save migration and unchanged race simulation. Mobile playtesting remains.

---

# DragRaceWeek — v0.39.3
**Tom Bailey — Sick Seconds 2.0 racing artwork**

## Install
Export your career from Save & Settings first. Install over v0.39.2. Replace index.html, README.md, game/data.js, game/model.js and game/race.js. Add assets/racing/tom-bailey-sick-seconds-20.webp. Keep Ned's Viper asset and every other existing file. If you are on an earlier version, install v0.39.2 first. Verify v0.39.3 after GitHub Pages deploys.

## Changes
- Dedicated white-and-orange Sick Seconds 2.0 artwork for Tom Bailey's 1969 Camaro Pro Mod, with four transparent side and rear viewing angles.
- The race uses the specific event-listed 2.0 car identity; the separate 1.0 car does not borrow the sprite. Ned's Viper remains available.
- Same perspective, distance and race logic; no change to who you race, elapsed times, driving controls, or player performance.
- The rear design is interpreted from existing garage artwork, not verified from a rear photograph. Four discrete angles approximate rotation; real-device testing remains.

## Verification
Validated event-roster binding, native canvas renders at multiple opponent distances, both artwork regression tests, fallback rendering, prior opponent physics, and save migration with preserved cars and funds.

---

# DragRaceWeek — v0.39.2
**Ned Dunphy racing-art prototype**

## Install
Export your career from Save & Settings first. This cumulative patch installs over v0.38.1, v0.39 or v0.39.1. Replace index.html, README.md, game/data.js, game/model.js, game/paint.js and game/race.js. Add the single new art asset at assets/racing/ned-dunphy-viper.webp. Keep every other file and asset. Verify v0.39.2 after GitHub Pages deploys.

## Changes
- Ned Dunphy's 2013 Dodge Viper uses dedicated transparent side, rear three-quarter (two angles) and rear artwork based on its approved garage illustration: cobalt blue, twin white stripes, drag wheels, side exhaust and a low integrated rear lip.
- Select the atlas by the specific roster car ID and event-listed car, not the name of the driver alone. The asset is loaded only for that opponent. No change to opponent choice, AI times, reaction, ET, player physics, or practice.
- The car's anchored footprint, viewing angle and size follow its track-relative location; it naturally disappears outside the windshield edge. If a sprite is missing, the existing model remains a fallback.
- This is a single-car prototype for evaluation. The other opponents still use the v0.39 approximate mesh. The rear of the Viper is an interpretation based on the approved front/side art rather than an exact verified rear photograph. Four discrete sprite angles approximate rotation; fine transitions may need tuning on mobile.
- Includes v0.39.1 hood stripe corrections.

## Verification
Validated transparent WEBP atlas, exact event-car binding, all four angles and cockpit/fallback drawing, native canvas visual render sequence, prior opponent regression, and save migration with preserved funds and vehicles. Mobile playtesting remains.

---

# DragRaceWeek — v0.39.1
**Hood stripe alignment**

## Install
Export your career from Save & Settings first. This six-file cumulative patch installs over v0.38.1 or v0.39. Replace index.html, README.md, game/data.js, game/model.js, game/paint.js and game/race.js. Retain all other files and assets. No new artwork files. Verify v0.39.1 after GitHub Pages deploys.

## Changes
- Calibrated stripe centers from the front badge/grille and windshield base on all 40 paintable body images; eight Pro Mod roller variants share the matching body geometry. Twin stripes, center stripes and twin pinstripes use the same centered mapping.
- Hood stripes follow individually fitted transverse slopes and taper toward the cowl. They extend along the longitudinal axis into the existing hood-only mask for clean endpoints, rather than starting too far down the nose.
- Six tall scoop models have separate surface rows for the nose, intake face and top. The intake opening is excluded from the stripe overlay.
- Existing purchased designs automatically use the corrected fit, without another purchase. The v0.39 opponent graphics are included; no physics, prices or save data changes other than version migration.
- Photo-based masks remain approximate, particularly on complex curved panels, and some original paint trim/reflections remain visible. Further body paint and graphics refinement is separate.

## Verification
Rendered all 40 distinct bodies in all three stripe styles (120 renders). Every style produced a visible decal contained in the hood mask. Visually checked twin stripes for each model and the Javelin Pro Mod against the reported example. Tested migration from v0.38.1 and v0.39 and the v0.39 opponent/physics regression. Real-device verification remains.

---

# DragRaceWeek — v0.39
**Model-specific opponent cars**

## Install
Export your career from **Save & Settings** first. This is a five-file patch to v0.38.1: replace **index.html**, **README.md**, **game/data.js**, **game/model.js**, and **game/race.js**. Keep every other file and asset. Verify v0.39 after GitHub Pages deploys. No new image files are needed.

## Changes
- All 32 named active racers have rendering profiles based on their existing roster models and reference artwork, with model-specific body proportions, cab and rooflines, paint, side graphics, wheels, bumper styles and drag wings.
- Rendered in the cockpit as lightweight perspective meshes instead of a single generic rear-facing car. The camera projects the visible side and rear surfaces into the other lane as the cars move. Tires and other body details stay attached to the car.
- Low deck wings on Pro Mods are extensions of the body; the raised wing treatment is reserved for reference cars that use separate raised wings. Local fictional racers use the family of their listed car.
- The other car is stationary at staging and follows its own simulated reaction time and ET. Track-relative position uses simulation time while the player is racing, including after a red light; dropped frames cannot independently move the AI car. Opponent cars slow after the finish.
- Existing opponent selection, official AI times, AI failures, player's physics, staging controls, track scenery, timeslips and career calendar are unchanged. Home practice is still solo.
- These are stylized 3D interpretations, not exact photogrammetric vehicle models. Paint, rear trim, aero and hardware are approximations where the roster images don't show them. In particular, models without complete reference images will need later art refinements.

## Verification
Rendered every roster model and local car-family fallbacks, verified genuine event profiles and unchanged AI field/official ET data, tested staging, reaction times, distance, finish behavior, dropped-frame immunity and active-outing migration. Full native-canvas cockpit, practice, staging visuals, timeslip physics and Test & Tune UI regressions passed. Real-device visual and performance playtesting remains.

---

# DragRaceWeek — v0.38.1
**Starting-line visual fix**

## Install
Export your career from **Save & Settings** first. This is a five-file patch to v0.38: replace **index.html**, **README.md**, **game/data.js**, **game/model.js**, and **game/race.js**. Keep every other file and asset. Verify v0.38.1 after GitHub Pages deploys.

## Changes
- The Christmas tree is now a fixed track-side object on the center divider, visible with its lamps off during the burnout. Pre-stage, stage, amber, green and red lights illuminate on the same physical object.
- The tree's position and size follow the same world-space camera projection as the timing blocks, so it moves out to the side as you pass it rather than following the car.
- Burnout, approach, bump and staging all use the starting-line photo continuously. The moving pavement renderer only begins when the car has actually launched. The road texture uses a single clipped sample instead of overlapping fractional scanlines.
- Tree positions are generalized visual approximations. No changes to the staging light intervals, race physics, controls, track schedules, finances, timeslips or existing assets.

## Verification
Native-canvas previews and regression tests cover burnout visibility, pre-stage continuity, bump roadway, tree perspective and passed-object removal. Full cockpit tests cover tree timing, transbrake, conventional launch, red lights, steering, chutes, shutdown and practice. Test & Tune calendar, daily limits, UI and migration tests passed. The original iPhone Safari rendering issue still needs real-device confirmation.

---

# DragRaceWeek — v0.38
**Home Test & Tune outings**

## Install
Export your career from **Save & Settings** first. This is a six-file patch to v0.37.1: replace **index.html**, **README.md**, **game/data.js**, **game/model.js**, **game/app.js**, and **game/race.js**. Keep every other file and existing asset. Verify v0.38 after GitHub Pages deploys.

## Changes
- Home Test & Tune is now a separate outing. Elkhart careers default to US 131 Motorsports Park, with an editable simulated distance of 75 miles (three hours of towing each way). Other homes start with a configurable local drag strip.
- Travel, waiting for the track to open, attempts, overnight stays and the return tow all advance the actual career calendar. Work orders, weekly crew pay, market refreshes and yearly income still process.
- Sessions run 09:00–17:00, with a maximum of six attempts per calendar day and one hour per attempt. Aborts and interrupted attempts still consume a slot; reloading or leaving and returning cannot reset that day's count.
- Bring one car; use the same cockpit and adjust race tune and surface. Stay for another day or return home to unlock the garage. Prior practice history and outing records are retained.
- The next competition's date and estimated departure window are visible. Registered events reserve towing time (when available) and six hours for setup; testing cannot run beyond that window. Unregistered event dates can pass.
- Practice still has no entry fee, mechanical wear, official DNF, or championship points; only calendar time is charged. All distances and session rules are simulation defaults, not actual track policies.

## Verification
Model and UI tests cover towing, elapsed time, pass limits, cancellation, reload recovery, staying overnight, same-day re-entry, return to garage, registration cutoff and save migration. The existing native-canvas timing block and cockpit tests also passed. Real iPhone playtesting remains.

---

# DragRaceWeek — v0.37.1
**Orange timing blocks and centerline**

## Install
Export your career from **Save & Settings** first. This is a five-file patch to v0.37: replace **index.html**, **README.md**, **game/data.js**, **game/model.js**, and **game/race.js**. Keep all other files and assets. Verify v0.37.1 after GitHub Pages deploys.

## Changes
- Low red-orange timing sensor blocks appear in the center lane divider, with a bright top, shaded sides, dark sensor window and ground shadow.
- The projected roadway has two white center stripes. Blocks sit between them and stay anchored to simulated distances at the start, 60, 330, eighth-mile speed trap, 660, 1000, quarter-mile speed trap and finish.
- The blocks become larger as the car approaches and pass out of the view naturally. The actual speed, heading and lateral position control the projection; there is no looping or artificially sped-up visual animation.
- Both home practice and event racing use the same marker rendering. The generalized positions and block sizes are visual approximations, not an exact reproduction of every track. Existing scenery, physics, controller behavior, timing calculations and saves are unchanged.

## Verification
Native canvas previews checked at ten distances. Fixed marker geometry, perspective growth, steering parallax, passed-marker removal, unchanged physics, and save migration tested. Full cockpit and race-day UI regression tests also run. Mobile playtesting remains to confirm perceived speed and visibility.

---

# DragRaceWeek — v0.37
**Car-specific cockpit appearance**

## Install
Export your career from **Save & Settings** first. This is a five-file patch to v0.36.2: replace **index.html**, **README.md**, **game/data.js**, **game/model.js**, and **game/race.js**. Keep all other game files and assets, including assets/racing/. No new artwork is needed. Verify v0.37 after GitHub Pages deploys.

## Changes
- The car you actually enter in an event or select for home practice now supplies its own visible hood, body paint, and fitted hood graphic layers.
- Rounded Corvette fenders, Javelin/Pro Mod cowls, Cutlass twin contours, squared G-body and truck noses, modern/low-profile hoods and other model-family silhouettes replace the single orange hood.
- Goldstone reference liveries follow the existing garage illustrations; marketplace cars start with their catalog paint and recognizable original hood treatments.
- Saved custom paint, flames and independent twin/center/pinstripe hood decals appear in the live race. Side/door-only graphics stay outside the driver's view.
- Hood geometry and graphics are lightweight approximations; the photographic roll cage, dashboard, windshield and wheel remain shared. No change to physics, staging, steering, timeslips, reliability, or event rules.

## Verification
Rendered ten real-canvas previews, checked catalog profile coverage, custom paint and hood decal propagation, original reference liveries, selected vs. registered car, save migration, unchanged physics, depth parallax and the full practice/event cockpit. Existing home-test and race-day UI tests passed. iPhone visual quality and performance still need player testing.

---

# DragRaceWeek — v0.36.2
**Cockpit steering perspective**

## Install
Export your career from **Save & Settings** first. This is a five-file patch to v0.36.1: replace **index.html**, **README.md**, **game/data.js**, **game/model.js**, and **game/race.js**. Keep all other game files and assets, including assets/racing/. Verify v0.36.2 after GitHub Pages deploys.

## Changes
- The camera now has a distinct lane position, heading and slight chassis roll. Close lane edges and barriers move more than distant terrain, rather than translating the entire road uniformly across the screen.
- Steering turns the projected scene, and releasing steering recenters the heading while retaining the car's actual lateral position. The orange stripe on the visible top of the wheel responds to steering input.
- Track marks, walls and the opponent remain anchored in the track's perspective. The heading settles through shutdown. Prior low-flicker asphalt rendering is retained.
- This is a rendering improvement, not a change to the acceleration model, steering sensitivity, tree, ETs, practice, reliability or career mechanics. Existing art is reused; only the upper steering-wheel rim is visually animated, not a full 3D cockpit or vehicle.

## Verification
Validated depth parallax, correct sign of steering headings, return-to-center, static lane offset, extreme render angles, unchanged physics results and preserved practice history. Real canvas renders and the existing full practice/event cockpit, clock and UI tests passed. Actual mobile touch/tilt feel and performance remain for iPhone playtesting.

---

# DragRaceWeek — v0.36.1
**Smoother track motion**

## Install
Export your career from **Save & Settings** first. This is a five-file patch to v0.36: replace **index.html**, **README.md**, **game/data.js**, **game/model.js**, and **game/race.js** (five files total). Keep all other game files and existing assets, including assets/racing/. Verify v0.36.1 after GitHub Pages deploys.

## Visual changes
- The high-frequency scrolling asphalt texture is replaced by calmer, low-contrast grain, broad tire grooves and sparse pavement details.
- Pavement patches, seams, lane edges, walls, poles and timing markers preserve world-space perspective and distance. Fine grain stays stable instead of flickering or stretching at high speed.
- Camera shake and wall-joint contrast are reduced.
- No changes to actual velocity, launch, steering physics, ET, tree timing, practice mode, wear or event progression. All existing practice and event slips remain intact.

## Verification
Compared real canvas frames at 220 mph. A central-road frame difference measurement fell from 11.83 to 0.82 mean intensity levels (about 93% lower), while landmarks continued moving. Identical simulated vehicle physics produced identical slips in the previous and updated versions. Save migration preserves practice history. Physical iPhone frame rate and motion perception still require playtesting.

---

# DragRaceWeek — v0.36
**Home Test Track**

## Install
Export your career from **Save & Settings** first. Replace **index.html**, **README.md**, and **game/app.js**, **game/data.js**, **game/model.js**, **game/race.js**, **game/style.css**. Keep game/paint.js and all existing assets (including assets/racing/). Seven code/documentation files; no new images. Verify v0.36 after GitHub Pages deploys.

## Practice
- From My Garage, use **Go to test track**, or find **Test Track** in More or the Car Builder. Finish/retire and return home first if you are at an event.
- Choose any operational car in your own garage; cars undergoing workshop jobs or with critical build issues cannot practice until ready.
- Choose typical (84%), low-grip (68%), or excellent (96%) prep. Each has a representative temperature. The solo lane uses the same car-specific quarter-mile physics, cockpit, burnout, staged tree, launch, steering, gear shifting and shutdown as event passes.
- Change the tune, steering, launch RPM/boost and driving difficulty before practice. These are the same saved preferences and tune used for your real events, not a separate car build.
- Practice is intentionally free and risk-free: no in-game time, wear, mechanical failures, accident damage, fees or competition points. A bad launch, lane violation or simulated wreck still invalidates the practice slip. Re-enter immediately to try again.
- Review reaction time, splits, ET, mph, burnout heat, launch charge, wheelspin, lane deviation and shutdown. Feedback gives game-specific tips based on the slip. Separate practice history retains the last 100 passes across your cars; the best recent valid ET is shown by car. None of these slips can be submitted to events or count toward official records.
- The paid shop diagnostic remains separate and still produces an estimated ET, not a driven pass.

## Verification
Automated model and UI tests verified free practice, invalid slips, vehicle-specific timeslips, prep and tune selection, blocked damaged cars and active event restriction, saved history, v0.35.1 migration and unchanged event physics profiles. Existing session/road/retirement regression tests passed. The track reuses the existing cockpit assets and the current 2D perspective renderer. Physical iPhone Safari interaction and training feel still require playtesting.

---

# DragRaceWeek — v0.35.1
**Tree timing & track motion**

## Install
Export your career from **Save & Settings** first. Replace root **index.html**, **README.md** and **game/app.js**, **game/data.js**, **game/model.js**, **game/race.js**, **game/style.css**. Keep **game/paint.js** and all existing assets, including **assets/racing/**. This is a seven-file update to v0.35; no new images. Verify v0.35.1 in the header after GitHub Pages deploys.

## Staging
- Complete the burnout and tap PRE-STAGE. Hold BUMP to illuminate both staging beams.
- With a transbrake, the yellow button becomes TRANSBRAKE. Get both gas and transbrake held, then the tree waits approximately 1.1 seconds before the three sequential amber lights (0.65 seconds each).
- Release yellow on green. Releasing before the first amber lets you re-arm while staged; releasing during the amber countdown red-lights. A canceled touch returns safely to pre-stage.
- Conventional cars get the same visible countdown after staging; press gas on green.
- Countdown steps use simulated time so a slow device does not skip directly to green.

## Motion
The track surface, rubber grooves, wall joints, poles, timing markers, finish line and shutdown area move in perspective with actual simulated distance, lane position and speed. The start tree recedes as the car launches. The cockpit, paint, controls, burnout, chute deployment, timeslip physics and race-day session remain intact. This is an improved 2D perspective renderer, not a full 3D engine; the representative mountain strip and existing cockpit art are reused.

## Verification
Automated tests cover transbrake staging, three visible amber intervals, a simulated frame stall, cancellation, conventional launch, red light, steering, burnout, a completed pass and shutdown, session time and save migration. Actual canvas frames were rendered and checked. Physical iPhone Safari frame rate, touch controls and motion feel still require device playtesting.

---

# DragRaceWeek — v0.35
**Live portrait cockpit**

## Install
Export your career from **Save & Settings** first. Extract this patch into the existing repository. Replace the five changed files in **game/** (app.js, data.js, model.js, race.js, style.css), and root **index.html** and **README.md**. Add the two new WebP files in **assets/racing/**, keeping their folder names. Do not replace/delete your other assets or game/paint.js. This is a nine-file patch, not a standalone copy of the game. Wait for GitHub Pages to deploy; verify v0.35 in the header.

## Controls
- **Gas (green):** Hold to burn out or accelerate; release to lift. Sliding a held finger downward reduces the pedal.
- **Yellow button:** Tap PRE-STAGE after releasing gas, then hold BUMP. Once the beams are staged, the tree automatically begins. For a transbrake-equipped car, keep holding the yellow button and gas; the yellow button changes to TRANSBRAKE. Release it on green. No intervening dialog, setup panel or launch button.
- **Conventional:** After bumping into stage, release yellow and press gas on green. With manual transmissions, yellow becomes SHIFT during the run.
- **Steer:** Slide up on the left vertical control to turn right and down to turn left. Release to center. Tilt and steering assist remain optional; the touch slider overrides either while pressed. Recenter tilt through the gear button before staging.
- **Brake (red):** Hold to slow down. **Chutes (small red button):** Enabled after the finish stripe. Deploy, then brake to finish the shutdown and save the slip.
- **Pit setup:** Choose steering, launch method, RPM and boost before entering the cockpit. Incompatible cars use conventional launch. Launch preferences are saved with your career; defaults follow the selected tune.
- Desktop testing controls: Space gas, S partial gas, B yellow control, arrows steering, D brake, C chutes, Shift manual gear change.

## Graphics and scope
The cockpit uses two new generated photo-style WebP layers (under 500 KB combined) and live gauges, tree lamps, moving track marks, perspective motion, wheelie pitch, lane offset, and approximate opponent motion. Only those two new images are included. One representative mountain strip and orange cockpit are shared for now; neither the backdrop nor the opponent silhouette is a vehicle-specific 3D model. Venue-specific artwork and improved movement are future work. Racing physics, mechanical wear, timed runs, session clock, daily submission and road/event progression retain v0.34 behavior. The gas, chute and brake controls preserve the existing burnout and shutdown mechanics. A canceled transbrake touch during staging returns safely to pre-stage instead of launching.

## Verification
Automated tests passed for old-save migration, transbrake and conventional launch, immediate tree, cancellation/re-bump, red light, steering slider direction and return, burnout heat, shutdown and saved timeslip, session charging, previous physics, session UI, race-day cutoff and road progression. Real canvas frames were rendered with the supplied WebP assets. A local browser executable was unavailable, so the complete CSS layout, mobile Safari multi-touch, tilt feel and graphical performance require device playtesting. The values and control behaviors are game mechanics, not real-world driving or equipment recommendations.

---

# DragRaceWeek — v0.34
**Race-Day Timing, Performance & Cockpit**

## Install
Export your career from **Save & Settings** before updating. Replace the five included files under **game/** (app.js, data.js, model.js, race.js, style.css) and root **index.html**, **README.md**. Keep **game/paint.js** and all existing assets. Seven files; no new images. Verify **v0.34** after GitHub Pages deploys.

## Race-day strategy
- Each race day has a track session with a visible local in-game clock, remaining time, upcoming attempt duration, staging lane wait, and any scheduled cleanup delay. Smaller events have shorter sessions; premier events have longer queues. The clock advances through actions, not real time or while the app is closed.
- Entering the cockpit commits the displayed preparation, queue, pass and cooldown time. It costs time even if the pass is canceled. No artificial maximum number of attempts; timing varies by event and day. The upcoming attempt must fit within the session, including cooldown.
- Rain delays shorten usable track time. Traffic and cleanup delays are seeded and do not reroll on refresh. Tune changes take 12 minutes if the day's slip is not yet submitted. Trackside service uses its service duration; long jobs can consume the remaining session. Roadside service still uses the road trip's own clock.
- Submit any valid slip (or select Submit best). Once there is insufficient time for another attempt, no more cockpit entries are allowed. If you have no valid slip, confirm End day · DNF. A valid slip can still be submitted after the cutoff. The next track has a new session and prior days' clocks and slips are retained.
- Initial track timing begins after tech and is not yet linked to your exact travel/checkpoint arrival time. A migrated current day's earlier passes are not charged retroactively. Event-local clock does not modify the home-career calendar or AI racer simulation.

## Performance balance
The previous model stacked excessive grip and launch penalties onto garage potential. Updated grip, torque delivery and launch settings let built cars deliver times closer to their estimated potential. Track prep, temperature, tire heat, tire condition, tune, overdriving, manual shifting, lane control, wear and mechanical failure still matter. A five-second pass still requires the right build/setup.
- Sample identical built-in Corvette with tuner, healthy components and ordinary 84% Gainesville prep: Balanced tune 6.213 vs prior 6.439, aggressive tune 6.094 vs prior 6.531. Aggressive on ideal prep and controlled throttle: 5.882. The test profile has 5.77s aggressive potential, not a promise of five-second slips.
- New slips show the car's build potential and actual ET difference. Historical slips and garage ET estimates are not altered.

## Cockpit graphics
The original portrait cockpit now has improved perspective scenery, softer clouds and varied trees, textured rubber and lane markings, grandstand spectators and trailers, revised opponent car rendering, shaded hood and windshield structure, checkered finish line, timing displays, live distance comparison and intermediate split feedback. Launch, tilt, manual shifts, burnout, chutes and brake remain in place. The rendering is lightweight stylized canvas art rather than a photorealistic 3D simulation. No new assets or dependency.

## Verification
Verified simulated pace on identical player builds, ideal versus poor conditions, full throttle, deliberate lane crossing, pre-launch and transbrake release, canceled touch, complete pass and shutdown, race-day clock reservation and cutoff, repairs, tune time, submission, road transition, DNF archive and old save migration. UI tests and real canvas frames passed in a local test harness. The physical iPhone Safari layout, tilt feel and performance still require playtesting. The in-game physics and timings are fictional mechanics, not real-world equipment setup or event schedule recommendations.

---

# DragRaceWeek — v0.33.1
**Launch & Steering Control**

## Install
Export your career from **Save & Settings** before updating. Replace the five included files under **game/** (app.js, data.js, model.js, race.js, style.css), and the root **index.html** and **README.md**. Keep **game/paint.js** and all existing assets. This is a seven-file update, no images. Verify **v0.33.1** in the header after GitHub Pages deploys.

## Easier driving
- **Balanced** is the new default: less wandering, calmer steering corrections, more forgiving power delivery at full throttle, and easier staging.
- **Casual** adds stronger stability and gentler launch power; **Simulation** retains more demanding handling. Choose in **Save & Settings → Driving difficulty**. This does not change AI difficulty or the underlying garage ET estimates.
- Tilt retains recentering and three sensitivity levels. Holding the phone steady near its calibrated position now has a larger neutral zone and steering is smoothed. Touch arrows and steering Assist remain available.
- Touch anywhere on GAS for full throttle. Slide down from the initial touch position to reduce power; slide back up for full throttle. Release to lift. Spin, wheelies, lane violations, wrecks, mechanical wear, and the need to pull chutes and brake remain.
- Five-second passes still depend on build potential, conditions and execution. In a synthetic high-power test with 5.67 potential, managed throttle ran 5.938 and full throttle in Balanced ran 6.186. These are simulated test results, not real vehicle measurements.

## Transbrake
The simulated ATI and Rossler race transmission packages support the optional transbrake; manual and other transmissions keep the conventional launch.
1. Complete the burnout, choose **Transbrake** (or **Conventional**) and the launch RPM preset (3,000/4,000/5,000). Boosted cars can choose 40/60/80/100% launch boost. These are per-pass game settings, not tuning advice.
2. Bump into stage, release BUMP, then select **Prepare launch**. Casual and Balanced stop the bump in the staged zone.
3. Hold **TRANSBRAKE** with one thumb and **GAS** with the other. RPM/boost build while the car remains stationary. The tree starts automatically after both are held long enough to arm it.
4. Keep GAS held and release TRANSBRAKE when the green light appears. Releasing before green once the tree has armed produces a red light. Canceling a touch safely disarms the tree rather than launching. Lift or reduce throttle if needed.
5. Finish the pass, pull the chutes, and brake. The timeslip records the launch method, selected RPM/boost, launch charge, and driving difficulty.
Desktop: B = transbrake, Space = gas, S = partial throttle, arrows = steer, Shift = manual shift, C = chute.

## Compatibility and testing
Existing careers migrate to Balanced with historical timeslips and event progress preserved. No new images, parts, AI roster, event rules, or street-leg mechanics. Verified model physics, simulated motion and multitouch input, transbrake arming/release, canceled touch, launch receipt, saved mid-event migration, registration, preparation, travel and trackside service. Physical iPhone/Safari testing is still needed, especially multitouch and tilt feel.

---

# DragRaceWeek — v0.33
**Racing Physics & Driver Control**

## Install
Export your existing career from **Save & Settings** before updating. Replace the five files included under **game/** (app.js, data.js, model.js, race.js, style.css), and the root **index.html** and **README.md**. Keep **game/paint.js** and all existing assets. This is a seven-file update, no images. Verify **v0.33** in the header after GitHub Pages deploys.

## How to make a pass
1. **Enable tilt** while in the cockpit setup. For iPhone/iPad, the browser may ask for motion permission. The meter shows your actual steering input. Hold the phone in your natural driving position and tap **Recenter**. Low/Normal/High response adjusts how much tilt is needed; the saved default is in Save & Settings. If motion is unavailable, the car falls back to touch arrows. Assisted steering is still optional and controls steering only.
2. **Burnout:** aim for the green heat range. Radials and slicks have distinct simulated heat ranges. Overheating or skipping the burnout makes it harder to hook the tire.
3. **Stage:** hold the bump control until the position enters the green zone, then release. Start the tree once staged. Too much creep sends you back to pre-stage; try again.
4. **Launch:** press the GAS pedal when green appears. Touch the upper part for more throttle, the lower part for less; slide your finger up/down without releasing to increase/decrease throttle. Release completely to lift. Watch the grip target and pass feedback. Full throttle may be ideal for slower cars but can produce spin or wheelies in powerful builds.
5. **Steer:** tilt or tap arrows to correct the line. Lateral movement builds with speed, spin, and wheelies; overcorrection is possible. The lane indicator shows offset in feet. For manual gearboxes only, tap **SHIFT ↑** when the RPM bar/shift prompt indicates; automatic gearboxes shift automatically. Early shifts bog and late shifts hit a limiter.
6. **Shutdown:** after the finish ET is locked, pull the chutes and hold brake to slow down. The saved timeslip includes the launch pedal percentage, steering mode, time spent spinning/wheeling/lifted, shifts and maximum lane offset.
Desktop: Space = full throttle (or bump/brake as appropriate); S = partial throttle; left/right arrows = steering; Shift = change manual gear; C = chute. Touch remains available on supported devices.

## Race balance
- Garage and trackside ET estimates describe potential. The actual quarter-mile simulation responds to tire heat/type/size, traction, suspension, track preparation and temperature, per-pass simulated grip, tune, power-to-weight, co-driver tuning and driver control. Spin and wheelies now cause significant time loss; lifting or backing off the pedal helps the tires hook. Poor lane control produces drag and can result in a lane violation or wreck.
- The fastest player builds can still run in the fives under excellent conditions with skilled throttle management. An ideal simulated 5.67-potential Pro Mod test produced 5.943 using carefully managed throttle and 7.019 with the pedal floored. This is a game balancing test, not measured real vehicle performance. The garage estimate changes slightly; the previous class-eligibility thresholds are retained so existing entries remain compatible.
- Existing AI base ET estimates and racer roster are retained. Future AI results use a wider performance variation, occasional clean fast passes and more substantial prep effects; the opening-day test across the 12 events produced one sub-six among 271 valid AI slips. Historical event data will be used for a later racer database calibration.
- Existing breakdowns, wear, DNF, event rules, trackside parts, trailer and road legs remain. Spin/wheelie time adds modest component wear. Saved completed results and previously submitted timeslips are not recalculated.

## Verification and limitations
Tested numerical physics (managed vs full throttle, cold/hot tires, prep, lift, manual transmission, red lights, lane and time limits), seeded AI fields, new timeslip data, old career migration (tech, mid-road, claimed DNF and home), registration/travel/parts regression and full interactive cockpit via a simulated DOM with a real canvas render, including mock tilt input and pedal drag, staging, burnout and shutdown. Actual iPhone motion response/browser layout still needs user playtesting; the local browser executable was unavailable. The physics, gearing, grip and heat values are intentionally simplified game balance, not engineering recommendations or measured real-world car data. New racers and parts are deferred to their own updates.

---

# DragRaceWeek — v0.32
**Trackside Parts & Racer Assistance**

## Install
Export your career from **Save & Settings** first. Replace the four included files in **game/** (app.js, data.js, model.js, style.css), then replace root **index.html** and **README.md**. Keep your existing **game/race.js**, **game/paint.js**, and all assets. This update contains six files and no images. Wait for GitHub Pages to deploy and verify **v0.32** in the game header.

## Trackside parts and help
- At the track after tech, open **Condition & trackside service**. Choose **Parts vendor** or **Ask other racers**. Select the component; the most damaged component is selected by default. Critical components also have a **Find a replacement** shortcut.
- The simulated Summit Racing event parts counter sells the existing compatible parts and repair kits at an 8% event markup. Common supplies have more stock; expensive assemblies have limited and variable availability, with larger events generally offering better stock. Stock changes by day, not when you refresh or reopen a menu.
- Buy and immediately install a replacement, use a repair kit, or pack a spare into your trailer for later. Confirm the price, condition, estimated service time and remaining balance before purchase. Packing respects trailer space and inventory capacity. Removed parts are kept in your inventory unless you expressly confirm discarding one when storage is full.
- Other competing racers may have suitable used spares at a discount, or offer a free repair kit. Offers appear for worn or damaged components, and only one offer may be accepted from each racer per event. The assisting racer reduces the service labor time. Retired competitors do not offer assistance.
- On street legs, call the parts vendor or ask a racer for assistance. Deliveries cost extra and add time to the trip; roadside offers are for immediate service only.
- If you cannot repair the car, you can still DNF. A recorded DNF is final. Existing packed spares and repair kits continue to work unchanged. The parts catalog, racing controls and damage model are unchanged.

## Save compatibility / testing
The offers, prices, inventory and assistance are simulated game mechanics, not real vendor availability or real racers' spare inventories. Service and waiting time are recorded but not yet enforced as a session cutoff. The update does not add loans, reputation or a persistent racer relationship system.
v0.31 active events can access the new assistance menus, and completed events (including DNFs) retain their original results. Tested new and used transmission replacement, high-power compatibility, stock limits, unaffordable purchases, packing, roadside service, service archives, reloads, DNF return home, v0.31 migrations, registration/preparation/travel regressions and UI actions in a DOM harness. Physical iPhone/Safari playtesting remains outstanding.

---

# DragRaceWeek — v0.31
**Event Identity & Scale**

## Install
Export your career from **Save & Settings** first. Replace the five included files in **game/**, then replace the root **index.html** and **README.md**. Keep **game/paint.js** and all existing assets. Wait for GitHub Pages to deploy and verify the header reads **v0.31**.

## Events feel different
- All 12 simulated racing events have their own event tier, color treatment, region, scheduled race-day route, simulated street-leg mileage, daily weather, temperature, track preparation, session hours and entry fees. The existing calendar dates and track names are retained. These are game rules, not actual organizers' schedules, registration fees, distances or awards.
- Three tiers: regional meets, endurance tours and premier events. Field sizes and reward values depend on tier/event. Headline drivers (including Bryant, Bailey and Larson) remain invited; additional real reference drivers rotate by event and season. Simulated local class competitors fill otherwise empty classes. The roster is locked on arrival, including cars and base ET estimates; DNFs persist as in v0.30. Player class and available rivals can affect field size.
- Event registration and the pits now show the event identity, entry list, race-day count and route. Race-day conditions are visible before entering the cockpit. The original transport receipt collapses after tech, reducing repetitive information. Street legs show the event and leg count.
- Regional tracks have smaller bleachers, fewer lights and fewer infield trailers. Premier tracks have larger grandstands; the cockpit background uses regional scenery (woods, plains, palms, mountain ranges or desert) and weather. Scenery is illustrative canvas art, not exact track photographs.
- Weather is seeded simulated dry-track conditions. A morning rain delay is represented by lower prep and a dry-out label, not a live rain timer. Race session windows are informational only; no new time cutoffs, wet racing or spectator/attendance simulation.
- Core burnout, staging, driving, braking, chutes, wear, breakdowns, wrecks, repairs, timeslips, two checkpoints per street leg and return-home mechanics are retained. Track prep now uses the event's daily conditions for newly started events; AI ETs also respond slightly to prep.

## The Circuit vs Sick Week

| | The Circuit | Sick Week |
|---|---:|---:|
| Tier | Regional | Premier |
| Race days | 3 | 5 |
| Typical total field | 16 | 32 |
| Competition street miles | 260 | 645 |
| New entry fee | $225 | $450 |
| Class win | $750 | $2,000 |
| Overall win bonus | $2,000 | $5,000 |
| Daily points | 3 | 5 |
| Completion points | 5 | 10 |

The Circuit: Tulsa Raceway Park → Thunder Valley → Tulsa. Two street legs: 125 and 135 simulated miles. The full schedule and weather are shown before you race.

Tour events have intermediate payouts and points: $1,250/$650/$300 class podium, $3,500 overall winner, four points per accepted day and eight for completion. Regional class podium awards are $750/$350/$150; premier podium awards are $2,000/$1,000/$500. Podium points scale 5/3/2, 6/4/2 and 8/5/3 respectively. Existing pace, record and mileage bonuses remain. Best eight event points count for the season. Tier is a category rather than an independent reputation stat.

## Save compatibility / testing
Completed v0.30 archives and any existing active trip retain original rules, road distances, rewards, slips, paid entries and service history. Already paid registrations are not recharged. New trips use the new format. Tested v0.30 in-progress, claimed and returned-home saves; registration, preparation and travel regressions; simulated full Circuit and Sick Week events with stable entry lists, DNF and home recovery; mobile-oriented UI actions in a DOM harness and real canvas renders of both cockpit scenes. The local browser executable was unavailable, so physical iPhone/Safari layout and input playtesting are outstanding.

---

# DragRaceWeek — v0.30
**Reliability, DNF & Competitor Results**

## Install
Export your career from **Save & Settings** first. Merge the five included game files into the existing **game/** folder, then replace root **index.html** and **README.md**. Keep **paint.js** and every existing artwork asset. Wait for GitHub Pages to deploy. The banner should read **v0.30**. Existing v0.29 results, payouts, and accepted slips are retained unchanged; no historical breakdowns are added retrospectively.

## Mechanical endurance
- Every recorded pass and street segment wears relevant components. Aggressive tuning, long burnouts, weak parts and lower reliability increase risk or wear; conservative tuning is easier on the car. Low, Normal and High failure settings influence probability. Loss of condition carries home with the car.
- A mechanical breakdown can terminate a pass before the finish. A severe high-speed lane departure can wreck the car, invalidating the pass and ending the event. Lower-speed lane violations remain invalid passes. Street breakdowns occur at simulated segment stops. The condition panel identifies damaged components and blocks continued racing or driving until the car is ready.
- Use **Condition & trackside service** to inspect parts, use packed compatible repair kits (oil/cooling fluids, fuel pump, electrical) or install compatible packed spare assemblies. Kits are consumed, installed spare parts leave the trailer, and removed valuable parts return to inventory. Co-driver mechanical skill decreases repair time. Repair time is logged; strict event deadlines, recovery physics, crash visuals and trackside vendor shopping are future refinements.
- If you cannot repair the car, **Retire from event (DNF)**. A wreck automatically records retirement. Preserve already submitted ETs and earned tech/daily points; no class prizes or completion points for a DNF. Simulate the remaining AI days for final standings, then finalize, load the transport and return home for repair. Roadside recovery is abstracted to the last track. Eligible completed leg mileage remains credited.

## Competitors
- Actual roster model names and known nicknames are shown (older archive entries without a known car remain explicitly unidentified; fictional local class competitors have specified cars).
- Rivals run stable, seed-based fictional performances within the event. Breakdowns, street breakdowns and wrecks can retire them permanently. As a prototype, AI attrition uses a per-day risk that increases over the week; it is not yet the individual AI parts/repair simulation. Incomplete and DNF drivers cannot rank among finishers.
- Tap a driver in the daily, running-week or final standings to see their car, Day 1 through the last scheduled track, accepted ET, RT and simulated MPH. Retired racers and missing post-retirement times are red. Older ETs remain intact; older missing MPH is shown as unavailable. No invented real-world standings are implied.

## Tested
Verified wear, forced pass failure, packed transmission replacement, high-speed lane wreck, road retirement, partial points, return home with damage, persistent AI retirement, all five race days, clickable results, legacy archive migration and registration/preparation/transport regression tests. In a Normal five-day simulation, 13 of 32 AI drivers retired; this is a sample, not a fixed quota. Real iPhone/Safari playtesting is still necessary to balance rates and touch behavior.

---

# DragRaceWeek — v0.29
**Event Completion & Return Home**

## Install this update
1. Export your current career from **Save & Settings** first.
2. Extract the ZIP. Replace the four included files in **game/**, then replace the root **index.html** and **README.md**. Leave **race.js**, **paint.js** and all existing **assets/** in place.
3. Wait for GitHub Pages to deploy and open your usual game URL. The banner should read **v0.29**.
4. If your existing v0.27/v0.28 save already submitted the last day's slip, open **Event / At the Track**. The completion screen is available immediately. No replay or reset is required.

## Finish your event
- Final class and overall standings use the average of all submitted quarter-mile ETs. Every official and practice pass is retained in the daily archive. Incomplete rival records are unranked; ties use final-day ET, then name. Rival times and class assignments are simulated.
- Review results, then **Confirm results & collect awards**. Prizes are credited only once. Weekend class podium: $750 / $350 / $150, overall win $2,000. Major (six or more scheduled calendar days) class podium: $2,000 / $1,000 / $500, overall win $5,000. Overall and class payouts stack; all amounts are fictional. Quickest submitted pass and personal best speed are shown; AI trap speeds are not modeled yet.
- Championship points follow the project design: 1 tech, 5 per accepted daily pass, 10 completion, 8/5/3 class podium, 8/4/3/2/1 for 5/6/7/8/9-second average, 1 for beating an existing simulated class average record, and 1/2 for more than 900/1,150 competition street miles. First event establishes a record baseline, not a bonus. Transport mileage does not count. Best eight events count each season.
- **Load race car & trailer**, review estimated return distance, expenses and payroll, and **Depart & return home**. The return trip uses the existing rig and simulates the time from the scheduled event end through home arrival. Default mileage is the outbound estimate and can be corrected for a different finish track. Unused parts and supplies stay owned, unload into the home inventory, and the trailer is unassigned. Funds need to cover return expenses and scheduled payroll; the garage remains locked until arrival. If another previously registered event has already opened by the time you arrive, it is marked missed (no entry refund).
- **Career Results** in My Driver, More, the desktop navigation or the garage shortcuts shows lifetime finishes, wins, podiums, personal best valid ET/MPH, prize money, street miles, season points and archived event results. Completed events show on the calendar. This update tracks the player's season scores; it does not yet simulate a full AI season, PRI championship ceremony, DNF outcomes or skill progression.
- Existing v0.27 / v0.28 saves migrate with their entries, trackside tunes, original passes, checkpoint legs, finances and all owned equipment preserved.

## Verification
Tested a legacy completed five-day Sick Week save through final results, prize payout (including a winning fixture), pack-up, save/reload, travel confirmation, clock and payroll progression, home garage and next event registration. Also checked duplicate awards, archive integrity, best-eight scoring, old registration/preparation/travel and racing regressions. Physical iPhone/Safari testing remains necessary.

---

# DragRaceWeek — v0.28
**Trackside Controls**

## Install this update
1. Export a backup of your current career from **Save & Settings**.
2. Extract this ZIP. Replace the five included files in your repository's existing **game/** folder. Keep **paint.js** and all existing **assets/** untouched.
3. Replace **index.html** and **README.md** at the repository root last.
4. Wait for GitHub Pages to deploy and reopen your usual game URL. The banner should read **v0.28**. Existing v0.27 saves migrate without resetting the career, registration, packed trailer or past timeslips. No images are included.

## New in v0.28
- After tech approval, use **Trackside race tune** in the pits to switch between Conservative, Balanced and Aggressive. Each shows projected horsepower, ET and reliability; the selected tune carries into the next pass. Tune changes are free, preserve prior timeslips and still check existing class, parts and tech eligibility. Changes cannot be made on the road or after the last submitted slip.
- In the cockpit, start the burnout, hold gas to spin the tires and watch simulated heat, smoke and elapsed burnout time. Release when the heat gauge is Ready, then roll into pre-stage (or skip the burnout). Excess heat or cold tires increase simulated traction risk; ready tires provide a small benefit. The heat gauge is an abstract game mechanic, not an actual temperature.
- Stage and launch as before. Crossing the quarter-mile stripe locks ET and trap speed. Pull the chutes yourself and hold the brake to slow down. Chutes deploy in the rear-view inset, and both chutes and braking affect speed and stopping distance. The completed pass is saved when shutdown ends; exiting/backgrounding after the finish preserves the slip and marks shutdown interrupted.
- On desktop, Space controls burnout gas, race throttle or braking in the relevant phase; C deploys chutes during shutdown. The original touch/tilt steering remains available.
- Timeslips record the loaded tune, burnout and shutdown details for new passes. Older passes remain unchanged. Chutes are presently generic simulated equipment, not individually installed or damageable parts. The finished event is not reopened by this update; use a save from an open race day or a fresh event/career to test.

## Race day
- Open **At the Track → Enter racing cockpit**. Select Touch, Enable tilt (phone motion permission is required on supported browsers), or Assist. Touch arrows are always available. Tilt is calibrated to the angle of the phone when it first sends motion data. If tilt isn't available, choose Touch. On a keyboard, Space is throttle and Left/Right are steering.
- Complete or skip the interactive burnout, pre-stage, and stage, then watch the paired stage bulbs and full 0.500-second sportsman tree. Press and hold the throttle on green. Launching early records an invalid red-light pass.
- The animated original 2D cockpit shows the lane, moving track markers and a simulated same-class opponent. The opponent's pace is based on the existing provisional AI baseline and is stable for the race day. The hood/cockpit is stylized; it is not a photorealistic view of each individual model.
- Speed is integrated from acceleration, throttle and wheelspin; the run ends at 1,320 ft, not a preset timer. Installed power, weight, drivetrain, tires, suspension, tune, driver control, tuner and fictional track prep influence the simulation. Lift to reduce throttle, use steering arrows or tilt to correct drifting; crossing the lane boundary invalidates the pass. Assisted steering provides automated correction but does not automate launching or throttle.
- The timing slip records RT independently of ET, 60 ft, 330 ft, eighth-mile ET/MPH, 1000 ft and quarter-mile ET/MPH. Submit one valid slip for the day. Legacy v0.26 slips remain readable (missing intermediate times show dashes). The standings continue to be simulated provisional game results.

## Street legs
- After submitting your daily slip, choose **Pack up & start street leg**. The registered race car is treated as switched to its street equipment and the single-axle competition trailer is attached. The original transport receipt stays unchanged.
- The first Sick Week leg is Gainesville Raceway to South Georgia Motorsports Park, with 145 fictional game miles. Drive each of three segments, record both checkpoint photo confirmations, and refill street fuel as necessary. Future legs follow the existing event route list and use modeled distances, not verified routes.
- The fuel tank begins the leg with existing fuel; fill-ups cost fictional racing funds and enter the finance ledger. Fuel mileage uses the build's streetability and power. Long segments beyond tank range display and charge an additional en-route fuel stop. A completed leg has recorded elapsed minutes, costs, mileage and both checkpoint confirmations.
- Upon arrival, choose **Set up pits for the next day**. Earlier day's submitted timeslip and road receipts are archived; another race day is available at the next track. You can complete each route stop and see previous results and your combined ET average. Your initial transport clock remains paused; event day and road elapsed time are tracked separately.
- **Scope:** Checkpoint photos are in-game confirmations rather than camera photos. Road segments are interactive simulations, not real-time street driving. No mechanical failures/wear, actual street photos, track-specific physics calibration, audio, official event awards/points, or return-home travel yet. All values are game models.

# DragRaceWeek — v0.26

Opening-day racing: burnout, staging, full tree, hold gas, manual steering slider, timeslips and simulated standings. AI class assignments and ET baselines are provisional gameplay estimates. No street travel, tilt steering, mechanical wear or second race day yet. Merge into existing repository retaining all prior assets.

# DragRaceWeek — v0.25
**Tech Inspection**

Update-only ZIP. Export your career first, merge game/ and assets/ into your existing repository, then replace index.html and README.md. Keep all previous artwork and browser storage. Existing v0.23 and v0.24 saves migrate automatically.

At the track, unload and set up pits if needed, then select Go to Tech Inspection. The inspection checks the existing component fit, class, crew, brakes, tires and pending jobs. Approval persists in the trip receipt without advancing time or charging a fee. Existing preparation rules already require a qualifying build, so a valid prepared arrival should pass. Dedicated safety hardware, trackside repairs, staging and actual race passes are not implemented in this release. These are fictional game checks, not real-world certification.

# DragRaceWeek — v0.24
**Racer Roster Expansion**

Update-only ZIP: back up your career, merge the game and assets folders into the existing repository, then replace index.html and README.md. Keep all existing assets and browser data. Six new reference drivers, three provisional reference photos, and historical performance notes. Three illustrations pending. No AI race simulation or tech inspection yet. Existing trip state is unchanged.

# DragRaceWeek — v0.23
**Event Travel & Transport Rigs**

A static, mobile-first drag-and-drive career prototype. All new custom drivers start at rookie skill levels. Existing careers and the Goldstone Racing reference career remain available.

## v0.23 update (existing GitHub Pages repository, v0.19 or later)

1. Export a backup of your career from **More → Save & Settings → Export career**.
2. Extract this update ZIP. Upload and replace all five files in **game/**.
3. Upload and replace **index.html** and **README.md** in the repository root last.
4. Keep the existing **assets/** folder exactly as it is. No artwork needs to be re-uploaded if you already installed v0.19.
5. Wait for GitHub Pages to deploy, reopen your usual game URL, and verify the banner says **v0.23**. Your existing career migrates automatically.

This is an update-only package. Do not delete the repository, existing artwork, or browser data. No build step is needed.

## New in v0.23

- After confirming your departure checklist in v0.22, choose **Garage → Plan travel to Sick Week** or **Event Prep → Plan event travel**. The same registered car, class, co-driver, packed competition trailer and existing career are retained. Event Travel is also available from More, even before registering.
- All careers start with a level 1 transport rig, a pickup and open hauler. Four optional one-time upgrades: pickup/enclosed ($25,000 cumulative, 5% less simulated travel fatigue), pickup/gooseneck ($50,000, 10%), motorhome/race trailer ($150,000, 15%), toterhome/stacker ($350,000, 20%). Upgrade prices are the difference between the new and owned tier's cumulative prices. Levels 4–5 reduce fictional trip lodging costs by 50%. There are no truck parts, rig maintenance, multiple-car advantages, or direct race-car performance bonuses. The single-axle competition trailer is a separate asset and its cargo capacity is unaffected.
- Each of the 12 race events has its first track and location identified in the fictional game calendar. Trips from Elkhart have adjustable suggested mileage; for a different home city, enter your estimated distance. No online mapping service or route data is required. The estimate is a gameplay value, not a verified route. The trip quote shows travel time, departure/arrival dates, crew fatigue, fuel, food, lodging, regular crew wages and remaining cash.
- The recommended departure advances the game to arrive at the first track the evening before the event when possible. If the calendar is already close to the event or paused on day one, depart immediately instead; the clock does not move backwards. A late arrival is flagged, with no race penalty implemented yet. Trips that would arrive after the event ends, bypass an earlier registered event, or lack preparation or funds are blocked.
- Review and confirm to simulate the trip. Scheduled work and weekly crew wages advance using the existing career clock. Travel expenses appear once in the finance ledger, and only the registered car and its co-driver travel. The other cars remain at home, and race-car condition, installed parts and packed supplies remain unchanged by transport. Fatigue is saved in the travel receipt for a later racing/rest module.
- The arrival screen shows the current event, car, co-driver, transport rig, preserved cargo and expense receipt. Tap **Unload car & set up pits** to reach the tech-inspection handoff. Arrival and pit state survive autosave and import/export; at-track navigation provides event, car collection, driver, finances and settings views.
- **Scope:** v0.23 stops at the arrival/pit screen; home garage changes and the clock are paused until the next event module. Export a backup before departure if you want to return to pre-trip preparation for testing. No return travel, road-leg breakdowns, manual driving, rig artwork or tech inspection yet. All time, cost and fatigue parameters are fictional. No real-world travel or towing advice.
- **Next milestone:** tech inspection, followed by the first race pass and timeslip.

## New in v0.22

- Open **Garage → Prepare for Sick Week** (or the registered event's preparation shortcut in the calendar or receipt). The preparation screen always uses the registered car, class and co-driver, not whichever car is selected in the garage.
- Buy one single-axle competition trailer: open ($1,200, 12 cargo units), Discovery V-nose enclosed ($4,500, 24 units), or Discovery extended enclosed ($8,000, 36 units). Trade in, sell, service tires/bearings/axle/lights/hitch, and save color and team-lettering preferences. Styling settings are recorded but there is not yet a trailer illustration or visual customization preview.
- Cargo has finite space and estimated weight. Pack tools, jack and stands, luggage, race fuel, fluids, service kits, rain gear, a trailer spare wheel and tuning equipment. Required kits are the toolbox, jack/stands and luggage; other supplies are optional recommendations.
- Buy and pack supplies or pack already owned kits. Unpacking returns them to your supply stock. Compatible spare components are selected from your existing inventory or bought from the filtered parts shop. Packed components are reserved and cannot be sold or installed at home until unpacked.
- The co-driver recommends supplies and spares for the registered car and event. The departure checklist covers the operational car, eligible class, active co-driver, complete workshop jobs, assigned/serviceable trailer, required gear, capacity and compatible spares. Confirm when ready; changing the relevant loadout or build requires checking readiness again.
- One trailer can be packed for one event at a time. Switching assignments, trading in or selling the trailer, or withdrawing its registered entry unloads the cargo back into owned stock. All trailer, supply, packing and confirmation data persists in the autosave and exports.
- Existing v0.21 careers migrate without losing funds, registrations, cars, designs or crew. Trailer purchases, capacities, cargo weights, prices and readiness thresholds are fictional game mechanics, not actual specifications or towing/tech guidance.
- Preparation is the prerequisite for event travel (added in v0.23). Cargo consumption and roadside repair will come with road gameplay.

## New in v0.21

- On the garage's Next event card, tap **Register for Sick Week**, or choose **More → Calendar** and any of the season's 12 race events. PRI remains an awards date.
- Pick one owned, operational car, an eligible class and one active crew member as your event co-driver. The registration page shows the vehicle artwork, estimated performance, build health, class eligibility and co-driver skills. You can return from the Crew page after hiring without losing the draft.
- **Review entry** displays the event, car, class, co-driver, fee and funds remaining. Confirm to pay once. Entry fees are fictional gameplay values: $450 for events lasting six or more calendar days (including Sick Week), $250 for shorter events.
- Each event allows one active entry per career year. Edit the selected car, class or crew without another charge, or withdraw for a full refund during this registration-only prototype. Re-entry while registration is open pays the fee again. You can register for more than one distinct event, and choose a different eligible class each time.
- Existing six preliminary class rules determine eligibility. The car must currently be operational. A pending workshop job is flagged but can be completed before the later tech inspection. Registration does not certify real-world event rules or tech compliance.
- Registration closes when the first event day has passed. A confirmed entry pauses the calendar at the event start (or at the current hour if you register during the first day); you cannot advance beyond it, including by running shop diagnostics. Unregistered dates can still be skipped. If you register for several events, the earliest entry comes first.
- Your entry and payment persist in the current autosave and exported career JSON. Existing v0.20.3 and earlier careers migrate to v0.21 without losing funds, cars, builds, designs, jobs or crew. The paint renderer is unchanged.
- Registration is the prerequisite for event preparation and trailer packing (added in v0.22). Track passes, road legs, results and points remain unavailable.

## New in v0.20.3

- Measured individual hood centerline and door-lettering guides for **40 distinct car illustrations**, shared by the 48 model configurations. Twin stripes, center stripe and twin pinstripes follow the physical center of each hood rather than an image bounding box.
- Independent body graphics, hood decal and transparent team-lettering layers, each with its own color. Pick one per region; arbitrary placement, rotation and multiple decals on the same panel are not included yet.
- Customize door lettering up to 24 characters (defaults to your team name). The previous rectangular door panel is replaced by fitted lettering. A legacy saved door panel appears as RACING lettering with its saved color; legacy hood stripes become the twin-stripe layer. Neither is charged again.
- Quotes itemize changed layers; unchanged layers are free and removal costs $150 per layer. Saved appearance renders throughout the garage, builder and marketplace. Actual 2D paint masks and reflections remain approximate, particularly on older car artwork.

## New in v0.20.2

- Replaced flat screen-space decals with curved hood and side surface projections for stripes, flames, sweep, and door panels. Flames wrap from the nose onto the hood and fenders; sweep follows the shoulder line toward the rear. Updated the graphic pattern thumbnails.
- Calibrated graphic layouts specifically on the IROC-Z, Fox Mustang, 1970 Cutlass, Javelin Pro Mod and Cutlass Pro Mod; remaining bodies derive their projection guides from their painted panel contours. These are still 2D approximations.
- Repainted more of the Cutlass wheel arches and Mustang lower bumper, reduced excessive bright factory highlights when applying dark colors, and made the mobile preview fill its panel.
- The saved paint color, graphic choice, and accent color remain intact and are rendered using the updated patterns. No extra in-game charge.

## New in v0.20.1

- Refined body contours and cutouts on the 1987 IROC-Z, Fox-body Mustang, 1970 Cutlass, Javelin Pro Mod and Cutlass Pro Mod (including their corresponding rollers).
- Stronger paint recoloring preserves shading and highlights while reducing unwanted original paint showing through. Two-tone graphics now wrap around the nose. Other body masks remain approximate and may still require model-specific refinement.
- More compact mobile sticky preview. Existing paint designs, finances, owned cars and artwork are unchanged.

## New in v0.20

- Open **Garage → Paint & Graphics**, or use the shortcut inside Car Builder and the car's details. Select any owned marketplace car (48 configurations across 40 distinct body illustrations).
- Choose from 12 preset body colors, a custom color picker or original artwork. Change graphics live: hood stripes, side stripe, two-tone, flames, sweep or door panel. Set the graphics color separately. The preview stays visible above the controls on phones.
- Compare the draft with the saved look, reset without charge, and see the in-game quote and remaining balance. Applying charges $900 for a paint change and $250–$600 for a graphics design (a $150 removal fee); only changed work is charged. All prices are fictional game values.
- Installed appearance is saved on each individual car and appears in My Cars, Garage, Car Builder, details and resale listings. Customize freely before applying; cosmetic work does not affect performance, parts, or event eligibility.
- Named reference cars and roster illustrations are preserved. Uploaded photos are not recolored; restore the model artwork to customize, and the previously saved look will return.
- This is a masked 2D illustration system, not a 3D body model. Original painted details, reflections and some edge colors can remain visible. Installed-part visual changes are not included yet.

## New in v0.19

- 48 dealer configurations (47 in Goldstone mode); 24 new configurations include 12 new street/project body styles, 6 new Pro Mods and 6 corresponding rollers. Availability and prices still cycle in-game weekly.
- New artwork: 18 original model illustrations, three compact WebP sheets. New Pro Mods have low integrated drag-race deck wings. Rollers intentionally use a completed body preview, with installed components clearly marked in their listing details.
- Rookie-friendly default price sorting and a quick within-budget filter; category navigation with counts; make, maximum-price, chassis tire size and affordability filtering; search; sort by price, condition, estimated ET, model year or name.
- Compact list view, gallery view, actual pagination (8 or 6 cards per page), visible condition and pricing, and purchase details including post-purchase cash. Unaffordable purchases and purchases when there is no garage space are disabled.
- New Pontiac 400 and Ford 4.6L engine assemblies and Ford 4R70W automatic with applicable compatibility checks.
- Existing careers migrate from v0.18 without changing their balance, owned cars, driver identity or work orders. Prices and builds are game values.
- As of v0.20, paint/graphics are customizable; the images still illustrate body configurations rather than exact installed components.

## Current folder structure

```
index.html
README.md
game/
  app.js
  data.js
  model.js
  paint.js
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

Use the existing GitHub Pages URL or a local HTTP server (some browsers restrict canvas image access from file URLs). Autosave is stored locally in the browser; export/import JSON for backups. The version banner reads v0.30. Model and simulated UI tests pass for the v0.22 packed-save migration, rig upgrades and fatigue, mileage and costs, payroll, correct registered-car and cargo preservation, late arrival, receipt validation, duplicate-trip prevention, home-action locks, persisted pit setup, registration, trailer packing, and save migration. Existing garage, market, layered paint and canvas-render regression tests pass. v0.28 regression tests pass for trackside tuning, save migration, burnout, staging, manual chute deployment and braking in the canvas harness, slip preservation, street progression and five-day event completion. Physical iPhone/Safari testing remains necessary.

Cockpit racing, tree reaction, steering, initial tech, provisional AI rivals and checkpoint street legs are implemented. Final event results, player championship points, archives and return-home travel are implemented as of v0.29. Detailed road breakdowns, roadside cargo consumption, full rival seasons, skill progression, PRI awards and sponsorships are future modules. The reference cars, fictional budgets, prototype ratings, class estimates and brand representations are for private game development. Obtain any necessary asset/name permissions before public release.

Developer regression scripts remain outside the deployment folder. For the local sandbox, tap the version five times quickly, then use the previously supplied developer code to add funds.
