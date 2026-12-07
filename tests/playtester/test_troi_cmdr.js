// Cmdr. Troi, Outgoing Empath: the deck, casting Troi, the opponents' turns you act in while Troi is out, Troi's offer
// (opponents hold real cards; they take it with a spell in hand at the chance you set, or decline and you draw),
// copies of their spells, Bender's Waterskin, Illusionist's Bracers, Marvin, Twinning Staff and Theoretical Duplication.
const { table, check } = require('./lib');
const TROI = 'Cmdr. Troi, Outgoing Empath';
(async () => {
  const T = await table();
  const { ev, go, press, pick, state } = T;
  const setup = (h, b) => T.setup(h, b, 'troi');
  const resolve = async () => { await go(() => { resolveTop(); }); };
  const menu = async (n, label) => { await go(n => bfMenu(S.bf.find(p => ident(p) === n).uid), n); await press(label); await T.p.waitForTimeout(120); };
  const pass = async () => { await go(() => nextTurn()); await T.p.waitForTimeout(200); };
  const hand = (i, cards) => ev(([i, cards]) => { S.opp[i].cards = cards; S.opp[i].hand = cards.length; }, [i, cards]);
  const chance = v => ev(v => { localStorage.setItem('cge-troi-accept', String(v)); }, v);

  await setup([], []);
  check('The Troi deck has 99 cards and Troi in the command zone; colours UR', await state(() => DECK.id === 'troi' && DECK.cards.length === 99 && S.cmdZone.includes('Cmdr. Troi, Outgoing Empath') && IDENT === 'UR'));

  // cast from the command zone, then tax
  await setup([], ['Island', 'Island', 'Mountain', 'Mountain']);
  await go(() => zoneMenu('cmd', 'Cmdr. Troi, Outgoing Empath')); await press('Cast (tax 0)'); await T.p.waitForTimeout(150);
  check('Troi resolved from the command zone', await state(t => S.bf.some(p => p.name === t) && S.cmd[t] === 1, TROI));

  // on your own turn the ability does nothing but explain
  await ev(t => { S.bf.find(p => p.name === t).etbTurn = 0; }, TROI);
  await menu(TROI, '{T}: an opponent whose turn it is');
  check('On your turn Troi says to use it on an opponent\'s turn', await state(() => /opponent's turn/.test(document.getElementById('banner').textContent) && !S.stack.length));

  // passing with Troi out walks through the opponents' turns
  await setup([], [TROI, "Bender's Waterskin"]);
  await ev(() => { S.bf[1].tapped = true; });
  await pass();
  check("Opponent 1's turn: they drew, the Next button ends their turn, Bender's Waterskin untapped", await state(() => S.oppTurn === 0 && S.opp[0].hand === 8 && S.turn === 1 && /End opponent 1's turn/.test(document.querySelector('[data-act=next]').textContent) && !S.bf[1].tapped));
  check('Each opponent plays one of the other decks', await state(() => { const d = oppDeckOf(0); return d && d.id !== 'troi'; }));

  // the offer: with a spell in hand and a 100% chance they cast their most expensive spell, you copy it
  await chance(100); await hand(0, ['Island', 'Lightning Bolt', 'Mind Stone', 'Rite of Flame']);
  await menu(TROI, '{T}: an opponent whose turn it is');
  check('Troi\'s offer asks what opponent 1 does', (await T.title()).startsWith('Cmdr. Troi: opponent 1 may cast a spell'));
  check('It shows their hand size and the chance', await state(() => /holds 4 cards, 3 of them spells/.test(document.getElementById('sheetBody').textContent) && document.getElementById('troiPct').value === '100'));
  await press('See what they do'); await T.p.waitForTimeout(150);
  check('They cast Mind Stone (the most expensive): your copy is on the stack, their hand is 3', await state(() => S.stack.some(x => x.kind === 'copy' && x.name === 'Mind Stone') && S.opp[0].hand === 3 && !S.opp[0].cards.includes('Mind Stone')));
  await T.resolveAll(); await T.p.waitForTimeout(150);
  check('The copy of their Mind Stone is your token', await state(() => S.bf.some(p => p.name === 'Mind Stone' && p.token)));

  // decline: you draw
  await ev(() => { S.bf.find(p => p.name === 'Cmdr. Troi, Outgoing Empath').tapped = false; });
  await chance(0);
  const h0 = await state(() => S.hand.length);
  await menu(TROI, '{T}: an opponent whose turn it is'); await press('See what they do'); await T.p.waitForTimeout(120);
  check('At 0% they decline and you draw', await state(h => S.hand.length === h + 1 && S.opp[0].hand === 3, h0));
  await ev(() => { S.bf.find(p => p.name === 'Cmdr. Troi, Outgoing Empath').tapped = false; });
  await chance(100); await hand(0, ['Island', 'Mountain']);
  await menu(TROI, '{T}: an opponent whose turn it is'); await press('See what they do'); await T.p.waitForTimeout(120);
  check('With only lands in hand they can\'t take it: you draw', await state(h => S.hand.length === h + 2, h0));

  // naming their spell yourself: a burn copy asks for its target
  await ev(() => { S.bf.find(p => p.name === 'Cmdr. Troi, Outgoing Empath').tapped = false; });
  await menu(TROI, '{T}: an opponent whose turn it is'); await press('They cast a spell');
  await ev(() => { document.getElementById('ncName').value = 'Lightning Bolt'; }); await press('That one'); await T.p.waitForTimeout(100);
  check('A copy of Lightning Bolt asks for a target', (await T.title()).startsWith('Copy of Lightning Bolt: 3 damage'));
  await press('Target it'); await T.resolveAll(); await T.p.waitForTimeout(150);
  check('The copy hit an opponent for 3', await state(() => S.opp.some(o => o.life === 37)));

  // through all three opponents and back to you
  await pass();
  check("Opponent 2's turn", await state(() => S.oppTurn === 1));
  await pass(); await pass();
  check('Back to your turn 2, everything untapped', await state(() => S.oppTurn == null && S.turn === 2 && !S.bf.find(p => p.name === 'Cmdr. Troi, Outgoing Empath').tapped && /Next turn/.test(document.querySelector('[data-act=next]').textContent)));

  // no Troi: the opponents' turns pass as before
  await setup([], ['Island']);
  await pass();
  check('Without Troi passing goes straight to your next turn', await state(() => S.oppTurn == null && S.turn === 2));

  // Illusionist's Bracers on Troi: each activation is copied, so two offers
  await setup([], [TROI, "Illusionist's Bracers"]);
  await ev(() => { S.bf[1].on = S.bf[0].uid; });
  await pass();
  await chance(0);
  const h1 = await state(() => S.hand.length);
  await menu(TROI, '{T}: an opponent whose turn it is');
  check('The Bracers copied the offer: two on the stack', await state(() => S.stack.filter(x => x.eff === 'abTrOffer').length === 2));
  await T.resolveAll(); await T.p.waitForTimeout(100); await press('See what they do'); await T.p.waitForTimeout(100); await press('See what they do'); await T.p.waitForTimeout(150);
  check('Two declines: two cards', await state(h => S.hand.length === h + 2, h1));

  // Marvin has Troi's ability; Twinning Staff copies twice; Theoretical Duplication copies their creature
  await setup(['Theoretical Duplication'], [TROI, 'Marvin, Murderous Mimic', 'Twinning Staff', 'Island', 'Island', 'Island']);
  await pass(); await chance(100);
  await go(() => cast('Theoretical Duplication', 'hand')); await T.resolveAll(); await T.p.waitForTimeout(150);
  await hand(0, ['Snapcaster Mage']);
  await go(() => bfMenu(S.bf.find(p => p.name === 'Marvin, Murderous Mimic').uid));
  check('Marvin offers Troi\'s ability', await state(() => [...document.querySelectorAll('#sheetButtons button')].some(b => b.textContent.startsWith('{T}: an opponent whose turn it is') && b.textContent.includes('(Cmdr. Troi)'))));
  await press('{T}: an opponent whose turn it is'); await T.p.waitForTimeout(120);
  await press('See what they do'); await T.p.waitForTimeout(150);
  check('Twinning Staff: two copies of their Snapcaster Mage on the stack; Theoretical Duplication made a third', await state(() => S.stack.filter(x => x.kind === 'copy' && x.name === 'Snapcaster Mage').length === 2 && S.bf.filter(p => p.name === 'Snapcaster Mage' && p.token).length === 1));
  await ev(() => { askOrder = false; }); await T.resolveAll(); await T.p.waitForTimeout(150);
  for (let i = 0; i < 4; i++) await ev(() => { if (!document.getElementById('sheet').hidden) closeSheet(null); });
  check('Three Snapcaster tokens in the end', await state(() => S.bf.filter(p => ident(p) === 'Snapcaster Mage' && p.token).length === 3));
  await T.done();
})();
