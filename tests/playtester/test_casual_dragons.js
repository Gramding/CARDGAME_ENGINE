// The casual Miirym Dragon deck: Miirym's copies, Dragon cost reducers and Dracogenesis, Earthquake Dragon, the Dragon
// enter watchers (Lathliss, Ganax, Scourge of Valkas, Dragon Tempest, Dragon's Hoard, Terror of the Peaks), Parallel
// Lives, Panharmonicon, Goldspan's Treasures, the combat Dragons (Ancient Copper and Silver, Old Gnawbone, Atarka,
// Thrakkus, Utvara, Klauth, Twinflame Tyrant, Dragonborn Champion), Ureni, Astral Dragon, Mox Jasper, Haven and
// Maelstrom, Kindred Discovery, Temur Ascendancy, Cursed Mirror, Korlessa, Kodama's Reach and Beast Within.
const { table, check } = require('./lib');
(async () => {
  const T = await table();
  const { ev, go, press, pick, state } = T;
  const setup = (h, b) => T.setup(h, b, 'miirym');
  const put = async n => { await go(async n => { await enterBf(n); await settle(); render(); }, n); await T.p.waitForTimeout(150); };
  const menu = async (n, label) => { await go(n => bfMenu(S.bf.find(p => ident(p) === n).uid), n); await press(label); await T.p.waitForTimeout(120); };
  const mana = k => Array(k).fill(0).map((x, i) => ['Mountain', 'Forest', 'Island'][i % 3]);
  const attack = async () => { await go(() => combat()); await T.p.waitForTimeout(150); if ((await T.title()).startsWith('Attack')) await press('Attack'); await T.p.waitForTimeout(120); await T.resolveAll(); await T.p.waitForTimeout(120); await go(() => combat()); await T.p.waitForTimeout(150); await T.resolveAll(); await T.p.waitForTimeout(150); };

  await setup([], []);
  check('The Miirym deck: 99 cards, Miirym in the command zone, URG, casual', await state(() => DECK.id === 'miirym' && DECK.cards.length === 99 && S.cmdZone.includes('Miirym, Sentinel Wyrm') && IDENT === 'URG' && DECK.casual));

  // Miirym: another nontoken Dragon entering makes a non-legendary token copy
  await setup([], ['Miirym, Sentinel Wyrm']);
  await put('Lathliss, Dragon Queen'); await T.resolveAll(); await T.p.waitForTimeout(150);
  check('Miirym copied Lathliss (not legendary, no legend rule); a token copy is no nontoken Dragon, so no 5/5', await state(() => S.bf.filter(p => ident(p) === 'Lathliss, Dragon Queen').length === 2 && S.bf.some(p => p.token && p.nonLegend && ident(p) === 'Lathliss, Dragon Queen') && !S.bf.some(p => p.name === 'Dragon Token')));
  await put('Goldspan Dragon'); await T.resolveAll(); await T.p.waitForTimeout(150);
  check('A nontoken Dragon entering: Miirym copies it and both Lathliss make a 5/5 Dragon', await state(() => S.bf.filter(p => ident(p) === 'Goldspan Dragon').length === 2 && S.bf.filter(p => p.name === 'Dragon Token').length === 2));

  // cost reducers and Dracogenesis
  await setup(['Goldspan Dragon'], ["Dragonlord's Servant", 'Dragonspeaker Shaman', 'Mountain', 'Mountain']);
  await go(() => cast('Goldspan Dragon', 'hand')); await T.p.waitForTimeout(150);
  check('Servant and Shaman: Goldspan Dragon for {R}{R}', await state(() => S.bf.some(p => p.name === 'Goldspan Dragon')));
  await setup(['Utvara Hellkite'], ['Dracogenesis']);
  await go(() => handMenu('Utvara Hellkite'));
  check('Dracogenesis offers Dragons free', await state(() => [...document.querySelectorAll('#sheetButtons button')].some(b => b.textContent === 'Cast free (Dracogenesis)')));
  await press('Cast free (Dracogenesis)'); await T.p.waitForTimeout(150);
  check('Utvara Hellkite cast free', await state(() => S.bf.some(p => p.name === 'Utvara Hellkite')));
  await setup(['Earthquake Dragon'], ['Utvara Hellkite', 'Goldspan Dragon', 'Forest', 'Forest']);
  await go(() => cast('Earthquake Dragon', 'hand')); await T.p.waitForTimeout(150);
  check('Earthquake Dragon: 13 off for Dragons with mana value 13, so {1}{G}', await state(() => S.bf.some(p => p.name === 'Earthquake Dragon')));

  // Dragon watchers: Ganax's Treasure, Scourge of Valkas's damage, Dragon's Hoard, Terror of the Peaks
  await setup([], ['Ganax, Astral Hunter', 'Scourge of Valkas', "Dragon's Hoard", 'Terror of the Peaks']);
  await put('Goldspan Dragon'); await T.resolveAll(); await T.p.waitForTimeout(150);
  for (let i = 0; i < 3; i++) { if ((await T.sheet()).open && /damage to what/.test(await T.title())) await press('Target it'); await T.p.waitForTimeout(100); await T.resolveAll(); await T.p.waitForTimeout(100); }
  check('Ganax: a Treasure; Hoard: a gold counter; Scourge 4 (four Dragons) and Terror 4 to opponents', await state(() => S.treasures === 1 && S.bf.find(p => p.name === "Dragon's Hoard").gold === 1 && S.opp.reduce((a, o) => a + 40 - o.life, 0) === 8), await state(() => S.opp.map(o => o.life).join()));
  await menu("Dragon's Hoard", '{T}, remove a gold counter');
  check('Dragon\'s Hoard drew a card', await state(() => S.hand.length === 1));
  check('Goldspan: a Treasure makes two mana', await state(() => { S.treasures = 1; S.pool.R = 0; const r = autoPay({ g: 2 }, false); return r.ok && S.treasures === 0; }));

  // Parallel Lives doubles tokens; Panharmonicon doubles enter triggers
  await setup([], ['Parallel Lives']);
  await ev(() => { addTreasure(1); makeTokens([['Dragon Token', 1]], 'test'); });
  check('Parallel Lives: two Treasures, two Dragons', await state(() => S.treasures === 2 && S.bf.filter(p => p.name === 'Dragon Token').length === 2));
  await setup([], ['Panharmonicon', 'Ganax, Astral Hunter']);
  await put('Utvara Hellkite'); await T.resolveAll(); await T.p.waitForTimeout(150);
  check('Panharmonicon: Ganax triggered twice', await state(() => S.treasures === 2));

  // combat: Ancient Copper Dragon's d20, Old Gnawbone, Atarka's double strike, Twinflame Tyrant, Dragonborn Champion
  await setup([], ['Ancient Copper Dragon']);
  await attack();
  check('Ancient Copper: 6 damage, a d20 of Treasures', await state(() => S.opp[0].life === 34 && S.treasures >= 1 && S.turnLog.some(e => e.a === 'Ancient Copper Dragon')));
  await setup([], ['Old Gnawbone', 'Atarka, World Render']);
  await attack();
  check('Atarka: both Dragons double strike, 26 damage; Old Gnawbone: 26 Treasures', await state(() => S.opp[0].life === 14 && S.treasures === 26), await state(() => `${S.opp[0].life} ${S.treasures}`));
  await setup([], ['Twinflame Tyrant', 'Dragonborn Champion']);
  await attack();
  check('Twinflame doubles: 3→6 and 5→10; Dragonborn Champion draws for each 5+', await state(() => S.opp[0].life === 24 && S.hand.length === 2), await state(() => `${S.opp[0].life} ${S.hand.length}`));
  await setup([], ['Thrakkus the Butcher', 'Utvara Hellkite', 'Savage Ventmaw']);
  await go(() => combat()); await T.p.waitForTimeout(150); await press('Attack'); await T.p.waitForTimeout(120); await T.resolveAll(); await T.p.waitForTimeout(150);
  check('Thrakkus doubled the Dragons, Utvara made 6/6 Dragons, Ventmaw added RRRGGG', await state(() => power(S.bf.find(p => p.name === 'Utvara Hellkite')) === 12 && S.bf.filter(p => p.name === 'Dragon 6/6 Token').length === 3 && S.pool.R === 3 && S.pool.G === 3));

  // Ureni, Astral Dragon
  await setup([], []);
  await ev(() => { S.lib = ['Forest', 'Goldspan Dragon', 'Island', ...S.lib.filter(n => n !== 'Goldspan Dragon')]; });
  await put('Ureni of the Unwritten');
  check('Ureni offers Goldspan Dragon from the top eight', (await T.title()).startsWith('Ureni: the top eight'));
  await press('Put it in'); await T.p.waitForTimeout(150);
  check('Goldspan Dragon entered', await state(() => S.bf.some(p => p.name === 'Goldspan Dragon')));
  await setup([], ['Sol Ring']);
  await put('Astral Dragon'); await T.p.waitForTimeout(100); await press('Copy it'); await T.p.waitForTimeout(100);
  check('Astral Dragon made two 3/3 flying Dragon copies of Sol Ring', await state(() => { const t = S.bf.filter(p => p.token && ident(p) === 'Sol Ring'); return t.length === 2 && t.every(q => isCreatureP(q) && power(q) === 3 && typesOf(q).includes('Dragon')); }));

  // mana: Mox Jasper needs a Dragon, Haven's colours pay for Dragon creature spells only
  await setup([], ['Mox Jasper']);
  check('Mox Jasper makes nothing without a Dragon', await state(() => !isManaSource(S.bf[0])));
  await ev(() => { S.bf.push({ uid: S.nextId++, name: 'Utvara Hellkite', tapped: false }); });
  check('With a Dragon it taps for any colour', await state(() => isManaSource(S.bf[0]) && sourceColors(S.bf[0]).includes('U')));
  await setup([], ['Haven of the Spirit Dragon']);
  check("Haven of the Spirit Dragon: colours only for Dragon creature spells", await state(() => sourceColors(S.bf[0], { name: 'Goldspan Dragon' }).includes('R') && sourceColors(S.bf[0], { name: 'Kodama\'s Reach' }) === 'C'));
  await setup([], ['Maelstrom of the Spirit Dragon', ...mana(4)]);
  await menu('Maelstrom of the Spirit Dragon', '{4}, {T}, sacrifice'); await pick('Goldspan Dragon'); await press('Take it');
  check('Maelstrom found Goldspan Dragon', await state(() => S.hand.includes('Goldspan Dragon') && S.gy.includes('Maelstrom of the Spirit Dragon')));

  // Kindred Discovery, Temur Ascendancy, Elemental Bond
  await setup([], ['Temur Ascendancy', 'Elemental Bond']);
  await put('Goldspan Dragon'); await T.resolveAll(); await T.p.waitForTimeout(150);
  check('Goldspan (power 4): Temur Ascendancy and Elemental Bond each drew; creatures have haste', await state(() => S.hand.length === 2 && hasHaste(S.bf.find(p => p.name === 'Goldspan Dragon'))));
  await setup(['Kindred Discovery'], [...mana(3), 'Island', 'Island']);
  await go(() => cast('Kindred Discovery', 'hand')); await T.p.waitForTimeout(150);
  check('Kindred Discovery asks for a type, Dragon first', (await T.title()).includes('choose a creature type') && await state(() => document.getElementById('ctT').value === 'Dragon'));
  await press('Choose it');
  await put('Utvara Hellkite'); await T.resolveAll(); await T.p.waitForTimeout(100);
  check('A Dragon entered: Kindred Discovery drew', await state(() => S.hand.length === 1));

  // Cursed Mirror copies a creature until end of turn
  await setup(['Cursed Mirror'], ['Goldspan Dragon', ...mana(3)]);
  await go(() => cast('Cursed Mirror', 'hand')); await T.p.waitForTimeout(150); await press('Copy it'); await T.p.waitForTimeout(150);
  check('Cursed Mirror is a Goldspan Dragon with haste this turn', await state(() => { const m = S.bf.find(p => p.name === 'Cursed Mirror'); return m.copyOf === 'Goldspan Dragon' && isCreatureP(m); }));
  await ev(() => { endTurn(); });
  check('It is a Cursed Mirror again after the turn', await state(() => !S.bf.find(p => p.name === 'Cursed Mirror').copyOf));

  // Korlessa casts Dragons from the top of the library
  await setup([], ['Korlessa, Scale Singer', ...mana(5)]);
  await ev(() => { S.lib = ['Goldspan Dragon', ...S.lib.filter(n => n !== 'Goldspan Dragon')]; });
  await menu('Korlessa, Scale Singer', 'Cast Goldspan Dragon from the top'); await T.p.waitForTimeout(150);
  check('Korlessa: Goldspan Dragon cast from the library', await state(() => S.bf.some(p => p.name === 'Goldspan Dragon') && !S.lib.includes('Goldspan Dragon')));

  // Kodama's Reach and Beast Within
  await setup(["Kodama's Reach", 'Beast Within'], mana(6));
  await ev(() => { S.lib.push('Forest', 'Island', 'Mountain'); });
  await go(() => cast("Kodama's Reach", 'hand')); await T.resolveAll(); await T.p.waitForTimeout(100); await press('Take it'); await T.p.waitForTimeout(80); await press('Take it'); await T.p.waitForTimeout(100);
  check("Kodama's Reach: a basic tapped onto the battlefield and one to hand", await state(() => S.bf.length === 7 && S.hand.length === 2));
  await ev(() => { S.bf.forEach(p => p.tapped = false); });
  await go(() => cast('Beast Within', 'hand')); await T.resolveAll(); await T.p.waitForTimeout(100); await pick('Forest'); await press('Mine'); await T.p.waitForTimeout(100);
  check('Beast Within on your own land: destroyed, you get a 3/3 Beast', await state(() => S.bf.some(p => p.name === 'Beast Token')));
  await T.done();
})();
