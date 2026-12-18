'use strict';
/* EMBERLANTERN DUELS — rules engine.
   Pure state transitions, seeded RNG, heuristic rival AI.
   Runs identically in the browser and under Node for playtests. */

const DATA = (typeof require !== 'undefined' && typeof module !== 'undefined' && module.exports !== undefined && typeof window === 'undefined')
  ? require('./data.js')
  : { SUITS, ABILITIES, CARDS, CARD_BY_ID, STARTER_DECK, RIVALS, LANES,
      PLAYER_LIFE, HAND_START, HAND_MAX, ENERGY_MAX };

/* ---- seeded RNG (mulberry32) ---- */
function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
  }
  return out;
}

let uidCounter = 1;
function instance(cardId) {
  const base = DATA.CARD_BY_ID[cardId];
  return { uid: uidCounter++, id: cardId, name: base.name, suit: base.suit,
           cost: base.cost, atk: base.atk, grd: base.grd, hp: base.grd,
           ability: base.ability, rarity: base.rarity, art: base.art };
}

function makeSide(deckIds, life, rng) {
  return { life, maxLife: life, deck: shuffle(deckIds, rng), hand: [],
           lanes: [null, null, null], discard: [], bonusEnergy: 0 };
}
function drawCards(side, n, log, who) {
  for (let i = 0; i < n; i++) {
    if (side.deck.length === 0) {
      if (side.discard.length === 0) { side.life -= 1; if (log) log.push(who + ' has no cards left — fatigue bites for 1.'); continue; }
      side.deck = shuffle(side.discard, Math.random); side.discard = [];
      if (log) log.push(who + ' reshuffles the discard pile.');
    }
    if (side.hand.length >= DATA.HAND_MAX) { if (log) log.push(who + ' hand is full — a card burns away.'); side.discard.push(side.deck.pop()); continue; }
    side.hand.push(instance(side.deck.pop()));
  }
}

/* ---- suit synergy ---- */
function suitCounts(side) {
  const counts = { ember: 0, tide: 0, leaf: 0, stone: 0 };
  for (const card of side.lanes) if (card) counts[card.suit]++;
  return counts;
}
function activePairs(side) {
  const counts = suitCounts(side);
  return Object.keys(counts).filter((s) => counts[s] >= 2);
}
/* Effective attack of a card standing on `side` right now. */
function effAtk(side, card) {
  let atk = card.atk;
  const counts = suitCounts(side);
  if (card.suit === 'ember' && counts.ember >= 2) atk += 1;
  if (card.ability === 'echo') atk += Math.max(0, counts[card.suit] - 1);
  return atk;
}
function effGrd(side, card) {
  let grd = card.grd;
  const counts = suitCounts(side);
  if (card.suit === 'tide' && counts.tide >= 2) grd += 2;
  return grd;
}
/* Health left including the Tide Pair guard bonus. */
function effHp(side, card) {
  return card.hp + (effGrd(side, card) - card.grd);
}

/* ---- campaign + duel construction ---- */
function newCampaign(seed) {
  return { seed, rivalIdx: 0, deck: DATA.STARTER_DECK.slice(), coins: 0, crowns: 0,
           wins: 0, losses: 0, stats: { cardsPlayed: 0, damageDealt: 0, clashes: 0, rounds: 0 } };
}
function startDuel(campaign, rng) {
  const rival = DATA.RIVALS[campaign.rivalIdx];
  const duel = {
    rivalIdx: campaign.rivalIdx, round: 1, phase: 'player', over: null,
    player: makeSide(campaign.deck, DATA.PLAYER_LIFE, rng),
    foe: makeSide(rival.deck, rival.life, rng),
    energy: 1, maxEnergy: 1, foeEnergy: 1,
    selectedUid: null, log: [], intent: null, floaters: [], shakeLanes: [],
  };
  drawCards(duel.player, DATA.HAND_START, null, 'You');
  drawCards(duel.foe, DATA.HAND_START, null, rival.name);
  duel.log.push('Duel ' + (campaign.rivalIdx + 1) + ' — ' + rival.name + ' lights the first lantern.');
  duel.log.push('Round 1: you have 1 lantern energy. Play a card, then end your turn.');
  planIntent(duel, rng);
  return duel;
}

/* ---- playing cards ---- */
function legalLanes(duel, sideName, card) {
  const side = duel[sideName];
  const lanes = [];
  for (let i = 0; i < 3; i++) if (!side.lanes[i]) lanes.push(i);
  return lanes;
}
function canPlay(duel, card) {
  return duel.phase === 'player' && !duel.over && card.cost <= duel.energy &&
         legalLanes(duel, 'player', card).length > 0;
}
/* Play hand card `uid` onto lane. Returns {ok, error, events}. */
function playCard(duel, campaign, sideName, uid, lane, rng) {
  const side = duel[sideName];
  const other = sideName === 'player' ? duel.foe : duel.player;
  const idx = side.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return { ok: false, error: 'That card is not in hand.' };
  const card = side.hand[idx];
  if (lane < 0 || lane > 2 || side.lanes[lane]) return { ok: false, error: 'That row is occupied.' };
  const energy = sideName === 'player' ? duel.energy : duel.foeEnergy;
  if (card.cost > energy) return { ok: false, error: 'Not enough lantern energy.' };
  if (sideName === 'player') duel.energy -= card.cost; else duel.foeEnergy -= card.cost;
  side.hand.splice(idx, 1);
  side.lanes[lane] = card;
  if (campaign && sideName === 'player') campaign.stats.cardsPlayed++;
  const who = sideName === 'player' ? 'You play' : DATA.RIVALS[duel.rivalIdx].name + ' plays';
  duel.log.push(who + ' ' + card.name + ' to ' + DATA.LANES[lane].name + '.');
  const events = [{ type: 'play', side: sideName, lane, name: card.name }];
  // On-play abilities.
  if (card.ability === 'draw') { drawCards(side, 1, duel.log, sideName === 'player' ? 'You' : 'Rival'); duel.log.push(card.name + ' draws a card.'); }
  if (card.ability === 'mend') { side.life = Math.min(side.maxLife, side.life + 3); duel.log.push(card.name + ' mends its keeper for 3.'); }
  if (card.ability === 'spark') {
    other.life -= 2; events.push({ type: 'spark', side: sideName === 'player' ? 'foe' : 'player', amount: 2 });
    duel.log.push(card.name + ' sparks the rival keeper for 2.');
    if (campaign && sideName === 'player') campaign.stats.damageDealt += 2;
  }
  if (card.ability === 'lantern') { side.bonusEnergy += 1; duel.log.push(card.name + ' banks +1 energy for next round.'); }
  checkOver(duel, campaign);
  return { ok: true, events };
}

function checkOver(duel, campaign) {
  if (duel.over) return duel.over;
  if (duel.foe.life <= 0 && duel.player.life > 0) duel.over = 'win';
  else if (duel.player.life <= 0) duel.over = 'loss';
  if (duel.over) {
    duel.phase = 'over';
    duel.log.push(duel.over === 'win' ? 'The rival lanterns go dark — you win the duel!'
                                      : 'Your lanterns gutter out — the duel is lost.');
  }
  return duel.over;
}

/* ---- rival AI ---- */
function cardValue(card) { return card.atk * 1.4 + card.grd + (card.ability !== 'none' ? 1.2 : 0) - card.cost * 0.4; }
/* Score placing `card` in `lane` from the foe's point of view. */
function laneScore(duel, card, lane, skill, rng) {
  const mine = duel.foe.lanes[lane];
  const theirs = duel.player.lanes[lane];
  if (mine) return -Infinity;
  let score = cardValue(card);
  if (theirs) {
    const myAtk = card.atk, theirHp = effHp(duel.player, theirs);
    if (myAtk >= theirHp) score += 3.5;                       // clean kill
    if (effAtk(duel.player, theirs) >= card.grd) score -= 1.5; // dies in the trade
    score += Math.min(4, effAtk(duel.player, theirs)) * 0.8;  // blocking face damage
  } else {
    score += card.atk * 0.9;                                   // unopposed pressure
    if (card.ability === 'strike') score += 1.6;
  }
  // Suit pairing is worth chasing.
  const counts = suitCounts(duel.foe);
  if (counts[card.suit] === 1) score += 1.8;
  if (counts[card.suit] >= 2) score += 0.7;
  // Low-skill rivals dither.
  score += (rng() - 0.5) * (1 - skill) * 7;
  return score;
}
function bestFoeMove(duel, rng) {
  const rival = DATA.RIVALS[duel.rivalIdx];
  let best = null;
  for (const card of duel.foe.hand) {
    if (card.cost > duel.foeEnergy) continue;
    for (let lane = 0; lane < 3; lane++) {
      const s = laneScore(duel, card, lane, rival.skill, rng);
      if (s > -Infinity && (!best || s > best.score)) best = { uid: card.uid, lane, score: s, card };
    }
  }
  return best;
}
/* Telegraph the rival's most likely next play for the intent panel. */
function planIntent(duel, rng) {
  const savedEnergy = duel.foeEnergy;
  duel.foeEnergy = Math.min(DATA.ENERGY_MAX, Math.max(1, duel.round));
  const move = bestFoeMove(duel, rng);
  duel.foeEnergy = savedEnergy;
  duel.intent = move ? { uid: move.uid, id: move.card.id, name: move.card.name, lane: move.lane } : null;
  return duel.intent;
}

/* ---- combat ---- */
function clashDamage(attackerSide, defenderSide, attacker, defender) {
  let dmg = effAtk(attackerSide, attacker);
  if (defender.ability === 'guard') dmg -= 2;
  if (defender.suit === 'stone' && suitCounts(defenderSide).stone >= 2) dmg -= 1;
  // A clash always scratches: walls slow the duel, they never freeze it.
  return dmg > 0 ? dmg : (effAtk(attackerSide, attacker) > 0 ? 1 : 0);
}
function resolveCombat(duel, campaign) {
  const events = [];
  // The market closes: from round 11 the last lanterns burn both keepers,
  // harder every round, so no duel can stall behind walls forever.
  if (duel.round >= 11) {
    const burn = duel.round - 10;
    duel.foe.life -= burn;
    duel.player.life -= burn;
    duel.log.push('The market closes — closing lanterns burn both keepers for ' + burn + '.');
    events.push({ type: 'face', lane: 1, side: 'foe', amount: burn });
    if (checkOver(duel, campaign)) return events;
  }
  // Leaf pair mending happens before the clash.
  for (const [sideName, side] of [['player', duel.player], ['foe', duel.foe]]) {
    if (activePairs(side).includes('leaf') && side.life > 0) {
      side.life = Math.min(side.maxLife, side.life + 1);
      duel.log.push((sideName === 'player' ? 'Your' : 'Rival') + ' Leaf Pair mends 1 life.');
    }
  }
  const deaths = [];
  for (let lane = 0; lane < 3; lane++) {
    const mine = duel.player.lanes[lane];
    const theirs = duel.foe.lanes[lane];
    if (!mine && !theirs) continue;
    duel.shakeLanes.push(lane);
    if (campaign) campaign.stats.clashes++;
    if (mine && theirs) {
      const toFoe = clashDamage(duel.player, duel.foe, mine, theirs);
      const toMine = clashDamage(duel.foe, duel.player, theirs, mine);
      const foeHpBefore = effHp(duel.foe, theirs);
      const myHpBefore = effHp(duel.player, mine);
      theirs.hp -= toFoe; mine.hp -= toMine;
      if (mine.ability === 'thorns') theirs.hp -= 1;
      if (theirs.ability === 'thorns') mine.hp -= 1;
      // Spillover: clash damage past a fallen card reaches its keeper.
      const spillFoe = Math.max(0, toFoe - foeHpBefore);
      const spillMine = Math.max(0, toMine - myHpBefore);
      if (spillFoe > 0) { duel.foe.life -= spillFoe; events.push({ type: 'face', lane, side: 'foe', amount: spillFoe }); }
      if (spillMine > 0) { duel.player.life -= spillMine; events.push({ type: 'face', lane, side: 'player', amount: spillMine }); }
      events.push({ type: 'clash', lane, mine: toMine, theirs: toFoe });
      duel.log.push(DATA.LANES[lane].name + ': ' + mine.name + ' deals ' + toFoe +
                    ', ' + theirs.name + ' deals ' + toMine + '.' +
                    (spillFoe ? ' ' + spillFoe + ' spills to the rival keeper!' : '') +
                    (spillMine ? ' ' + spillMine + ' spills to you!' : ''));
      if (campaign) campaign.stats.damageDealt += toFoe + spillFoe;
    } else if (mine) {
      let dmg = effAtk(duel.player, mine);
      if (mine.ability === 'strike') dmg += 2;
      duel.foe.life -= dmg;
      if (mine.ability === 'drain') duel.player.life = Math.min(duel.player.maxLife, duel.player.life + Math.ceil(dmg / 2));
      events.push({ type: 'face', lane, side: 'foe', amount: dmg });
      duel.log.push(mine.name + ' is unopposed in ' + DATA.LANES[lane].name + ' — ' + dmg + ' to the rival keeper!');
      if (campaign) campaign.stats.damageDealt += dmg;
    } else {
      let dmg = effAtk(duel.foe, theirs);
      if (theirs.ability === 'strike') dmg += 2;
      duel.player.life -= dmg;
      if (theirs.ability === 'drain') duel.foe.life = Math.min(duel.foe.maxLife, duel.foe.life + Math.ceil(dmg / 2));
      events.push({ type: 'face', lane, side: 'player', amount: dmg });
      duel.log.push(theirs.name + ' is unopposed in ' + DATA.LANES[lane].name + ' — ' + dmg + ' to you!');
    }
  }
  for (let lane = 0; lane < 3; lane++) {
    for (const side of [duel.player, duel.foe]) {
      const card = side.lanes[lane];
      if (card && effHp(side, card) <= 0) {
        deaths.push(card.name);
        side.discard.push(card.id);
        side.lanes[lane] = null;
        events.push({ type: 'death', lane, name: card.name });
      }
    }
  }
  if (deaths.length) duel.log.push('Fallen: ' + deaths.join(', ') + '.');
  checkOver(duel, campaign);
  return events;
}

/* ---- full turn cycle: player ends turn -> rival plays -> clash -> new round ---- */
function endTurn(duel, campaign, rng) {
  if (duel.over || duel.phase !== 'player') return [];
  const events = [];
  duel.phase = 'foe';
  duel.selectedUid = null;
  // You light the first lantern: the rival answers with one less energy
  // (they get to see your board before playing, so tempo is yours).
  duel.foeEnergy = Math.min(DATA.ENERGY_MAX, Math.max(1, duel.round - 1) + duel.foe.bonusEnergy);
  duel.foe.bonusEnergy = 0;
  // Rival plays while it can (intent first if still legal, then greedy).
  let guard = 0;
  while (!duel.over && guard++ < 8) {
    let move = null;
    if (duel.intent) {
      const card = duel.foe.hand.find((c) => c.uid === duel.intent.uid);
      if (card && card.cost <= duel.foeEnergy && !duel.foe.lanes[duel.intent.lane]) {
        move = { uid: card.uid, lane: duel.intent.lane };
      }
      duel.intent = null;
    }
    if (!move) move = bestFoeMove(duel, rng);
    if (!move) break;
    const res = playCard(duel, campaign, 'foe', move.uid, move.lane, rng);
    if (!res.ok) break;
    events.push(...res.events);
  }
  if (!duel.over) events.push(...resolveCombat(duel, campaign));
  if (duel.over) return events;
  // New round.
  duel.round++;
  if (campaign) campaign.stats.rounds++;
  duel.maxEnergy = Math.min(DATA.ENERGY_MAX, duel.round + duel.player.bonusEnergy);
  duel.energy = duel.maxEnergy;
  duel.player.bonusEnergy = 0;
  drawCards(duel.player, 1, duel.log, 'You');
  drawCards(duel.foe, 1, duel.log, DATA.RIVALS[duel.rivalIdx].name);
  duel.phase = 'player';
  duel.log.push('— Round ' + duel.round + ': ' + duel.energy + ' lantern energy. —');
  planIntent(duel, rng);
  checkOver(duel, campaign);
  return events;
}

/* ---- rewards ---- */
function rewardChoices(campaign, rng) {
  const pool = DATA.CARDS.filter((c) => c.rarity !== 'c' || rng() < 0.4);
  const picks = shuffle(pool, rng).slice(0, 3);
  // Guarantee at least one rare-or-better in the offer.
  if (!picks.some((c) => c.rarity !== 'c')) {
    picks[0] = shuffle(DATA.CARDS.filter((c) => c.rarity === 'r'), rng)[0];
  }
  return picks.map((c) => c.id);
}

const Engine = { makeRng, shuffle, instance, suitCounts, activePairs, effAtk, effGrd, effHp,
                 newCampaign, startDuel, legalLanes, canPlay, playCard, endTurn,
                 resolveCombat, bestFoeMove, planIntent, rewardChoices, checkOver, drawCards };
if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
if (typeof window !== 'undefined') window.Engine = Engine;
