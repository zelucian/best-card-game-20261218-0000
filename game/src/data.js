'use strict';
/* EMBERLANTERN DUELS — card pool, suits and rival ladder.
   Every name below is original to this game: a night-market where
   lantern-keepers settle stall disputes with duelling cards. */

const SUITS = {
  ember: { name: 'Ember', glyph: '◆', color: '#ff7a3c', deep: '#7a2410', pale: '#ffd9b0',
           pair: 'Ember Pair', pairText: 'Ember cards gain +1 attack.' },
  tide:  { name: 'Tide',  glyph: '●', color: '#39c2d7', deep: '#0d3d5c', pale: '#c8f2fb',
           pair: 'Tide Pair', pairText: 'Tide cards gain +2 guard.' },
  leaf:  { name: 'Leaf',  glyph: '▲', color: '#7ed957', deep: '#1d4d1e', pale: '#dcf7c9',
           pair: 'Leaf Pair', pairText: 'Your keeper mends 1 life each clash.' },
  stone: { name: 'Stone', glyph: '■', color: '#c9a86a', deep: '#4a3418', pale: '#f3e3bd',
           pair: 'Stone Pair', pairText: 'Stone cards take 1 less clash damage.' },
};

const ABILITIES = {
  none:    { name: '',        text: '' },
  strike:  { name: 'Strike',  text: 'Strike: +2 damage when unopposed.' },
  guard:   { name: 'Guard',   text: 'Guard: takes 2 less clash damage.' },
  draw:    { name: 'Draw',    text: 'Draw: draw a card when played.' },
  mend:    { name: 'Mend',    text: 'Mend: your keeper heals 3 when played.' },
  spark:   { name: 'Spark',   text: 'Spark: deal 2 to the rival keeper when played.' },
  echo:    { name: 'Echo',    text: 'Echo: +1 attack for each other ally of its suit.' },
  thorns:  { name: 'Thorns',  text: 'Thorns: reflect 1 damage in a clash.' },
  lantern: { name: 'Lantern', text: 'Lantern: gain 1 extra energy next round.' },
  drain:   { name: 'Drain',   text: 'Drain: heal your keeper for half its unopposed damage.' },
};

/* cost, attack, guard. Rarity: c common, r rare, l legendary. */
const CARDS = [
  // ---- Ember: aggression and sparks ----
  { id:'cinder-imp',     name:'Cinder Imp',      suit:'ember', cost:1, atk:2, grd:1, ability:'strike',  rarity:'c', art:'✦' },
  { id:'match-seller',   name:'Match Seller',    suit:'ember', cost:1, atk:1, grd:2, ability:'spark',   rarity:'c', art:'✧' },
  { id:'coal-hound',     name:'Coal Hound',      suit:'ember', cost:2, atk:3, grd:2, ability:'none',    rarity:'c', art:'♞' },
  { id:'spark-juggler',  name:'Spark Juggler',   suit:'ember', cost:2, atk:2, grd:2, ability:'echo',    rarity:'c', art:'✺' },
  { id:'furnace-bride',  name:'Furnace Bride',   suit:'ember', cost:3, atk:4, grd:3, ability:'strike',  rarity:'r', art:'♛' },
  { id:'ash-duellist',   name:'Ash Duellist',    suit:'ember', cost:3, atk:3, grd:3, ability:'spark',   rarity:'r', art:'⚔' },
  { id:'pyre-dancer',    name:'Pyre Dancer',     suit:'ember', cost:4, atk:5, grd:3, ability:'drain',   rarity:'r', art:'♜' },
  { id:'lantern-wyrm',   name:'Lantern Wyrm',    suit:'ember', cost:5, atk:6, grd:5, ability:'strike',  rarity:'l', art:'♚' },
  // ---- Tide: guard, draw, control ----
  { id:'dock-rat',       name:'Dock Rat',        suit:'tide',  cost:1, atk:1, grd:3, ability:'none',    rarity:'c', art:'♟' },
  { id:'net-mender',     name:'Net Mender',      suit:'tide',  cost:1, atk:1, grd:2, ability:'draw',    rarity:'c', art:'✿' },
  { id:'harbor-seal',    name:'Harbor Seal',     suit:'tide',  cost:2, atk:2, grd:4, ability:'guard',   rarity:'c', art:'●' },
  { id:'tide-reader',    name:'Tide Reader',     suit:'tide',  cost:2, atk:2, grd:3, ability:'draw',    rarity:'c', art:'☾' },
  { id:'brine-knight',   name:'Brine Knight',    suit:'tide',  cost:3, atk:3, grd:5, ability:'guard',   rarity:'r', art:'♞' },
  { id:'mist-ferryman',  name:'Mist Ferryman',   suit:'tide',  cost:3, atk:4, grd:3, ability:'echo',    rarity:'r', art:'⛵' },
  { id:'pearl-diver',    name:'Pearl Diver',     suit:'tide',  cost:4, atk:4, grd:5, ability:'draw',    rarity:'r', art:'◐' },
  { id:'mother-of-ebb',  name:'Mother of Ebb',   suit:'tide',  cost:6, atk:5, grd:8, ability:'guard',   rarity:'l', art:'♛' },
  // ---- Leaf: mending and lanterns ----
  { id:'tea-sprite',     name:'Tea Sprite',      suit:'leaf',  cost:1, atk:1, grd:2, ability:'mend',    rarity:'c', art:'❀' },
  { id:'moss-peddler',   name:'Moss Peddler',    suit:'leaf',  cost:1, atk:2, grd:1, ability:'lantern', rarity:'c', art:'✿' },
  { id:'garden-fox',     name:'Garden Fox',      suit:'leaf',  cost:2, atk:3, grd:2, ability:'none',    rarity:'c', art:'♞' },
  { id:'briar-warden',   name:'Briar Warden',    suit:'leaf',  cost:2, atk:2, grd:4, ability:'thorns',  rarity:'c', art:'▲' },
  { id:'willow-healer',  name:'Willow Healer',   suit:'leaf',  cost:3, atk:2, grd:4, ability:'mend',    rarity:'r', art:'❁' },
  { id:'orchard-giant',  name:'Orchard Giant',   suit:'leaf',  cost:4, atk:5, grd:5, ability:'none',    rarity:'r', art:'♜' },
  { id:'firefly-choir',  name:'Firefly Choir',   suit:'leaf',  cost:3, atk:3, grd:3, ability:'echo',    rarity:'r', art:'✦' },
  { id:'oldest-willow',  name:'The Oldest Willow', suit:'leaf', cost:6, atk:6, grd:7, ability:'mend',   rarity:'l', art:'♚' },
  // ---- Stone: walls, thorns, lanterns ----
  { id:'pebble-golem',   name:'Pebble Golem',    suit:'stone', cost:1, atk:1, grd:4, ability:'none',    rarity:'c', art:'■' },
  { id:'bell-ringer',    name:'Bell Ringer',     suit:'stone', cost:1, atk:2, grd:2, ability:'lantern', rarity:'c', art:'♪' },
  { id:'quarry-mole',    name:'Quarry Mole',     suit:'stone', cost:2, atk:3, grd:3, ability:'thorns',  rarity:'c', art:'♟' },
  { id:'gate-statue',    name:'Gate Statue',     suit:'stone', cost:3, atk:2, grd:6, ability:'guard',   rarity:'c', art:'♜' },
  { id:'anvil-saint',    name:'Anvil Saint',     suit:'stone', cost:3, atk:4, grd:4, ability:'thorns',  rarity:'r', art:'⚒' },
  { id:'toll-keeper',    name:'Toll Keeper',     suit:'stone', cost:4, atk:4, grd:6, ability:'lantern', rarity:'r', art:'⚖' },
  { id:'granite-bride',  name:'Granite Bride',   suit:'stone', cost:5, atk:5, grd:7, ability:'guard',   rarity:'r', art:'♛' },
  { id:'mountain-bell',  name:'Mountain Bell',   suit:'stone', cost:6, atk:7, grd:8, ability:'thorns',  rarity:'l', art:'♚' },
];

const CARD_BY_ID = {};
for (const c of CARDS) CARD_BY_ID[c.id] = c;

/* The player's starting deck: 24 cards, two copies of twelve. */
const STARTER_DECK = [
  'cinder-imp','cinder-imp','match-seller','coal-hound','coal-hound','spark-juggler',
  'dock-rat','net-mender','harbor-seal','harbor-seal','tide-reader','brine-knight',
  'tea-sprite','tea-sprite','moss-peddler','garden-fox','garden-fox','briar-warden',
  'pebble-golem','bell-ringer','quarry-mole','quarry-mole','gate-statue','anvil-saint',
];

/* Five rival lantern-keepers, easiest first. deck = card ids (with repeats),
   life = keeper life, skill = how sharply the AI picks lanes (0..1),
   purse = coins paid on victory, style = one-line scouting report. */
const RIVALS = [
  { name:'Pell the Match-Girl', title:'Keeper of the First Stall', face:'✧', suit:'ember',
    life:20, skill:0.35, purse:40,
    style:'All sparks, no patience. Block her Cinder Imps early.',
    deck:['cinder-imp','cinder-imp','match-seller','match-seller','coal-hound','coal-hound',
          'spark-juggler','tea-sprite','moss-peddler','garden-fox','dock-rat','net-mender',
          'pebble-golem','bell-ringer','cinder-imp','match-seller','coal-hound','spark-juggler',
          'garden-fox','briar-warden','harbor-seal','quarry-mole','tea-sprite','dock-rat'] },
  { name:'Old Tam of the Docks', title:'Keeper of Harbor Row', face:'⚓', suit:'tide',
    life:21, skill:0.5, purse:60,
    style:'Walls of tide-stone. Strike around him, not through him.',
    deck:['dock-rat','dock-rat','net-mender','harbor-seal','harbor-seal','tide-reader',
          'tide-reader','brine-knight','pebble-golem','pebble-golem','gate-statue','quarry-mole',
          'mist-ferryman','net-mender','harbor-seal','dock-rat','bell-ringer','briar-warden',
          'brine-knight','tide-reader','coal-hound','garden-fox','net-mender','harbor-seal'] },
  { name:'Sister Wren', title:'Keeper of the Tea Garden', face:'❀', suit:'leaf',
    life:25, skill:0.65, purse:85,
    style:'Mends faster than she bleeds. Burst her down in one clash.',
    deck:['tea-sprite','tea-sprite','moss-peddler','garden-fox','garden-fox','briar-warden',
          'briar-warden','willow-healer','firefly-choir','net-mender','tide-reader','harbor-seal',
          'orchard-giant','tea-sprite','moss-peddler','garden-fox','willow-healer','spark-juggler',
          'cinder-imp','coal-hound','bell-ringer','quarry-mole','firefly-choir','willow-healer'] },
  { name:'Baron Cask', title:'Keeper of the Toll Gate', face:'⚖', suit:'stone',
    life:24, skill:0.7, purse:120,
    style:'Thorns and tolls. Every clash costs you twice.',
    deck:['pebble-golem','pebble-golem','bell-ringer','quarry-mole','quarry-mole','gate-statue',
          'gate-statue','anvil-saint','quarry-mole','toll-keeper','brine-knight','harbor-seal',
          'gate-statue','bell-ringer','quarry-mole','coal-hound','coal-hound','furnace-bride',
          'gate-statue','anvil-saint','toll-keeper','briar-warden','mist-ferryman','bell-ringer'] },
  { name:'The Lantern Sovereign', title:'Keeper of All Three Rows', face:'♚', suit:'ember',
    life:27, skill:0.85, purse:200,
    style:'Every suit, every trick, no mercy. Bring your best deck.',
    deck:['lantern-wyrm','brine-knight','willow-healer','mountain-bell','furnace-bride','pyre-dancer',
          'ash-duellist','pearl-diver','mist-ferryman','orchard-giant','firefly-choir','gate-statue',
          'toll-keeper','anvil-saint','brine-knight','willow-healer','cinder-imp','spark-juggler',
          'tide-reader','garden-fox','briar-warden','gate-statue','coal-hound','harbor-seal',
          'coal-hound','spark-juggler','net-mender','garden-fox'] },
];

const LANES = [
  { name:'Dawn Row',   glyph:'☀', hint:'First light, first blood.' },
  { name:'Market Row', glyph:'✦', hint:'The loudest row in the market.' },
  { name:'Harbor Row', glyph:'⚓', hint:'Salt air and slow bells.' },
];

const PLAYER_LIFE = 26;
const HAND_START = 5;
const HAND_MAX = 7;
const ENERGY_MAX = 6;

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SUITS, ABILITIES, CARDS, CARD_BY_ID, STARTER_DECK, RIVALS, LANES,
                     PLAYER_LIFE, HAND_START, HAND_MAX, ENERGY_MAX };
}
