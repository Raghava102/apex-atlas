# Apex Atlas

A browser racing game with 20 original vehicles and 18 routes inspired by real places. No real manufacturer names, badges or designs are used. Vehicles, wheels and foliage are modelled by scripts in Blender (`art/`); scenery and sound are generated in code.

    npm install
    npm run dev      # play locally
    npm test         # white-box tests
    npm run build && npx vite preview --port 4173
    npm run e2e -- http://127.0.0.1:4173/   # black-box tests (needs Chrome: npx playwright install chromium)

## Version 2 features

- **Private rooms** for up to 10 drivers: 6-character code or invite link, route, direction, mode, laps, season, start time, class, player limit, contact and lock settings. Players connect directly (WebRTC); PeerJS only introduces them. The host relays, so the room closes when the host leaves.
- **Free roam** on every map, with open terrain, traffic on roads and 8 places to find per map.
- **Seasons**: Vasanta, Grishma, Varsha, Sharad, Hemant, Shishira (India) and Haru, Tsuyu, Natsu, Aki, Fuyu (Japan). They change grip, puddles, snow, foliage, light and sound.
- **Real roads**: choose a preset or two points; the road line and terrain are fetched live from Mapbox, with satellite ground when the account allows raster tiles. Set `VITE_MAPBOX_TOKEN` to use your own public token.
- **Graphics** levels Low, Medium, High and Ultra, chosen automatically per device. Wet-road and paint reflections in the race; true path tracing for garage photos.
- **Sound** synthesised live: engine firing order and turbo, wind, rain, splashes, leaves, waterfalls, birds, traffic with Doppler.

Rebuild the art with Blender's Python module: `node art/dump.mjs designs.json`, `python art/body.py designs.json public/cars` (road-car skins), `python art/build.py designs.json out` (road-car bodies), `python art/cars.py designs.json out` (race cars and bikes), `python art/rocks.py out` (rock faces), `python art/nature.py out`, `sh art/pack.sh out public/models`.

Room tests need a local introducer: `npx peerjs --port 9100 --path /`, then build with `VITE_SIGNAL=127.0.0.1:9100`. Set `NO_ROOMS=1` to skip them.

## Credits

- Leaf, bark, grass, soil and stone textures and tree generation: [EZ-Tree](https://github.com/dgreenheck/ez-tree) by Daniel Greenheck, MIT licence (`public/licences/ez-tree.txt`).
- Rebuild them with `python art/photo.py`, `node art/grow.mjs`, `python art/sheets.py` and `sh art/pack.sh`.

## Vehicles

Figures are measured from the game's own physics.

### JDM

Japanese-market coupes and hatches. Light, tunable, honest at the limit.

| Vehicle | Engine | Drive | Power | Weight | Top speed | 0-100 km/h | Quarter mile | Character |
|---|---|---|---|---|---|---|---|---|
| Kaida RS-6 | 2.6 L twin-turbo inline-6 | AWD | 370 hp | 1540 kg | 274 km/h | 3.30 s | 11.44 s | All-wheel drive. Pulls itself straight out of slow corners. |
| Hoshi Sprint 86 | 1.6 L NA inline-4 | RWD | 158 hp | 940 kg | 205 km/h | 5.48 s | 13.82 s | Little power, less weight. The best teacher on a downhill. |
| Tsubame VX | 1.3 L twin-turbo rotary | RWD | 276 hp | 1260 kg | 250 km/h | 4.62 s | 12.67 s | Perfect 50:50 balance and a sudden second turbo. |
| Raijin Type-S | 2.0 L turbo inline-4 | FWD | 315 hp | 1430 kg | 258 km/h | 5.32 s | 13.20 s | Front-drive. Trail the brake to turn it, then be patient. |
| Akuma Z6 | 3.0 L twin-turbo inline-6 | RWD | 400 hp | 1510 kg | 281 km/h | 4.77 s | 12.43 s | Big torque through the rear tyres. Respect third gear. |

### Supercar

Mid- and front-engined road cars with real aero and carbon brakes.

| Vehicle | Engine | Drive | Power | Weight | Top speed | 0-100 km/h | Quarter mile | Character |
|---|---|---|---|---|---|---|---|---|
| Vespera V10 | 5.2 L NA V10 | RWD | 632 hp | 1420 kg | 317 km/h | 3.34 s | 10.43 s | Mid-engined and razor sharp. Lives above 6,000 rpm. |
| Corvane GT-S | 4.0 L NA flat-6 | RWD | 518 hp | 1430 kg | 303 km/h | 3.01 s | 10.51 s | Engine behind the axle: huge traction, light nose. |
| Monarca 8T | 3.9 L twin-turbo V8 | RWD | 711 hp | 1435 kg | 327 km/h | 3.25 s | 10.19 s | Fastest-accelerating supercar here once the tyres hook up. |
| Aurelio V12 | 6.5 L NA V12 | RWD | 789 hp | 1630 kg | 328 km/h | 3.83 s | 10.80 s | Front-engined grand tourer. Long, stable, very loud. |

### Hypercar

Extreme power, active aero and one endurance prototype.

| Vehicle | Engine | Drive | Power | Weight | Top speed | 0-100 km/h | Quarter mile | Character |
|---|---|---|---|---|---|---|---|---|
| Zephyrion W16 | 8.0 L quad-turbo W16 | AWD | 1578 hp | 1980 kg | 460 km/h | 2.39 s | 8.69 s | Built for the salt. The top-speed king. |
| Helix One | 4.0 L twin-turbo V8 hybrid | AWD | 1322 hp | 1420 kg | 393 km/h | 2.26 s | 8.39 s | Road-legal downforce. Hybrid torque fills every gap. |
| Volta Nyx | Quad-motor electric | AWD | 1877 hp | 2150 kg | 419 km/h | 2.32 s | 8.49 s | One gear, instant torque, unaffected by altitude. Heavy under braking. |
| Sarrus LM-H | 3.5 L twin-turbo V6 hybrid | RWD | 697 hp | 1080 kg | 322 km/h | 3.10 s | 9.76 s | Endurance prototype. Made for the 24-hour circuit. |

### Formula

Open-wheel single-seaters. Downforce does the cornering, so carry speed.

| Vehicle | Engine | Drive | Power | Weight | Top speed | 0-100 km/h | Quarter mile | Character |
|---|---|---|---|---|---|---|---|---|
| Arrowhead A26 | 1.6 L turbo V6 hybrid | RWD | 1006 hp | 800 kg | 338 km/h | 2.51 s | 8.42 s | Low drag, strongest engine. Quick on the long straights. |
| Cygnet C9 | 1.6 L turbo V6 hybrid | RWD | 972 hp | 800 kg | 324 km/h | 2.40 s | 8.35 s | High downforce. Untouchable in fast sweepers. |
| Meridian V10 | 3.0 L NA V10 | RWD | 898 hp | 620 kg | 330 km/h | 2.53 s | 8.37 s | Old-school V10. Featherweight, 18,500 rpm, no hybrid help. |

### GP bike

Prototype racing motorcycles. Savage acceleration, long braking zones.

| Vehicle | Engine | Drive | Power | Weight | Top speed | 0-100 km/h | Quarter mile | Character |
|---|---|---|---|---|---|---|---|---|
| Kestrel RR-V4 | 1000 cc V4 | RWD | 287 hp | 237 kg | 340 km/h | 2.50 s | 8.79 s | Top-speed weapon with a long wheelbase feel. |
| Oniwa 1000R | 1000 cc inline-4 | RWD | 272 hp | 232 kg | 332 km/h | 2.37 s | 8.63 s | Smooth power and the most corner speed of the litre bikes. |
| Falcata GP4 | 1000 cc 90° V4 | RWD | 282 hp | 235 kg | 337 km/h | 2.66 s | 8.99 s | Winglets keep the nose down off slow corners. |
| Naga 765 | 765 cc triple | RWD | 139 hp | 215 kg | 279 km/h | 2.41 s | 9.27 s | Half the power, easier to ride. Start here on two wheels. |

## Routes

| Route | Place | Type | Length | Width | Corners | Climb | Steepest | Events |
|---|---|---|---|---|---|---|---|---|
| Tokyo Bay Climb | Tokyo, Japan | Point-to-point road (up and down) | 7.59 km | 11.4 m | 12 | 140 m | 4.5% | Time trial, Touge duel, Free roam |
| Akagane Pass | Gunma, Japan | Point-to-point road (up and down) | 3.71 km | 7.2 m | 18 | 207 m | 7.6% | Time trial, Touge duel, Free roam |
| Sarre 24 | Pays de la Loire, France | Endurance circuit | 13.18 km | 12.5 m | 23 | 23 m | 1.7% | 24-hour race, Race, Time trial, Free roam |
| Nilgiri Thirty-Six | Tamil Nadu, India | Point-to-point road (up and down) | 6.41 km | 6.8 m | 42 | 469 m | 9.0% | Time trial, Touge duel, Free roam |
| Araku Ghat | Andhra Pradesh, India | Point-to-point road (up and down) | 6.53 km | 7.4 m | 20 | 285 m | 6.0% | Time trial, Touge duel, Free roam |
| Changla High Road | Ladakh, India | Point-to-point road (up and down) | 5.91 km | 7 m | 15 | 291 m | 6.5% | Time trial, Touge duel, Free roam |
| Deccan International | Uttar Pradesh, India | Circuit | 5.12 km | 14 m | 25 | 36 m | 6.3% | Race, Time trial, Free roam |
| Coromandel Circuit | Tamil Nadu, India | Circuit | 3.72 km | 11 m | 17 | 4 m | 0.4% | Race, Time trial, Free roam |
| Hyderabad Lakeside | Telangana, India | Street circuit | 2.83 km | 10.5 m | 15 | 5 m | 0.8% | Race, Time trial, Free roam |
| Quarter Mile International | Texas, USA | Drag strip | 0.40 km | 18 m | 0 | 0 m | 0.0% | Drag race, Free roam |
| Aerodrome 1000 | Lincolnshire, England | Drag strip | 1.00 km | 24 m | 0 | 0 m | 0.0% | Drag race, Free roam |
| Rann Salt Speedway | Gujarat, India | Top-speed run | 8.40 km | 34 m | 0 | 0 m | 0.0% | Top speed, Free roam |
| Saxony Velocity Straight | Lower Saxony, Germany | Top-speed run | 6.50 km | 15 m | 0 | 0 m | 0.0% | Top speed, Free roam |
| Eifel Forest Ring | Rhineland-Palatinate, Germany | Circuit | 12.35 km | 9.4 m | 37 | 170 m | 7.5% | Race, Time trial, Free roam |
| Port Azur | Côte d’Azur, France | Street circuit | 3.34 km | 10 m | 19 | 40 m | 11.0% | Race, Time trial, Free roam |
| Lombardy Royal Park | Lombardy, Italy | Circuit | 5.76 km | 12 m | 18 | 10 m | 1.3% | Race, Time trial, Free roam |
| Stella Alpina Pass | South Tyrol, Italy | Point-to-point road (up and down) | 4.56 km | 6.9 m | 24 | 323 m | 9.0% | Time trial, Touge duel, Free roam |
| Southern Cape GP | Victoria, Australia | Circuit | 4.44 km | 13 m | 20 | 26 m | 2.7% | Race, Time trial, Free roam |

### Descriptions, surfaces and safety

**Tokyo Bay Climb.** Elevated expressway at night, from the bay-side docks up through the towers to the hill districts. Fast, wide sweepers and one spiral ramp. Surface: Sealed expressway, dry. Safety: Continuous concrete barrier, lit throughout, 3.8 m lanes.

**Akagane Pass.** A cedar-lined touge with a famous run of five linked hairpins. Short straights, constant rhythm. Surface: Smooth mountain asphalt. Safety: Double guardrail on the drop side, chevrons at every hairpin.

**Sarre 24.** Endurance circuit with a 5 km straight broken by two chicanes. Race it through a compressed day and night with fuel and tyre stops. Surface: Part permanent circuit, part public road. Safety: Gravel and grass run-off, triple-height armco, two chicanes on the long straight.

**Nilgiri Thirty-Six.** Thirty-six numbered hairpins up through eucalyptus and tea. First and second gear work, with steep gradients. The hardest descent in the game. Surface: Ghat road asphalt with patched sections. Safety: Black-and-white painted parapet stones, widened hairpins, hairpin number boards.

**Araku Ghat.** Eastern Ghats road from the plains to the coffee slopes. Flowing third-gear bends, short bridges and a handful of tight hairpins. Surface: Two-lane state highway, damp in the shade. Safety: Painted parapets on the valley side, convex-corner sight lines, marked centre line.

**Changla High Road.** A pass above 5,000 m. Thin air costs naturally aspirated engines about 40% of their power; electric cars lose nothing. Surface: Cold, dusty asphalt. Safety: Whitewashed edge stones, wide passing bays, gentle hairpin radii.

**Deccan International.** Modern grand-prix circuit: a 1.1 km back straight, a banked right-hander that seems never to end, and 20 m of elevation change. Surface: Grade-one race asphalt, dusty off line. Safety: Asphalt and gravel run-off, tyre-backed barriers, 14 m minimum width.

**Coromandel Circuit.** Flat, flowing national circuit near the coast. The home of Indian bike racing, with quick direction changes. Surface: Abrasive club-circuit asphalt. Safety: Sand traps, tyre walls, 11 m width.

**Hyderabad Lakeside.** Temporary street circuit around the lake at dusk. Ninety-degree corners, walls close by, one long lakeside blast. Surface: City asphalt, painted lines and light bumps. Safety: Concrete walls with debris fencing, two chicanes, street-legal kerbs.

**Quarter Mile International.** Two lanes, a countdown tree and 402 metres. Reaction time counts, jumping the green does not. Surface: Prepared concrete with traction compound. Safety: Walled lanes, 1 km shutdown area, sand trap.

**Aerodrome 1000.** A standing kilometre on a retired runway. Long enough for hypercars to pass 350 km/h. Surface: Grooved runway concrete. Safety: 40 m of paved width, 1.9 km stopping distance.

**Rann Salt Speedway.** Eleven dead-straight kilometres of white salt. Loose underfoot, so feed the power in gently. Surface: Graded, compacted salt. Safety: Unobstructed for 100 m each side, 3 km braking zone.

**Saxony Velocity Straight.** Closed test road with a single flat-out kink. The best place to find a true top speed. Surface: High-speed test asphalt. Safety: Three lanes, double armco, 2.2 km braking zone.

**Eifel Forest Ring.** Twelve kilometres of forest with blind crests and a 150 m climb. Learn it in sections. Surface: Bumpy, old-school asphalt. Safety: Continuous armco, short grass verge, marshal posts.

**Port Azur.** Harbour-side street race with a 40 m climb to the square and a tight hairpin back down. Patience beats power. Surface: Polished city asphalt. Safety: Tecpro-style barriers, armco, slow corners by design.

**Lombardy Royal Park.** The temple of speed: four long straights, three chicanes and a final parabola. Low aero wins. Surface: Fast, smooth race asphalt. Safety: Deep gravel traps, three speed-reducing chicanes.

**Stella Alpina Pass.** Twenty hairpins stacked up a bare alpine wall. You can see the next six from every one. Surface: Weathered alpine asphalt. Safety: Stone walls on the drop side, 15 m hairpin radii.

**Southern Cape GP.** Clifftop circuit above the ocean, all long, fast bends. Made for motorcycles. Surface: Grippy, fast race asphalt. Safety: Wide grass run-off, air-fence in bike braking zones.

## Events

- **Time trial:** Race the clock and your own ghost. Leaving the track voids the lap.
- **Race:** Standing start against seven rivals in the same class.
- **Touge duel:** One rival, one road. First to the end wins.
- **24-hour race:** A full day and night in 12 minutes. Manage fuel and tyres, and pit.
- **Drag race:** Wait for green. Elapsed time and trap speed decide it.
- **Top speed:** One run to set your highest speed.
- **Free roam:** No clock and no rivals.

## Adding content

- A vehicle is one line in `src/sim/vehicles.js`: power, redline, weight, gearing, aero, grip and a body style. The garage, rivals and tests pick it up automatically.
- A route is one entry in `src/sim/tracks.js`: straights and bends for a road, or corner points and a length for a circuit. The tests reject routes that overlap, are too narrow, too tight or too steep.

## Expansion plan

1. **Next:** wet weather, traffic on public roads, steering-wheel support, two or three vehicles per class.
2. **Then:** online leaderboards that replay the driver's inputs on a server to check each time, plus friend rooms.
3. **Later:** career events and unlocks, more routes (a wet-season Western Ghats road, a Himalayan valley road, an Andean pass, a Gulf street circuit), livery editor.
