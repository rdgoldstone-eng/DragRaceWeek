# DragRaceWeek — v0.10
**First playable build: Home Garage & Car Builder**
Development started December 20, 2026.

## Open the game
1. Extract the entire ZIP into a folder.
2. Open `index.html` in a desktop browser, or deploy the extracted files to a static host (such as GitHub Pages).
3. For iPhone/Android, visit the hosted URL in your browser and hold your phone vertically. The layout is designed for portrait use. The garage does not yet use device-motion sensors. This archive does not include a publicly hosted URL or a native app.
4. Create your own racer or choose the Goldstone Racing reference garage.

All game code and artwork are included. No server, login or third-party libraries are required. Browser storage behavior varies with local file URLs. If a browser cannot save locally, use Save & Settings > Export save. Keep exported backups; saves belong to the browser and origin, not the ZIP.

## What works in this version
- Career creation: driver, team, home city, facility level, starting funds, yearly racing contribution, starter vehicle and remembered future gameplay preferences.
- Garages: five upgrade levels using two illustrative garage backgrounds with level-dependent styling, vehicle and part capacity, equipment upgrades and parallel workshop bays.
- Vehicle collection and weekly market: 11 base vehicle models, cars ranging from rollers and projects to complete race builds, and persistent cars and parts when sold and bought back.
- 53 catalog entries across branded engine, power adder, transmission, tires, street tires, suspension, fuel system, ECU, dash, rear end, cooling, brakes, oil and headers assemblies. Includes matching engine/transmission families, tire-size restrictions, condition, conservative/balanced/aggressive tune and estimated quarter-mile performance.
- Real time progression (simulated calendar hours): purchase, install, remove, service, and complete workshop jobs. Removed components go into limited inventory and may be sold; advancing time also refreshes the market.
- Crew: three fictional staff options, weekly wages and co-driver selection; mechanics reduce work times.
- Finances: starting balance, yearly deposits, transactions, costs and sale proceeds.
- 12-event annual calendar preview plus PRI / World Championship Awards. Career years are numbered Year 1, Year 2, and so on.
- Browser autosave, JSON save import/export, and new-career reset.

## Goldstone Racing reference garage
Bryant Goldstone's 1953 Corvette, 1973 AMC Javelin and 1970 Chevrolet Chevelle are starter cars in the reference career. The Corvette uses the supplied 3,500 HP SMX platform assembled by Brian Robbins, Stainless Diesel twin 98 mm turbos, Rossler TH400 three-speed and big slicks. Other assemblies, weight, condition, performance estimates, Javelin/Chevelle specs, financial amounts and crew are fictional prototype values, not verified facts about actual cars or people. Marketplace illustrations depict generic models only, not exact race cars. No real private team finances are represented.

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
v0.10 is the garage foundation, not the completed drag-and-drive game. Cockpit racing, Christmas tree, actual tilt/throttle controls, road events and two checkpoint photos, trailer packing, transport rigs, opponents, event entry, points, sponsorships, detailed friendships, seasonal championships and results will be implemented in later modules. Class and ET values in this build are only provisional estimates. AI difficulty, failure frequency and steering preferences are stored but do not affect gameplay yet. Actual iPhone motion input has not been tested.

Real brands, event names and car models are references; all generated artwork is illustrative. Obtain any needed permissions before external publication. This archive is intended for private development and testing.

## Development
Plain HTML, CSS and JavaScript; no build step. `data.js` is the catalog, `model.js` is the state/simulation, `app.js` is the interface, `style.css` is the portrait-first layout. Run `node test-model.cjs` to execute the model regression tests. Save schema 1. Browser test: creation, parts purchases, installment, sale, persistence, service, crew and Goldstone career selection. Portrait sizing is implemented with responsive CSS; this initial build has not been tested on physical mobile hardware.
