# Battle on Broad

A desktop browser zombie game set on Philadelphia’s Broad Street Line. Play all 22 main route stops, starting at Fern Rock and ending at NRG.

## Play locally

Open `index.html` in a desktop browser. You can also run `python3 -m http.server 8000` from the repository and open <http://localhost:8000>. Browser save data is usually stored separately for each URL.

| Action | Default |
| --- | --- |
| Move between lanes and along the street | WASD |
| Aim and attack | Mouse and left click |
| Reload the pistol | R |
| Select a hotbar slot | 1–5 |
| Interact with a panel or exit | E |
| Open controls and pause | Escape |

The pistol starts in slot 1 with a 10-round magazine and unlimited reloads. The machete starts in slot 2. Use **Controls** to rebind actions and **Route map** to revisit unlocked stops. Progress and bindings are saved in the browser. Each stop opens its exit after you complete its objective. That could mean defeating a zombie quota, activating a panel, defending a generator until the timer runs out, or collecting a fuse and cable and combining them at a workbench. Falling to zombies lets you retry the current station.

Run `node --test` to check level objectives, movement, combat, and save data.

After editing `src/`, regenerate the checked-in browser script with `npx --yes esbuild@0.28.1 src/main.mjs --bundle --format=iife --outfile=dist/game.js`. The classic script lets browsers start the game directly from a local file.

## Station references

The arenas are original pixel art interpretations of station entrances, streets, and landmarks. Enemy encounters and power panels are fictional.

- [SEPTA route and station order](https://schedules.septa.org/current/B2.pdf)
- [Philadelphia's historic cast iron subway entrances](https://www.phila.gov/media/20190213121656/Historic-District-Cast-Iron-Subway.pdf)
- [Philadelphia's Broad and Erie study area](https://www.phila.gov/media/20190517135140/Broad__Erie_Transportation_and_Community_Development_Plan_2010.pdf)
- [Temple's Morgan Hall North](https://studentaffairs.temple.edu/housing/residence-halls/morgan-hall)
- [City Hall station and Dilworth Park](https://www.phila.gov/media/20240823094218/City-Hall-SEPTA-Sign-Application.pdf)
- [Ellsworth–Federal station area and the Marine Club](https://www.phila.gov/media/20260217130855/1135-43-S-Broad-St_1st-Review-March-3.pdf#page=3)
- [NRG and the South Philadelphia Sports Complex](https://www.phila.gov/2026-06-10-city-unveils-transportation-and-other-details-for-world-cup-matches/)

## GitHub Pages

Publish the repository's `main` branch from its root. All asset URLs are relative for project site hosting.
