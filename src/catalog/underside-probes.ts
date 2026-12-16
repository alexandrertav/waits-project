const positions = [
  [1, 'Red-sleeved probe', 'The leftmost probe has a red sleeve and an exposed metal tip.'],
  [2, 'Short gray probe', 'The second position has a short gray tube beneath the enclosure.'],
  [3, 'Black probe', 'The third position has a long black cylindrical body.'],
  [4, 'Amber probe', 'The rightmost probe has an amber body and a white end fitting.'],
] as const;

export const undersideProbes = positions.map(([position, name, summary]) => ({
  id: `underside-probe-${position}`,
  name,
  category: 'probes',
  assembly: true,
  view: 'underside',
  summary,
  purpose: summary + ' The physical probe sits beneath the case where it can contact the water. EZO circuits sit on the Tentacle Shield inside the case and process probe signals.',
  evidence: 'Position ' + position + ' from left to right with the handle facing you. The appearance follows the WAITS front-and-sensors photograph. The exact model, sensor type, and circuit connection are unverified.',
} as const));
