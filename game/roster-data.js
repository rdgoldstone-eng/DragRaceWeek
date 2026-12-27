(function(root){
'use strict';
// Real-world reference fields are deliberately distinct from fictional simulation
// values. Null means not verified for this particular car/configuration.
const src=(title,url)=>({title,url});
const profiles={
'drw-001-bryant-goldstone-corvette':{
 snapshot:'Owner-family supplied build',engine:'SMX',builder:'Steve Morris Engines',assembler:'Brian Robbins',power:'Twin Stainless Diesel 98 mm',trans:'Rossler TH400 3-speed',tires:'Big slicks',hp:'3,500 hp (user supplied)',sources:[],note:'Owner-family specification; race weight and turbo model still to confirm.',
 sim:{hp:3500,weight:2800,typical:6.17,potential:5.945,consistency:.88,reliability:87,mph:243,traction:'Big slick',elite:true}},
'drw-002-bryant-goldstone-javelin':{
 snapshot:'Documented 1973 Javelin drag-and-drive build',engine:'Big-block Chevrolet',power:'Twin turbo',tires:'Big tires',best:'6.60–6.61 s · Sick Summer (documented passes)',
 sources:[src('Sick The Magazine · Javelin history','https://www.sickthemagazine.com/news/bryant-goldstones-amc-javelin-coming-to-sick-week-to-blast-6-second-runs-and-claim-sixth-drag-and-drive-title'),src('Sick The Magazine · Sick Summer Day 2','https://www.sickthemagazine.com/news/goldstone-remains-overall-leader-alex-taylor-bounces-back-and-the-diehls-continue-their-6-second-path-on-day-two-of-sick-summer')],
 note:'Exact current build components remain to confirm; game rating uses the documented performance and owner-family context.',
 sim:{hp:2800,weight:3150,typical:6.64,potential:6.30,consistency:.90,reliability:92,mph:220,traction:'Big slick',elite:false},
 look:['javelin','#303439','#25292e','solid','deck','big','dark']},
'drw-003-bryant-goldstone-chevelle':{
 snapshot:'2011–2013 Modified Power Adder historical configuration',engine:'580 ci BBC (2011 configuration)',power:'ProCharger F-3 (2011)',tires:'Drag radials (2011)',hp:'1,377 wheel hp (2011 reported)',best:'8.22 s at 167 mph · 2011 Drag Week',
 sources:[src('HOT ROD · You Lose Chevelle','https://www.hotrod.com/features/hrdp-1205-1970-chevy-chevelle-you-lose'),src('Sick The Magazine · racing history','https://www.sickthemagazine.com/news/bryant-goldstones-amc-javelin-coming-to-sick-week-to-blast-6-second-runs-and-claim-sixth-drag-and-drive-title')],
 note:'This is a historic reference, not claimed as the current configuration. Ultimate Iron is a provisional game classification.',
 sim:{hp:1600,weight:3800,typical:8.12,potential:7.85,consistency:.92,reliability:95,mph:170,traction:'Big radial',elite:false},
 look:['chevelle','#282c31','#1c2024','solid','lip','big','chrome']},
'drw-531-larson-nova':{
 snapshot:'2011–2012 Drag Week era Chevy II',engine:'565 ci BBC',builder:'Mike Moran',power:'Twin turbo',hp:'2,400 hp (2011 reported)',best:'6.94 s at 209 mph · 2012 Drag Week',
 sources:[src('HOT ROD · 2011 Drag Week build','https://www.hotrod.com/news/hdrp-1201-2011-hot-rod-drag-week'),src('HOT ROD · 2012 6.94 pass','https://www.hotrod.com/news/larry-larson-runs-drag-weeks-fastest-pass-ever-6-94-209mph')],
 note:'Historic configuration available in fictional game seasons; contemporary ownership, setup and activity are not assumed. Ultimate Iron is a simplified game classification.',
 sim:{hp:2400,weight:3400,typical:7.02,potential:6.80,consistency:.92,reliability:94,mph:210,traction:'Big slick',elite:false},
 look:['nova','#aeb3b9','#5e6871','solid','lip','big','chrome']},
'drw-531-lutz-bel-air':{
 snapshot:'Original steel-bodied 1957 Bel Air · pre-Evil Twin',engine:'632 ci BBC',power:'Twin Precision 88 mm',weight:'Approx. 3,800 lb (2013 report)',best:'6.89 s at over 200 mph',
 sources:[src('Dragzine · original steel Bel Air','https://www.dragzine.com/features/car-features/jeff-lutz-headed-to-drag-week-and-street-outlaws-in-new-1957-chevy/'),src('Dragzine · original versus fiberglass twin','https://www.dragzine.com/features/pri-coverage/pri-2013-jeff-lutzs-lightweight-evil-twin-drag-week-1957-chevy/')],
 note:'The original steel car, not the later fiberglass Evil Twin. Historic configuration enabled in the game; current activity not assumed. Ultimate Iron is a simplified game classification.',
 sim:{hp:2500,weight:3800,typical:7.03,potential:6.79,consistency:.91,reliability:93,mph:211,traction:'Big slick',elite:false},
 look:['tri5','#25272a','#25272a','solid','lip','big','chrome']},
'drw-004-tom-bailey':{
 snapshot:'2019+ SMX configuration',engine:'526 ci SMX',builder:'Steve Morris Engines',power:'Twin Precision 98 mm',trans:'Rossler TH400 · Gear Vendors overdrive',tires:'Big slicks',hp:'3,500+ hp (reported target)',weight:'Approx. 2,800 lb (2019)',ecu:'Holley Dominator',best:'5.998 s · 2019 Drag Week',
 sources:[src('NHRA · Street Car Showdown','https://www.nhra.com/news/2019/inside-cars-nhra-street-car-showdown-chevrolet-performance-us-nationals'),src('Drag Illustrated · 2019 SMX build','https://dragillustrated.com/holley-efi-powers-tom-bailey-to-first-5-second-pass-in-drag-week-history/')],
 sim:{hp:3500,weight:2800,typical:6.14,potential:5.940,consistency:.88,reliability:86,mph:248,traction:'Big slick',elite:true}},
'drw-124-tom-bailey-1':{
 snapshot:'2018–2023 original Sick Seconds',engine:'615 ci BBC',builder:'Steve Morris Engines',power:'Twin Precision 94 mm',trans:'Rossler TH400 · Gear Vendors overdrive',tires:'Hoosier 35 × 22.5 DOT (2013)',hp:'Approx. 3,500 hp (2018 reported)',ecu:'Holley EFI',best:'6.714 s average · 2023 Drag Week (team report)',
 sources:[src('Trend Performance · original Sick Seconds','https://blog.trendperform.com/congratulations-tom-bailey-wins-drag-week'),src('Street Muscle · 2013 SEMA build','https://www.streetmusclemag.com/features/car-features/lindsey-fishers-top-10-vehicles-from-the-2013-sema-show/'),src('Tom Bailey · 2023 result','https://www.youtube.com/watch?v=nUcBjoxj6-4')],
 sim:{hp:3200,weight:3350,typical:6.73,potential:6.39,consistency:.86,reliability:88,mph:215,traction:'Big slick',elite:false},
 look:['camaro69pro','#e69425','#3b2621','solid','deck','big','dark']},
'drw-008-dave-schroeder':{
 snapshot:'2021 C7 Corvette',engine:'872 ci BBC',builder:'Reher-Morrison Racing Engines',power:'Nitrous oxide',trans:'Rossler TH400 · Gear Vendors overdrive',tires:'36-inch-tall race tire',best:'6.46 s at 209 mph · 2021 Drag Week',
 sources:[src('HOT ROD · C7 build and drivetrain','https://www.hotrod.com/events/gear-vendors-overdrive-hot-rod-drag-week-2021')],
 sim:{hp:2600,weight:2650,typical:6.25,potential:5.978,consistency:.82,reliability:81,mph:215,traction:'Big slick',elite:true}},
'drw-005-larry-larson':{
 snapshot:'2026 S10 refresh',engine:'598 ci billet V8',power:'Twin Harts 102 mm',trans:'Rossler TH400 3-speed',tires:'Hoosier racing slicks',hp:'3,500 rear-wheel hp (reported hub dyno)',
 sources:[src('HOT ROD · 2026 S10 build','https://www.hotrod.com/news/larry-larson-3500-hp-chevy-s10-drag-week-unlimited')],
 sim:{hp:3850,weight:3100,typical:6.20,potential:5.954,consistency:.85,reliability:84,mph:242,traction:'Big slick',elite:true}},
'drw-014-josh-davis':{
 snapshot:'2026 Reddi Whip · Devin Vanderhoof owner/tuner',engine:'557 ci BBC',builder:'PAR Racing Engines',power:'Twin HPT F5 94 mm',trans:'Rossler TH400',ecu:'Holley Dominator',best:'6.13 s at 220 mph · 2026 Sick Week',
 sources:[src('Dragzine · Reddi Whip build','https://www.dragzine.com/news/stirring-up-horsepower-devin-vanderhoofs-s550-mustang-reddi-whip/'),src('HP Race Brands · 2026 Sick Week','https://hpracebrands.com/blogs/news/hp-race-brands-take-on-sick-week-2026-grit-records-championship-runs')],
 sim:{hp:2900,weight:2700,typical:6.27,potential:6.04,consistency:.82,reliability:82,mph:232,traction:'Big tire',elite:false}},
'drw-009-ryan-hargett':{
 snapshot:'2026 1970 Camaro',engine:'Ford Coyote V8',power:'Twin turbo',sources:[src('HOT ROD · 2026 five-second contenders','https://www.hotrod.com/events/hot-rod-drag-week-2026-5-second-average-contenders')],
 sim:{hp:2700,weight:2400,typical:6.42,potential:6.13,consistency:.78,reliability:76,mph:225,traction:'Big tire',elite:false}},
'drw-006-ned-dunphy':{
 snapshot:'2026 Viper',engine:'SMX billet V8',builder:'Steve Morris Engines',assembler:'Pro Line Racing (2026 refresh)',power:'Twin Precision 98 mm',hp:'Estimated 4,000 hp (Pro Line)',ecu:'FuelTech FT600',best:'5.974 s at 249 mph · 2026 Drag Week',
 sources:[src('Pro Line Racing · Viper build and result','https://www.prolineracing.net/blogs/news/ned-dunphy-defends-hot-rod-drag-week-title-with-record-setting-viper'),src('HOT ROD · 2026 Drag Week','https://www.hotrod.com/events/ned-dunphy-defends-hot-rod-drag-week-title-sets-new-overall-record-in-4000-hp-dodge-viper')],
 sim:{hp:4000,weight:3150,typical:6.18,potential:5.952,consistency:.87,reliability:86,mph:248,traction:'Big tire',elite:true}},
'drw-010-stefan-gustafsson':{
 snapshot:'2025–2026 Bitter Sweet Camaro',engine:'HED big-block Chevy',builder:'Harrell Engine & Dyno',power:'Single Forced Inductions turbo (2025)',best:'6.163 s at 233.32 mph · 2026 Sick Week',
 sources:[src('Sick The Magazine · Bitter Sweet Camaro','https://www.sickthemagazine.com/news/customs-by-bigun-doubles-the-turbos-for-stefan-gustafsson-sick-week-2027'),src('2025 build/dyno video','https://www.youtube.com/watch?v=oq3GuW3_NK4')],
 note:'December 2026 twin-turbo conversion is not modeled as the 2025–26 configuration.',sim:{hp:2800,weight:2750,typical:6.31,potential:6.12,consistency:.82,reliability:82,mph:230,traction:'Big tire',elite:false}},
'drw-007-jeff-lutz':{
 snapshot:'2026 Noonan-powered Mad Max',engine:'521 ci billet Hemi',builder:'Noonan Race Engineering',power:'Twin Precision 98 mm',trans:'Rossler 3-speed · Gear Vendors overdrive',hp:'3,000+ hp (reported hub dyno)',ecu:'FuelTech FT700',best:'6.1918 s average · 2016 Drag Week (older BBC setup)',
 sources:[src('HOT ROD · 2026 Hemi conversion','https://www.hotrod.com/features/jeff-lutz-noonan-hemi-mad-max-camaro-drag-week'),src('HOT ROD · 2026 Mad Max ownership','https://www.hotrod.com/features/rick-ware-racing-acquires-mad-max-camaro-drag-week-jeff-lutz')],
 sim:{hp:3400,weight:2650,typical:6.18,potential:5.96,consistency:.84,reliability:83,mph:245,traction:'Big slick',elite:true}},
'drw-023-craig-miller':{
 snapshot:'2026 build / user-supplied details',engine:'SMX billet V8',builder:'Steve Morris Engines',power:'Turbocharged',sources:[src('Devin Vanderhoof · Craig Miller build','https://www.youtube.com/watch?v=VtS2gWUmxls')],
 note:'User described low-six to five-second potential; no event record assigned.',
 sim:{hp:3300,weight:2700,typical:6.24,potential:5.969,consistency:.82,reliability:78,mph:239,traction:'Big slick',elite:true}},
'drw-011-michael-westberg':{
 snapshot:'2026 Camaro',engine:'Billet LS V8',builder:'ACE Racing Engines',power:'Twin Precision turbos',best:'4.05 s eighth-mile · 2026 Sweden Street Week',
 sources:[src('HOT ROD · Street Week Sweden 2026','https://www.hotrod.com/features/michael-westberg-wins-sweden-street-week-1967-camaro')],
 sim:{hp:2700,weight:2650,typical:6.48,potential:6.22,consistency:.88,reliability:89,mph:224,traction:'Big tire',elite:false}},
'drw-012-magnus-frost':{
 snapshot:'2022 rebuilt Ascona · later turbo configuration',engine:'540 ci BBC',builder:'Pro Line Racing',power:'Twin Precision 94 mm',trans:'M&M Transmission 2-speed TH400',ecu:'FuelTech FT600',best:'6.43 s · 2019 Drag Week (previous chassis)',
 sources:[src('HOT ROD · Ascona rebuild','https://www.hotrod.com/features/magnus-frost-opel-ascona-hot-rod-drag-week-2022')],
 note:'The original 1973 nitrous car and the rebuilt turbo Ascona differ; exact later body year is not confirmed.',
 sim:{hp:2600,weight:2450,typical:6.68,potential:6.37,consistency:.80,reliability:80,mph:220,traction:'Big tire',elite:false}},
'drw-013-niklas-linrin':{
 snapshot:'2026 Sick Week Firebird',engine:'540 ci BBC',power:'Twin Garrett G57',best:'6.49 s average at 206 mph · 2026 Sick Week',
 sources:[src('Garrett Motion · 2026 Sick Week winner','https://www.garrettmotion.com/news/newsroom/article/sick-week-2026-crowns-a-champion-niklas-linrin-wins-unlimited/')],
 sim:{hp:2600,weight:2850,typical:6.43,potential:6.26,consistency:.90,reliability:91,mph:210,traction:'Big tire',elite:false}},
'drw-015-nick-cryer':{
 snapshot:'2026 1933 Coupe',engine:'427 ci LS',builder:'Borowski Race Engines',power:'Twin VS Racing 80 mm',trans:'Coan Engineering TH400',hp:'2,000+ hp (reported)',ecu:'Holley Dominator',best:'6.847 s average · 2026 Drag Week',
 sources:[src('HOT ROD · Drag Week 200 mph club','https://www.hotrod.com/events/2026-hot-rod-drag-week-200-mph-club-new-members')],
 sim:{hp:2100,weight:2500,typical:6.88,potential:6.61,consistency:.85,reliability:83,mph:200,traction:'Big tire',elite:false}},
'drw-016-timothy-blythe':{
 snapshot:'2023 revised Triumph (later changes unverified)',engine:'383 ci LS',power:'Twin BorgWarner 66 mm',trans:'4L80E automatic',tires:'235 drag radials (2023)',sources:[src('Sick The Magazine · Triumph rebuild','https://www.sickthemagazine.com/news/timothy-blythes-triumph-re-defines-the-ls-swap')],
 note:'1964 is the year in this feature; later event results differ. Keep the existing catalog year until confirmed.',
 sim:{hp:1250,weight:2450,typical:7.35,potential:7.04,consistency:.78,reliability:79,mph:184,traction:'Small radial',elite:false}},
'drw-017-shaun-skipper':{
 snapshot:'2026 1954 Corvette',engine:'536 ci BBC',builder:'Steve Morris Engines',power:'Twin turbo',best:'6.832 s; 6.9613 s average · 2026 Drag Week',
 sources:[src('HOT ROD · 2026 Drag Week 200 mph club','https://www.hotrod.com/events/2026-hot-rod-drag-week-200-mph-club-new-members')],
 sim:{hp:2300,weight:2800,typical:6.91,potential:6.70,consistency:.86,reliability:84,mph:201,traction:'Big tire',elite:false}},
'drw-018-joel-kerr':{
 snapshot:'2026 Aston Martin Vantage',engine:'521 ci Noonan billet Hemi',builder:'Noonan Race Engineering',assembler:'Joe Woods / Big3 Racing',power:'Twin HPT 94 mm',hp:'2,500 wheel hp (reported hub dyno)',tires:'Mickey Thompson Bubba Radials',ecu:'Holley Dominator',
 sources:[src('HOT ROD · Aston Martin Vantage build','https://www.hotrod.com/events/1990-aston-martin-vantage-hot-rod-drag-week-2026-twin-turbo-hemi')],
 sim:{hp:2850,weight:2950,typical:6.65,potential:6.43,consistency:.78,reliability:77,mph:219,traction:'Big radial',elite:false}},
'drw-020-scott-mueller':{
 snapshot:'2023 3-window Ford',engine:'406 ci SBC',power:'Whipple 8.3 L supercharger',trans:'TH400 · Gear Vendors overdrive',tires:'Hoosier 33 × 18.5 DOT',ecu:'Big Stuff 3',best:'8.58 s; 8.68 s average · 2023 Sick Week',
 sources:[src('Sick The Magazine · Mueller Ford','https://www.sickthemagazine.com/news/taking-a-1934-ford-on-the-ultimate-road-trip-as-drag-and-drive-first-timers-take-on-sick-week')],
 sim:{hp:950,weight:2850,typical:8.55,potential:8.45,consistency:.87,reliability:89,mph:158,traction:'Big tire',elite:false}},
'drw-024-brett-lasala':{
 snapshot:'2025 Snot Rocket 3.0',engine:'Coyote V8',power:'Twin turbo',tires:'Drag radials',hp:'2,900 hp build target (2024)',weight:'2,800 lb build target (2024)',best:'6.07 s at 236 mph · 2025 Sick Week',
 sources:[src('Brett LaSala Racing · build targets','https://brettlasala.com/blogs/news/behind-the-scenes-of-snot-rocket-3-0-build-with-matt-and-mark'),src('PRI · Sick Week 2025 results','https://performanceracing.com/magazine/industry-news/01-30-2025/new-world-records-set-during-2025-sick-week')],
 note:'Earlier Snot Rocket 2.0 component details are not assumed to carry over.',
 sim:{hp:2900,weight:2800,typical:6.25,potential:5.963,consistency:.88,reliability:85,mph:234,traction:'Small radial',elite:true}}
};
// v0.54 reference snapshots. All simulated values are separate from reported facts.
const result25=src('HOT ROD · 2025 Drag Week final results','https://d2kde5ohu8qb21.cloudfront.net/files/68cdfdd1e1f94400027f9a0a/hotrod-drag-week-day-5-results.pdf');
const pace25=src('Drag Drive Repeat · 2025 event averages','https://www.dragdriverepeat.com/fastest1002025');
const sick26=src('Sick The Magazine · 2026 Drag Week results','https://www.sickthemagazine.com/news/drag-week-2026-day-5');
const game=(hp,weight,typical,potential,consistency,reliability,mph,traction='Big slick')=>({hp,weight,typical,potential,consistency,reliability,mph,traction,elite:false});
const ironProfiles={
 'drw-025-alex-taylor':{snapshot:'2023–2026 1955 Chevrolet 210',best:'6.7523 s average · Sick Summer 2026',sources:[src('Sick The Magazine · 1955 Chevy build','https://www.sickthemagazine.com/news/alex-taylor-prepares-for-consistent-6-second-passes-from-her-55-chevrolet'),src('Dragzine · 2026 Sick Summer','https://www.dragzine.com/features/sick-summer-2026-results-dave-schroeder-alex-taylor-and-steve-morris-lead-drag-and-drive-winners/')],power:'Twin turbo',sim:game(2700,3500,6.77,6.48,.90,91,215)},
 'drw-026-steve-morris':{snapshot:'2023 Boostmaster wagon',engine:'572 ci SMX',builder:'Steve Morris Engines',power:'Twin 98 mm turbos',best:'6.82 s at 215 mph · 2022 Sick Week',sources:[src('Sick The Magazine · Boostmaster build','https://www.sickthemagazine.com/news/steve-morris-and-the-worlds-quickest-wagon-aiming-for-5-second-time-slips-in-2023'),pace25],note:'Event listings also identify the wagon as a Buick Roadmaster; retaining the team feature’s Caprice identification.',sim:game(3200,4000,6.76,6.45,.88,87,218)},
 'drw-029-graham-hayes':{snapshot:'2025 twin-turbo Nova',engine:'Big-block Chevrolet',builder:'PAR Engines',power:'Twin turbo',tires:'True 10.5-inch tires',best:'6.287 s at 224.62 mph · 2025 Drag Week',sources:[src('HOT ROD · Hayes build and pass','https://www.hotrod.com/events/graham-hayes-day-1-repairs'),result25],sim:game(3000,3250,6.47,6.22,.86,84,225,'Small slick')},
 'drw-027-les-smith':{snapshot:'2026 Camaro',power:'Bullseye turbocharged',best:'6.8608 s average · 2026 Sick Week',sources:[src('Bullseye Power · class winner recap','https://www.youtube.com/watch?v=etdLrPGJE2k'),sick26,pace25],sim:game(2850,3450,6.79,6.47,.90,90,214)},
 'drw-032-will-fair':{snapshot:'2025 solid-red RedBull Bel Air',engine:'565 ci BBC',power:'Twin Precision 88 mm',trans:'Rossler TH400 · Neal Chance converter',best:'6.713 s at 210.77 mph · 2025 Drag Week Day 1',sources:[src('Sick The Magazine · RedBull build','https://www.sickthemagazine.com/news/the-fresh-56-bel-air-a-twin-turbo-chevy-targets-sick-week-2025'),src('2025 Drag Week day one results','https://static1.squarespace.com/static/6091af459b0fad6257d33712/t/68c8ca9ed300ea54aa94237e/1757989534217/dragweek2025dayone.pdf')],sim:game(2500,3500,6.84,6.56,.84,86,210)},
 'drw-v024-david-armentrout':{snapshot:'2025 green Chevy II',power:'Twin turbo',best:'6.827 s best submitted pass; 7.0258 s average · 2025 Drag Week',sources:[src('HOT ROD · 1967 Chevy II','https://www.hotrod.com/features/david-armentrout-1967-chevy-ii-nova-drag-week-redemption'),result25,sick26],sim:game(2600,3250,6.85,6.62,.89,90,207)},
 'drw-v024-shayne-propst':{snapshot:'2023–2025 blue/white Nova',best:'6.961 s · 2025 Sick Week day one',sources:[src('Sick The Magazine · Redwood Rally winner','https://chimes-trombone-c28x.squarespace.com/news/the-first-redwood-rally-completed-on-west-coast-propst-ballard-and-mendonca-among-the-class-winners'),src('Drag Illustrated · 2025 Sick Week day one','https://dragillustrated.com/reigning-champion-brett-lasala-leads-day-one-of-sick-week-2025/')],sim:game(2300,3150,6.96,6.71,.86,87,206)},
 'drw-046-david-diehl':{snapshot:'2025 Phoenix; 2026 results',engine:'400 ci LS Next (2025)',power:'Bullseye 110 mm turbo (2025)',best:'6.7293 s average · 2026 Sick Summer',sources:[src('Engine Builder · LS Next', 'https://www.youtube.com/watch?v=xAKkhfmoMeU'),src('HOT ROD · 2025 Phoenix', 'https://www.hotrod.com/events/diehl-crash-mustang'),src('Dragzine · Sick Summer 2026','https://www.dragzine.com/features/sick-summer-2026-results-dave-schroeder-alex-taylor-and-steve-morris-lead-drag-and-drive-winners/')],note:'Later SML configuration not represented by 2025 component details.',sim:game(2450,3100,6.76,6.49,.86,86,205,'Small radial')},
 'drw-030-nick-rinehart':{snapshot:'2026 1967 Nova',engine:'540 ci BBC',power:'Twin turbo',hp:'2,700 hp (reported)',best:'7.17 s average · 2026 Drag Week',sources:[src('HOT ROD · 2026 Nova build','https://www.hotrod.com/features/nick-rinehart-2700-hp-1967-chevy-nova-drag-week-2026'),pace25],sim:game(2700,3350,6.94,6.64,.92,92,208,'Small radial')},
 'drw-v024-sheldon-root':{snapshot:'2024 Acadian small-tire entry',tires:'235/8.5 class (2024)',sources:[src('Sick The Magazine · Acadian 2024','https://www.sickthemagazine.com/news/small-tire-contender-sheldon-root-making-some-big-changes-for-2024-season-will-start-at-sick-week')],note:'Existing game Ultimate Iron assignment retained; real event class and configurations vary. Specific quarter-mile record awaiting verification.',sim:game(2300,3050,6.85,6.59,.81,82,204,'Small radial')},
 'drw-v024-doug-cook':{snapshot:'2024–25 1972 Nova',engine:'Gen V LT',builder:'Harrell Engine & Dyno',power:'Twin Garrett 79 mm (2024)',best:'6.852 s at 207.78 mph · 2025 Sick Week',sources:[src('Sick The Magazine · Nova 2024 test','https://chimes-trombone-c28x.squarespace.com/news/doug-cooks-1972-nova-clocks-a-700-at-202-mph-blast-in-testing'),src('Drag Illustrated · 2025 Sick Week day one','https://dragillustrated.com/reigning-champion-brett-lasala-leads-day-one-of-sick-week-2025/')],sim:game(2350,3400,6.87,6.57,.83,83,207,'Small radial')},
 'drw-v024-glenn-hunter':{snapshot:'2024 red-and-white Bel Air',engine:'540 ci BBC (2019 report)',power:'Twin BorgWarner 88 mm',trans:'TH400',ecu:'Haltech Nexus R5',best:'7.0178 s average · 2025 Sick Week',sources:[src('Dragzine · Bel Air feature','https://www.dragzine.com/features/sick-weeks-sickest-glenn-hunters-gorgeous-1956-chevy-bel-air/'),src('Dragzine · 2019 setup','https://www.dragzine.com/event-coverage/race-coverage-the-24th-annual-world-cup-finals-import-vs-domestic/'),pace25],sim:game(2400,3550,6.94,6.67,.90,92,207)},
 'drw-v024-alan-whitaker':{snapshot:'2023 Greenie Monte Carlo',engine:'572 ci SMX',builder:'Steve Morris Engines',power:'Twin Precision 94 mm',ecu:'Holley EFI',hp:'4,000+ hp (reported)',weight:'Over 4,000 lb (reported)',best:'6.98 s at 205 mph · Sick Summer',sources:[src('HOT ROD · Greenie build','https://www.hotrod.com/features/hot-rod-drag-week-2023-monte-carlo-street-machine'),src('HOT ROD · six-second Monte Carlo','https://www.hotrod.com/events/1972-chevy-monte-carlo-hot-rod-drag-week-2023')],sim:game(4050,4150,6.99,6.73,.86,86,209)},
 'drw-54-joe-barry':{snapshot:'Historic Creamsicle',engine:'Big-block Chevrolet',power:'Twin turbo',weight:'3,400 lb (2015 reported)',best:'High-six-second passes at over 200 mph (2015 report)',sources:[src('HOT ROD · Creamsicle history','https://www.hotrod.com/events/joe-barry-brings-style-and-speed-to-drag-week-with-creamsicle'),src('HOT ROD · 2015 combination','https://www.hotrod.com/news/trick-or-treat-with-joe-barrys-hugger-orange-twin-turbo-1956-bel-air-at-drag-weekend-2015')],sim:game(2550,3400,6.96,6.64,.88,91,210),look:['tri5','#df721f','#f0e6cf','tri5','none','big','chrome','#f0e6cf']},
 'drw-54-steven-spiess':{snapshot:'1969 blue Nova · documented historical Kaase engine',engine:'565 ci Ford Boss-style V8',builder:'Jon Kaase',power:'Twin turbo',best:'6.796 s best submitted; 7.0968 s average · 2025 Drag Week',sources:[src('BangShift · Kaase V8 Nova','https://bangshift.com/bangshift1320/steve-spiess-has-a-565ci-twin-turbo-ford-boss-engine/'),result25],sim:game(2500,3250,6.92,6.62,.88,88,210),look:['nova72','#194da0','#194da0','solid','lip','big','chrome']},
 'drw-54-chris-ingle':{snapshot:'2025 blue Nova',best:'8.371 s best submitted; 8.6562 s average · 2025 Drag Week',sources:[result25],note:'Mechanical details not yet verified; image is based on entry-sheet model and color.',sim:game(1150,3300,8.47,8.25,.90,91,161),look:['nova','#21589c','#21589c','solid','none','big','chrome']},
 'drw-54-neil-torbett':{snapshot:'2025 red/multicolor F-100',best:'8.587 s best submitted; 8.7614 s average · 2025 Drag Week',sources:[result25],note:'Mechanical details not yet verified; image is based on entry-sheet model and color.',sim:game(1200,3675,8.66,8.40,.89,90,161),look:['s10','#b91e28','#e9d6b1','pinstripe','none','big','chrome']},
 'drw-54-jessie-harris':{snapshot:'2025 official results list 1980 C10; 2026 feature lists 1975',engine:'Cummins diesel',trans:'48RE · Goerend converter',best:'8.991 s best submitted; 9.6694 s average · 2025 Drag Week',sources:[result25,src('Diesel Army · C10 build','https://www.dieselarmy.com/features/family-heirloom-full-tilt-jessie-harriss-cummins-powered-1975-chevy-c10/')],note:'Model year follows the event results pending confirmation. Included in the simplified game class based on its actual Drag Week Ultimate Iron entry.',sim:game(1250,4350,9.41,8.95,.85,89,147),look:['s10','#d86d21','#f2e5d0','upper','none','big','chrome','#d86d21']},
 'drw-54-carl-stancell':{snapshot:'2023 ProBlazer; black 1984 S10 Blazer',engine:'5.3 L LS',power:'Twin turbo',trans:'TH400',tires:'275 radial',best:'8.17 s pass · 2021 Drag Week (prior setup)',sources:[src('Sick The Magazine · ProBlazer rebuild','https://www.sickthemagazine.com/news/stancell-ready-to-blaze-the-comeback-trail'),src('2025 Sick Week results','https://static1.squarespace.com/static/6091af459b0fad6257d33712/t/6799879df142962bf6366370/1738114973712/sickweekdayone2025.pdf')],sim:game(1250,3400,8.43,8.05,.85,88,163,'Small radial'),look:['wagon','#17191b','#b12931','pinstripe','none','small','chrome']}
};
for(const [id,p] of Object.entries(ironProfiles))profiles[id]={introduced:54,...p};

const iron=['alex-taylor','steve-morris','graham-hayes','les-smith','will-fair','david-armentrout','shayne-propst','david-diehl','nick-rinehart','sheldon-root','doug-cook','glenn-hunter','alan-whitaker','joe-barry','steven-spiess','chris-ingle','neil-torbett','jessie-harris','carl-stancell'];
const classes={
 Unlimited:{description:'The premier open-build class for Pro Mods and extensively modified street-driven race cars.',planned:19},
 'Ultimate Iron':{description:'Production-bodied drag-and-drive cars. Our simplified class includes suitable Heavy Metal, Modified and Pro Street builds.',planned:23},
 'Small Tire':{description:'High-powered cars restricted to narrow rear tires; traction and setup are key.',planned:12},
 'Naturally Aspirated':{description:'No turbochargers, superchargers or nitrous.',planned:12},
 'Stick Shift':{description:'Manual transmissions only; driver shift timing matters.',planned:12},
 Street:{description:'Street-oriented builds with less extensive racing modifications.',planned:12}
};
function classFor(driver,car){return ['drw-002-bryant-goldstone-javelin','drw-003-bryant-goldstone-chevelle','drw-531-larson-nova','drw-531-lutz-bel-air','drw-124-tom-bailey-1'].includes(car?.id)||iron.includes(driver.id)?'Ultimate Iron':'Unlimited'}
root.DRWRoster={profiles:Object.freeze(profiles),classFor,classes};
})(typeof window!=='undefined'?window:globalThis);
