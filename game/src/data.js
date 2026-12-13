// Brinewick Ledger — the harbour's written record: every species that swims
// past the pier, the baits the chandler sells, the rods on his rack, the three
// fishing spots, the weather that rolls in off the water, and the day's orders.

export const SPOTS = [
  {
    id: 'steps', name: 'Shingle Steps', depth: 'shallow', x: 300,
    blurb: 'Warm stones, quick little fish. Safe casts, small coin.',
    castMin: 90, castMax: 330, snag: 0.02,
  },
  {
    id: 'kelp', name: 'Kelp Garden', depth: 'mid-water', x: 640,
    blurb: 'Green ribbons hide plump mid-water fish — and the odd snag.',
    castMin: 150, castMax: 430, snag: 0.07,
  },
  {
    id: 'buoy', name: 'Ninth Bell Buoy', depth: 'deep', x: 980,
    blurb: 'Deep cold water under the bell. Heavy fish, heavy fights.',
    castMin: 210, castMax: 520, snag: 0.05,
  },
];

// rarity: 0 common, 1 uncommon, 2 rare, 3 legendary
// spots/times/weather/baits list where the fish bites best; empty = anywhere.
export const SPECIES = [
  { id: 'sprat',    name: 'Silver Sprat',     rarity: 0, kg: [0.08, 0.35], coin: 6,   fight: 0.25, body: '#c8d6dd', belly: '#f2f6f7', fin: '#8fa8b3', shape: 'slim',   spots: ['steps', 'kelp'], times: [], baits: ['crumb', 'worm'], note: 'Harbour confetti. The gulls applaud.' },
  { id: 'goby',     name: 'Mudlark Goby',     rarity: 0, kg: [0.15, 0.6],  coin: 9,   fight: 0.3,  body: '#9a7b52', belly: '#d9c29a', fin: '#6e5638', shape: 'stubby', spots: ['steps'], times: [], baits: ['worm'], note: 'Lives in a boot it found. Pays no rent.' },
  { id: 'dab',      name: 'Pebble Dab',       rarity: 0, kg: [0.3, 1.1],   coin: 14,  fight: 0.35, body: '#b09a72', belly: '#e8dcc0', fin: '#7d6a4a', shape: 'flat',   spots: ['steps', 'kelp'], times: ['morning', 'noon'], baits: ['worm', 'shrimp'], note: 'Flat as a dropped pancake, twice as proud.' },
  { id: 'mullet',   name: 'Harbour Mullet',   rarity: 0, kg: [0.5, 1.8],   coin: 18,  fight: 0.5,  body: '#7e97a3', belly: '#e6eef0', fin: '#546e7a', shape: 'torpedo', spots: ['steps', 'kelp', 'buoy'], times: [], baits: ['crumb'], note: 'Cruises the surface like it owns the lease.' },
  { id: 'wrasse',   name: 'Copper Wrasse',    rarity: 1, kg: [0.6, 2.4],   coin: 34,  fight: 0.6,  body: '#b0663a', belly: '#e8b98a', fin: '#7c4526', shape: 'deep',   spots: ['kelp'], times: ['morning', 'afternoon'], baits: ['shrimp', 'worm'], note: 'Scales like old pennies in green water.' },
  { id: 'bream',    name: 'Ledger Bream',     rarity: 1, kg: [0.8, 3.2],   coin: 42,  fight: 0.65, body: '#a8a06a', belly: '#efe8c8', fin: '#6f6a42', shape: 'deep',   spots: ['kelp', 'buoy'], times: ['dawn', 'dusk'], baits: ['crumb', 'glow'], note: 'Named for the book every catch is written in.' },
  { id: 'pout',     name: 'Bell Pout',        rarity: 1, kg: [0.7, 2.8],   coin: 48,  fight: 0.7,  body: '#6a7f8c', belly: '#cfdbe0', fin: '#42525c', shape: 'torpedo', spots: ['buoy'], times: [], baits: ['shrimp'], note: 'Hangs under the buoy, listening for the bell.' },
  { id: 'seahorse', name: 'Pipe Seahorse',    rarity: 1, kg: [0.05, 0.2],  coin: 55,  fight: 0.2,  body: '#d9a441', belly: '#f4dc9a', fin: '#a87828', shape: 'horse',  spots: ['kelp'], times: ['noon'], baits: ['shrimp'], note: 'Not a fish for the pan. A fish for the ledger.' },
  { id: 'conger',   name: 'Chapel Conger',    rarity: 2, kg: [2.5, 9.0],   coin: 120, fight: 1.0,  body: '#4c5a52', belly: '#a9b8ac', fin: '#2e3833', shape: 'eel',    spots: ['buoy'], times: ['dusk', 'dawn'], baits: ['shrimp', 'glow'], note: 'Long as a sermon and twice as stubborn.' },
  { id: 'ray',      name: 'Tidepool Ray',     rarity: 2, kg: [3.0, 11.0],  coin: 150, fight: 1.05, body: '#7a6a8c', belly: '#d8cfe4', fin: '#52466a', shape: 'ray',    spots: ['kelp', 'buoy'], times: ['afternoon', 'dusk'], baits: ['worm', 'shrimp'], note: 'A kite that decided to swim instead.' },
  { id: 'salmon',   name: 'Run Salmon',       rarity: 2, kg: [2.0, 7.5],   coin: 170, fight: 1.15, body: '#c47a6a', belly: '#f0d8cc', fin: '#8c4f42', shape: 'torpedo', spots: ['buoy', 'kelp'], times: ['dawn', 'morning'], baits: ['glow'], note: 'Leaps first, thinks later. Mostly leaps.' },
  { id: 'stargazer',name: 'Stargazer',        rarity: 2, kg: [1.2, 4.5],   coin: 190, fight: 0.9,  body: '#5a4a7a', belly: '#c9bde0', fin: '#3a2f52', shape: 'stubby', spots: ['buoy'], times: ['dusk'], baits: ['glow'], note: 'Eyes on top of its head, watching for weather.' },
  { id: 'opal',     name: 'Opal Opah',        rarity: 3, kg: [8.0, 26.0],  coin: 520, fight: 1.45, body: '#d96a8c', belly: '#f6cdd8', fin: '#a03a5c', shape: 'deep',   spots: ['buoy'], times: ['dawn', 'dusk'], baits: ['glow'], note: 'A moon that fell in and learned to swim.' },
  { id: 'ninth',    name: 'The Ninth Bellfish', rarity: 3, kg: [12.0, 38.0], coin: 900, fight: 1.7, body: '#c9a227', belly: '#f4e3a1', fin: '#8a6d14', shape: 'bell',  spots: ['buoy'], times: ['dusk'], baits: ['glow'], note: 'It rings, faintly, when it turns. Nobody believes you.' },
];

export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Legendary'];
export const RARITY_COLORS = ['#b8c4c9', '#7fc97f', '#6ab0e8', '#f0c94a'];

export const BAITS = [
  { id: 'crumb',  name: 'Bread Crumb',  price: 2,  blurb: 'Surface fish cannot resist it.', color: '#e8d9a8' },
  { id: 'worm',   name: 'Mud Worm',     price: 4,  blurb: 'The honest all-rounder.', color: '#b06a5a' },
  { id: 'shrimp', name: 'Brine Shrimp', price: 9,  blurb: 'Kelp and deep fish love it.', color: '#e89a7a' },
  { id: 'glow',   name: 'Glow Lure',    price: 22, blurb: 'Shines for rare dawn & dusk fish.', color: '#9fe8d8' },
];

export const RODS = [
  { id: 'cane',   name: 'Cane Rod',      price: 0,   power: 1.0,  control: 1.0,  blurb: 'Grandad’s cane. Bends like a question mark.' },
  { id: 'ash',    name: 'Ashwood Rod',   price: 160, power: 1.25, control: 1.2,  blurb: 'Reels 25% faster, steadier tension.' },
  { id: 'carbon', name: 'Carbon Whisper', price: 420, power: 1.55, control: 1.45, blurb: 'Feather-light. Big fish, small effort.' },
];

export const LINES = [
  { id: 'twine', name: 'Harbour Twine', price: 0,   strength: 1.0,  blurb: 'It has held so far. Mostly.' },
  { id: 'braid', name: 'Braided Line',  price: 120, strength: 1.35, blurb: 'Tension climbs 35% slower.' },
  { id: 'silk',  name: 'Bell Silk',     price: 340, strength: 1.8,  blurb: 'Spun for the fish under the bell.' },
];

export const WEATHERS = [
  { id: 'calm',   name: 'Glassy Calm', bite: 1.0,  tension: 1.0,  blurb: 'The harbour holds its breath.' },
  { id: 'breeze', name: 'Sea Breeze',  bite: 1.15, tension: 1.05, blurb: 'A ripple on the water, fish moving.' },
  { id: 'rain',   name: 'Soft Rain',   bite: 1.35, tension: 1.1,  blurb: 'Rain rings the surface — fish rise to it.' },
  { id: 'gust',   name: 'Gust Front',  bite: 0.85, tension: 1.3,  blurb: 'Wind bullies the line. Hold on tight.' },
];

// The day runs 06:00 to 20:00. Each phase changes the sky and what is biting.
export const PHASES = [
  { id: 'dawn',      name: 'Dawn',      from: 6,  to: 8.5 },
  { id: 'morning',   name: 'Morning',   from: 8.5, to: 11.5 },
  { id: 'noon',      name: 'Midday',    from: 11.5, to: 14.5 },
  { id: 'afternoon', name: 'Afternoon', from: 14.5, to: 17.5 },
  { id: 'dusk',      name: 'Dusk',      from: 17.5, to: 20 },
];

export function phaseAt(hour) {
  for (const p of PHASES) if (hour >= p.from && hour < p.to) return p;
  return PHASES[PHASES.length - 1];
}

// The chandler pins three orders to his board each morning.
export const ORDER_POOL = [
  { id: 'o-sprat',  text: 'Catch 3 Silver Sprat for the smokehouse', kind: 'species', species: 'sprat', need: 3, reward: 45 },
  { id: 'o-wrasse', text: 'Catch 2 Copper Wrasse for the inn', kind: 'species', species: 'wrasse', need: 2, reward: 110 },
  { id: 'o-bream',  text: 'Catch 2 Ledger Bream at first or last light', kind: 'species', species: 'bream', need: 2, reward: 130 },
  { id: 'o-weight', text: 'Land 12 kg of fish in total today', kind: 'weight', need: 12, reward: 120 },
  { id: 'o-heavy',  text: 'Land 25 kg of fish in total today', kind: 'weight', need: 25, reward: 240 },
  { id: 'o-rare',   text: 'Catch 1 Rare (or better) fish', kind: 'rare', need: 1, reward: 180 },
  { id: 'o-count',  text: 'Catch 8 fish of any kind', kind: 'count', need: 8, reward: 90 },
  { id: 'o-kelp',   text: 'Catch 3 fish in the Kelp Garden', kind: 'spot', spot: 'kelp', need: 3, reward: 100 },
  { id: 'o-buoy',   text: 'Catch 2 fish at the Ninth Bell Buoy', kind: 'spot', spot: 'buoy', need: 2, reward: 150 },
  { id: 'o-kind',   text: 'Release 3 fish back to the harbour', kind: 'release', need: 3, reward: 70 },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}
