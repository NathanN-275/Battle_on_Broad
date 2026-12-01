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

const daylight = new Set(['terminal', 'park', 'hospital', 'morgan', 'cityhall', 'warehouse', 'stadium']);
const defense = new Set([4, 10, 14, 21]);
const assembly = new Set([3, 8, 12, 17, 19]);

function stationObjective(index, width, task) {
  const position = { x: width - 154 - (index % 3) * 42, y: 156 + (index % 4) * 19 };
  if (defense.has(index)) {
    return { type: 'defend', label: 'Start the generator', duration: 18 + Math.floor(index / 3), ...position };
  }
  if (assembly.has(index)) {
    return {
      type: 'assemble', label: 'Find the fuse and cable', ...position,
      parts: [{ name: 'Fuse', x: 130, y: 172 }, { name: 'Cable', x: width * .49, y: 229 }],
    };
  }
  if (task) return { type: 'task', label: task, ...position };
  return { type: 'quota', count: 5 + Math.floor(index / 3) };
}

const propTypes = {
  barricade: { w: 32, h: 12 },
  barrel: { w: 13, h: 11 },
  car: { w: 57, h: 20 },
};

function streetObstacles(index, width, objective, exit) {
  const routePoints = [objective, exit, ...(objective.parts ?? [])].filter((point) => Number.isFinite(point.x));
  const layout = ['barricade', 'barrel', 'car', 'barrel', 'car', 'barricade'];
  const lanes = [152, 183, 208];
  const count = 5 + index % 2;
  const spacing = (width - 285) / (count - 1);

  return layout.slice(0, count).flatMap((_, slot) => {
    const type = layout[(slot + index % 3) % layout.length];
    const { w, h } = propTypes[type];
    const x = Math.round(160 + slot * spacing + (slot * 7 + index * 11) % 15);
    for (let attempt = 0; attempt < lanes.length; attempt++) {
      const y = lanes[(slot * 2 + index + attempt) % lanes.length] + (slot + index) % 4;
      const obstructsObjective = routePoints.some((point) =>
        point.x > x - 17 && point.x < x + w + 17 && point.y > y - 17 && point.y < y + h + 17);
      if (!obstructsObjective) return [{ type, x, y, w, h, variant: (slot + index) % 3 }];
    }
    return [];
  });
}

export const stations = stops.map(([name, anchor, scenery, task], index) => {
  const width = 696 + (index % 5) * 48;
  const objective = stationObjective(index, width, task);
  const exit = { x: width - 30, y: [190, 225, 162][index % 3] };
  return {
    name, anchor, scenery, width, index,
    daylight: daylight.has(scenery),
    objective, exit,
    obstacles: streetObstacles(index, width, objective, exit),
  };
});
