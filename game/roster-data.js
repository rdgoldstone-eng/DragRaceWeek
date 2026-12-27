(function(root){
'use strict';
// Real-world reference fields are deliberately distinct from fictional simulation
// values. Null means not verified for this particular car/configuration.
const src=(title,url)=>({title,url});
const profiles={
'drw-001-bryant-goldstone-corvette':{
 snapshot:'Owner-family supplied build',engine:'SMX',builder:'Steve Morris Engines',assembler:'Brian Robbins',power:'Twin Stainless Diesel 98 mm',trans:'Rossler TH400 3-speed',tires:'Big slicks',hp:'3,500 hp (user supplied)',sources:[],note:'Owner-family specification; race weight and turbo model still to confirm.',
 sim:{hp:3500,weight:2800,typical:6.17,potential:5.945,consistency:.88,reliability:87,mph:243,traction:'Big slick',elite:true}},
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
const iron=['alex-taylor','steve-morris','graham-hayes','les-smith','will-fair','david-armentrout','shayne-propst','david-diehl','nick-rinehart','sheldon-root','doug-cook','glenn-hunter','alan-whitaker'];
const classes={
 Unlimited:{description:'The premier open-build class for Pro Mods and extensively modified street-driven race cars.',planned:19},
 'Ultimate Iron':{description:'Production-bodied drag-and-drive cars. Our simplified class includes suitable Heavy Metal, Modified and Pro Street builds.',planned:23},
 'Small Tire':{description:'High-powered cars restricted to narrow rear tires; traction and setup are key.',planned:12},
 'Naturally Aspirated':{description:'No turbochargers, superchargers or nitrous.',planned:12},
 'Stick Shift':{description:'Manual transmissions only; driver shift timing matters.',planned:12},
 Street:{description:'Street-oriented builds with less extensive racing modifications.',planned:12}
};
function classFor(driver,car){return ['drw-002-bryant-goldstone-javelin','drw-003-bryant-goldstone-chevelle'].includes(car?.id)||iron.includes(driver.id)?'Ultimate Iron':'Unlimited'}
root.DRWRoster={profiles:Object.freeze(profiles),classFor,classes};
})(typeof window!=='undefined'?window:globalThis);
