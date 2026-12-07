// The Troi deck's spells, clones and lands: Counterspell, Nix, Arcane Denial, Mana Drain, Narset's Reversal, See Double,
// Tempt with Mayhem, Irenicus's Vile Duplication, Quantum Misalignment (rebound), Pongify, Rapid Hybridization, Reality
// Shift (manifest), Cyclonic Rift (overload), Aetherize, Dramatic Reversal, the untap-and-protect instants, Spark Double,
// Izzet Signet, Sapphire Medallion, Cascade Bluffs and the lands that check as they enter.
const { table, check } = require('./lib');
const TROI = 'Cmdr. Troi, Outgoing Empath';
(async () => {
  const T = await table();
  const { ev, go, press, pick, state } = T;
  const setup = (h, b) => T.setup(h, b, 'troi');
  const resolve = async () => { await go(() => { resolveTop(); }); };
  const menu = async (n, label) => { await go(n => bfMenu(S.bf.find(p => ident(p) === n).uid), n); await press(label); await T.p.waitForTimeout(120); };
  const play = async n => { await go(n => handMenu(n), n); await press('Play land'); await T.p.waitForTimeout(120); };
  const isl = k => Array(k).fill('Island');

  // counters: Counterspell on your own spell, Arcane Denial's draws, Mana Drain's colourless mana
  await setup(['Counterspell', 'Refocus'], [TROI, ...isl(4)]);
  await go(() => cast('Refocus', 'hand')); await press('Target it');
  await go(() => cast('Counterspell', 'hand')); await resolve(); await T.p.waitForTimeout(100);
  await press('Counter it'); await T.p.waitForTimeout(100);
  check('Counterspell countered Refocus', await state(() => !S.stack.length && S.gy.includes('Refocus') && S.gy.includes('Counterspell')));
  await setup(['Arcane Denial'], isl(2));
  await go(() => cast('Arcane Denial', 'hand')); await resolve(); await T.p.waitForTimeout(100);
  check('Arcane Denial on an opponent\'s spell: you draw one at your next upkeep, they draw two', await state(() => S.delayed.some(d => d.n === 1 && d.from === 'Arcane Denial') && S.opp[0].hand === 9));
  await go(() => nextTurn()); await T.p.waitForTimeout(250);
  check('Your next upkeep: the Arcane Denial card', await state(() => S.turnLog.some(e => e.a === 'Arcane Denial' && e.cards)));
  await setup(['Mana Drain', 'Refocus'], [TROI, ...isl(4)]);
  await go(() => cast('Refocus', 'hand')); await press('Target it');
  await go(() => cast('Mana Drain', 'hand')); await resolve(); await T.p.waitForTimeout(100); await press('Counter it'); await T.p.waitForTimeout(100);
  check('Mana Drain on your turn: {C}{C} now (Refocus has mana value 2)', await state(() => S.pool.C === 2));
  await setup(['Mana Drain'], [TROI, ...isl(2)]);
  await go(() => nextTurn()); await T.p.waitForTimeout(200);
  await go(() => cast('Mana Drain', 'hand')); await resolve(); await T.p.waitForTimeout(100);
  await ev(() => { document.getElementById('drainMv').value = 5; }); await press('OK');
  check('Mana Drain on an opponent\'s turn waits for your main phase', await state(() => S.drainC === 5 && S.pool.C === 0));
  for (let i = 0; i < 3; i++) { await go(() => nextTurn()); await T.p.waitForTimeout(200); }
  check('Your main phase: five {C}', await state(() => S.oppTurn == null && S.pool.C === 5 && !S.drainC));

  // copies: Narset's Reversal returns the spell, See Double, Tempt with Mayhem
  await setup(["Narset's Reversal", 'Dramatic Reversal'], ['Sol Ring', ...isl(4)]);
  await go(() => cast('Dramatic Reversal', 'hand'));
  await go(() => cast("Narset's Reversal", 'hand')); await resolve(); await T.p.waitForTimeout(100);
  await press('Copy it'); await T.p.waitForTimeout(100);
  check("Narset's Reversal copied Dramatic Reversal and returned it to your hand", await state(() => S.hand.includes('Dramatic Reversal') && S.stack.some(x => x.kind === 'copy' && x.name === 'Dramatic Reversal') && !S.stack.some(x => x.kind === 'spell' && x.name === 'Dramatic Reversal')));
  await setup(['See Double'], [TROI, ...isl(4)]);
  await go(() => cast('See Double', 'hand')); await press('Token copy of target creature'); await press('Target it'); await T.p.waitForTimeout(100);
  await T.resolveAll(); await T.p.waitForTimeout(150);
  check('See Double made a token copy of Troi; it is legendary, so the legend rule asks', (await T.title()).startsWith('Legend rule: keep which'));
  await press('Keep it');
  await setup(['Tempt with Mayhem', 'Refocus'], [TROI, 'Mountain', 'Mountain', 'Mountain', ...isl(3)]);
  await go(() => cast('Refocus', 'hand')); await press('Target it');
  await go(() => cast('Tempt with Mayhem', 'hand')); await resolve(); await T.p.waitForTimeout(100);
  await press('Copy it'); await ev(() => { document.getElementById('temptN').value = 2; }); await press('OK'); await T.p.waitForTimeout(100);
  for (let i = 0; i < 3; i++) await press('Target it');
  check('Tempt with Mayhem: two opponents copied, so you get three copies', await state(() => S.stack.filter(x => x.kind === 'copy' && x.name === 'Refocus').length === 3));

  // token copies: Irenicus (flying, not legendary) and Quantum Misalignment with rebound
  await setup(["Irenicus's Vile Duplication"], [TROI, ...isl(4)]);
  await go(() => cast("Irenicus's Vile Duplication", 'hand')); await press('Target it'); await T.resolveAll(); await T.p.waitForTimeout(150);
  check('A non-legendary flying token copy of Troi, no legend rule', await state(() => { const t = S.bf.find(p => p.token && ident(p) === 'Cmdr. Troi, Outgoing Empath'); return t && t.nonLegend && t.flying && S.bf.length === 6; }) && !(await T.sheet()).open);
  await setup(['Quantum Misalignment'], [TROI, ...isl(5)]);
  await go(() => cast('Quantum Misalignment', 'hand')); await press('Target it'); await T.resolveAll(); await T.p.waitForTimeout(150);
  check('Quantum Misalignment: a token copy, the card exiled with rebound', await state(() => S.bf.some(p => p.token && p.nonLegend) && S.ex.some(e => e.n === 'Quantum Misalignment' && e.rebound === 2)));
  await go(() => nextTurn()); await T.p.waitForTimeout(150);
  for (let i = 0; i < 3; i++) { await go(() => nextTurn()); await T.p.waitForTimeout(150); }
  check('At your next upkeep rebound offers it free', (await T.title()).startsWith('Rebound: cast Quantum Misalignment'));
  await press('Cast it free'); await press('Target it'); await T.resolveAll(); await T.p.waitForTimeout(150);
  check('A second token; the card goes to the graveyard this time', await state(() => S.bf.filter(p => p.token).length === 2 && S.gy.includes('Quantum Misalignment')));

  // removal on your own creatures: Pongify, Rapid Hybridization, Reality Shift
  await setup(['Pongify', 'Rapid Hybridization'], ['Kelpie Guide', 'Forensic Researcher', ...isl(2)]);
  await go(() => cast('Pongify', 'hand')); await pick('Kelpie'); await press('Target it'); await T.resolveAll(); await T.p.waitForTimeout(100);
  await go(() => cast('Rapid Hybridization', 'hand')); await pick('Forensic'); await press('Target it'); await T.resolveAll(); await T.p.waitForTimeout(100);
  check('A 3/3 Ape and a 3/3 Frog Lizard for your creatures', await state(() => S.bf.some(p => p.name === 'Ape Token') && S.bf.some(p => p.name === 'Frog Lizard Token') && S.gy.includes('Kelpie Guide')));
  await setup(['Reality Shift'], ['Kelpie Guide', ...isl(2)]);
  await ev(() => { S.lib.unshift('Errant, Street Artist'); });
  await go(() => cast('Reality Shift', 'hand')); await press('Target it'); await T.resolveAll(); await T.p.waitForTimeout(100);
  check('Reality Shift exiled Kelpie Guide and manifested a face-down 2/2', await state(() => S.ex.some(e => e.n === 'Kelpie Guide') && S.bf.some(p => p.faceDown && p.manifest && power(p) === 2)));
  await ev(() => { S.bf.push({ uid: S.nextId++, name: 'Island', tapped: false }); });
  await menu('Errant, Street Artist', 'Turn face up for {U}');
  check('The manifested creature card turned face up for its cost', await state(() => S.bf.some(p => p.name === 'Errant, Street Artist' && !p.faceDown)));

  // Cyclonic Rift and its overload; Aetherize returns your attackers; Dramatic Reversal
  await setup(['Cyclonic Rift'], isl(7));
  await go(() => handMenu('Cyclonic Rift'));
  check('Cyclonic Rift offers overload {6U}', await state(() => [...document.querySelectorAll('#sheetButtons button')].some(b => b.textContent === 'Overload {6U}')));
  await press('Overload {6U}'); await T.resolveAll(); await T.p.waitForTimeout(100);
  check('Overloaded: seven Islands paid, noted', await state(() => S.bf.every(p => p.tapped) && S.turnLog.some(e => e.a === 'Cyclonic Rift' && /overloaded/.test(e.note))));
  await setup(['Dramatic Reversal'], ['Sol Ring', 'Mind Stone', TROI, 'Island', 'Island']);
  await ev(() => { S.bf.forEach(p => { if (p.name !== 'Island') p.tapped = true; }); });
  await go(() => cast('Dramatic Reversal', 'hand')); await T.resolveAll(); await T.p.waitForTimeout(100);
  check('Dramatic Reversal untapped Sol Ring, Mind Stone and Troi, not the lands it was paid with', await state(() => S.bf.filter(p => p.name !== 'Island').every(p => !p.tapped) && S.bf.filter(p => p.name === 'Island').every(p => p.tapped)));

  // Shore Up: +1/+1 and untap
  await setup(['Shore Up'], [TROI, 'Island']);
  await ev(() => { S.bf[0].tapped = true; });
  await go(() => cast('Shore Up', 'hand')); await press('Target it'); await T.resolveAll(); await T.p.waitForTimeout(100);
  check('Shore Up untapped Troi and made it 4/4', await state(() => !S.bf[0].tapped && power(S.bf[0]) === 4));

  // Spark Double: a copy of Troi that isn't legendary, with a +1/+1 counter
  await setup(['Spark Double'], [TROI, ...isl(4)]);
  await go(() => cast('Spark Double', 'hand')); await T.p.waitForTimeout(150);
  check('Spark Double copied Troi (the only choice): 4/4, not legendary, no legend rule', await state(() => { const s = S.bf.find(p => p.name === 'Spark Double'); return s && s.copyOf === 'Cmdr. Troi, Outgoing Empath' && s.nonLegend && power(s) === 4; }) && !(await T.sheet()).open);

  // mana: Izzet Signet, Sapphire Medallion, Cascade Bluffs, Bender's Waterskin
  await setup(['Refocus'], ['Izzet Signet', 'Sapphire Medallion', 'Island']);
  await menu('Izzet Signet', '{1}, {T}: add {U}{R}');
  check('Izzet Signet: UR', await state(() => S.pool.U === 1 && S.pool.R === 1));
  await ev(() => { S.pool.U = 0; S.pool.R = 0; S.bf[2].tapped = false; });
  await go(() => cast('Refocus', 'hand')); await press('Target it'); await T.p.waitForTimeout(100);
  check('Sapphire Medallion: Refocus cost {U}', await state(() => S.stack.some(x => x.name === 'Refocus') && S.turnLog.some(e => e.a === 'cast' && e.cheaper === 1)));
  await setup([], ['Cascade Bluffs', 'Island']);
  await menu('Cascade Bluffs', '{U/R}, {T}: two mana'); await press('RR');
  check('Cascade Bluffs filtered the Island\'s U into RR', await state(() => S.pool.R === 2 && S.bf.every(p => p.tapped)));
  await setup([], ["Bender's Waterskin"]);
  check("Bender's Waterskin taps for any colour", await state(() => sourceColors(S.bf[0]).includes('U') && sourceColors(S.bf[0]).includes('R')));

  // lands that check as they enter
  await setup(['Frostboil Snarl', 'Island'], []);
  await play('Frostboil Snarl');
  check('Frostboil Snarl untapped: you revealed an Island', await state(() => !S.bf[0].tapped));
  await setup(['Frostboil Snarl'], []);
  await play('Frostboil Snarl');
  check('Without one it enters tapped', await state(() => S.bf[0].tapped));
  await setup(['Sulfur Falls'], ['Island']);
  await play('Sulfur Falls');
  check('Sulfur Falls with an Island: untapped', await state(() => !S.bf.find(p => p.name === 'Sulfur Falls').tapped));
  await setup(['Scorched Geyser'], ['Island', 'Steam Vents']);
  await play('Scorched Geyser');
  check('Scorched Geyser with one basic: tapped', await state(() => S.bf.find(p => p.name === 'Scorched Geyser').tapped));
  await setup(['Stormcarved Coast'], ['Island', 'Steam Vents']);
  await play('Stormcarved Coast');
  check('Stormcarved Coast with two other lands: untapped', await state(() => !S.bf.find(p => p.name === 'Stormcarved Coast').tapped));
  await setup(['Turbulent Springs'], []);
  await play('Turbulent Springs');
  check('Turbulent Springs on turn 1: tapped', await state(() => S.bf[0].tapped));
  await T.done();
})();
