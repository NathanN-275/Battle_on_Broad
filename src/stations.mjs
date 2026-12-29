// Layouts are fictional arenas anchored to the station and surrounding streets.
const stops = [
  ['Fern Rock Transit Center', 'Fern Rock Transit Center · Broad Street rail yard', 'yard'],
  ['Olney Transit Center', 'Broad & Olney · Olney Transit Center bus bays', 'terminal', 'Power the bus bay gate'],
  ['Logan', 'Broad & Lindley · historic cast-iron subway stairs', 'logan'],
  ['Wyoming', 'Broad & Wyoming · subway entrance and avenue crossing', 'wyoming', 'Restore the exit lights'],
  ['Hunting Park', 'Broad Street · Hunting Park Avenue and Roosevelt Boulevard junction', 'boulevard'],
  ['Erie', 'Broad, Erie & Germantown · Beury Building', 'beury'],
  ['Broad–Allegheny', 'Temple Health Sciences Center · Broad & Allegheny', 'hospital', 'Power the station gate'],
  ['North Philadelphia', 'Broad & Lehigh · rail bridge crossing', 'railbridge'],
  ['Susquehanna–Dauphin', 'Broad & Dauphin · station stairs and rowhouse blocks', 'dauphin', 'Reset the exit panel'],
  ['Cecil B. Moore', 'Temple University · Morgan Hall North', 'morgan'],
  ['Broad–Girard', 'Broad & Girard · trolley tracks and overhead wires', 'trolley', 'Open the southbound gate'],
  ['Fairmount', 'Broad & Fairmount · Divine Lorraine Hotel', 'divine'],
  ['Broad–Spring Garden', 'Broad & Spring Garden · Pennsylvania State Office Building', 'statebuilding', 'Restore the exit lights'],
  ['Race–Vine', 'Broad & Vine · Vine Street Expressway underpass', 'underpass'],
  ['City Hall', 'Philadelphia City Hall · Dilworth Park headhouses', 'cityhall'],
  ['Walnut–Locust', 'Broad & Walnut · Bellevue Hotel', 'bellevue', 'Power the station gate'],
  ['Lombard–South', 'Broad & South · Avenue of the Arts streetscape', 'avenuearts'],
  ['Ellsworth–Federal', 'Broad & Ellsworth/Federal · subway stairs and cross streets', 'southstairs', 'Reset the exit panel'],
  ['Tasker–Morris', 'Broad & Tasker · neighborhood storefronts toward East Passyunk', 'tasker'],
  ['Snyder', 'Broad & Snyder · wide avenue crossing and station entrance', 'snyder', 'Open the southbound gate'],
  ['Oregon', 'Broad & Oregon · Marconi Plaza median and trees', 'marconi'],
  ['NRG Station', 'NRG Station · South Philadelphia Sports Complex', 'stadium'],
];

const daylight = new Set(['terminal', 'boulevard', 'hospital', 'morgan', 'cityhall', 'statebuilding', 'southstairs', 'stadium']);
const defense = new Set([4, 10, 14, 21]);
const assembly = new Set([3, 8, 12, 17, 19]);
const rescueStops = new Set([5, 9, 14, 21]);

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
  return { type: 'quota', count: 8 + Math.floor(index / 3) };
}

const propTypes = {
  barricade: { w: 32, h: 12 },
  barrel: { w: 13, h: 11 },
  car: { w: 57, h: 20 },
};

function streetObstacles(index, width, objective, exit, rescue) {
  const routePoints = [objective, exit, rescue, ...(objective.parts ?? []), ...(rescue?.survivors ?? [])]
    .filter((point) => Number.isFinite(point?.x));
  if (objective.type === 'defend') {
    routePoints.push({ ...objective, x: objective.x - 48 }, { ...objective, x: objective.x + 48 });
  }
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
  const rescue = rescueStops.has(index) ? {
    x: 250, y: 242, survivors: [{ x: 138, y: 178 }, { x: Math.round(width * .43), y: 211 }],
  } : null;
  return {
    name, anchor, scenery, width, index,
    daylight: daylight.has(scenery),
    objective, exit, rescue,
    obstacles: streetObstacles(index, width, objective, exit, rescue),
  };
});
