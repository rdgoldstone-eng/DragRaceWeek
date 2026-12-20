# DragRaceWeek — v0.17
**Home Garage: Driver Roster & Vehicle Artwork**
Development started December 20, 2026.

## Update from v0.16 (GitHub Pages)
Export a career backup in Save & Settings. Extract the ZIP, replace the seven root files and upload marketplace-pro-mods.png inside the existing assets folder. If updating from an earlier build, upload the other missing assets too. Commit, wait for Pages, refresh and confirm v0.17. Existing saves migrate automatically without resetting your career.

## What changed in v0.17
- Corrected generic Marketplace Javelin, Cutlass and Corvette Pro Mod illustrations: low, deck-integrated drag-racing wings, not pedestal-mounted tuner wings. Both roller variants use the same corrected body artwork.
- A Driver Roster shortcut is visible at the top of the Marketplace. You can still open Driver Roster from More or from the Garage. The roster has a Marketplace return shortcut.
- No change to the 29 approved real-car reference artworks, market stock, build specifications or career gameplay.

## Update from v0.15 (GitHub Pages)
Export a career backup from Save & Settings first. Extract the ZIP. Replace the seven root files and upload racers-06.png, racers-07.png and racers-08.png inside the existing assets folder. If updating from earlier versions, upload any missing assets from the ZIP as well. Commit and wait for Pages to publish; refresh and confirm v0.16. Existing v0.10–v0.15 saves migrate automatically without resetting funds, vehicle builds or history.

## What changed in v0.16
- Nine approved real-car renders: Shaun Skipper (1954 Corvette), Joel Kerr (1990 Aston Martin Vantage), Scott Mueller (1934 Ford Coupe), Brett LaSala (2011 Mustang — Snot Rocket 3.0), Graham Hayes (1966 Nova), David Diehl (2001 Mustang — Phoenix), Nick Rinehart (1967 Nova), Les Smith (2011 Camaro), and Will Fair (1956 Bel Air). Artwork follows supplied reference photos; small decals are approximate.
- 26 real drivers and 29 illustrated cars. LaSala is included by request; Joshua Chechak, Matt Miller and Mark Snellman are deferred at the user's direction. Existing market and career simulation unchanged. Roster drivers are not yet racing AI.

## What changed in v0.15
- Six approved driver/car illustrations: Michael Westberg (1967 Camaro), Steve Morris (1993 Caprice wagon — Boostmaster), Magnus Frost (1973 Opel Ascona), Niklas Linrin (1967 Firebird), Nick Cryer (1933 Ford Coupe, corrected left-facing artwork), Timothy Blythe (1964 Triumph Spitfire).
- 17 real drivers, 20 cars, all illustrated. Only the Spitfire is included for Blythe. Decals and unseen details are illustrative approximations.
- Existing careers are preserved; no changes to marketplace stock, gameplay, finances or the garage simulation. Roster cars are references for the future opponents module.

## What changed in v0.14
- Craig Miller's 1968 SMX Camaro Pro Mod now has a user-approved provisional render. Red and silver graphics from supplied stills, corrected rear sweep and tabletop-style wing. Unseen body and hood details are approximate; replace the asset when a full reference becomes available.
- 11 drivers, 14 cars and 14 rendered vehicle illustrations; all roster entries now have artwork. No change to generic marketplace stock or career progression.

## What changed in v0.13
- Four more reference illustrations: Tom Bailey's Sick Seconds 2.0, Ned Dunphy's blue Dodge Viper, Stefan Gustafson's 1970 Camaro and Jeff Lutz's yellow Mad Max.
- The driver roster has 11 drivers, 14 cars, 13 artworks. Craig Miller's 1968 SMX Camaro is listed with a pending illustration; his video is a lead, not a substitute for clear reference imagery.
- Tom Bailey's two Camaros remain; Dodge Durango and Brett LaSala's Snot Rocket are excluded for now at Ryan's request.
- No changes to career progression, finances, or generic marketplace stock.

## What changed in v0.12
- New Driver Roster accessible from the garage and More. Seven real drivers, eleven referenced vehicles, nine unique renders (including the three previously approved Goldstone cars).
- Tom Bailey has three distinct entries, Sick Seconds 1.0 (orange Camaro), Sick Seconds 2.0 and Dodge Durango. The latter two await reference images; no inferred year or specifications for the Durango.
- Added reference artwork for Tom Bailey, Alex Taylor, Dave Schroeder, Larry Larson, Josh Davis (Reddi Whip, owned/tuned by Devin Vanderhoof), and Ryan Hargett. Driver/vehicle identity confirmed by the user. Real racers' vehicles are not generic marketplace stock; the roster is a reference collection, not yet playable AI opponents.
- No changes to career finances, garage progression or parts data.

## What changed in v0.11
- 24 total purchasable configurations (23 in Goldstone career because its unique Corvette is already owned): 1970 Cutlass 442, 1987 Cutlass Supreme, 1973 Javelin Pro Mod, 1987 Cutlass Pro Mod, both Pro Mod roller variants, 1969 Camaro, 1968 Charger, 1970 Barracuda, 1987 Grand National, 1978 Fairmont, 1980 Malibu, and 1969 C10. All prices, builds, power estimates and ages/conditions are game values; the chosen Cutlass generations are design decisions.
- All cars show artwork in Garage, My Cars, Car Builder and marketplace. Goldstone cars use the three approved reference renders; all other cars use generic generated illustrations based on their model. Roller and turnkey versions share body artwork. Illustrations do not dynamically change with installed assemblies or tire swaps.
- Search by model name, filter by vehicle category and sort by price/name.
- 7 new catalog assemblies including Oldsmobile, AMC, Mopar and Buick engine options and a TorqueFlite transmission. Fit rules are simplified game compatibility, not real mechanical fitment advice.
- Upload a custom photo from Car Builder or vehicle details; the browser compresses and stores it within the career save/JSON backup, not on a server. Restore the standard illustration anytime. JPEG/PNG input recommended; browser storage limits apply.

## Open the game
1. Extract the entire ZIP into a folder.
2. Open `index.html` in a desktop browser, or deploy the extracted files to a static host (such as GitHub Pages).
3. For iPhone/Android, visit the hosted URL in your browser and hold your phone vertically. The layout is designed for portrait use. The garage does not yet use device-motion sensors. This archive does not include a publicly hosted URL or a native app.
4. Create your own racer or choose the Goldstone Racing reference garage.

All game code and artwork are included. No server, login or third-party libraries are required. Browser storage behavior varies with local file URLs. If a browser cannot save locally, use Save & Settings > Export save. Keep exported backups; saves belong to the browser and origin, not the ZIP.

## What works in this version
- Career creation: driver, team, home city, facility level, starting funds, yearly racing contribution, starter vehicle and remembered future gameplay preferences.
- Garages: five upgrade levels using two illustrative garage backgrounds with level-dependent styling, vehicle and part capacity, equipment upgrades and parallel workshop bays.
- Vehicle collection and weekly market: 24 vehicle configurations, cars ranging from rollers and projects to complete race builds, and persistent cars and parts when sold and bought back.
- 60 catalog entries across branded engine, power adder, transmission, tires, street tires, suspension, fuel system, ECU, dash, rear end, cooling, brakes, oil and headers assemblies. Includes matching engine/transmission families, tire-size restrictions, condition, conservative/balanced/aggressive tune and estimated quarter-mile performance.
- Real time progression (simulated calendar hours): purchase, install, remove, service, and complete workshop jobs. Removed components go into limited inventory and may be sold; advancing time also refreshes the market.
- Crew: three fictional staff options, weekly wages and co-driver selection; mechanics reduce work times.
- Finances: starting balance, yearly deposits, transactions, costs and sale proceeds.
- 12-event annual calendar preview plus PRI / World Championship Awards. Career years are numbered Year 1, Year 2, and so on.
- Browser autosave, JSON save import/export, and new-career reset.

## Goldstone Racing reference garage
Bryant Goldstone's 1953 Corvette, 1973 AMC Javelin and 1970 Chevrolet Chevelle are starter cars in the reference career. The Corvette uses the supplied 3,500 HP SMX platform assembled by Brian Robbins, Stainless Diesel twin 98 mm turbos, Rossler TH400 three-speed and big slicks. Other assemblies, weight, condition, performance estimates, Javelin/Chevelle specs, financial amounts and crew are fictional prototype values, not verified facts about actual cars or people. Marketplace illustrations depict generic models; the Goldstone reference artwork is based on the user-supplied reference photos and approved in-game style. No real private team finances are represented.

## Test the garage
1. Start with the custom career and buy a compatible transmission in Marketplace > Parts.
2. Open the Car Builder and install it from inventory.
3. Navigate to Workshop and advance to the next completion.
4. Return to Inventory to sell the removed assembly.
5. Verify the balance and transaction history in Finances.
6. Export a save and import it to test restoration.
7. Try the Goldstone preset, upgrades, a service job and crew hiring.

## Developer access (private testing feature)
Tap the version number in the footer five times in rapid succession. Enter `DRW2026` and choose an amount to add fictional racing funds. This is a local sandbox cheat, not an authentication or security mechanism.

## Scope
v0.16 is the garage foundation, not the completed drag-and-drive game. Cockpit racing, Christmas tree, actual tilt/throttle controls, road events and two checkpoint photos, trailer packing, transport rigs, opponents, event entry, points, sponsorships, detailed friendships, seasonal championships and results will be implemented in later modules. Class and ET values in this build are only provisional estimates. AI difficulty, failure frequency and steering preferences are stored but do not affect gameplay yet. Actual iPhone motion input has not been tested.

Real brands, event names and car models are references; all generated artwork is illustrative. Obtain any needed permissions before external publication. This archive is intended for private development and testing.

## Development
Plain HTML, CSS and JavaScript; no build step. `data.js` is the catalog, `model.js` is the state/simulation, `app.js` is the interface, `style.css` is the portrait-first layout. Run `node test-model.cjs` to execute the model regression tests. Save schema 1. Model and DOM-stub rendering tests pass: roster navigation, asset paths and placeholders, v0.10/v0.11/v0.12/v0.13/v0.14/v0.15 career migration and preservation. A full browser test was unavailable for v0.16; physical iPhone testing is still needed. Portrait sizing is implemented with responsive CSS; this initial build has not been tested on physical mobile hardware.
