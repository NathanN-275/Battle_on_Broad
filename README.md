# Battle on Broad

A desktop browser zombie game set on Philadelphia’s Broad Street Line. Play all 22 main route stops, starting at Fern Rock and ending at NRG.

## Play locally

Open `index.html` in a desktop browser and select **Start Game**. You can also run `python3 -m http.server 8000` from the repository and open <http://localhost:8000>. Browser save data is usually stored separately for each URL. If you've unlocked more stops, select **Continue route** to resume at the furthest unlocked station.

| Action | Default |
| --- | --- |
| Move between lanes and along the street | WASD |
| Aim and attack | Mouse and left click |
| Reload the equipped weapon | R |
| Select a hotbar slot | 1–5 |
| Use a panel, exit, shop, perk machine, or health station | E |
| Pause or resume | Escape |

The pistol starts in slot 1 with 10 rounds loaded and 40 in reserve. The machete starts in slot 2. Ranged weapons and throwables start each station with a full magazine and four spare loads. Every reload draws from that weapon’s reserve. Use **Keybinds** in the header or pause menu to rebind actions and **Route map** to revisit unlocked stops. Progress and bindings are saved in the browser. Each stop opens its exit after you complete its objective. That could mean defeating a zombie quota, activating a panel, defending a generator until the timer runs out, or collecting a fuse and cable to combine at a workbench. Falling to zombies lets you retry the current station.

Each zombie kill awards 100 points. A melee kill awards 150. Approach a wall display to see the price and interact to buy its pictured weapon. Wall offers vary by station and stronger weapon classes cost more. The mystery box appears at stops 5, 9, 15, and 20. Spend 950 points and keep fighting for 10–15 seconds. Return and press **E** to collect the weapon. If your hotbar is full, select the slot you want to replace before pressing **E**. The exit stays closed while the box rolls.

A weapon purchase fills the first open hotbar slot or replaces the selected weapon when all five slots are full. Your points and weapons travel with you when you clear a station or switch stops on the route map. A retry restores the points and weapons you had when you entered the station.

Weapon upgrade stations appear at stop 5 and every 4–6 stops after that. Look for Upgrade on the route map. Spend 2,500 points to double the selected gun or melee weapon’s damage once. Replacing the weapon removes its upgrade.

Zombie health increases by 2–5% per stop, compounding from the first stop. Each attempt rolls an 8–16% power-up chance per kill and varies the odds of each pickup. Nuke is the rarest.

During generator defense, protect the 200 HP generator. Use **E** at the left stand to build a 100 HP auto-turret for 1,500 points. The right stand sells a 150 HP barrier for 500 points that absorbs generator damage. You can build each once per attempt. Zombies can destroy both.

After 15 seconds without damage, you recover 10 HP per second up to your maximum. Your remaining health carries across stops and is saved with your progress. Every stop has a health station near the entrance, marked by a white cross. Press **E** nearby to restore up to 50 HP for 250 points, up to a limit of 100 HP. A retry restores the health you entered with, within your current maximum.

## Hireable allies

Hire stops appear at stops 5, 10, 15, and 20. Each stop offers one randomly assigned fighter role for 1,500 points: a balanced rifle fighter, a close-range shotgun fighter, or a long-range shooter. The offer stays the same at that stop for your browser save. A hired fighter follows you, attacks nearby zombies, and keeps their remaining health as you travel. You can have one ally at a time. If the ally is killed, you can hire a replacement at a later hire stop.

## Optional rescues

Stops 6 (Erie), 10 (Cecil B. Moore), 15 (City Hall), and 22 (NRG) offer optional rescues. Press **E** near a survivor to have them follow you, then press **E** at the exit to extract them. Extract both survivors to earn a 500-point bonus once per stop. A survivor who dies stays dead when you retry or revisit the stop, and the bonus is forfeited. The main objective opens the exit regardless of rescue progress.

## Perks

Each stop has one or two color-coded vending machines along the back wall. Approach one and press **E** to buy its perk for 1,200 points. Active perks appear below the arena and carry across stations. You keep perks when a generator is destroyed. Dying clears them.

| Perk | Effect |
| --- | --- |
| Iron Tonic | Adds 50 to current and maximum health. |
| Quick Fizz | Shortens reload times by 35%. |
| Twin Shot | Shortens the firing interval by 25% and doubles bullet and pellet damage. |
| Cherry Circuit | Starting a reload damages and stuns nearby zombies. An emptier magazine makes the shock stronger. |
| Scavenger Brew | Defeated zombies can drop bonus points or reserve ammo. Walk over a drop to collect it. |
| Reserve Runner | Grants two extra spare loads per weapon. A partially loaded weapon automatically draws from its reserve after three seconds holstered. |

## Power-ups

Zombies sometimes drop power-ups. Walk over a power-up to activate it before it disappears after 15 seconds. The HUD shows the time remaining on active bonuses.

| Power-up | Effect |
| --- | --- |
| Max Ammo | Immediately refills the loaded ammo and reserves of every carried ranged weapon and throwable. |
| Double Points | Doubles points earned for 30 seconds. |
| Insta-Kill | Any damaging hit kills a zombie for 30 seconds, even through armor. |
| Nuke | Kills every living zombie in the station and delays new spawns. These kills count toward the quota. |

## Special zombies

| Zombie | First stop | What to watch for |
| --- | --- | --- |
| Sleeper | 4 · Wyoming | Lies still until you approach, shoot nearby, or hit it. |
| Spitter | 7 · Broad–Allegheny | Lobs acid at a marked spot and leaves a damaging pool. |
| Zombie dog | 8 · North Philadelphia | Rushes in, crouches briefly, and leaps to bite. Step out of its marked landing spot. |
| Stalker | 10 · Cecil B. Moore | Marks a landing spot before leaping. Change lanes during the windup. |
| Exploder | 12 · Fairmount | Bursts when killed or after its close-range fuse. The warning ring shows the blast radius. |
| Screamer | 16 · Walnut–Locust | Winds up a scream that can call up to two nearby walkers. |

The five archetypes are adapted from [Zombiepedia’s Types of Zombies](https://zombie.fandom.com/wiki/Types_of_Zombies).

## Development

Run `node --test` to check level objectives, movement, combat, and save data.

After editing `src/`, regenerate the checked-in browser script with `npx --yes esbuild@0.28.1 src/main.mjs --bundle --format=iife --outfile=dist/game.js`. The classic script lets browsers start the game directly from a local file.

## Art credits

- Weapon sprites from [The Ultimate Weapons Pack by Jestan](https://jestan.itch.io/weapons-pack). The supplied license is in [assets/weapons/LICENSE.txt](assets/weapons/LICENSE.txt).
- Character sprites from [Zombie Horde by Arcade UI Forge](https://arcadeuiforge.itch.io). The crawler is rendered from walker frames, and the survivor art was adapted with a new outfit and separately rendered weapons. The supplied license is in [assets/zombies/LICENSE.txt](assets/zombies/LICENSE.txt).

## Station references

The arenas use original pixel art landmarks for all 22 stops, including the Beury Building at Erie, Morgan Hall North at Cecil B. Moore, the Divine Lorraine, City Hall, and Marconi Plaza. Stops without a nearby signature building use local station entrances and street features. Enemy encounters and power panels are fictional.

- [SEPTA route and station order](https://schedules.septa.org/current/B2.pdf)
- [Philadelphia's historic cast iron subway entrances](https://www.phila.gov/media/20190213121656/Historic-District-Cast-Iron-Subway.pdf)
- [Philadelphia's Broad and Erie study area](https://www.phila.gov/media/20190517135140/Broad__Erie_Transportation_and_Community_Development_Plan_2010.pdf)
- [Temple's Morgan Hall North](https://studentaffairs.temple.edu/housing/residence-halls/morgan-hall)
- [City Hall station and Dilworth Park](https://www.phila.gov/media/20240823094218/City-Hall-SEPTA-Sign-Application.pdf)
- [Ellsworth–Federal station area and the Marine Club](https://www.phila.gov/media/20260217130855/1135-43-S-Broad-St_1st-Review-March-3.pdf#page=3)
- [NRG and the South Philadelphia Sports Complex](https://www.phila.gov/2026-06-10-city-unveils-transportation-and-other-details-for-world-cup-matches/)

## GitHub Pages

Publish the repository's `main` branch from its root. All asset URLs are relative for project site hosting.
