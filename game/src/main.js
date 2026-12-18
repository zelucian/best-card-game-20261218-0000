'use strict';
/* EMBERLANTERN DUELS — input, screen flow and deterministic shot staging. */

const params = new URLSearchParams(location.search);
const SEED = parseInt(params.get('seed') || '20261218', 10) || 20261218;
let rng = Engine.makeRng(SEED);

const state = {
  screen: 'title', overlay: null, toast: null,
  campaign: Engine.newCampaign(SEED),
  duel: null, rewardChoices: [],
};
let toastTimer = null;
function toast(msg) {
  state.toast = msg;
  render(state);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { state.toast = null; render(state); }, 2600);
}

function beginDuel() {
  state.duel = Engine.startDuel(state.campaign, rng);
  state.screen = 'battle';
  state.overlay = null;
  render(state);
}
function selectCard(uid) {
  const duel = state.duel;
  if (!duel || duel.over) return;
  const card = duel.player.hand.find((c) => c.uid === uid);
  if (!card) return;
  if (card.cost > duel.energy) {
    Sound.error();
    toast(card.name + ' costs ' + card.cost + ' lantern energy — you have ' + duel.energy + '.');
    return;
  }
  if (!Engine.legalLanes(duel, 'player', card).length) {
    Sound.error();
    toast('All three rows are occupied — end the turn to clash.');
    return;
  }
  duel.selectedUid = duel.selectedUid === uid ? null : uid;
  Sound.select();
  render(state);
}
function playSelected(lane) {
  const duel = state.duel;
  if (!duel || duel.selectedUid === null) return;
  const res = Engine.playCard(duel, state.campaign, 'player', duel.selectedUid, lane, rng);
  if (!res.ok) { Sound.error(); toast(res.error); return; }
  duel.selectedUid = null;
  duel.shakeLanes = [];
  if (res.events.some((e) => e.type === 'spark')) Sound.spark(); else Sound.play();
  render(state);
  if (duel.over) setTimeout(finishDuel, 900);
}
function floatersFrom(events) {
  const out = [];
  for (const e of events) {
    if (e.type === 'clash') {
      if (e.theirs > 0) out.push({ lane: e.lane, x: 52, y: 18, text: '-' + e.theirs });
      if (e.mine > 0) out.push({ lane: e.lane, x: 30, y: 58, text: '-' + e.mine });
    } else if (e.type === 'face') {
      out.push({ lane: e.lane, x: 44, y: e.side === 'foe' ? 6 : 78, text: '♥ -' + e.amount });
    } else if (e.type === 'spark') {
      out.push({ lane: 1, x: 46, y: e.side === 'foe' ? 2 : 84, text: '✦ -' + e.amount });
    }
  }
  return out;
}
function endTurn() {
  const duel = state.duel;
  if (!duel || duel.over || state.overlay) return;
  duel.shakeLanes = [];
  const events = Engine.endTurn(duel, state.campaign, rng);
  duel.floaters = floatersFrom(events);
  if (events.some((e) => e.type === 'clash')) Sound.clash();
  if (events.some((e) => e.type === 'face')) setTimeout(() => Sound.face(), 160);
  render(state);
  setTimeout(() => { duel.floaters = []; duel.shakeLanes = []; if (state.screen === 'battle') render(state); }, 1300);
  if (duel.over) setTimeout(finishDuel, 1400);
  else Sound.bell();
}
function finishDuel() {
  const duel = state.duel;
  if (!duel || !duel.over) return;
  if (duel.over === 'win') {
    const rival = RIVALS[duel.rivalIdx];
    state.campaign.wins++;
    state.campaign.crowns++;
    state.campaign.coins += rival.purse;
    Sound.win(); setTimeout(() => Sound.coin(), 500);
    if (duel.rivalIdx >= RIVALS.length - 1) {
      state.screen = 'champion';
    } else {
      state.campaign.rivalIdx = duel.rivalIdx + 1;
      state.rewardChoices = Engine.rewardChoices(state.campaign, rng);
      state.screen = 'reward';
    }
  } else {
    state.campaign.losses++;
    Sound.lose();
    state.screen = 'defeat';
  }
  render(state);
}
function chooseReward(id) {
  state.campaign.deck.push(id);
  Sound.coin();
  toast(CARD_BY_ID[id].name + ' joins your deck (' + state.campaign.deck.length + ' cards).');
  beginDuel();
}
function restartCampaign() {
  rng = Engine.makeRng(SEED + Math.floor(Math.random() * 100000));
  state.campaign = Engine.newCampaign(SEED);
  state.duel = null;
  beginDuel();
}

const ACTIONS = {
  'start': () => { Sound.bell(); beginDuel(); },
  'help': () => { state.overlay = 'help'; render(state); },
  'deck': () => { state.overlay = 'deck'; render(state); },
  'pause': () => { if (state.screen === 'battle') { state.overlay = 'pause'; render(state); } },
  'resume': () => { state.overlay = null; render(state); },
  'close-overlay': () => { state.overlay = null; render(state); },
  'mute': () => { Sound.toggle(); render(state); },
  'hand': (el) => selectCard(parseInt(el.dataset.uid, 10)),
  'lane': (el) => playSelected(parseInt(el.dataset.lane, 10)),
  'end-turn': () => endTurn(),
  'reward': (el) => chooseReward(el.dataset.id),
  'retry': () => { state.overlay = null; beginDuel(); },
  'restart': () => restartCampaign(),
  'title': () => { state.overlay = null; state.screen = 'title'; render(state); },
};
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  // Clicking the dim backdrop closes; clicking inside the modal does not.
  if (action === 'close-overlay' && el.classList.contains('overlay') && ev.target !== el &&
      !ev.target.closest('button')) return;
  if (ACTIONS[action]) ACTIONS[action](el, ev);
});
document.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (key === 'm') { Sound.toggle(); render(state); return; }
  if (key === 'h') { state.overlay = state.overlay === 'help' ? null : 'help'; render(state); return; }
  if (key === 'escape') {
    if (state.overlay) { state.overlay = null; render(state); }
    else if (state.screen === 'battle') { state.overlay = 'pause'; render(state); }
    return;
  }
  if (state.overlay) return;
  if (state.screen === 'title' && (key === 'enter' || key === ' ')) { ev.preventDefault(); ACTIONS.start(); return; }
  if (state.screen !== 'battle' || !state.duel || state.duel.over) return;
  if (key >= '1' && key <= '7') {
    const card = state.duel.player.hand[parseInt(key, 10) - 1];
    if (card) selectCard(card.uid);
  } else if (key === 'q' || key === 'w' || key === 'e') {
    playSelected('qwe'.indexOf(key));
  } else if (key === ' ' || key === 'enter') {
    ev.preventDefault();
    endTurn();
  }
});

/* ---- deterministic screenshot staging (?shot=cover|battle|reward|final) ----
   Builds a real seeded state and renders it through the normal render path. */
function stageShot(name) {
  rng = Engine.makeRng(SEED);
  state.campaign = Engine.newCampaign(SEED);
  if (name === 'cover') {
    state.screen = 'title';
  } else if (name === 'battle') {
    state.campaign.rivalIdx = 1;
    state.campaign.wins = 1; state.campaign.crowns = 1; state.campaign.coins = 40;
    state.campaign.deck.push('furnace-bride');
    const duel = Engine.startDuel(state.campaign, rng);
    state.duel = duel;
    // A lively mid-duel: round 4, every row contested, pairs lit on both sides.
    duel.round = 4; duel.energy = 3; duel.maxEnergy = 4;
    duel.player.life = 17; duel.foe.life = 14;
    const place = (side, lane, id, hp) => {
      const card = Engine.instance(id);
      if (hp !== undefined) card.hp = hp;
      duel[side].lanes[lane] = card;
    };
    place('player', 0, 'furnace-bride', 3);
    place('player', 1, 'cinder-imp', 1);
    place('player', 2, 'harbor-seal', 4);
    place('foe', 0, 'brine-knight', 3);
    // Market Row is open on the rival side: Cinder Imp threatens unopposed,
    // and the telegraphed Tide Reader is coming to block it.
    place('foe', 2, 'mist-ferryman', 3);
    duel.player.hand = ['spark-juggler', 'willow-healer', 'gate-statue', 'garden-fox', 'tea-sprite']
      .map((id) => Engine.instance(id));
    duel.foe.hand = ['tide-reader', 'pebble-golem', 'net-mender', 'quarry-mole']
      .map((id) => Engine.instance(id));
    duel.selectedUid = null;
    duel.log = [
      'You play Furnace Bride to Dawn Row.',
      'Old Tam plays Brine Knight to Dawn Row.',
      'Cinder Imp is unopposed in Market Row — 3 to the rival keeper!',
      'Your Ember Pair is lit: Ember cards gain +1 attack.',
      '— Round 4: your rows are full. End the turn to clash! —',
    ];
    duel.intent = { uid: duel.foe.hand[0].uid, id: 'tide-reader', name: 'Tide Reader', lane: 1 };
    state.screen = 'battle';
  } else if (name === 'reward') {
    state.campaign.rivalIdx = 2;
    state.campaign.wins = 2; state.campaign.crowns = 2; state.campaign.coins = 100;
    state.campaign.deck.push('furnace-bride', 'pearl-diver');
    state.duel = Engine.startDuel({ ...state.campaign, rivalIdx: 1 }, rng);
    state.rewardChoices = ['lantern-wyrm', 'willow-healer', 'toll-keeper'];
    state.screen = 'reward';
  } else if (name === 'final') {
    state.campaign.rivalIdx = 4;
    state.campaign.wins = 5; state.campaign.crowns = 5; state.campaign.coins = 505;
    state.campaign.losses = 1;
    state.campaign.deck.push('furnace-bride', 'pearl-diver', 'firefly-choir', 'lantern-wyrm');
    state.campaign.stats = { cardsPlayed: 87, damageDealt: 214, clashes: 63, rounds: 41 };
    state.screen = 'champion';
  } else if (name === 'defeat') {
    state.campaign.rivalIdx = 2; state.campaign.wins = 2; state.campaign.crowns = 2;
    state.campaign.coins = 100; state.campaign.losses = 1;
    state.duel = Engine.startDuel(state.campaign, rng);
    state.screen = 'defeat';
  }
  render(state);
}

const shot = params.get('shot');
if (shot) stageShot(shot);
else render(state);
