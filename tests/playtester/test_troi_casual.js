// Troi against the casual decks: the three opponents play Y'shtola, Pantlaza and Miirym (one each), their hands hold
// cards from those lists, and a copy of their spell works for you (a Dinosaur's token copy gets its enter trigger).
const { table, check } = require('./lib');
const TROI = 'Cmdr. Troi, Outgoing Empath';
(async () => {
  const T = await table();
  const { ev, go, press, pick, state } = T;
  await T.setup([], [TROI], 'troi');
  check('The opponents play the three casual decks, one each', await state(() => [0, 1, 2].map(i => oppDeckOf(i).id).join() === 'yshtola,pantlaza,miirym'));
  check("Their hands come from their own lists", await state(() => [0, 1, 2].every(i => { const d = oppDeckOf(i); return oppCards(i).length === S.opp[i].hand && oppCards(i).every(n => d.cards.includes(n)); })));
  await go(() => nextTurn()); await T.p.waitForTimeout(200);
  await go(() => nextTurn()); await T.p.waitForTimeout(200);
  check("Opponent 2's turn: they play the Pantlaza list", await state(() => S.oppTurn === 1 && oppDeckOf(1).name.startsWith('Pantlaza')));
  await ev(() => { localStorage.setItem('cge-troi-accept', '100'); S.opp[1].cards = ['Forest', 'Regisaur Alpha', 'Cultivate']; S.opp[1].hand = 3; });
  await go(() => bfMenu(S.bf.find(p => p.name === 'Cmdr. Troi, Outgoing Empath').uid)); await press('{T}: an opponent whose turn it is'); await T.p.waitForTimeout(120);
  check('Troi\'s sheet names their deck', await state(() => /plays the Pantlaza Dinosaurs \(casual\) list/.test(document.getElementById('sheetBody').textContent)));
  await press('See what they do'); await T.resolveAll(); await T.p.waitForTimeout(200);
  check('They cast Regisaur Alpha (5); your token copy entered and made its 3/3 Dinosaur', await state(() => S.bf.some(p => p.token && ident(p) === 'Regisaur Alpha') && S.bf.some(p => p.name === 'Dinosaur 3/3 Token')));
  await T.done();
})();
