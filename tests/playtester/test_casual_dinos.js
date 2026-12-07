// The casual Pantlaza Dinosaur deck: Pantlaza's discover, cost reducers (Otepec, Marauding Raptor, Ghalta, The Great
// Henge, Urza's Incubator), enter watchers (Great Henge, Garruk's Uprising, Vaultborn, Cream of the Crop, Marauding
// Raptor and Polyraptor), Regisaur Alpha, Earthshaker, Topiary Stomper, Etali, Ghalta, Wakening Sun's Avatar, combat
// (Gishath, Ghalta and Mavren, Quartzwood Crasher, Scion's myriad), Bonehoard, Hulking Raptor, Monster Manual's
// adventure, Welcome to Jurassic Park, the land spells and removal, Mosswort Bridge and Secluded Courtyard.
const { table, check } = require('./lib');
const P = 'Pantlaza, Sun-Favored';
(async () => {
  const T = await table();
  const { ev, go, press, pick, state } = T;
  const setup = (h, b) => T.setup(h, b, 'pantlaza');
  const put = async n => { await go(async n => { await enterBf(n); await settle(); render(); }, n); await T.p.waitForTimeout(150); };
  const menu = async (n, label) => { await go(n => bfMenu(S.bf.find(p => ident(p) === n).uid), n); await press(label); await T.p.waitForTimeout(120); };
  const mana = k => Array(k).fill(0).map((x, i) => ['Forest', 'Mountain', 'Plains'][i % 3]);
  const top = list => ev(list => { S.lib = [...list, ...S.lib.filter(n => !list.includes(n))]; }, list);

  await setup([], []);
  check('The Pantlaza deck: 99 cards, Pantlaza in the command zone, RGW, casual', await state(() => DECK.id === 'pantlaza' && DECK.cards.length === 99 && S.cmdZone.includes('Pantlaza, Sun-Favored') && IDENT === 'WRG' && DECK.casual));

  // Pantlaza: a Dinosaur entering discovers X (its toughness), once a turn
  await setup([], [P]);
  await top(['Forest', 'Cultivate', 'Sol Ring']);
  await put('Hulking Raptor');
  check('Pantlaza discovers 3 (Hulking Raptor is 5/3): Cultivate', (await T.title()).startsWith("Pantlaza: discover 3 found Cultivate"));
  await press('Put it into your hand');
  check('Cultivate in hand, the Forest on the bottom', await state(() => S.hand.includes('Cultivate') && S.lib[S.lib.length - 1] === 'Forest'));
  await put('Kinjalli\'s Sunwing');
  check('Only once each turn', !(await T.sheet()).open && await state(() => S.turnLog.filter(e => e.a === 'discover').length === 1));

  // cost reducers
  await setup(['Ghalta, Primal Hunger'], ['Apex Altisaur', 'Forest', 'Forest']);
  await go(() => cast('Ghalta, Primal Hunger', 'hand')); await T.p.waitForTimeout(150);
  check('Ghalta costs {G}{G} with 10 power out', await state(() => S.bf.some(p => p.name === 'Ghalta, Primal Hunger') && S.bf.filter(p => p.tapped).length === 2));
  await setup(['Kinjalli\'s Sunwing'], ['Otepec Huntmaster', 'Marauding Raptor', 'Plains']);
  await go(() => cast("Kinjalli's Sunwing", 'hand')); await T.p.waitForTimeout(150);
  check('Otepec and Marauding Raptor: a 3-mana Dinosaur for {W}', await state(() => S.bf.some(p => p.name === "Kinjalli's Sunwing") && S.bf.find(p => p.name === 'Plains').tapped));
  check('Marauding Raptor dealt 2 to it and got +2/+0', await state(() => S.bf.find(p => p.name === "Kinjalli's Sunwing").dmg && power(S.bf.find(p => p.name === 'Marauding Raptor')) === 4));
  await setup(['Hulking Raptor'], ["Urza's Incubator", 'Forest', 'Forest']);
  await ev(() => { S.bf[0].ctype = 'Dinosaur'; });
  await go(() => cast('Hulking Raptor', 'hand')); await T.p.waitForTimeout(150);
  check("Urza's Incubator on Dinosaur: Hulking Raptor for {G}{G}", await state(() => S.bf.some(p => p.name === 'Hulking Raptor')));

  // The Great Henge, Garruk's Uprising, Vaultborn Tyrant
  await setup([], ['The Great Henge', "Garruk's Uprising", 'Vaultborn Tyrant']);
  await put('Hulking Raptor'); await T.resolveAll(); await T.p.waitForTimeout(200);
  check('Hulking Raptor (power 5): Henge counter and draw, Uprising draw, Vaultborn 3 life and a draw', await state(() => S.bf.find(p => p.name === 'Hulking Raptor').counters === 1 && S.hand.length === 3 && S.life === 43), await state(() => JSON.stringify({ h: S.hand.length, l: S.life })));
  await setup([], ['The Great Henge']);
  check('The Great Henge taps for GG and 2 life', await state(() => { tapFor(S.bf[0], 'G'); return S.pool.G === 2 && S.life === 42; }));

  // Polyraptor: damage makes a copy; with Marauding Raptor it loops (the page says so)
  await setup([], ['Marauding Raptor']);
  await put('Polyraptor'); await T.p.waitForTimeout(100);
  await go(() => resolveTop()); await T.p.waitForTimeout(150);
  check('Marauding Raptor hit Polyraptor, Polyraptor made a token copy; its copy trigger waits again', await state(() => S.bf.filter(p => ident(p) === 'Polyraptor').length === 2 && S.stack.length === 1 && S.stack[0].eff === 'polyraptor'));
  check('The loop is pointed out', await state(() => /Polyraptor and Marauding Raptor loop/.test(document.getElementById('banner').textContent)));

  // Regisaur Alpha, Earthshaker Dreadmaw, Topiary Stomper
  await setup([], []);
  await put('Regisaur Alpha');
  check('Regisaur Alpha: a 3/3 trample Dinosaur with haste', await state(() => { const t = S.bf.find(p => p.name === 'Dinosaur 3/3 Token'); return t && hasHaste(t); }));
  await put('Earthshaker Dreadmaw');
  check('Earthshaker: two other Dinosaurs, two cards', await state(() => S.hand.length === 2));
  await put('Topiary Stomper'); await T.p.waitForTimeout(100);
  if ((await T.sheet()).open) await press('Take it');
  check('Topiary Stomper put a basic land onto the battlefield tapped', await state(() => S.bf.some(p => isBasic(p.name) && p.tapped)));

  // Etali: your top nonland card and one from each opponent's deck, cast free
  await setup([], []);
  await top(['Forest', 'Sol Ring']);
  await put('Etali, Primal Conqueror // Etali, Primal Sickness');
  check('Etali offers Sol Ring and a card from each opponent', (await T.title()).startsWith('Etali: cast any of these') && await state(() => document.querySelectorAll('#sheetBody .pick').length >= 2));
  await ev(() => { [...document.querySelectorAll('#sheetBody .pick')].forEach((b, i) => { if (i > 0 && b.classList.contains('sel')) b.click(); }); }); await press('Cast them'); await T.p.waitForTimeout(200);
  check('Sol Ring cast for free', await state(() => S.bf.some(p => p.name === 'Sol Ring')));

  // Ghalta, Stampede Tyrant; Wakening Sun's Avatar
  await setup(['Hulking Raptor', 'Polyraptor', 'Cultivate'], []);
  await put('Ghalta, Stampede Tyrant'); await press('Put them in'); await T.p.waitForTimeout(150);
  check('Ghalta put both creatures from hand onto the battlefield', await state(() => S.bf.length === 3 && S.hand.join() === 'Cultivate'));
  await setup(["Wakening Sun's Avatar"], ['Birds of Paradise', 'Hulking Raptor', ...mana(8)]);
  await go(() => cast("Wakening Sun's Avatar", 'hand')); await T.resolveAll(); await T.p.waitForTimeout(150);
  check('Cast from hand: non-Dinosaurs (Birds) destroyed, Dinosaurs stay', await state(() => !S.bf.some(p => p.name === 'Birds of Paradise') && S.bf.some(p => p.name === 'Hulking Raptor')));

  // combat: Gishath, Ghalta and Mavren, Quartzwood Crasher, myriad
  await setup([], ["Gishath, Sun's Avatar"]);
  await top(['Polyraptor', 'Forest', 'Hulking Raptor', 'Cultivate', 'Sol Ring', 'Forest', 'Forest']);
  await go(() => combat()); await T.p.waitForTimeout(150); await press('Attack'); await T.p.waitForTimeout(150);
  await go(() => combat()); await T.p.waitForTimeout(200); await T.resolveAll(); await T.p.waitForTimeout(150);
  check('Gishath hit for 7 and reveals seven', (await T.title()).startsWith('Gishath: revealed 7'));
  await press('Put them in'); await T.p.waitForTimeout(150);
  check('Polyraptor and Hulking Raptor entered', await state(() => S.bf.some(p => p.name === 'Polyraptor') && S.bf.some(p => p.name === 'Hulking Raptor') && S.opp[0].life === 33));
  await setup([], ['Ghalta and Mavren', 'Hulking Raptor']);
  await go(() => combat()); await T.p.waitForTimeout(150); await press('Attack'); await T.p.waitForTimeout(150); await T.resolveAll(); await T.p.waitForTimeout(100);
  check('Ghalta and Mavren offers a Dinosaur as big as the other attacker', (await T.title()).startsWith('Ghalta and Mavren: choose one'));
  await press('A tapped and attacking 5/5'); await T.p.waitForTimeout(100);
  await go(() => combat()); await T.p.waitForTimeout(150);
  check('12 + 5 + the 5/5 token: 22 damage', await state(() => S.opp[0].life === 18));
  await setup([], ['Quartzwood Crasher']);
  await go(() => combat()); await T.p.waitForTimeout(150); await press('Attack'); await T.p.waitForTimeout(100); await go(() => combat()); await T.p.waitForTimeout(150);
  check('Quartzwood Crasher: 6 trample damage, a 6/6 Dinosaur Beast', await state(() => { const t = S.bf.find(p => p.name === 'Dinosaur Beast Token'); return t && power(t) === 6; }));
  await setup([], ['Scion of Calamity']);
  await go(() => combat()); await T.p.waitForTimeout(150); await press('Attack'); await T.p.waitForTimeout(100); await T.resolveAll(); await T.p.waitForTimeout(100);
  await go(() => combat()); await T.p.waitForTimeout(150);
  for (let i = 0; i < 4; i++) await ev(() => { if (!document.getElementById('sheet').hidden) closeSheet(null); });
  check('Myriad: 5 to each opponent, the tokens are gone after combat', await state(() => S.opp.every(o => o.life === 35) && S.bf.length === 1));

  // upkeep and main phase: Bonehoard Dracosaur, Hulking Raptor
  await setup([], ['Bonehoard Dracosaur', 'Hulking Raptor']);
  await ev(() => { S.lib = ['Island', 'Forest', 'Sol Ring', ...S.lib]; });
  await go(() => nextTurn()); await T.p.waitForTimeout(300);
  check('Bonehoard exiled two (a land and a nonland): a 3/1 Dinosaur and a Treasure; Hulking Raptor added GG', await state(() => S.bf.some(p => p.name === 'Dinosaur 3/1 Token') && S.treasures === 1 && S.pool.G === 2 && S.ex.filter(e => e.play).length === 2));

  // Monster Manual's adventure, then the artifact from exile
  await setup(['Monster Manual // Zoological Study'], mana(3));
  await top(['Forest', 'Polyraptor', 'Sol Ring', 'Cultivate', 'Island']);
  await go(() => handMenu('Monster Manual // Zoological Study')); await press('Cast Zoological Study'); await T.p.waitForTimeout(100); await T.resolveAll(); await T.p.waitForTimeout(150);
  check('Zoological Study milled five and returned the only creature, Polyraptor', await state(() => S.turnLog.some(e => e.a === 'Zoological Study' && e.returned === 'Polyraptor')));
  check('Polyraptor in hand, Monster Manual waits in exile', await state(() => S.hand.includes('Polyraptor') && S.ex.some(e => e.n === 'Monster Manual // Zoological Study' && e.play)));
  await setup(['Polyraptor'], ['Monster Manual // Zoological Study', 'Forest', 'Forest']);
  await go(() => bfMenu(S.bf[0].uid)); await press('{1}{G}, {T}: put a creature'); await T.p.waitForTimeout(150);
  check('Monster Manual put Polyraptor onto the battlefield', await state(() => S.bf.some(p => p.name === 'Polyraptor')));

  // Welcome to . . . // Jurassic Park
  await setup([], ['Hulking Raptor']);
  await put('Welcome to . . . // Jurassic Park');
  await go(() => nextTurn()); await T.p.waitForTimeout(300);
  check('Chapter II: a 3/3 Dinosaur with haste', await state(() => S.bf.some(p => p.name === 'Dinosaur 3/3 Token' && hasHaste(p))));
  await go(() => nextTurn()); await T.p.waitForTimeout(300);
  check('Chapter III: Jurassic Park, a land that taps for G per Dinosaur (2)', await state(() => { const j = S.bf.find(p => p.name === 'Welcome to . . . // Jurassic Park'); return j && j.flipped && isLandP(j) && srcAmt(j) === 2 && sourceColors(j) === 'G'; }));
  await ev(() => { S.gy = ['Polyraptor', 'Forest', 'Island', 'Cultivate']; });
  await go(() => zoneMenu('gy', 'Polyraptor'));
  check('Jurassic Park gives Dinosaur cards in your graveyard escape', await state(() => [...document.querySelectorAll('#sheetButtons button')].some(b => /Escape/.test(b.textContent))));
  await press('Cancel');

  // land spells and removal
  await setup(['Cultivate', 'Three Visits'], mana(5));
  await ev(() => { S.lib.push('Forest', 'Plains', 'Mountain', 'Forest'); });
  await go(() => cast('Cultivate', 'hand')); await T.resolveAll(); await T.p.waitForTimeout(100);
  await press('Take it'); await T.p.waitForTimeout(80); await press('Take it'); await T.p.waitForTimeout(100);
  check('Cultivate: one basic tapped onto the battlefield, one to hand', await state(() => S.bf.length === 6 && S.bf[5].tapped && S.hand.length === 2));
  await go(() => cast('Three Visits', 'hand')); await T.resolveAll(); await T.p.waitForTimeout(100); await press('Take it'); await T.p.waitForTimeout(100);
  check('Three Visits: a Forest card untapped', await state(() => S.bf.length === 7 && !S.bf[6].tapped));
  await setup(['Generous Gift', 'Path to Exile'], ['Hulking Raptor', ...mana(6)]);
  await ev(() => { S.lib.push('Forest', 'Plains'); });
  await go(() => cast('Generous Gift', 'hand')); await T.resolveAll(); await T.p.waitForTimeout(100); await press("An opponent's");
  check("Generous Gift on an opponent's permanent: logged", await state(() => S.turnLog.some(e => e.a === 'Generous Gift')));
  await go(() => cast('Path to Exile', 'hand')); await press('Target it'); await T.resolveAll(); await T.p.waitForTimeout(100);
  await press('Take it'); await T.p.waitForTimeout(100);
  check('Path on your own Hulking Raptor: exiled, a basic tapped', await state(() => S.ex.some(e => e.n === 'Hulking Raptor') && S.bf.filter(p => p.tapped).length >= 2));

  // Mosswort Bridge hides a card; Secluded Courtyard's colours pay for the chosen type
  await setup(['Mosswort Bridge'], ['Apex Altisaur', 'Forest']);
  await top(['Sol Ring', 'Forest', 'Island', 'Plains']);
  await go(() => handMenu('Mosswort Bridge')); await press('Play land'); await T.p.waitForTimeout(150); await pick('Sol Ring'); await press('Exile it'); await T.p.waitForTimeout(100);
  await ev(() => { S.bf.find(p => p.name === 'Mosswort Bridge').tapped = false; });
  await go(() => bfMenu(S.bf.find(p => p.name === 'Mosswort Bridge').uid)); await press('{G}, {T}: play Sol Ring'); await T.p.waitForTimeout(150);
  check('Mosswort Bridge (power 10): Sol Ring played free', await state(() => S.bf.some(p => p.name === 'Sol Ring')));
  await setup(['Secluded Courtyard'], []);
  await go(() => handMenu('Secluded Courtyard')); await press('Play land'); await T.p.waitForTimeout(150);
  check('Secluded Courtyard asks for a type (Dinosaur first)', (await T.title()).includes('choose a creature type') && await state(() => document.getElementById('ctT').value === 'Dinosaur'));
  await press('Choose it');
  check('Its colours pay only for Dinosaur creature spells', await state(() => { const p = S.bf[0]; return sourceColors(p, { name: 'Hulking Raptor' }).includes('G') && sourceColors(p, { name: 'Cultivate' }) === 'C'; }));
  await T.done();
})();
