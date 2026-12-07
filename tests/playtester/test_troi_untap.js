// The Troi deck's untappers and the cards around them: Forensic Researcher, Ioreth, Kelpie Guide, North Pole Patrol,
// Vizier of Tumbling Sands (and its cycling), Magewright's Stone, Thousand-Year Elixir, Patriar's Seal, Freed from the
// Real, Pemmin's Aura, Battlemage's Bracers, Errant, Twinning Staff, Intruder Alarm, Unstoppable Plan, Samut, Brudiclad and Sting.
const { table, check } = require('./lib');
const TROI = 'Cmdr. Troi, Outgoing Empath';
(async () => {
  const T = await table();
  const { ev, go, press, pick, state } = T;
  const setup = (h, b) => T.setup(h, b, 'troi');
  const menu = async (n, label) => { await go(n => bfMenu(S.bf.find(p => ident(p) === n).uid), n); await press(label); await T.p.waitForTimeout(120); };
  const tapped = n => state(n => S.bf.find(p => ident(p) === n).tapped, n);
  const tap = (...ns) => ev(ns => { for (const n of ns) S.bf.find(p => ident(p) === n).tapped = true; }, ns);

  // the "untap another target permanent" creatures
  for (const u of ['Forensic Researcher', 'Kelpie Guide', 'North Pole Patrol', 'Vizier of Tumbling Sands', 'Ioreth of the Healing House']) {
    await setup([], [u, TROI, 'Island']);
    await tap(TROI, 'Island');
    await menu(u, '{T}: untap another target permanent'); await pick('Cmdr. Troi'); await press('Untap it'); await T.p.waitForTimeout(100);
    check(`${u} untapped Troi`, !(await tapped(TROI)) && await tapped(u));
  }
  await setup([], ['Ioreth of the Healing House', TROI, 'Errant, Street Artist', 'Island']);
  await tap(TROI, 'Errant, Street Artist');
  await menu('Ioreth of the Healing House', '{T}: untap two other target legendary creatures'); await press('Untap them'); await T.p.waitForTimeout(100);
  check('Ioreth untapped two legends at once', !(await tapped(TROI)) && !(await tapped('Errant, Street Artist')));
  await setup([], ['Forensic Researcher']);
  await ev(() => { S.gy = ['Counterspell', 'Mind Stone', 'Island']; });
  await menu('Forensic Researcher', '{T}, collect evidence 3');
  await ev(() => { [...document.querySelectorAll('#sheetBody .pick')].slice(0, 2).forEach(b => b.click()); }); await press('Exile them'); await T.p.waitForTimeout(100);
  check('Collect evidence 3: Counterspell and Mind Stone (4) exiled', await state(() => S.ex.length === 2 && S.gy.join() === 'Island' && S.turnLog.some(e => e.a === 'collect evidence')));
  await setup([], ['Kelpie Guide', ...Array(7).fill('Island')]);
  await go(() => bfMenu(S.bf[0].uid));
  check('Kelpie Guide taps a permanent only with eight lands', await state(() => ![...document.querySelectorAll('#sheetButtons button')].some(b => b.textContent.startsWith('{T}: tap target permanent'))));
  await press('Cancel');

  // a creature that just arrived can't use {T}; Thousand-Year Elixir lets it, and untaps for {1}
  await setup([], ['Vizier of Tumbling Sands', TROI, 'Island']);
  await ev(() => { S.bf[0].etbTurn = S.turn; S.bf[1].tapped = true; });
  await go(() => bfMenu(S.bf[0].uid)); await press('{T}: untap another'); await T.p.waitForTimeout(100);
  check('A summoning-sick Vizier can\'t tap', await state(() => /arrived this turn/.test(document.getElementById('banner').textContent) && S.bf[1].tapped));
  await ev(() => { S.bf.push({ uid: S.nextId++, name: 'Thousand-Year Elixir', tapped: false }); });
  await menu('Vizier of Tumbling Sands', '{T}: untap another'); await pick('Cmdr. Troi'); await press('Untap it'); await T.p.waitForTimeout(100);
  check('With Thousand-Year Elixir it can', !(await tapped(TROI)));
  await menu('Thousand-Year Elixir', '{1}, {T}: untap target creature'); await pick('Vizier'); await press('Untap it'); await T.p.waitForTimeout(100);
  check('Elixir untapped the Vizier, the Island paid', !(await tapped('Vizier of Tumbling Sands')) && await tapped('Island'));

  // Magewright's Stone: only creatures with a {T} ability
  await setup([], ["Magewright's Stone", TROI, 'Samut, Hazoret\'s Champion', 'Island']);
  await tap(TROI, "Samut, Hazoret's Champion");
  await menu("Magewright's Stone", '{1}, {T}: untap target creature');
  check("Magewright's Stone offers Troi, not Samut", await state(() => { const p = [...document.querySelectorAll('#sheetBody .pick')].map(b => b.textContent); return p.some(t => t.includes('Troi')) && !p.some(t => t.includes('Samut')); }) || !(await tapped(TROI)));
  await ev(() => { if (!document.getElementById('sheet').hidden) [...document.querySelectorAll('#sheetButtons button')].find(b => b.textContent === 'Untap it').click(); }); await T.p.waitForTimeout(100);
  check('Troi untapped', !(await tapped(TROI)));

  // Patriar's Seal: mana, or {1}: untap a legendary creature
  await setup([], ["Patriar's Seal", TROI, 'Island']);
  await tap(TROI);
  await menu("Patriar's Seal", '{1}, {T}: untap target legendary'); await T.p.waitForTimeout(100);
  check("Patriar's Seal untapped Troi", !(await tapped(TROI)) && await tapped("Patriar's Seal"));

  // Auras on Troi: Freed from the Real and Pemmin's Aura untap it for {U}
  await setup(['Freed from the Real'], [TROI, ...Array(6).fill('Island')]);
  await go(() => cast('Freed from the Real', 'hand')); await T.p.waitForTimeout(150); await press('Enchant it');
  check('Freed from the Real enchants Troi', await state(() => S.bf.find(p => p.name === 'Freed from the Real').on === S.bf[0].uid));
  await tap(TROI);
  await menu('Freed from the Real', '{U}: untap enchanted creature');
  check('{U}: Troi untapped', !(await tapped(TROI)));
  await menu('Freed from the Real', '{U}: tap enchanted creature');
  check('{U}: Troi tapped', await tapped(TROI));
  await setup(['Pemmin\'s Aura'], [TROI, ...Array(6).fill('Island')]);
  await go(() => cast("Pemmin's Aura", 'hand')); await T.p.waitForTimeout(150); await press('Enchant it');
  await tap(TROI);
  await menu("Pemmin's Aura", '{U}: untap enchanted creature');
  check("Pemmin's Aura untapped Troi", !(await tapped(TROI)));
  await menu("Pemmin's Aura", '{U}: enchanted creature gains flying');
  check('Flying is noted', await state(() => S.turnLog.some(e => /flying/.test(e.note || ''))));

  // Battlemage's Bracers: pay {1} to copy an ability of the equipped creature
  await setup([], ['Vizier of Tumbling Sands', "Battlemage's Bracers", TROI, 'Errant, Street Artist', 'Island', 'Island']);
  await ev(() => { S.bf[1].on = S.bf[0].uid; S.bf[2].tapped = true; S.bf[3].tapped = true; });
  await menu('Vizier of Tumbling Sands', '{T}: untap another'); await pick('Cmdr. Troi'); await press('Untap it'); await T.p.waitForTimeout(100);
  check("Battlemage's Bracers offers a copy for {1}", (await T.title()).startsWith("Battlemage's Bracers: pay {1}"));
  await press('Pay {1} and copy'); await pick('Errant'); await press('Untap it'); await T.p.waitForTimeout(100);
  await T.resolveAll(); await T.p.waitForTimeout(150);
  check('The copy untapped Errant, the original Troi', !(await tapped(TROI)) && !(await tapped('Errant, Street Artist')));

  // Errant copies a copy; Twinning Staff's {7} copies an instant
  await setup(['Refocus'], ['Errant, Street Artist', TWIN = 'Twinning Staff', ...Array(10).fill('Island')]);
  await ev(() => { S.stack.push({ id: S.nextId++, kind: 'copy', name: 'Refocus' }); render(); });
  await menu('Errant, Street Artist', '{1}{U}, {T}: copy target spell'); await T.p.waitForTimeout(100);
  check('Errant copied the copy, Twinning Staff added one: three Refocus copies', await state(() => S.stack.filter(x => x.kind === 'copy' && x.name === 'Refocus').length === 1 && S.stack.some(x => x.eff === 'abTrCopy')));
  await go(() => resolveTop()); await T.p.waitForTimeout(100);
  check('Each copy of Refocus asks for its target', (await T.title()).startsWith('Refocus: target which creature'));
  await press('Target it'); await press('Target it');
  check('Errant\'s ability made two copies (Twinning Staff)', await state(() => S.stack.filter(x => x.kind === 'copy' && x.name === 'Refocus').length === 3));
  await ev(() => { S.stack = []; S.bf.forEach(p => p.tapped = false); render(); });
  await go(() => cast('Refocus', 'hand')); await pick('Errant'); await press('Target it'); await T.p.waitForTimeout(100);
  await menu('Twinning Staff', '{7}, {T}: copy target instant'); await T.p.waitForTimeout(100);
  await go(() => resolveTop()); await T.p.waitForTimeout(100); await press('Target it'); await press('Target it');
  check('Twinning Staff\'s own ability: two more Refocus', await state(() => S.stack.filter(x => x.name === 'Refocus').length === 3));

  // Intruder Alarm: creatures stay tapped; a creature entering untaps them all
  await setup(['Llanowar Elves'], [INTRUDER = 'Intruder Alarm', TROI, 'Island']);
  await tap(TROI);
  await go(() => nextTurn()); await T.p.waitForTimeout(200);
  for (let i = 0; i < 3; i++) await go(() => nextTurn());
  await T.p.waitForTimeout(200);
  check('Troi stayed tapped through your untap step', await state(() => S.oppTurn == null && S.turn === 2) && await tapped(TROI));
  await go(async () => { await enterBf('Forensic Researcher'); await settle(); render(); }); await T.p.waitForTimeout(150);
  check('A creature entered: Intruder Alarm untapped Troi', !(await tapped(TROI)));

  // Unstoppable Plan: untap your nonland permanents at your end step
  await setup([], ['Unstoppable Plan', 'Sol Ring', 'Island']);
  await tap('Sol Ring', 'Island');
  await ev(() => { troiEndStep(); });
  check('Unstoppable Plan untapped Sol Ring, not the Island', !(await tapped('Sol Ring')) && await tapped('Island'));

  // Samut gives haste; Brudiclad makes a Myr and turns tokens into copies; Sting untaps at combat
  await setup([], ["Samut, Hazoret's Champion", 'Kelpie Guide']);
  await ev(() => { S.bf[1].etbTurn = S.turn; });
  check('Samut: a creature that just arrived has haste', await state(() => !sick(S.bf[1])));
  await setup([], ['Brudiclad, Telchor Engineer', 'Illusion Token', 'Bird Token']);
  await ev(() => { S.bf.forEach(p => { if (/Token/.test(p.name)) p.token = true; }); });
  await go(() => combat()); await T.p.waitForTimeout(150); await T.resolveAll(); await T.p.waitForTimeout(150);
  check('Brudiclad asks which token the others copy', (await T.title()).startsWith('Brudiclad: choose a token'));
  await pick('Phyrexian Myr'); await press('Copy this one'); await T.p.waitForTimeout(100);
  check('All three tokens are Myr copies, with haste', await state(() => S.bf.filter(p => p.token).every(p => ident(p) === 'Phyrexian Myr Token' && hasHaste(p)) && S.bf.filter(p => p.token).length === 3));
  await setup([], ['Sting, the Glinting Dagger', 'Kelpie Guide']);
  await ev(() => { S.bf[0].on = S.bf[1].uid; S.bf[1].tapped = true; });
  check('Sting: +1/+1 and haste', await state(() => power(S.bf[1]) === 3 && hasHaste(S.bf[1])));
  await go(() => combat()); await T.p.waitForTimeout(150); await T.resolveAll(); await T.p.waitForTimeout(150);
  await ev(() => { if (!document.getElementById('sheet').hidden) closeSheet(null); });
  check('Beginning of combat: Sting untapped Kelpie Guide', !(await tapped('Kelpie Guide')));

  // Vizier of Tumbling Sands: cycling draws and untaps a permanent
  await setup(['Vizier of Tumbling Sands'], [TROI, 'Island', 'Island']);
  await tap(TROI);
  await go(() => handMenu('Vizier of Tumbling Sands')); await press('Cycling {1U}'); await T.p.waitForTimeout(150);
  await pick('Cmdr. Troi'); await press('Untap it'); await T.p.waitForTimeout(100);
  check('Cycled: a card drawn, Troi untapped', await state(() => S.hand.length === 1 && S.gy.includes('Vizier of Tumbling Sands')) && !(await tapped(TROI)));
  await T.done();
})();
var TWIN, INTRUDER;
