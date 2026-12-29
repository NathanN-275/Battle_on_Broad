const roleList = [
  {
    id: 'rifle',
    name: 'Rifle Fighter',
    style: 'rifle',
    hp: 100,
    speed: 48,
    followDistance: 38,
    fireInterval: .62,
    range: 275,
    damage: 1,
    projectileSpeed: 350,
    spread: .025,
    pellets: 1,
  },
  {
    id: 'shotgun',
    name: 'Shotgun Fighter',
    style: 'shotgun',
    hp: 110,
    speed: 51,
    followDistance: 30,
    fireInterval: .92,
    range: 155,
    damage: 1,
    projectileSpeed: 270,
    spread: .14,
    pellets: 3,
  },
  {
    id: 'marksman',
    name: 'Long-Range Shooter',
    style: 'precision',
    hp: 85,
    speed: 43,
    followDistance: 48,
    fireInterval: 1.05,
    range: 400,
    damage: 2,
    projectileSpeed: 500,
    spread: .005,
    pellets: 1,
  },
];

export const allyRoles = Object.freeze(roleList.map((role) => Object.freeze(role)));
export const allyRolesById = new Map(allyRoles.map((role) => [role.id, role]));

export function mix32(value) {
  let mixed = value >>> 0;
  mixed ^= mixed >>> 16;
  mixed = Math.imul(mixed, 0x7feb352d);
  mixed ^= mixed >>> 15;
  mixed = Math.imul(mixed, 0x846ca68b);
  mixed ^= mixed >>> 16;
  return mixed >>> 0;
}

export function allyRoleForStation(seed, stationIndex) {
  const campaignSeed = Number.isFinite(seed) ? Math.trunc(seed) : 0;
  const station = Number.isFinite(stationIndex) ? Math.trunc(stationIndex) : 0;
  const stationSeed = campaignSeed ^ Math.imul(station + 1, 0x9e3779b1);
  return allyRoles[mix32(stationSeed) % allyRoles.length];
}
