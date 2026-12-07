// Opponents' spells you can answer: with the simulation on and a counter or copy spell in hand, passing the turn steps
// through each opponent's turn, and the spells their turn rolled are real cards from their decks, cast one at a time.
// Counterspell sends one to their graveyard, Narset's Reversal copies one and returns it to their hand, and the rest
// resolve for them. Without an answer in hand the turn passes as before.
const { table, check } = require('./lib');
(async () => {
  const T = await table();
  const { ev, go, press, pick, state } = T;
  const pass = async () => { await go(() => nextTurn()); await T.p.waitForTimeout(220); for (let i = 0; i < 2; i++) await ev(() => { if (!document.getElementById('sheet').hidden && /While your opponents/.test(document.getElementById('sheetTitle').textContent)) closeSheet(null); }); };

  await T.setup(['Counterspell', "Narset's Reversal"], ['Island', 'Island', 'Island', 'Island'], 'troi');
  await ev(() => { simOpps = true; stepOpps = true; OPP_SIM.spells = [[2, 100]]; S.opp.forEach((o, i) => { o.cards = null; }); });
  await pass();
  check("Holding Counterspell: opponent 1's turn opens, with two spells planned from their deck", await state(() => S.oppTurn === 0 && S.oppPlan.length === 2 && S.oppPlan.every(n => oppDeckOf(0).cards.includes(n))), await state(() => JSON.stringify(S.oppPlan)));
  check('The turn button shows their next spell', await state(() => /Opponent 1 casts a spell \(2 left\)/.test(document.querySelector('[data-act=next]').textContent)));
  await ev(() => { S.oppPlan = ['Exsanguinate', 'Sheoldred, the Apocalypse']; });
  await go(() => nextTurn()); await T.p.waitForTimeout(150);
  check('Opponent 1 casts Exsanguinate: it waits on the stack', await state(() => S.stack.length === 1 && S.stack[0].oppCast && S.stack[0].name === 'Exsanguinate' && /Opponent 1: Exsanguinate/.test(document.getElementById('stack').textContent)));
  await go(() => nextTurn()); await T.p.waitForTimeout(100);
  check('Their next spell waits for the stack to clear', await state(() => /Resolve the stack before they cast/.test(document.getElementById('banner').textContent)));
  await go(() => cast('Counterspell', 'hand')); await go(() => resolveTop()); await T.p.waitForTimeout(120); await press('Counter it'); await T.p.waitForTimeout(120);
  check('Counterspell countered it: their spell left the stack', await state(() => !S.stack.length && S.turnLog.some(e => e.a === "opponent's spell" && e.c === 'Exsanguinate')));
  await go(() => nextTurn()); await T.p.waitForTimeout(150);
  check('Opponent 1 casts Sheoldred', await state(() => S.stack.length === 1 && S.stack[0].name === 'Sheoldred, the Apocalypse'));
  await go(() => resolveTop()); await T.p.waitForTimeout(120);
  check('It resolves for them (nothing enters on your side)', await state(() => !S.stack.length && !S.bf.some(p => p.name === 'Sheoldred, the Apocalypse')));
  check('With no spells left the button ends their turn', await state(() => /End opponent 1's turn/.test(document.querySelector('[data-act=next]').textContent)));

  // Narset's Reversal copies an opponent's spell and returns it to their hand
  await pass();
  await ev(() => { S.oppPlan = ['Risky Shortcut']; S.bf.forEach(p => p.tapped = false); });
  await go(() => nextTurn()); await T.p.waitForTimeout(150);
  const h = await state(() => S.opp[1].hand);
  await go(() => cast("Narset's Reversal", 'hand')); await go(() => resolveTop()); await T.p.waitForTimeout(120); await press('Copy it'); await T.p.waitForTimeout(120);
  check("Narset's Reversal: your copy of Risky Shortcut is on the stack, theirs went back to their hand", await state(h => S.stack.some(x => x.kind === 'copy' && x.name === 'Risky Shortcut') && !S.stack.some(x => x.oppCast) && S.opp[1].hand === h + 1, h));
  const hand0 = await state(() => S.hand.length);
  await go(() => resolveTop()); await T.p.waitForTimeout(120);
  check('Your copy resolved for you: two cards', await state(n => S.hand.length === n + 2, hand0));

  // no answer in hand: the turn passes straight through
  await T.setup(['Island'], ['Island']);
  await ev(() => { simOpps = true; stepOpps = true; });
  await pass();
  check('Without a counter or copy spell, passing goes straight to your next turn', await state(() => S.oppTurn == null && S.turn === 2));
  await ev(() => { simOpps = false; });
  await T.done();
})();
