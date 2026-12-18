'use strict';
/* EMBERLANTERN DUELS — DOM rendering. Every screen is rebuilt from state
   on each change; clicks are handled by delegation in main.js. */

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function suitOf(card) { return SUITS[card.suit]; }

/* One card face. opts: size class, effective atk/grd overrides, extra attrs. */
function cardHtml(card, opts) {
  opts = opts || {};
  const suit = suitOf(card);
  const atk = opts.atk !== undefined ? opts.atk : card.atk;
  const grd = opts.grd !== undefined ? opts.grd : card.grd;
  const hurt = card.hp !== undefined && card.hp < card.grd;
  const ability = ABILITIES[card.ability];
  const boosted = atk !== card.atk ? ' title="Base ' + card.atk + ', boosted by synergy"' : '';
  return '<div class="card rarity-' + card.rarity + ' ' + (opts.cls || '') + '"' +
    (opts.attrs || '') + boosted + '>' +
    '<div class="cost" title="Lantern energy cost">' + card.cost + '</div>' +
    '<div class="band" style="background:linear-gradient(150deg,' + suit.color + ',' + suit.deep + ')">' +
      '<div class="art">' + card.art + '</div>' +
      '<div class="suit-glyph" title="' + suit.name + '">' + suit.glyph + '</div>' +
    '</div>' +
    '<div class="cname">' + esc(card.name) + '</div>' +
    '<div class="csuit" style="color:' + suit.deep + '">' + suit.glyph + ' ' + suit.name +
      (card.rarity === 'l' ? ' · Legendary' : card.rarity === 'r' ? ' · Rare' : '') + '</div>' +
    (ability.name ? '<div class="cability"><b>' + ability.name + '.</b> ' +
      esc(ability.text.replace(/^[^:]+: /, '')) + '</div>' : '<div class="cability">&nbsp;</div>') +
    '<div class="stats">' +
      '<div class="stat stat-atk" title="Attack"><small>⚔</small>' + atk + '</div>' +
      '<div class="stat stat-grd' + (hurt ? ' hp-hurt' : '') + '" title="Guard / health left">' +
        '<small>⛨</small>' + (card.hp !== undefined && opts.showHp ? card.hp : grd) + '</div>' +
    '</div>' +
    (opts.keyTag ? '<div class="key-tag">' + opts.keyTag + '</div>' : '') +
  '</div>';
}
function cardBackHtml() { return '<div class="card-back"></div>'; }

function lanternsHtml() {
  const spots = [
    [3, 64, ''], [11, 96, 'teal'], [20, 52, 'rose'], [31, 88, ''], [43, 58, 'teal'],
    [55, 92, ''], [66, 54, 'rose'], [76, 90, 'teal'], [86, 60, ''], [94, 94, 'rose'],
  ];
  return '<div class="lanterns">' + spots.map(([x, y, cls], i) =>
    '<div class="lamp ' + cls + '" style="left:' + x + '%;top:' + (y - 70) +
    'px;animation-delay:' + (i * 0.37) + 's"></div>').join('') + '</div><div class="awnings"></div>';
}

function topbarHtml(state) {
  const c = state.campaign;
  return '<div class="topbar">' +
    '<div class="brand">◆ EMBERLANTERN<small>DUELS OF THE NIGHT MARKET</small></div>' +
    '<div class="spacer"></div>' +
    '<div class="purse" title="Coins won and crowns earned">🪙 ' + c.coins + ' coins &nbsp;♚ ' + c.crowns + ' crowns</div>' +
    '<button class="btn" data-action="deck">🂠 Deck (' + c.deck.length + ')</button>' +
    '<button class="btn" data-action="help">? How to play</button>' +
    '<button class="btn" data-action="mute">' + (Sound.muted ? '🔇 Muted' : '🔊 Sound') + '</button>' +
    (state.screen === 'battle' ? '<button class="btn" data-action="pause">⏸ Pause</button>' : '') +
  '</div>';
}

function progressDotsHtml(state, nowIdx) {
  let html = '<div class="progress-dots"><span>Campaign</span>';
  RIVALS.forEach((r, i) => {
    const cls = i < state.campaign.wins ? 'done' : (i === nowIdx ? 'now' : '');
    html += '<div class="dot ' + cls + '" title="' + esc(r.name) + '">' +
      (i < state.campaign.wins ? '♚' : r.face) + '</div>';
    if (i < RIVALS.length - 1) html += '<span>—</span>';
  });
  return html + '<span>' + state.campaign.wins + ' / ' + RIVALS.length + ' keepers beaten</span></div>';
}

/* ---------------- title ---------------- */
function titleHtml(state) {
  const showcase = ['lantern-wyrm', 'furnace-bride', 'mother-of-ebb', 'firefly-choir', 'mountain-bell']
    .map((id) => CARD_BY_ID[id]);
  const fan = showcase.map((card, i) =>
    '<div style="transform:rotate(' + ((i - 2) * 5) + 'deg) translateY(' + Math.abs(i - 2) * 8 + 'px)">' +
    cardHtml({ ...card, hp: card.grd }, { cls: 'card-mini' }) + '</div>').join('');
  const ladder = RIVALS.map((r, i) =>
    '<div class="rival-row"><div class="rival-face" style="background:linear-gradient(150deg,' +
      SUITS[r.suit].color + ',' + SUITS[r.suit].deep + ')">' + r.face + '</div>' +
      '<div><div class="rname">' + (i + 1) + '. ' + esc(r.name) + '</div>' +
      '<div class="rtitle">' + esc(r.title) + ' · purse 🪙' + r.purse + '</div></div>' +
      '<div class="rlife">♥ ' + r.life + '</div></div>').join('');
  const started = state.campaign.wins > 0 || state.campaign.losses > 0;
  return '<div class="title-screen"><div class="title-left">' +
    '<div class="game-title">EMBERLANTERN<span class="thin">D U E L S</span></div>' +
    '<p class="tagline">Five lantern-keepers rule the night market. Out-duel them across ' +
      'three rows — Dawn, Market and Harbor — with a deck that grows after every victory.</p>' +
    '<div class="counts">' +
      '<span class="count-chip">🂠 ' + CARDS.length + ' cards</span>' +
      '<span class="count-chip">♚ ' + RIVALS.length + ' rival keepers</span>' +
      '<span class="count-chip">◆●▲■ 4 suits</span>' +
      '<span class="count-chip">⚔ 3 duelling rows</span>' +
      '<span class="count-chip">✦ 8 abilities</span>' +
    '</div>' +
    '<div class="title-actions">' +
      '<button class="btn btn-primary btn-big" data-action="start">' +
        (started ? '▶ Continue the campaign' : '▶ Light the lanterns — play') + '</button>' +
      '<button class="btn" data-action="help">How to play</button>' +
    '</div>' +
    '<div class="keys-hint"><b>1–5</b> pick card · <b>Q W E</b> choose row · <b>Space</b> end turn · ' +
      '<b>H</b> help · <b>M</b> mute · or click a card, then a glowing row</div>' +
    '<div class="fan">' + fan + '</div>' +
  '</div><div class="ladder"><h2>THE FIVE KEEPERS</h2>' + ladder +
    '<p style="text-align:center;color:var(--dim);font-size:13px;margin-top:9px">' +
    'Beat a keeper, draft 1 of 3 reward cards, climb to the Sovereign.</p></div></div>';
}

/* ---------------- battle ---------------- */
function keeperBarHtml(state, sideName) {
  const duel = state.duel;
  const rival = RIVALS[duel.rivalIdx];
  if (sideName === 'foe') {
    const pct = Math.max(0, Math.round(100 * duel.foe.life / duel.foe.maxLife));
    const backs = duel.foe.hand.map(cardBackHtml).join('');
    return '<div class="keeper-bar">' +
      '<div class="keeper-face" style="background:linear-gradient(150deg,' + SUITS[rival.suit].color + ',' + SUITS[rival.suit].deep + ')">' + rival.face + '</div>' +
      '<div><div class="keeper-name">' + esc(rival.name) + '</div>' +
      '<div class="keeper-sub">' + esc(rival.title) + ' · duel ' + (duel.rivalIdx + 1) + ' of ' + RIVALS.length + '</div></div>' +
      '<div class="life-wrap"><div class="life-num">♥ ' + duel.foe.life + ' <small>/ ' + duel.foe.maxLife + ' life</small></div>' +
      '<div class="life-bar"><div class="life-fill" style="width:' + pct + '%"></div></div></div>' +
      '<div class="foe-hand"><div class="lbl">rival<br>hand</div>' + backs + '</div>' +
      '<div class="deck-pile"><b>' + duel.foe.deck.length + '</b>deck</div>' +
    '</div>';
  }
  const pct = Math.max(0, Math.round(100 * duel.player.life / duel.player.maxLife));
  return '<div class="keeper-bar">' +
    '<div class="keeper-face" style="background:linear-gradient(150deg,#ffb84d,#b84a12)">✦</div>' +
    '<div><div class="keeper-name">You, the Ember Keeper</div>' +
    '<div class="keeper-sub">' + esc(rival.style) + '</div></div>' +
    '<div class="life-wrap"><div class="life-num">♥ ' + duel.player.life + ' <small>/ ' + duel.player.maxLife + ' life</small></div>' +
    '<div class="life-bar"><div class="life-fill mine" style="width:' + pct + '%"></div></div></div>' +
    '<div style="margin-left:auto"></div>' +
    '<div class="deck-pile"><b>' + duel.player.deck.length + '</b>deck</div>' +
    '<div class="deck-pile"><b>' + duel.player.discard.length + '</b>discard</div>' +
  '</div>';
}

function slotHtml(state, sideName, lane) {
  const duel = state.duel;
  const side = duel[sideName];
  const card = side.lanes[lane];
  if (!card) {
    const selected = duel.player.hand.find((c) => c.uid === duel.selectedUid);
    const legal = sideName === 'player' && selected && Engine.canPlay(duel, selected);
    return '<div class="slot empty' + (legal ? ' legal' : '') + '"' +
      (legal ? ' data-action="lane" data-lane="' + lane + '" title="Play ' + esc(selected.name) + ' here (' + 'QWE'[lane] + ')"' : '') +
      '>' + (legal ? '✦' : '·') + '</div>';
  }
  return '<div class="slot">' + cardHtml({ ...card, hp: Engine.effHp(side, card) }, {
    cls: 'card-board', showHp: true,
    atk: Engine.effAtk(side, card), grd: Engine.effGrd(side, card),
  }) + '</div>';
}

function synergyHtml(state) {
  const duel = state.duel;
  const mine = Engine.activePairs(duel.player);
  const theirs = Engine.activePairs(duel.foe);
  const chip = (suit, who) => '<span class="synergy-chip" style="background:' + SUITS[suit].color +
    '" title="' + SUITS[suit].pairText + '">' + SUITS[suit].glyph + ' ' + SUITS[suit].pair +
    (who === 'foe' ? ' (rival)' : '') + '</span>';
  if (!mine.length && !theirs.length) {
    return '<div class="synergy-none">No suit pair yet. Stand 2 cards of one suit ' +
      '(◆ Ember, ● Tide, ▲ Leaf, ■ Stone) to light its pair bonus.</div>';
  }
  return mine.map((s) => chip(s, 'player')).join('') + theirs.map((s) => chip(s, 'foe')).join('') +
    '<div class="synergy-none">' +
    mine.concat(theirs).map((s) => SUITS[s].pairText).join(' ') + '</div>';
}

function intentHtml(state) {
  const duel = state.duel;
  const rival = RIVALS[duel.rivalIdx];
  if (!duel.intent) {
    return '<div class="intent-text">' + esc(rival.name) + ' is weighing the rows… ' +
      '<small>No telegraphed play this round.</small></div>';
  }
  const card = { ...CARD_BY_ID[duel.intent.id], hp: CARD_BY_ID[duel.intent.id].grd };
  return '<div class="intent-card">' + cardHtml(card, { cls: 'card-mini' }) +
    '<div class="intent-text">Next, <b>' + esc(rival.name) + '</b> intends to play ' +
    '<b>' + esc(duel.intent.name) + '</b> to <b>' + LANES[duel.intent.lane].name + '</b>.' +
    '<small>Block that row, race it, or make the trade hurt.</small></div></div>';
}

function battleHtml(state) {
  const duel = state.duel;
  const lanes = LANES.map((lane, i) =>
    '<div class="lane' + (duel.shakeLanes.includes(i) ? ' shake' : '') + '">' +
      slotHtml(state, 'foe', i) +
      '<div class="lane-label">' + lane.glyph + ' ' + lane.name.toUpperCase() +
        '<small>' + lane.hint + ' · key ' + 'QWE'[i] + '</small></div>' +
      slotHtml(state, 'player', i) +
      duel.floaters.filter((f) => f.lane === i).map((f) =>
        '<div class="floater' + (f.heal ? ' heal' : '') + '" style="left:' + f.x + '%;top:' + f.y + '%">' +
        f.text + '</div>').join('') +
    '</div>').join('');
  const hand = duel.player.hand.map((card, i) => {
    const afford = card.cost <= duel.energy && !duel.over;
    return cardHtml(card, {
      cls: (duel.selectedUid === card.uid ? 'selected' : '') + (afford ? '' : ' unaffordable'),
      attrs: ' data-action="hand" data-uid="' + card.uid + '" title="' + esc(card.name) +
        ' — cost ' + card.cost + (afford ? ', click then choose a row' : ', needs ' + card.cost + ' energy') + '"',
      keyTag: i < 5 ? String(i + 1) : '',
    });
  }).join('') || '<div style="color:var(--dim);font-size:16px;padding-bottom:70px">Your hand is empty — end the turn to draw.</div>';
  const lamps = Array.from({ length: ENERGY_MAX }, (_, i) =>
    '<div class="energy-lamp' + (i < duel.energy ? ' lit' : '') + '"></div>').join('');
  const log = duel.log.slice(-6).map((line) => '<div>' + esc(line) + '</div>').join('');
  const selected = duel.player.hand.find((c) => c.uid === duel.selectedUid);
  return '<div class="battle"><div class="board-col">' +
    keeperBarHtml(state, 'foe') +
    '<div class="lanes">' + lanes + '</div>' +
    '<div class="hand-row">' +
      '<div class="energy-box"><div class="energy-num">🏮 ' + duel.energy + ' / ' + duel.maxEnergy + '</div>' +
        '<div class="energy-lamps">' + lamps + '</div>' +
        '<div style="font-size:11.5px;color:var(--dim)">lantern energy</div></div>' +
      '<div class="hand">' + hand + '</div>' +
    '</div>' +
    keeperBarHtml(state, 'player') +
  '</div><div class="sidebar">' +
    '<div class="panel"><div class="round-chip">— ROUND ' + duel.round + ' —</div>' +
      '<div style="text-align:center;font-size:12.5px;color:var(--dim)">' +
      (selected ? 'Playing <b style="color:var(--gold)">' + esc(selected.name) + '</b>: pick a glowing row (Q/W/E)'
        : duel.player.lanes.every(Boolean) ? 'Your rows are full — end the turn to clash!'
                : 'Pick a card from your hand, then a row') + '</div></div>' +
    '<div class="panel"><h3>👁 RIVAL INTENT</h3>' + intentHtml(state) + '</div>' +
    '<div class="panel"><h3>✦ SUIT SYNERGY</h3>' + synergyHtml(state) + '</div>' +
    '<div class="panel log" id="battle-log">' + log + '</div>' +
    '<button class="btn btn-primary end-turn" data-action="end-turn"' + (duel.over ? ' disabled' : '') +
      '>End turn — clash! ⏎</button>' +
  '</div></div>';
}

/* ---------------- reward / defeat / champion ---------------- */
function rewardHtml(state) {
  const rival = RIVALS[state.duel.rivalIdx];
  const cards = state.rewardChoices.map((id) => {
    const base = CARD_BY_ID[id];
    return cardHtml({ ...base, hp: base.grd }, {
      cls: 'card-reward',
      attrs: ' data-action="reward" data-id="' + id + '" title="Add ' + esc(base.name) + ' to your deck"',
    });
  }).join('');
  return '<div class="center-screen">' +
    '<div class="crown-row">♚</div>' +
    '<h1>' + esc(rival.name) + ' is beaten!</h1>' +
    '<p class="sub">Their lanterns bow to yours. You earn <b style="color:var(--gold)">🪙 ' + rival.purse +
      ' coins</b> and one crown. Choose <b>1 of 3</b> reward cards to add to your deck ' +
      '(now ' + state.campaign.deck.length + ' cards) before the next keeper.</p>' +
    '<div class="reward-row">' + cards + '</div>' +
    progressDotsHtml(state, state.campaign.rivalIdx) +
  '</div>';
}

function defeatHtml(state) {
  const rival = RIVALS[state.duel.rivalIdx];
  return '<div class="center-screen">' +
    '<div class="crown-row" style="color:#8a7a9a">☾</div>' +
    '<h1>The lanterns go dark…</h1>' +
    '<p class="sub">' + esc(rival.name) + ' keeps ' + esc(rival.title) + ' tonight. ' +
      'Scouting report: ' + esc(rival.style) + ' Your deck keeps every card you drafted — ' +
      'retry the duel, or restart the whole campaign.</p>' +
    progressDotsHtml(state, state.campaign.rivalIdx) +
    '<div style="display:flex;gap:14px">' +
      '<button class="btn btn-primary btn-big" data-action="retry">↻ Retry this duel</button>' +
      '<button class="btn btn-big" data-action="restart">Restart campaign</button>' +
      '<button class="btn btn-big" data-action="title">Title screen</button>' +
    '</div>' +
    '<p class="sub" style="font-size:14px">Losses so far: ' + state.campaign.losses +
      ' · coins kept: 🪙 ' + state.campaign.coins + '</p>' +
  '</div>';
}

function championHtml(state) {
  const c = state.campaign;
  return '<div class="center-screen">' +
    '<div class="crown-row">♚ ♚ ♚ ♚ ♚</div>' +
    '<h1>CHAMPION OF THE NIGHT MARKET</h1>' +
    '<p class="sub">All five keepers bow, and the Sovereign hands you the master lantern. ' +
      'Every stall from Dawn Row to Harbor Row burns in your colours tonight.</p>' +
    progressDotsHtml(state, -1) +
    '<div class="stats-grid">' +
      '<div class="stat-box"><b>' + c.wins + ' / ' + RIVALS.length + '</b><span>keepers beaten</span></div>' +
      '<div class="stat-box"><b>🪙 ' + c.coins + '</b><span>coins won</span></div>' +
      '<div class="stat-box"><b>' + c.deck.length + '</b><span>cards in final deck</span></div>' +
      '<div class="stat-box"><b>' + c.stats.damageDealt + '</b><span>damage dealt</span></div>' +
      '<div class="stat-box"><b>' + c.stats.cardsPlayed + '</b><span>cards played</span></div>' +
      '<div class="stat-box"><b>' + c.stats.clashes + '</b><span>row clashes</span></div>' +
      '<div class="stat-box"><b>' + c.stats.rounds + '</b><span>rounds duelled</span></div>' +
      '<div class="stat-box"><b>' + c.losses + '</b><span>duels lost</span></div>' +
    '</div>' +
    '<div style="display:flex;gap:14px">' +
      '<button class="btn btn-primary btn-big" data-action="restart">▶ Play a new campaign</button>' +
      '<button class="btn btn-big" data-action="title">Title screen</button>' +
    '</div>' +
    '<p class="sub" style="font-size:14px">Fallen short instead? A loss shows the defeat screen — ' +
      'retry the same keeper with your drafted deck, no progress lost.</p>' +
  '</div>';
}

/* ---------------- overlays ---------------- */
function helpHtml() {
  const suitRows = Object.values(SUITS).map((s) =>
    '<li><b style="color:' + s.color + '">' + s.glyph + ' ' + s.name + ' Pair</b> — ' + s.pairText + '</li>').join('');
  const abilityRows = Object.values(ABILITIES).filter((a) => a.name).map((a) =>
    '<li>' + esc(a.text) + '</li>').join('');
  return '<div class="overlay" data-action="close-overlay"><div class="modal">' +
    '<h2>🏮 HOW TO PLAY — EMBERLANTERN DUELS</h2>' +
    '<p>Beat all <b>5 rival lantern-keepers</b>. In each duel you both guard a life total ' +
    '(you start at ♥ ' + PLAYER_LIFE + ') across <b>3 rows</b>: Dawn, Market and Harbor.</p>' +
    '<div class="cols"><div><h3 style="color:var(--gold);margin:10px 0 4px">EACH ROUND</h3><ul>' +
      '<li>You gain lantern energy equal to the round (1, then 2… up to ' + ENERGY_MAX + '), and draw a card.</li>' +
      '<li>Click a hand card (or press <b>1–5</b>), then a glowing empty row (or <b>Q / W / E</b>). The lantern in the corner is its cost; ⚔ is attack, ⛨ is guard/health.</li>' +
      '<li>Press <b>End turn</b> (Space). The rival plays — watch the <b>Intent</b> panel, it telegraphs their next card and row.</li>' +
      '<li>Then every row <b>clashes</b>: opposing cards deal their attack to each other at once. An <b>unopposed</b> card hits the rival keeper directly. Excess clash damage spills through to the keeper behind the fallen card; fallen cards go to discard.</li>' +
      '<li>First keeper to ♥ 0 loses. Win and draft <b>1 of 3</b> reward cards into your deck.</li>' +
      '<li>From round 11 the market closes: closing lanterns burn <b>both</b> keepers, harder each round — walls cannot stall forever.</li>' +
    '</ul></div><div><h3 style="color:var(--gold);margin:10px 0 4px">SUIT PAIRS (2+ standing)</h3><ul>' +
      suitRows + '</ul>' +
      '<h3 style="color:var(--gold);margin:10px 0 4px">ABILITIES</h3><ul>' + abilityRows + '</ul></div></div>' +
    '<p style="margin-top:8px">Keys: <b>1–5</b> card · <b>Q W E</b> row · <b>Space</b> end turn · ' +
    '<b>H</b> help · <b>M</b> mute · <b>Esc</b> close / pause.</p>' +
    '<div class="close-row"><button class="btn btn-primary" data-action="close-overlay">Back to the market</button></div>' +
  '</div></div>';
}
function deckHtml(state) {
  const counts = {};
  for (const id of state.campaign.deck) counts[id] = (counts[id] || 0) + 1;
  const cards = Object.keys(counts).sort((a, b) => CARD_BY_ID[a].cost - CARD_BY_ID[b].cost)
    .map((id) => {
      const base = CARD_BY_ID[id];
      return '<div style="text-align:center">' +
        cardHtml({ ...base, hp: base.grd }, { cls: 'card-mini' }) +
        '<div style="font-size:13px;color:var(--gold);margin-top:3px">× ' + counts[id] + '</div></div>';
    }).join('');
  return '<div class="overlay" data-action="close-overlay"><div class="modal">' +
    '<h2>🂠 YOUR DECK — ' + state.campaign.deck.length + ' cards</h2>' +
    '<p style="margin-bottom:12px">Drafted rewards join this deck for every later duel. ' +
    CARDS.length + ' different cards exist in the market; rarity frames: bronze common, blue rare, gold legendary.</p>' +
    '<div class="deck-grid">' + cards + '</div>' +
    '<div class="close-row"><button class="btn btn-primary" data-action="close-overlay">Close deck</button></div>' +
  '</div></div>';
}
function pauseHtml() {
  return '<div class="overlay"><div class="modal" style="width:min(440px,94vw);text-align:center">' +
    '<h2>⏸ PAUSED</h2><p>The market holds its breath.</p>' +
    '<div class="close-row" style="display:flex;flex-direction:column;gap:10px;align-items:center">' +
      '<button class="btn btn-primary btn-big" data-action="resume">▶ Resume duel</button>' +
      '<button class="btn" data-action="retry">↻ Restart this duel</button>' +
      '<button class="btn" data-action="title">Quit to title</button>' +
    '</div></div></div>';
}

function render(state) {
  let body = '';
  if (state.screen === 'title') body = titleHtml(state);
  else if (state.screen === 'battle') body = battleHtml(state);
  else if (state.screen === 'reward') body = rewardHtml(state);
  else if (state.screen === 'defeat') body = defeatHtml(state);
  else if (state.screen === 'champion') body = championHtml(state);
  let overlay = '';
  if (state.overlay === 'help') overlay = helpHtml();
  else if (state.overlay === 'deck') overlay = deckHtml(state);
  else if (state.overlay === 'pause') overlay = pauseHtml();
  document.getElementById('app').innerHTML =
    lanternsHtml() + topbarHtml(state) + body + overlay +
    (state.toast ? '<div class="toast">' + esc(state.toast) + '</div>' : '');
  const log = document.getElementById('battle-log');
  if (log) log.scrollTop = log.scrollHeight;
}
if (typeof window !== 'undefined') window.render = render;
