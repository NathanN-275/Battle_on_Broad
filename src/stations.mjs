// Layouts are fictional arenas anchored to the station and surrounding streets.
const stops = [
  ['Fern Rock Transit Center', 'Fern Rock rail yard', 'yard'],
  ['Olney Transit Center', 'Broad & Olney bus bays', 'terminal', 'Power the bus bay gate'],
  ['Logan', 'Broad & Lindley · cast-iron stairs', 'stairs'],
  ['Wyoming', 'Broad & Wyoming', 'rowhouses', 'Restore the exit lights'],
  ['Hunting Park', 'Broad & Roosevelt Boulevard', 'park'],
  ['Erie', 'Broad, Erie & Germantown triangle · Beury Building', 'tower'],
  ['Broad–Allegheny', 'Temple Health Sciences Campus', 'hospital', 'Power the station gate'],
  ['North Philadelphia', 'Broad & Lehigh · rail crossing', 'bridge'],
  ['Susquehanna–Dauphin', 'Broad & Dauphin', 'rowhouses', 'Reset the exit panel'],
  ['Cecil B. Moore', 'Temple University · Morgan Hall North', 'morgan'],
  ['Broad–Girard', 'Broad & Girard trolley crossing', 'trolley', 'Open the southbound gate'],
  ['Fairmount', 'Broad & Fairmount', 'stairs'],
  ['Broad–Spring Garden', 'Broad & Spring Garden', 'crossing', 'Restore the exit lights'],
  ['Race–Vine', 'Broad & Vine', 'bridge'],
  ['City Hall', 'Philadelphia City Hall · Dilworth Park', 'cityhall'],
  ['Walnut–Locust', 'Broad & Walnut', 'tower', 'Power the station gate'],
  ['Lombard–South', 'Broad & South', 'shops'],
  ['Ellsworth–Federal', 'Broad & Washington · Marine Club', 'warehouse', 'Reset the exit panel'],
  ['Tasker–Morris', 'Broad & Tasker · near East Passyunk', 'shops'],
  ['Snyder', 'Broad & Snyder', 'crossing', 'Open the southbound gate'],
  ['Oregon', 'Broad & Oregon', 'rowhouses'],
  ['NRG Station', 'South Philadelphia Sports Complex', 'stadium'],
];

export const stations = stops.map(([name, anchor, scenery, task], index) => {
  const width = 696 + (index % 5) * 48;
  return {
    name, anchor, scenery, width, index,
    objective: task
      ? { type: 'task', label: task, x: width - 154 - (index % 3) * 42, y: 156 + (index % 4) * 19 }
      : { type: 'quota', count: 5 + Math.floor(index / 3) },
    exit: { x: width - 30, y: [190, 225, 162][index % 3] },
    obstacles: Array.from({ length: 2 + index % 3 }, (_, i) => ({
      x: 170 + i * 103 + (index * 29 + i * 11) % 65,
      y: 155 + (index * 13 + i * 31) % 68,
      w: 24 + (index + i) % 3 * 10,
      h: 12,
    })),
  };
});
