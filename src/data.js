// All tuning lives here.
export const RUN = 600; // seconds until dawn

export const KEEPERS = [
  { id: 'rusk', name: 'Rusk', kind: 'Fox', role: 'Lampkeeper', start: 'ember', line: 'Carries the last flame of the shore villages.', perk: '+10% damage', stat: { might: 0.1 }, scarf: [0.95, 0.42, 0.1],
    look: { animal: 'fox', fur: '#c8521c', light: '#f4e6d2', dark: '#2a1512', inner: '#5a2a20', paw: '#2a1512', cloak: '#2f5a4a', trim: '#e0a84a', scarfHex: '#f08a2a', gem: '#ff9a3c' } },
  { id: 'tamsin', name: 'Tamsin', kind: 'Otter', role: 'Koi Singer', start: 'koi', line: 'The fish have followed since childhood.', perk: '+12% move speed', stat: { speed: 0.12 }, scarf: [0.95, 0.4, 0.25],
    look: { animal: 'otter', fur: '#6b4630', light: '#d8bd98', cloak: '#1f6f86', trim: '#f0e2c0', scarfHex: '#e8603a', gem: '#ff7a4a', pattern: 'wave' } },
  { id: 'odo', name: 'Odo', kind: 'Bear', role: 'Bell Diver', start: 'tide', line: 'Rang the drowned bell once. It answered.', perk: '+30 health', stat: { hp: 30 }, scarf: [0.3, 0.7, 0.95],
    look: { animal: 'bear', wide: 1.16, fur: '#5a3a26', light: '#b08a62', inner: '#8a5a44', cloak: '#4a3a7a', trim: '#c8b8f0', scarfHex: '#58b4e8', gem: '#5fd0ff', pattern: 'wave' } },
  { id: 'maren', name: 'Maren', kind: 'Owl', role: 'Moon Reader', start: 'moon', line: 'Has counted every crater, and lost one.', perk: 'weapons ready 8% sooner', stat: { haste: 0.08 }, scarf: [0.75, 0.82, 1.0],
    look: { animal: 'owl', fur: '#7a6048', light: '#eadfca', dark: '#3a2a20', cloak: '#26356e', trim: '#e8e4ff', scarfHex: '#b8c8f0', gem: '#cfe4ff', pattern: 'star' } },
  { id: 'pim', name: 'Pim', kind: 'Hare', role: 'Lotus Gardener', start: 'lotus', line: 'Plants a flower wherever the ground forgets.', perk: '+0.5 health per second', stat: { regen: 0.5 }, scarf: [0.95, 0.45, 0.68],
    look: { animal: 'hare', fur: '#d9cfc4', light: '#fbf5ec', inner: '#e09aa4', cloak: '#5f7f3e', trim: '#f4d8e4', scarfHex: '#f07aae', gem: '#ff7ab8' } },
  { id: 'sable', name: 'Sable', kind: 'Cat', role: 'Wisp Whisperer', start: 'wisp', line: 'The marsh lights are not lost. They are being herded.', perk: '+35% pickup reach, +10% move speed', stat: { magnet: 0.35, speed: 0.1 }, scarf: [0.35, 0.95, 0.6],
    look: { animal: 'cat', fur: '#2c2a38', light: '#eee8e2', inner: '#a86a78', cloak: '#8a2f4e', trim: '#f0c878', scarfHex: '#58d898', gem: '#8affc0', pattern: 'zig' } },
  { id: 'bibi', name: 'Bibi', kind: 'Mouse', role: 'Paper Folder', start: 'crane', line: 'Folded a boat first. It leaked. Cranes do not leak.', perk: '+12% area', stat: { area: 0.12 }, scarf: [0.95, 0.3, 0.2],
    look: { animal: 'mouse', fur: '#a39a98', light: '#f0e8e0', inner: '#e8a8a4', cloak: '#d8b878', trim: '#c83a2a', scarfHex: '#e04a32', gem: '#fff0d0', pattern: 'zig' } },
  { id: 'bram', name: 'Bram', kind: 'Ram', role: 'Storm Shepherd', start: 'storm', line: 'Lost the flock to the lake. Kept the thunder.', perk: '+15 health, +5% damage', stat: { hp: 15, might: 0.05 }, scarf: [0.62, 0.45, 1.0],
    look: { animal: 'ram', wide: 1.08, fur: '#3a3034', light: '#eee4d2', paw: '#2a2226', cloak: '#3d4a5e', trim: '#b8a0ff', scarfHex: '#8f6af0', gem: '#b8a0ff', pattern: 'stripe' } },
];

// ups: [text, {stat: delta}] for levels 2..6
export const WEAPONS = {
  ember: { name: 'Ember Sling', desc: 'Throws seeking embers at the nearest foe.', col: '#ff9a3c', charm: 'twin', base: { dmg: 11, cd: 0.95, n: 1, pierce: 0, boom: 0.9 },
    ups: [['+1 ember', { n: 1 }], ['+5 damage, wider burst', { dmg: 5, boom: 0.25 }], ['+1 ember', { n: 1 }], ['Embers pass through 1 foe', { pierce: 1, dmg: 3 }], ['+1 ember, +6 damage', { n: 1, dmg: 6 }]],
    evo: { name: 'Firebird', desc: 'Each throw releases a phoenix that burns a path.', add: { dmg: 16, pierce: 6, boom: 0.8, cd: -0.1 } } },
  tide: { name: 'Tidecaller', desc: 'A ring of water rolls out and shoves foes back.', col: '#5fd0ff', charm: 'wide', base: { dmg: 14, cd: 3.4, n: 1, size: 5.2, push: 7 },
    ups: [['+7 damage', { dmg: 7 }], ['Wider ring', { size: 1.2 }], ['Faster tides', { cd: -0.7 }], ['+10 damage', { dmg: 10 }], ['Wider ring, faster tides', { size: 1.2, cd: -0.5 }]],
    evo: { name: 'Moontide', desc: 'Two rings per tide, and the ebb drags dewdrops home.', add: { n: 1, dmg: 14, size: 1.2 } } },
  wisp: { name: "Will-o'-Wisps", desc: 'Marsh lights circle you and scorch what they touch.', col: '#8affc0', charm: 'sandals', base: { dmg: 11, n: 2, size: 2.5, spin: 2.6, hit: 0.5 },
    ups: [['+1 wisp', { n: 1 }], ['+5 damage', { dmg: 5 }], ['+1 wisp, wider orbit', { n: 1, size: 0.35 }], ['Faster orbit', { spin: 0.7, dmg: 3 }], ['+1 wisp, +5 damage', { n: 1, dmg: 5 }]],
    evo: { name: 'Ghostlight Court', desc: 'A second court circles further out, the other way.', add: { dmg: 8, court: 1, hit: 0.35 } } },
  koi: { name: 'Spirit Koi', desc: 'Luminous koi hunt through the crowd around you.', col: '#ff7a4a', charm: 'heart', base: { dmg: 13, n: 1, size: 0.75, speed: 10.5 },
    ups: [['+1 koi', { n: 1 }], ['+7 damage', { dmg: 7 }], ['Faster, larger koi', { speed: 2, size: 0.18 }], ['+1 koi', { n: 1 }], ['+12 damage', { dmg: 12 }]],
    evo: { name: 'Dragon Gate', desc: 'The koi leap the falls and return as river dragons.', add: { dmg: 18, size: 0.55, speed: 2 } } },
  moon: { name: 'Moonfall', desc: 'Shafts of moonlight strike foes from above.', col: '#cfe4ff', charm: 'glass', base: { dmg: 30, cd: 2.5, n: 1, size: 1.6 },
    ups: [['+1 moonbeam', { n: 1 }], ['+14 damage', { dmg: 14 }], ['Wider beams', { size: 0.45 }], ['+1 moonbeam', { n: 1 }], ['+1 moonbeam, +16 damage', { n: 1, dmg: 16 }]],
    evo: { name: 'Full Moon', desc: 'Beams linger on the water and burn anything inside.', add: { dmg: 22, linger: 1, n: 1 } } },
  lotus: { name: 'Lotus Snare', desc: 'Lotuses bloom, slow foes, then burst into petals.', col: '#ff7ab8', charm: 'moss', base: { dmg: 7, burst: 30, cd: 4.2, n: 1, size: 2.1, dur: 3.2 },
    ups: [['+1 lotus', { n: 1 }], ['+18 burst damage', { burst: 18, dmg: 2 }], ['Wider bloom', { size: 0.45 }], ['+1 lotus', { n: 1 }], ['+26 burst damage, blooms sooner', { burst: 26, cd: -0.8, dmg: 3 }]],
    evo: { name: 'Thousand Petals', desc: 'Every burst seeds smaller lotuses around it.', add: { burst: 26, seeds: 3, dmg: 5 } } },
  crane: { name: 'Paper Cranes', desc: 'Folded cranes fly out, wheel round and come home.', col: '#fff0d0', charm: 'lode', base: { dmg: 12, cd: 2.7, n: 2, size: 0.65, range: 8 },
    ups: [['+1 crane', { n: 1 }], ['+6 damage', { dmg: 6 }], ['Longer flight', { range: 2.2, cd: -0.3 }], ['+2 cranes', { n: 2 }], ['+10 damage', { dmg: 10 }]],
    evo: { name: 'Thousand Cranes', desc: 'An unbroken spiral of cranes pours from your sleeves.', add: { spiral: 1, dmg: 6 } } },
  storm: { name: 'Storm Jar', desc: 'Lightning leaps from foe to foe across the water.', col: '#b8a0ff', charm: 'oil', base: { dmg: 20, cd: 2.2, n: 1, jumps: 3 },
    ups: [['+2 jumps', { jumps: 2 }], ['+10 damage', { dmg: 10 }], ['+1 bolt', { n: 1 }], ['+2 jumps, faster', { jumps: 2, cd: -0.35 }], ['+16 damage', { dmg: 16 }]],
    evo: { name: 'Thunderhead', desc: 'Every strike shocks the water around it.', add: { shock: 1.7, n: 1, dmg: 10 } } },
};
export const CHARMS = {
  oil: { name: 'Whale Oil', desc: '+12% damage', stat: { might: 0.12 } }, wide: { name: 'Wide Wick', desc: '+10% area and lamplight', stat: { area: 0.1 } },
  glass: { name: 'Hourglass', desc: 'Weapons ready 7% sooner', stat: { haste: 0.07 } }, twin: { name: 'Twin Flame', desc: '+1 projectile', stat: { amount: 1 }, max: 2 },
  sandals: { name: 'Reed Sandals', desc: '+8% move speed', stat: { speed: 0.08 } }, heart: { name: 'Heartwood', desc: '+25 health, healed at once', stat: { hp: 25 } },
  moss: { name: 'Healing Moss', desc: '+0.5 health per second', stat: { regen: 0.5 } }, lode: { name: 'Lodestone', desc: '+30% pickup reach', stat: { magnet: 0.3 } },
};
export const MAXW = 5, MAXC = 5, WL = 6, CL = 5;

export const FOES = {
  tad: { hp: 9, sp: 2.0, dmg: 6, xp: 1, r: 0.42, step: 9, tint: [1, 1, 1], col: [0.3, 0.9, 0.7] },
  drowned: { hp: 22, sp: 1.55, dmg: 9, xp: 1, r: 0.45, step: 5.2, tint: [1, 1, 1], col: [0.4, 1, 0.85] },
  moth: { hp: 10, sp: 4.3, dmg: 6, xp: 1, r: 0.45, y: 1.0, step: 13, tint: [1, 1, 1], col: [0.6, 0.8, 1.2], fly: 1 },
  jelly: { hp: 38, sp: 1.25, dmg: 9, xp: 3, r: 0.5, y: 1.35, step: 2.6, tint: [1, 1, 1], col: [0.8, 0.55, 1.3], fly: 1, shoot: 1 },
  crab: { hp: 120, sp: 1.05, dmg: 14, xp: 5, r: 0.95, step: 6.5, tint: [1, 1, 1], col: [1.1, 0.6, 0.3], heavy: 0.25, s: 0.86 },
  heron: { hp: 72, sp: 1.9, dmg: 15, xp: 5, r: 0.55, step: 5, tint: [1, 1, 1], col: [1.2, 0.35, 0.25], dash: 1, heavy: 0.6 },
  eel: { hp: 30, sp: 2.9, dmg: 9, xp: 2, r: 0.42, step: 8, col: [0.3, 0.9, 1.2], weave: 1 },
  bloat: { hp: 48, sp: 1.2, dmg: 10, xp: 3, r: 0.6, step: 4.5, col: [1.3, 0.75, 0.25], burst: 1 },
  mourner: { hp: 80, sp: 1.25, dmg: 11, xp: 5, r: 0.5, y: 0.1, step: 2.4, col: [0.8, 0.6, 1.3], fly: 1, wail: 1 },
  brood: { hp: 130, sp: 0.95, dmg: 13, xp: 4, r: 0.9, step: 4, col: [0.5, 1.2, 0.7], heavy: 0.3, brood: 4, s: 0.95 },
  kasa: { hp: 20, sp: 2.1, dmg: 8, xp: 1, r: 0.45, step: 6, col: [1.3, 0.4, 0.3], hop: 1 },
  chochin: { hp: 40, sp: 1.5, dmg: 9, xp: 3, r: 0.5, y: 1.35, step: 3, col: [1.4, 0.7, 0.2], fly: 1, shoot: 3, sc: [1.6, 0.6, 0.15] },
  hound: { hp: 32, sp: 3.0, dmg: 10, xp: 2, r: 0.5, step: 10, col: [0.6, 1, 1.4], dash: 1, dsp: 10 },
  rime: { hp: 125, sp: 1.15, dmg: 15, xp: 5, r: 0.65, step: 4.5, col: [0.6, 1, 1.4], heavy: 0.2, armor: 1 },
  sala: { hp: 34, sp: 2.2, dmg: 9, xp: 2, r: 0.5, step: 8, col: [1.6, 0.6, 0.15], trail: 1 },
  spore: { hp: 15, sp: 2.0, dmg: 7, xp: 1, r: 0.36, step: 9, col: [0.35, 1.3, 1], cloud: 0.16, s: 1.1 },
  mantis: { hp: 85, sp: 2.4, dmg: 17, xp: 5, r: 0.55, step: 8, col: [1.4, 0.6, 0.95], dash: 1, dsp: 13.5, stalk: 1, heavy: 0.6 },
  carp: { hp: 26, sp: 4.1, dmg: 0, xp: 0, r: 0.7, step: 9, col: [1.8, 1.2, 0.3], flee: 1, hits: 1, heavy: 0, s: 2.3 },
  angler: { sp: 1.7, dmg: 22, xp: 60, r: 1.5, step: 3.2, col: [0.4, 1.2, 1], boss: 1, heavy: 0.03, s: 1.15, acts: ['charge', 'charge', 'spit'] },
  stag: { sp: 1.8, dmg: 26, xp: 200, r: 1.5, step: 3.6, col: [1.3, 0.6, 0.2], boss: 1, heavy: 0.02, s: 1.35, acts: ['charge', 'ring', 'ring', 'call'] },
  oni: { sp: 1.6, dmg: 28, xp: 200, r: 1.5, step: 3.2, col: [1.5, 0.45, 0.2], boss: 1, heavy: 0.02, s: 1.1, acts: ['slam', 'slam', 'charge', 'ring'] },
  mammoth: { sp: 1.5, dmg: 28, xp: 200, r: 1.9, step: 2.8, col: [0.6, 1, 1.4], boss: 1, heavy: 0.01, s: 1.05, acts: ['charge', 'rain', 'rain', 'ring'] },
  kiln: { sp: 1.1, dmg: 26, xp: 200, r: 2.0, step: 2.6, col: [1.6, 0.6, 0.15], boss: 1, heavy: 0.01, s: 1.0, acts: ['rain', 'spit', 'ring', 'rain'] },
  morel: { sp: 1.35, dmg: 24, xp: 200, r: 1.5, step: 2.6, col: [0.6, 1.2, 1.1], boss: 1, heavy: 0.02, s: 1.1, acts: ['spiral', 'rain', 'call', 'spiral'] },
};
// per minute: keep at least `min` alive, add one every `gap`
export const WAVES = [
  { min: 20, gap: 0.6 }, { min: 40, gap: 0.42 }, { min: 58, gap: 0.34, swarm: 15 },
  { min: 70, gap: 0.32 }, { min: 95, gap: 0.26, swarm: 13 }, { min: 95, gap: 0.26 },
  { min: 150, gap: 0.17, swarm: 11 }, { min: 190, gap: 0.14, swarm: 12 },
  { min: 240, gap: 0.11, swarm: 8 }, { min: 260, gap: 0.1, swarm: 8 },
];
export const ELITES = [75, 135, 195, 255, 345, 400, 450, 500, 545];
export const BOSSES = [{ t: 300, hp: 2100 }, { t: 530, hp: 9000 }];
export const STAGES = [0, 120, 360, 540]; // titles come from the map
export const hpScale = (t) => 1 + (t / 60) * 0.26 + (t / 60) ** 2 * 0.055;
export const xpNeed = (l) => Math.round(l < 20 ? 4 + (l - 1) * 6 : 118 + (l - 20) * 17);
