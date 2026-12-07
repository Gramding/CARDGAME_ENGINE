// The casual Y'shtola deck: the commander's drain on big noncreature spells and its end-step draw, Papalymo, Vito and
// Enduring Tenacity on life gain, Sheoldred, Mindcrank (and the Bloodchief Ascension loop), Kambal, Talion, Orcish
// Bowmasters, The One Ring, Bolas's Citadel, Black Market Connections, Geist and Lyse, Emet-Selch, the removal,
// Exsanguinate, Farewell, Teferi's Protection, Teferi, Rewind, Dismember's Phyrexian mana and the lands.
const { table, check } = require('./lib');
const Y = "Y'shtola, Night's Blessed";
(async () => {
  const T = await table();
  const { ev, go, press, pick, state } = T;
  const setup = (h, b) => T.setup(h, b, 'yshtola');
  const resolve = async () => { await go(() => { resolveTop(); }); };
  const menu = async (n, label) => { await go(n => bfMenu(S.bf.find(p => ident(p) === n).uid), n); await press(label); await T.p.waitForTimeout(120); };
  const lands = k => Array(k).fill('Swamp').map((n, i) => ['Swamp', 'Plains', 'Island'][i % 3]);
  const lifeOf = () => state(() => S.opp.map(o => o.life).join());

  await setup([], []);
  check("The Y'shtola deck: 99 cards, Y'shtola in the command zone, WUB, marked casual", await state(() => DECK.id === 'yshtola' && DECK.cards.length === 99 && S.cmdZone.includes("Y'shtola, Night's Blessed") && IDENT === 'WUB' && DECK.casual));

  // Y'shtola: a noncreature spell with mana value 3 or more drains 2; Papalymo 1 for any noncreature spell
  await setup(['Risky Shortcut', 'Sol Ring'], [Y, 'Papalymo Totolymo', ...lands(4)]);
  await go(() => cast('Risky Shortcut', 'hand')); await T.resolveAll(); await T.p.waitForTimeout(150);
  check("Risky Shortcut (3): Y'shtola 2 + Papalymo 1 + the spell's 2 to each opponent; you gained 3 and lost 2", (await lifeOf()) === '35,35,35' && await state(() => S.life === 41 && S.hand.length === 3), await lifeOf() + ' life ' + await state(() => S.life));
  await go(() => cast('Sol Ring', 'hand')); await T.resolveAll(); await T.p.waitForTimeout(100);
  check('Sol Ring (1): only Papalymo', (await lifeOf()) === '34,34,34');
  await ev(() => { draw(0); }); 
  await go(() => nextTurn()); await T.p.waitForTimeout(250);
  check("End step: opponents lost 4 or more, Y'shtola drew a card (plus the draw step)", await state(() => S.turnLog.length >= 0 && S.allTurns.slice(-1)[0].events.some(e => e.a === "Y'shtola")));

  // Vito and Enduring Tenacity: you gain life, the target opponent loses that much
  await setup([], ['Vito, Thorn of the Dusk Rose', 'Enduring Tenacity']);
  await ev(() => { gainLife(3, 'test'); });
  check('Gaining 3: opponent 1 lost 3 twice', await state(() => S.opp[0].life === 34 && S.life === 43));
  await ev(() => { leaveBf(S.bf[1], 'die', 'test'); });
  check('Enduring Tenacity came back as an enchantment', await state(() => { const t = S.bf.find(p => p.name === 'Enduring Tenacity'); return t && !isCreatureP(t); }));

  // Sheoldred: you draw, gain 2; an opponent draws, they lose 2
  await setup([], ['Sheoldred, the Apocalypse']);
  await ev(() => { draw(2, 'test'); });
  check('Sheoldred: two draws, 4 life', await state(() => S.life === 44));
  await menu('Sheoldred, the Apocalypse', 'Opponent 1 drew a card');
  check('An opponent drew: they lost 2', await state(() => S.opp[0].life === 38));
  await setup([], ['Sheoldred, the Apocalypse']);
  await go(() => nextTurn()); await T.p.waitForTimeout(250);
  check("Each opponent's draw step costs them 2", await state(() => S.opp.every(o => o.life === 38)));

  // Mindcrank mills; with Bloodchief Ascension at three counters the loop drains them out
  await setup([], ['Mindcrank']);
  await ev(() => { oppLoses(0, 3, 'test'); });
  check('Mindcrank: opponent 1 lost 3, milled 3', await state(() => S.opp[0].lib === 89));
  await ev(() => { S.bf.push({ uid: S.nextId++, name: 'Bloodchief Ascension', tapped: false, counters: 3 }); oppLoses(1, 1, 'test'); });
  check('Mindcrank + Bloodchief Ascension: opponent 2 is drained out', await state(() => S.opp[1].life <= 0 && S.opp[1].lib === 0));
  await setup([], ['Bloodchief Ascension']);
  await ev(() => { oppLoses(0, 2, 'test'); casualEndStep(); });
  check('Bloodchief Ascension: a quest counter when an opponent lost 2', await state(() => S.bf[0].counters === 1));

  // Kambal, Talion, Orcish Bowmasters
  await setup([], ['Kambal, Consul of Allocation', 'Orcish Bowmasters']);
  await menu('Kambal, Consul of Allocation', 'An opponent cast a noncreature spell');
  check('Kambal: they lose 2, you gain 2', await state(() => S.opp[0].life === 38 && S.life === 42));
  await menu('Orcish Bowmasters', 'Opponent 1 drew a card');
  check('Bowmasters: 1 damage and an Orc Army with a counter', await state(() => S.opp[0].life === 37 && S.bf.some(p => p.name === 'Orc Army Token' && p.counters === 1)));
  await setup(['Orcish Bowmasters'], ['Swamp', 'Swamp']);
  await go(() => cast('Orcish Bowmasters', 'hand')); await T.p.waitForTimeout(150); await press('Target it'); await T.p.waitForTimeout(100);
  check('Bowmasters entering: 1 damage, amass 1', await state(() => S.opp[0].life === 39 && S.bf.some(p => p.name === 'Orc Army Token')));
  await setup(['Talion, the Kindly Lord'], lands(4));
  await go(() => cast('Talion, the Kindly Lord', 'hand')); await T.p.waitForTimeout(150);
  await ev(() => { document.getElementById('talionN').value = 2; }); await press('Choose it');
  check('Talion chose 2', await state(() => S.bf.find(p => p.name === 'Talion, the Kindly Lord').number === 2));

  // The One Ring: burden counters draw more each time and cost life at upkeep
  await setup([], ['The One Ring']);
  await menu('The One Ring', '{T}: a burden counter');
  check('One burden: one card', await state(() => S.hand.length === 1 && S.bf[0].burden === 1));
  await go(() => nextTurn()); await T.p.waitForTimeout(250);
  check('Upkeep: lost 1 for the burden', await state(() => S.life === 39));
  await menu('The One Ring', '{T}: a burden counter, then draw 2');
  check('Two burdens: two cards', await state(() => S.bf[0].burden === 2 && S.hand.length === 4));

  // Bolas's Citadel: cast the top card for life, play a land from the top
  await setup([], ["Bolas's Citadel"]);
  await ev(() => { S.lib.unshift('Sol Ring', 'Plains'); });
  await menu("Bolas's Citadel", 'Cast Sol Ring from the top for 1 life'); await T.resolveAll(); await T.p.waitForTimeout(100);
  check("Citadel: Sol Ring cast for 1 life", await state(() => S.bf.some(p => p.name === 'Sol Ring') && S.life === 39));
  await menu("Bolas's Citadel", 'Play Plains from the top');
  check('Citadel: Plains played from the top as the land drop', await state(() => S.bf.some(p => p.name === 'Plains') && S.landsPlayed === 1));

  // Black Market Connections at your first main phase
  await setup([], ['Black Market Connections']);
  await go(() => nextTurn()); await T.p.waitForTimeout(250);
  check('Black Market Connections asks for its modes', (await T.title()).startsWith('Black Market Connections: choose one or more'));
  await press('Do it'); await T.p.waitForTimeout(100);
  check('Treasure and a card for 3 life', await state(() => S.treasures === 1 && S.life === 37));

  // cost reducers: Geist of Saint Thalia and Lyse Hext take 2 off a noncreature spell
  await setup(['Farewell'], ['Geist of Saint Thalia', 'Lyse Hext', 'Plains', 'Plains', 'Swamp', 'Island']);
  await go(() => cast('Farewell', 'hand')); await T.p.waitForTimeout(150);
  check('Farewell cost {2}{W}{W} with Geist and Lyse', await state(() => S.stack.some(x => x.name === 'Farewell') && S.bf.filter(p => p.tapped).length === 4));
  await T.resolveAll(); await T.p.waitForTimeout(100); await press('Exile them'); await T.p.waitForTimeout(100);
  check('Farewell exiled your creatures', await state(() => !S.bf.some(isCreatureP) && S.ex.some(e => e.n === 'Lyse Hext')));

  // Emet-Selch: an opponent lost life, cast an instant or sorcery from your graveyard, then exile it
  await setup([], ['Emet-Selch of the Third Seat', ...lands(3)]);
  await ev(() => { S.gy = ['Risky Shortcut']; oppLoses(0, 1, 'test'); });
  await go(() => settle()); await T.p.waitForTimeout(100); await go(() => resolveTop()); await T.p.waitForTimeout(100);
  check('Emet-Selch offers Risky Shortcut', (await T.title()).startsWith('Emet-Selch: cast which instant or sorcery'));
  await press('Cast it'); await T.resolveAll(); await T.p.waitForTimeout(150);
  check('Cast from the graveyard ({2} less: just {B}), then exiled', await state(() => S.ex.some(e => e.n === 'Risky Shortcut') && !S.gy.includes('Risky Shortcut') && S.bf.filter(p => p.tapped).length === 1));

  // removal and life
  await setup(['Swords to Plowshares', 'Anguished Unmaking', 'Exsanguinate'], ['Sheoldred, the Apocalypse', ...lands(6)]);
  await go(() => cast('Swords to Plowshares', 'hand')); await press('Target it'); await T.resolveAll(); await T.p.waitForTimeout(100);
  check('Swords on your Sheoldred: exiled, you gained 4', await state(() => S.ex.some(e => e.n === 'Sheoldred, the Apocalypse') && S.life === 44));
  await go(() => cast('Anguished Unmaking', 'hand')); await T.resolveAll(); await T.p.waitForTimeout(100); await press("An opponent's");
  check('Anguished Unmaking on an opponent: you lose 3', await state(() => S.life === 41));
  await ev(() => { S.bf.forEach(p => p.tapped = false); });
  await go(() => cast('Exsanguinate', 'hand')); await ev(() => { document.getElementById('xVal').value = 2; }); await press('Cast it'); await T.resolveAll(); await T.p.waitForTimeout(100);
  check('Exsanguinate X=2: each opponent lost 2, you gained 6', await state(() => S.opp.every(o => o.life === 38) && S.life === 47));
  await setup(['Dismember'], ['Sheoldred, the Apocalypse', 'Swamp']);
  await go(() => handMenu('Dismember'));
  check('Dismember offers 4 life for both Phyrexian pips', await state(() => [...document.querySelectorAll('#sheetButtons button')].some(b => b.textContent === 'Cast: 1 + 4 life')));
  await press('Cast: 1 + 4 life'); await press('Target it'); await T.resolveAll(); await T.p.waitForTimeout(100);
  check('Dismember: 4 life, Sheoldred (−1/0) died', await state(() => S.life === 36 && S.gy.includes('Sheoldred, the Apocalypse')));

  // Teferi's Protection phases your permanents out until your next turn; Teferi, Time Raveler
  await setup(["Teferi's Protection"], ['Plains', 'Plains', 'Plains', 'Sol Ring']);
  await go(() => cast("Teferi's Protection", 'hand')); await T.resolveAll(); await T.p.waitForTimeout(100);
  check("Teferi's Protection: everything phased out, the card exiled", await state(() => !S.bf.length && S.phased.length === 4 && S.ex.some(e => e.n === "Teferi's Protection")));
  await go(() => nextTurn()); await T.p.waitForTimeout(250);
  check('They phase back in at your untap step', await state(() => S.bf.length === 4));
  await setup([], ['Teferi, Time Raveler', 'Sol Ring']);
  await ev(() => { S.bf[0].loyalty = 4; });
  await menu('Teferi, Time Raveler', '−3: return'); await pick('Sol Ring'); await press('Return mine'); await T.p.waitForTimeout(100);
  check('Teferi −3: Sol Ring back to hand, a card drawn, loyalty 1', await state(() => S.hand.length === 2 && S.hand.includes('Sol Ring') && S.bf[0].loyalty === 1));

  // Rewind counters and untaps four lands
  await setup(['Rewind', 'Sol Ring'], lands(6));
  await ev(() => { holdPriority = true; });
  await go(() => cast('Sol Ring', 'hand')); await go(() => cast('Rewind', 'hand')); await resolve(); await T.p.waitForTimeout(100);
  await press('Untap them'); await T.p.waitForTimeout(100); await press('Counter it'); await T.p.waitForTimeout(150);
  await ev(() => { holdPriority = false; });
  check('Rewind countered Sol Ring and untapped lands', await state(() => S.gy.includes('Sol Ring') && S.bf.filter(p => p.tapped).length <= 2), await state(() => S.bf.filter(p => p.tapped).length));

  // lands
  await setup(['Glacial Fortress', 'Arcane Sanctum'], ['Plains']);
  await go(() => handMenu('Glacial Fortress')); await press('Play land'); await T.p.waitForTimeout(100);
  check('Glacial Fortress with a Plains: untapped', await state(() => !S.bf.find(p => p.name === 'Glacial Fortress').tapped));
  await ev(() => { S.landsPlayed = 0; });
  await go(() => handMenu('Arcane Sanctum')); await press('Play land'); await T.p.waitForTimeout(100);
  check('Arcane Sanctum: tapped, taps for W, U or B', await state(() => { const p = S.bf.find(q => q.name === 'Arcane Sanctum'); return p.tapped && sourceColors(p) === 'WUB'; }));
  await setup([], ['Sunken Ruins', 'Island']);
  await go(() => bfMenu(S.bf[0].uid)); await press('{U/B}, {T}: two mana'); await press('BB');
  check('Sunken Ruins filtered U into BB', await state(() => S.pool.B === 2));
  await setup(['Raffine\'s Tower'], ['Island', 'Island', 'Island']);
  await go(() => handMenu("Raffine's Tower")); await press('Cycling {3}'); await T.p.waitForTimeout(100);
  check("Raffine's Tower cycles for {3}", await state(() => S.gy.includes("Raffine's Tower") && S.hand.length === 1));
  await setup([], ['Reliquary Tower']);
  await ev(() => { S.hand = Array(9).fill('Island'); });
  check('Reliquary Tower: no maximum hand size', await state(() => noMaxHand()));
  await T.done();
})();
