"use strict";
/* Commander goldfish playtester: a light table that records every action.
   Rules help covers each deck's engines (Krark flips and copies, Kefka's discards, flicker, tutors and
   the like), cast triggers and common spell effects; everything else is done by hand.
   Games save to the artifact's db. */

const CARDS = /*CARDS*/[];
const DECKS = /*DECKS*/[];   // built-in decks: {id, name, commanders, cards}
const C = Object.fromEntries(CARDS.map(c => [c.n, c]));
/* decks sent over from the importer; cards the engine doesn't model come with plain data and play by hand */
function importedDecks() { try { return JSON.parse(localStorage.getItem("cge-decks") || "[]"); } catch (e) { return []; } }
if (C["Mindbreak Trap"]) C["Mindbreak Trap"].free_if = "three spells";
if (C["Frantic Search"]) C["Frantic Search"].discard = 2;   // draw two, then discard two, then untap up to three lands
if (C["Snap"]) C["Snap"].bounce = "creature";               // return target creature, untap up to two lands
if (C["Strike It Rich"]) C["Strike It Rich"].fb = "2R";      // its own flashback cost
const HARNFEL = "Harnfel, Horn of Bounty";                   // Birgi's back face: {4}{R} legendary artifact
const BIRD = "Bird Token";
C[BIRD] = { n: BIRD, s: "Bird", k: "creature", c: "", pt: [2, 2], ty: ["Bird"], flying: 1, token: 1 };
const IMG = /*IMGS*/{};   // card name -> {f: front image, b: back face, a: artist}, images from Scryfall
for (const d of importedDecks()) for (const [n, c] of Object.entries(d.extra || {})) { if (!C[n]) C[n] = c; if (c.img && !IMG[n]) IMG[n] = { f: c.img, b: c.img2 }; }
let showImg = true;
try { showImg = localStorage.getItem("krark-playtest-images") !== "off"; } catch (e) { /* default on */ }
let pendingArt = null;     // card whose image the next sheet shows
const KRARK = "Krark, the Thumbless", SAKA = "Sakashima of a Thousand Faces";
const BIRGI = "Birgi, God of Storytelling // Harnfel, Horn of Bounty", VIVI = "Vivi Ornitier";
const VEYRAN = "Veyran, Voice of Duality", PRODIGY = "Harmonic Prodigy", KILN = "Storm-Kiln Artist";
const SCOUNDREL = "Tavern Scoundrel", ELECTRO = "Electro, Assaulting Battery", ASHLING = "Ashling, Flame Dancer";
const ARCHMAGE = "Archmage Emeritus", BREACH = "Underworld Breach", OGRE = "Treasonous Ogre", RELIC = "Relic of Legends";
const STAFF = "Wizard's Staff";
const KEFKA = "Kefka, Court Mage // Kefka, Ruler of Ruin", KITTEN = "Displacer Kitten", GOGO = "Gogo, Mysterious Mime", IRMA = "Irma, Part-Time Mutant";
const ORACLE = "Thassa's Oracle", SNAPCASTER = "Snapcaster Mage", DRAKE = "Gilded Drake", SUBTLETY = "Subtlety", CAVERN = "Cavern of Souls";
const INK = "Ink-Treader Nephilim", EPOCHAL = "Nephilim Epochal", KINNAN = "Kinnan, Bonder Prodigy", CRADLE = "Gaea's Cradle", VITALITY = "Enduring Vitality";
const RHYSTIC = "Rhystic Study", REMORA = "Mystic Remora", WISHCLAW = "Wishclaw Talisman", LED = "Lion's Eye Diamond", TOTEM = "Cursed Totem";
const QSTACK = "Q, Stacking the Deck", KIKI = "Kiki-Jiki, Mirror Breaker", FABLE = "Fable of the Mirror-Breaker // Reflection of Kiki-Jiki", URZA_SAGA = "Urza's Saga";
const AETHER = "Aetherflux Reservoir", STEAMKIN = "Runaway Steam-Kin", RAGAVAN = "Ragavan, Nimble Pilferer", CONSCRIPTS = "Zealous Conscripts";
const BALLISTA = "Walking Ballista", TOP = "Sensei's Divining Top", STAR = "Chromatic Star";
const GOBLIN = "Goblin Token", SHAMAN_TOKEN = "Goblin Shaman Token", CONSTRUCT = "Construct Token";
C[GOBLIN] = { n: GOBLIN, s: "Goblin", k: "creature", c: "R", pt: [1, 1], ty: ["Goblin"], token: 1 };
C[SHAMAN_TOKEN] = { n: SHAMAN_TOKEN, s: "Goblin Shaman", k: "creature", c: "R", pt: [2, 2], ty: ["Goblin", "Shaman"], token: 1 };   // makes a Treasure when it attacks
C[CONSTRUCT] = { n: CONSTRUCT, s: "Construct", k: "creature", kt: ["artifact", "creature"], c: "", pt: [0, 0], ty: ["Construct"], token: 1 };   // +1/+1 per artifact you control
const ZADA = "Zada, Hedron Grinder", THRONE = "Roaming Throne", KRENKO = "Krenko, Mob Boss", KINGPIN = "Krenko, Tin Street Kingpin", PYRO = "Young Pyromancer";
const ELEMENTAL = "Elemental Token", DINO = "Dinosaur Token", DWARF = "Dwarf Token", DRAGON = "Dragon Token", THOPTER = "Thopter Token", DETECTIVE = "Detective Token", HORROR = "Eldrazi Horror Token";
C[ELEMENTAL] = { n: ELEMENTAL, s: "Elemental", k: "creature", c: "UR", pt: [1, 1], ty: ["Elemental"], token: 1 };
C[DINO] = { n: DINO, s: "Dinosaur", k: "creature", c: "R", pt: [1, 1], ty: ["Dinosaur"], haste: 1, token: 1 };
C[DWARF] = { n: DWARF, s: "Dwarf", k: "creature", c: "R", pt: [1, 1], ty: ["Dwarf"], token: 1 };
C[DRAGON] = { n: DRAGON, s: "Dragon", k: "creature", c: "R", pt: [5, 5], ty: ["Dragon"], flying: 1, token: 1 };
C[THOPTER] = { n: THOPTER, s: "Thopter", k: "creature", kt: ["artifact", "creature"], c: "", pt: [1, 1], ty: ["Thopter"], flying: 1, token: 1 };
C[DETECTIVE] = { n: DETECTIVE, s: "Detective", k: "creature", c: "WU", pt: [2, 2], ty: ["Detective"], token: 1 };
C[HORROR] = { n: HORROR, s: "Eldrazi Horror", k: "creature", c: "", pt: [3, 2], ty: ["Eldrazi", "Horror"], token: 1 };
const CHAPTERS = {
  [URZA_SAGA]: ["it gains {T}: Add {C}", "it gains {2}, {T}: create a Construct", "put an artifact with mana cost {0} or {1} onto the battlefield"],
  [FABLE]: ["create a 2/2 Goblin Shaman", "discard up to two cards, then draw that many", "transform into Reflection of Kiki-Jiki"],
};
const KODAMA = "Kodama of the East Tree", ASHAYA = "Ashaya, Soul of the Wild", YAVI = "Yavimaya, Cradle of Growth", AESI = "Aesi, Tyrant of Gyre Strait";
const KYOSHI = "The Legend of Kyoshi // Avatar Kyoshi", CURIO = "Cloudstone Curio", RIGGING = "Fight Rigging", CAM = "Sewer-veillance Cam";
const TEZ_SEEKER = "Tezzeret the Seeker", TEZ_CAP = "Tezzeret, Cruel Captain", GWENNA = "Gwenna, Eyes of Gaea", NISSA = "Nissa, Resurgent Animist";
const ILLUSION = "Illusion Token", FISH = "Fish Token";
C[ILLUSION] = { n: ILLUSION, s: "Illusion", k: "creature", c: "U", pt: [1, 1], ty: ["Illusion"], flying: 1, token: 1 };
C[FISH] = { n: FISH, s: "Fish", k: "creature", c: "U", pt: [1, 1], ty: ["Fish"], token: 1 };
if (C["Dryad Arbor"]) C["Dryad Arbor"].col = "G";   // its colour indicator: a green creature card
CHAPTERS[KYOSHI] = ["draw cards equal to the greatest power among creatures you control", "earthbend X, X = cards in your hand; that land is an Island too", "exile it, then return it transformed (Avatar Kyoshi)"];
const COLORS = "WUBRG", POOL_KEYS = ["W", "U", "B", "R", "G", "C", "A"];
const COLOR_NAME = { W: "White", U: "Blue", B: "Black", R: "Red", G: "Green", C: "Colourless" };
function emptyPool() { return { W: 0, U: 0, B: 0, R: 0, G: 0, C: 0, A: 0 }; }
/* the deck in play: its commanders and their colour identity */
let DECK = null, COMMANDERS = [], IDENT = "";
function allDecks() { return [...DECKS, ...importedDecks()]; }
function useDeck(id) {
  DECK = allDecks().find(d => d.id === id) || DECKS[0];
  if (DECK.imported) DECK = { ...DECK, cards: DECK.cards.filter(n => C[n]) };   // never play a card the page has no data for
  COMMANDERS = DECK.commanders;
  IDENT = [...COLORS].filter(ch => COMMANDERS.some(n => cardColors(n).includes(ch))).join("");
  try { localStorage.setItem("cge-deck", DECK.id); } catch (e) { /* per-browser only */ }
}
const isSpell = n => C[n] && (C[n].k === "instant" || C[n].k === "sorcery");
const short = n => { const c = C[n]; let s = n.split(" // ")[0]; if (c && c.leg && s.includes(",")) s = s.split(",")[0]; return s; };
const $ = id => document.getElementById(id);
/* the game's random numbers come from a seed kept in the game state, so Undo replays the same
   flips and draws instead of rolling new ones */
const rnd = () => {
  if (!S || S.rng == null) return Math.random();
  let t = (S.rng = (S.rng + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

let S = null;              // the game state
let bfGroups = {};         // first uid of a tile -> uids of the identical tokens it stands for
let undoStack = [], redoStack = [], parkedRedo = null;
let db = null, downloads = null;
const writeChains = {};    // one write at a time per document

function blankState() {
  return {
    id: "g" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36),
    started: new Date().toISOString(), rng: Math.floor(Math.random() * 4294967296), phase: "mull", turn: 0, storm: 0, landDrop: false,
    life: 40, opp: [{ life: 40, lib: 92, hand: 7 }, { life: 40, lib: 92, hand: 7 }, { life: 40, lib: 92, hand: 7 }], target: 0,
    pool: emptyPool(), treasures: 0, kDelta: 0, deck: DECK.id,
    lib: [], hand: [], bf: [], gy: [], ex: [], cmd: Object.fromEntries(COMMANDERS.map(n => [n, 0])), cmdZone: [...COMMANDERS],
    stack: [], mulls: 0, opening: [], kept: null, bottomSel: [], turnLog: [], allTurns: [], result: null, nextId: 1,
    turnStats: newTurnStats(0),
  };
}
function newTurnStats(t) { return { turn: t, casts: 0, instsorc: 0, krarkTriggers: 0, flipsWon: 0, copies: 0, draws: 0, manaMade: 0, treasuresMade: 0, damage: 0 }; }

/* ------------------------------------------------------------------ helpers */
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function snapshotUndo() {
  undoStack.push(JSON.stringify(S));
  let total = undoStack.reduce((a, x) => a + x.length, 0);
  while (undoStack.length > 1 && (undoStack.length > 250 || total > 30e6)) total -= undoStack.shift().length;   // about 60 MB of history at most
  parkedRedo = redoStack; redoStack = []; updateUndoButtons(); }
// a step that turned out to be illegal (not enough mana) leaves no trace, and redo stays available
function dropSnapshot() { undoStack.pop(); if (parkedRedo) redoStack = parkedRedo; parkedRedo = null; updateUndoButtons(); }
function poolStr() { return Object.entries(S.pool).filter(([, v]) => v).map(([k, v]) => k + v).join(" ") || "0"; }
function log(a, extra = {}) {
  const e = { t: S.turn, a, storm: S.storm, pool: poolStr(), tr: S.treasures, hand: S.hand.length, ...extra };
  S.turnLog.push(e);
  renderLog();
  scheduleTurnSave();
}
let turnSaveTimer = null;
function scheduleTurnSave() {
  if (!db || S.phase !== "play") return;
  clearTimeout(turnSaveTimer);
  const turn = S.turn;
  // the delayed save only writes a turn that is still open; ending a turn or the game saves it for good
  turnSaveTimer = setTimeout(() => { if (S.phase === "play" && S.turn === turn) saveTurn(turn, S.turnLog, { ...S.turnStats, open: true }); }, 4000);
}
let toastTimer = null;
function toast(msg, kind = "") {
  const b = $("banner"); b.textContent = msg; b.className = "banner " + kind; b.hidden = false;
  clearTimeout(toastTimer); if (kind !== "bad") toastTimer = setTimeout(() => { b.hidden = true; }, 6000);
}
/* Yawgmoth's Will: cards that would go to the graveyard this turn are exiled instead */
function toGy(...names) { for (const n of names) { if (S.ywill === S.turn) S.ex.push({ n }); else S.gy[S.gy.length] = n; } }
function onBf(name) { return S.bf.some(p => (p.copyOf || p.name) === name); }
function countBf(name) { return S.bf.filter(p => (p.copyOf || p.name) === name).length; }
function ident(p) { return p.copyOf || p.name; }
function pumpOf(p) { return p.pump && p.pump.turn === S.turn ? p.pump.n : 0; }
function pump(p, n) { p.pump = { turn: S.turn, n: pumpOf(p) + n }; }
function ppumpOf(p) { return p.ppump && p.ppump.turn === S.turn ? p.ppump.n : 0; }   // power only, like Gogo's +2/+0
/* the back face of a transformed card, or a copy of one */
function backUp(p) { return !!(p.flipped || p.copyBack); }
function basePT(p) {
  if (p.frog) return [1, 1];
  if (p.setPT) return p.setPT;
  if (p.faceDown) return [2, 2];
  if (p.tez5 === S.turn && isArtifactP(p)) return [5, 5];   // Tezzeret the Seeker's −5
  const c = C[ident(p)] || {};
  if (ident(p) === ASHAYA && !p.frog) { const n = S.bf.filter(isLandP).length; return [n, n]; }
  if ((p.earth || p.robot) && !c.pt) return [0, 0];   // an earthbent land, a Robot from Tezzeret's emblem
  return backUp(p) && c.back ? c.back.pt : c.pt;
}
/* static bonuses: Faeburrow Elder's colours, Nephilim Epochal's Nephilim */
function bonusOf(p) {
  if (p.frog || p.setPT) return 0;
  let b = 0;
  if (ident(p) === "Faeburrow Elder") b += vividColors().length;
  if (typesOf(p).includes("Nephilim") && S.bf.some(q => ident(q) === EPOCHAL && !q.frog)) b += S.bf.filter(q => q !== p && isCreatureP(q) && typesOf(q).includes("Nephilim")).length;
  if (ident(p) === CONSTRUCT) b += artifactCount();   // Urza's Saga's Constructs
  return b;
}
function toughness(p) { const b = basePT(p); return b ? b[1] + (p.counters || 0) + pumpOf(p) + bonusOf(p) + eqBonus(p, 1) : 1; }
function power(p) {
  const b = basePT(p); if (!b) return 0;
  const kiln = ident(p) === KILN && !p.frog ? S.bf.filter(isArtifactP).length + S.treasures : 0;   // Storm-Kiln Artist: +1/+0 per artifact
  return b[0] + (p.counters || 0) + pumpOf(p) + ppumpOf(p) + bonusOf(p) + kiln + eqBonus(p, 0);
}
/* Equipment: q.on is the creature it's attached to (Skullclamp, Champion's Helm, Mirror Shield, Swiftfoot Boots) */
function equipOn(p) { return S.bf.filter(q => q.on === p.uid && (C[ident(q)] || {}).equip); }
function eqBonus(p, i) { return equipOn(p).reduce((a, q) => a + ((C[ident(q)].eq || [0, 0])[i]), 0); }
/* state-based deaths after a toughness change (Skullclamp on a 1/1) */
function checkDeaths() { for (const p of S.bf.filter(q => isCreatureP(q) && toughness(q) <= 0)) leaveBf(p, "die", "0 toughness"); }
function dmgOf(p) { return p.dmg && p.dmg.turn === S.turn ? p.dmg.n : 0; }
/* a permanent leaves the battlefield: commanders that die or get exiled go to the command zone */
function leaveBf(p, to, why) {
  if (!S.bf.includes(p)) return;
  if (to === "die" && p.exileTurn === S.turn) to = "exile";   // Spikefield Hazard's damage
  S.bf = S.bf.filter(x => x !== p);
  if (to === "die" && isCreatureP(p) && !p.token) for (const q of S.bf.filter(q => ident(q) === "The Skullspore Nexus" && !q.frog)) makeTokens([[T_("fungus"), 1]], "The Skullspore Nexus", { setPT: [Math.max(0, power(p)), Math.max(0, power(p))] });
  if (to === "die" && !p.token && (p.name === VITALITY || (C[p.name] || {}).enduring) && isCreatureP(p)) {   // it comes back as a plain enchantment
    S.bf.push({ uid: S.nextId++, name: p.name, tapped: false, etbTurn: S.turn, notCreature: true });
    log("dies", { c: short(p.name), why, note: "returned as an enchantment" }); bounceCleanup(p); return;
  }
  if (to === "die" && ident(p) === STAR) { const t = trig("star", { src: p.uid }); if (!S.stack.length && !holdPriority) t.auto = true; S.stack.push(t); }   // Chromatic Star draws as it goes to the graveyard
  if (to === "die") {   // dies triggers: Skullclamp, Mogg War Marshal, Felonious Rage and Otherworldly Outburst
    const items = [];
    for (const q of S.bf) if (q.on === p.uid && ident(q) === "Skullclamp") items.push(trig("clamp", { src: q.uid }));
    const dt = (C[ident(p)] || {}).dieTokens;
    if (dt && !p.frog && isCreatureP(p)) for (let i = 0, m = mult(p, false); i < m; i++) items.push(trig("tokens", { name: ident(p), tokens: dt }));
    for (const d of p.dieFx || []) if (d.turn === S.turn) items.push(trig("tokens", { name: d.from, tokens: [[d.token, 1]] }));
    if (items.length === 1 && !S.stack.length && !holdPriority) items[0].auto = true;
    S.stack.push(...items);
  }
  if (!p.token && !p.oppCard) {
    if (COMMANDERS.includes(p.name) && to !== "hand") S.cmdZone.push(p.name);
    else if (to === "hand") S.hand.push(p.name); else if (to === "exile") S.ex.push({ n: p.name }); else toGy(p.name);
  }
  log(to === "die" ? "dies" : to, { c: short(p.name), why });
  bounceCleanup(p);
  kodamaLeft(p, to);
}
function damagePerm(p, n, src) {
  if (isRalPW(p)) { p.loyalty = Math.max(0, (p.loyalty || 0) - n); log("damage", { c: "Ral", from: short(src), amount: n, loyalty: p.loyalty }); if (!p.loyalty) leaveBf(p, "die", "no loyalty"); return; }
  n = casualPrevent(p, n);   // Temple Altisaur
  p.dmg = { turn: S.turn, n: dmgOf(p) + n };
  casualDamaged(p, n);   // enrage, Wrathful Raptors
  if (/^Spikefield Hazard/.test(src || "")) p.exileTurn = S.turn;   // it's exiled instead if it would die this turn
  const t = toughness(p), dead = dmgOf(p) >= t;
  log("damage", { c: short(p.name) + (p.copyOf && p.copyOf !== p.name ? " as " + short(p.copyOf) : ""), from: short(src), amount: n, marked: dmgOf(p), toughness: t, dies: dead || undefined });
  if (dead) { leaveBf(p, "die", "lethal damage"); toast(`${short(p.name)} took lethal damage and died.`, "warn"); }
}
/* targets: an opponent, one of your creatures or Ral, or something of an opponent's the page does not track */
function targetLabel(t) {
  if (!t) return "";
  if (t.kind === "opp") return `opponent ${t.i + 1}`;
  if (t.kind === "perm") { const p = S.bf.find(x => x.uid === t.uid); return p ? short(p.name) + (p.copyOf && p.copyOf !== p.name ? " as " + short(p.copyOf) : "") : t.label + " (gone)"; }
  return "an opponent's permanent";
}
async function chooseTarget(title, dmg, pre, not) {   // not: a target this one must differ from ("any other target")
  const opts = [];
  S.opp.forEach((o, i) => { if (o.life > 0 && o.lib > 0) opts.push({ t: { kind: "opp", i }, label: `Opponent ${i + 1} · ${o.life} life` }); });
  for (const p of S.bf) {
    if (isCreatureP(p)) opts.push({ t: { kind: "perm", uid: p.uid, label: short(p.name) }, label: `${short(p.name)}${p.copyOf && p.copyOf !== p.name ? " as " + short(p.copyOf) : ""}${p.token ? " token" : ""} · ${power(p)}/${toughness(p)}${dmgOf(p) ? ", " + dmgOf(p) + " damage" : ""}${dmgOf(p) + dmg >= toughness(p) ? " · dies" : ""}` });
    else if (isRalPW(p)) opts.push({ t: { kind: "perm", uid: p.uid, label: "Ral" }, label: `Ral, Leyline Prodigy · loyalty ${p.loyalty || 0}` });
  }
  opts.push({ t: { kind: "other" }, label: "An opponent's creature or planeswalker" });
  if (not && not.kind === "perm") { const i = opts.findIndex(o => o.t.kind === "perm" && o.t.uid === not.uid); if (i >= 0) opts.splice(i, 1); }
  let picked = (pre && opts.find(o => JSON.stringify(o.t) === JSON.stringify(pre))) || opts.find(o => o.t.kind === "opp" && o.t.i === S.target) || opts[0];
  const wrap = document.createElement("div"); wrap.className = "picklist";
  opts.forEach(o => { const b = document.createElement("button"); b.className = "pick" + (o === picked ? " sel" : "") + (o.t.kind === "perm" ? " mine" : ""); b.textContent = o.label; b.onclick = () => { picked = o; [...wrap.children].forEach(x => x.classList.remove("sel")); b.classList.add("sel"); }; wrap.append(b); });
  const v = await openSheet(title, wrap, [["Target it", "go", "primary"]]);
  return v === "go" || v === null ? picked.t : picked.t;
}
function dealDamage(t, n, src) {
  t = t || { kind: "opp", i: S.target };
  if (t.kind === "opp" && S.bf.some(q => ident(q) === "Twinflame Tyrant" && !q.frog)) n *= 2 ** S.bf.filter(q => ident(q) === "Twinflame Tyrant" && !q.frog).length;   // double damage to opponents
  if (t.kind === "opp" && n >= 5) for (const q of S.bf.filter(q => ident(q) === "Dragonborn Champion" && !q.frog)) draw(1, "Dragonborn Champion");
  if (t.kind === "opp") { const o = S.opp[t.i]; oppLoses(t.i, n, src); log("damage", { from: short(src), amount: n, target: `opponent ${t.i + 1}`, life: o.life }); return true; }
  if (t.kind === "perm") { const p = S.bf.find(x => x.uid === t.uid); if (!p) { log("fizzle", { c: short(src), note: `${t.label} is gone` }); return false; } damagePerm(p, n, src); return true; }
  log("damage", { from: short(src), amount: n, target: "an opponent's permanent" }); return true;
}
function isRalPW(p) { return !!p.flipped && p.name === "Ral, Monsoon Mage // Ral, Leyline Prodigy"; }
function isCreatureP(p) {
  const c = C[ident(p)] || {};
  if (p.faceDown || p.earth || p.robot || p.anim || (p.tez5 === S.turn && isArtifactP(p))) return true;
  if (p.asLand || p.notCreature) return false;
  if (backUp(p)) return !!(c.back && c.back.k === "creature");   // Kefka's and Fable's back faces are creatures, Ral's isn't
  return c.k === "creature" || (c.kt || []).includes("creature");   // Dryad Arbor
}
function isPW(p) { return isRalPW(p) || (!p.faceDown && (C[ident(p)] || {}).k === "planeswalker"); }
/* lands: land cards, an MDFC played as its land face, earthbent lands, and nontoken creatures while Ashaya is out */
function ashayaOn() { return S.bf.some(q => ident(q) === ASHAYA && !q.frog); }
function isLandCard(n) { const c = C[n] || {}; return c.k === "land" || (c.kt || []).includes("land"); }
function isLandP(p) {
  if (p.asLand || p.earth) return true;
  if (!p.faceDown && !backUp(p) && isLandCard(ident(p))) return true;
  if (backUp(p) && ((C[ident(p)] || {}).back || {}).k === "land") return true;   // Jurassic Park
  return !p.token && isCreatureP(p) && ashayaOn();
}
function typesOf(p) { if (p.faceDown) return []; if (p.anim) return [...((C[ident(p)] || {}).ty || []), p.anim]; const c = C[ident(p)] || {}, ty = (backUp(p) && c.back ? c.back.ty : c.ty) || []; return ident(p) === THRONE && p.ctype ? [...ty, p.ctype] : ty; }
function cardTypes(n) { const c = C[n] || {}; return c.kt || (c.k ? [c.k] : []); }
function sakaOut() { return S.bf.some(p => p.name === SAKA); }
function commanderOut() { return S.bf.some(p => COMMANDERS.includes(p.name)); }
function mult(p, castCaused) {
  let m = 1;
  if (castCaused) m += countBf(VEYRAN);
  const ty = typesOf(p);
  if (ty.includes("Wizard") || ty.includes("Shaman")) m += countBf(PRODIGY) - (ident(p) === PRODIGY ? 1 : 0);
  if (p.staff) m += 1;
  if (isCreatureP(p) && power(p) <= 2) m += S.bf.filter(q => ident(q) === DELNEY && !q.frog).length;   // Delney
  if (isCreatureP(p)) m += S.bf.filter(q => q !== p && ident(q) === THRONE && q.ctype && !q.frog && ty.includes(q.ctype)).length;   // Roaming Throne
  return m;
}
function krarkPerms() { let ks = S.bf.filter(p => ident(p) === KRARK); if (ks.length > 1 && !sakaOut()) ks = ks.slice(0, 1); return ks; }
function krarkAuto() { return krarkPerms().reduce((s, p) => s + mult(p, true), 0); }
/* 100 Krark triggers on one spell can't realistically fail, so the count stops there and the game calls it a won position */
const KRARK_CAP = 100;
function krarkRaw() { return Math.max(0, krarkAuto() + S.kDelta); }
function krarkTriggers() { return Math.min(KRARK_CAP, krarkRaw()); }
function sumMult(name, castCaused = true) { return S.bf.filter(p => ident(p) === name && !p.flipped).reduce((s, p) => s + mult(p, castCaused), 0); }
function addMana(color, n = 1, why = "") { S.pool[color] += n; S.turnStats.manaMade += n; }
function addTreasure(n) {
  n *= tokenMult();   // Parallel Lives
  S.treasures += n; S.turnStats.treasuresMade += n;
  if (S.bf.some(q => [KODAMA, TEZ_CAP].includes(ident(q)))) for (let i = 0; i < n; i++) noteEnter({ name: "Treasure", token: true, artifact: true });   // a Treasure is a permanent entering
}
function aliveOpps() { return S.opp.map((o, i) => i).filter(i => S.opp[i].life > 0 && S.opp[i].lib > 0); }
/* every point of life an opponent loses goes through here, so Kefka, Ruler of Ruin can draw for it */
function oppLoses(i, n, src) {
  if (n <= 0) return;
  S.opp[i].life -= n; S.turnStats.damage += n;
  oppLost(i, n, src);
  for (const p of S.bf) if (ident(p) === KEFKA && backUp(p) && !p.frog) for (let k = 0, m = mult(p, false); k < m; k++) S.stack.push(trig("ruler", { src: p.uid, n, opp: i }));
}
function damageEach(n) { for (const i of aliveOpps()) oppLoses(i, n); }
function damageTarget(n) { oppLoses(S.target, n); }

/* parse a cost like "1RU", "R{R/P}", "{U/R}{R/G}" or "XGGG" into {g, W, U, B, R, G, phy, hyb, x} */
function parseCost(s) {
  const out = { g: 0, W: 0, U: 0, B: 0, R: 0, G: 0, phy: null, hyb: [], x: 0 };
  if (!s) return out;
  const m = s.match(/\{([WUBRG])\/P\}/); if (m) { out.phy = m[1]; out.phyN = (s.match(/\{[WUBRG]\/P\}/g) || []).length; s = s.replace(/\{[WUBRG]\/P\}/g, ""); }
  s = s.replace(/\{([WUBRG])\/([WUBRG])\}/g, (_, a, b) => { out.hyb.push(a + b); return ""; });   // hybrid: either colour
  const g = s.match(/^\d+/); if (g) { out.g = +g[0]; s = s.slice(g[0].length); }
  for (const ch of s) if (COLORS.includes(ch)) out[ch]++; else if (ch === "X") out.x++;
  return out;
}
function costTotal(c) { return c.g + (c.hyb || []).length + [...COLORS].reduce((a, ch) => a + (c[ch] || 0), 0); }

/* ------------------------------------------------------------------ mana payment */
const PAIN = { "Mana Confluence": 1, "City of Brass": 1, "Fiery Islet": 1, "Ancient Tomb": 2 };   // pc: hurts for coloured mana only
/* basic land types each fetch can find (I, M, S, P, F for Island, Mountain, Swamp, Plains, Forest), from the card data */
const FETCH = Object.fromEntries(Object.values(C).filter(c => c.fetch).map(c => [c.n, c.fetch]));
const BASIC_TYPE = { Island: "I", Mountain: "M", Swamp: "S", Plains: "P", Forest: "F" };
/* a creature card's printed power, as it is in the library (bonuses only count on the battlefield) */
function printedPower(n) { return ((C[n] || {}).pt || [0])[0]; }
function landTypes(n) { return (C[n] || {}).lt || BASIC_TYPE[n] || ""; }
function fetchTargets(f) {
  if ((C[f] || {}).fetchBasic) return [...new Set(S.lib.filter(isBasic))];   // Prismatic Vista
  const t = FETCH[f] || "";
  return [...new Set(S.lib.filter(n => [...landTypes(n)].some(x => t.includes(x))))];
}
function cardColors(n) { const c = (C[n] || {}).col || (C[n] || {}).c || ""; return [...COLORS].filter(ch => c.includes(ch)).join(""); }
function amberColors() {   // colours among legendary creatures and planeswalkers you control
  let out = "";
  for (const q of S.bf) { const c = C[ident(q)] || {}; if (c.leg && (isCreatureP(q) || isRalPW(q))) for (const ch of cardColors(ident(q))) if (!out.includes(ch)) out += ch; }
  return out;
}
function drumCreature() {
  return S.bf.filter(q => !q.tapped && isCreatureP(q))
    .sort((a, b) => !!(C[ident(a)] || {}).leg - !!(C[ident(b)] || {}).leg)[0];   // keep legends free for Relic of Legends
}
function isArtifactP(p) { const c = C[ident(p)] || {}; return p.artifact || (!p.flipped && (c.k === "artifact" || (c.kt || []).includes("artifact"))); }
/* ctx is the spell being paid for, when there is one (Cavern of Souls only helps creature spells of its type) */
function sourceColors(p, ctx) {
  const id = ident(p), c = C[id] || {};
  if (mooned(p)) return "R";
  if (p.landColor) return p.landColor;
  if (id === URZA_SAGA) return p.sagaMana ? "C" : "";   // chapter I gives it the mana ability
  if (FETCH[id]) return "";
  if (id === "Chrome Mox") return p.imprint ? cardColors(p.imprint) : "";
  if (id === "Mox Amber") return amberColors();
  if (id === "Mox Opal") return artifactCount() >= 3 ? COLORS : "";
  if (id === "Gemstone Caverns") return p.luck ? COLORS : "C";
  if (id === "Spire of Industry") return "C" + (S.bf.some(isArtifactP) ? COLORS : "");
  if (id === CAVERN || c.cavern) { const k = ctx && C[ctx.name]; return "C" + (k && (c.anySpell || cardTypes(ctx.name).includes("creature")) && (k.ty || []).includes(p.ctype || c.cavern) ? COLORS : ""); }
  if (c.needDragon && !S.bf.some(q => isCreatureP(q) && typesOf(q).includes("Dragon"))) return "";   // Mox Jasper
  if (id === WELCOME) return backUp(p) ? "G" : "";   // Jurassic Park
  if (id === "Delighted Halfling") return "C" + (ctx && (C[ctx.name] || {}).leg ? COLORS : "");   // any colour only for legendary spells
  if (id === CRADLE) return S.bf.some(isCreatureP) ? "G" : "";
  const kc = kodamaColors(p, ctx); if (kc !== null) return kc;
  let m = p.faceDown ? "" : (c.k === "land" || p.asLand) ? ((p.asLand ? C[p.name].mdfc : c.mana) || "C") : (c.mana || "");
  if (m === "vivid") m = vividColors();
  m = m.replace("*", COLORS).replace("ID", IDENT);
  if (isCreatureP(p) && onBf(VITALITY)) m = [...new Set(m + COLORS)].join("");   // Enduring Vitality: creatures tap for any colour
  const lt = landTypesP(p);
  if (lt.includes("F") && !m.includes("G")) m += "G";   // a Forest from Yavimaya or Ashaya taps for G
  if (p.island && !m.includes("U")) m += "U";           // Kyoshi's earthbent Island
  return m;
}
/* restricted mana: Cavern of Souls' colours only pay for creature spells of its type, Delighted Halfling's only
   for legendary spells. Tapped by hand it waits in S.rpool and is spent first on a spell that qualifies. */
function restriction(p) {
  const id = ident(p);
  if (mooned(p)) return null;
  if (id === CAVERN) return { kind: "type", type: p.ctype || "Wizard", label: `${p.ctype || "Wizard"} creature spells` };
  if ((C[id] || {}).cavern) { const t = p.ctype || C[id].cavern; return { kind: C[id].anySpell ? "typeAny" : "type", type: t, label: `${t} ${C[id].anySpell ? "" : "creature "}spells` }; }
  if (id === "Delighted Halfling") return { kind: "legendary", label: "legendary spells" };
  if (id === "Somberwald Sage" || id === GWENNA) return { kind: "creature", label: "creature spells" };
  return null;
}
function restrictedOk(r, ctx) {
  const k = ctx && C[ctx.name]; if (!k) return false;
  if (r.kind === "creature") return k.k === "creature" || (k.kt || []).includes("creature");
  if (r.kind === "typeAny") return (k.ty || []).includes(r.type);
  return r.kind === "type" ? k.k === "creature" && (k.ty || []).includes(r.type) : !!k.leg;
}
/* creatures can't use {T} abilities the turn they arrive, unless something gave them haste */
function hasHaste(p) { return p.hasteTurn === S.turn || !!p.earth || S.bf.some(q => !q.frog && (ident(q) === "Samut, Hazoret's Champion" || ident(q) === "Temur Ascendancy" || (p.token && ident(q) === "Brudiclad, Telchor Engineer") || (q !== p && ident(q) === "Regisaur Alpha" && typesOf(p).includes("Dinosaur")))) || (!!(C[ident(p)] || {}).haste && !backUp(p)) || equipOn(p).some(q => C[ident(q)].eqHaste); }
function sick(p) { return isCreatureP(p) && p.etbTurn === S.turn && !hasHaste(p); }
function isManaSource(p, ctx) {
  if (p.tapped || !sourceColors(p, ctx)) return false;
  if (ident(p) === "Springleaf Drum" && !drumCreature()) return false;
  if (sick(p) && !elixirOn()) return false;   // Thousand-Year Elixir: abilities as though they had haste
  return true;
}
/* Blood Moon and Magus of the Moon: nonbasic lands are Mountains, so they tap for R and lose their other abilities */
function isBasic(n) { return !!BASIC_TYPE[n] || n === "Wastes" || /^Snow-Covered /.test(n); }
function moonOn() { return S.bf.some(p => (C[ident(p)] || {}).moon && !p.frog); }
function mooned(p) { const c = C[ident(p)] || {}; return (c.k === "land" || !!p.asLand) && !isBasic(ident(p)) && moonOn(); }
function landTypesP(p) {
  if (mooned(p)) return "M";
  let t = p.faceDown ? "" : landTypes(ident(p));
  if (p.island && !t.includes("I")) t += "I";
  if (!t.includes("F") && isLandP(p) && (onBf(YAVI) || (ashayaOn() && !p.token && isCreatureP(p)))) t += "F";   // Yavimaya, Ashaya
  return t;
}
/* artifacts you control, Treasures included (metalcraft, Constructs) */
function artifactCount() { return S.bf.filter(isArtifactP).length + S.treasures + (S.tTreasures || 0); }
/* Vivid (Bloom Tender, Faeburrow Elder): the colours among permanents you control */
function vividColors() { return [...COLORS].filter(ch => S.bf.some(q => !q.asLand && cardColors(ident(q)).includes(ch))).join(""); }
function vivid(p) { return (C[ident(p)] || {}).mana === "vivid"; }
/* how much one tap of this source makes, before Kinnan and Utopia Sprawl */
function srcAmt(p) {
  if (mooned(p)) return 1;
  if (ident(p) === CRADLE) return S.bf.filter(isCreatureP).length;
  if (vivid(p)) return vividColors().length || 1;
  const k = kodamaAmt(p); if (k) return k;
  if (ident(p) === WELCOME && backUp(p)) return S.bf.filter(q => isCreatureP(q) && typesOf(q).includes("Dinosaur")).length || 1;
  return (p.asLand ? 1 : (C[ident(p)] || {}).amt) || 1;
}
function kinnans() { return S.bf.filter(q => ident(q) === KINNAN && !q.frog).length; }
function painFor(p, make) { const id = ident(p), c = C[id] || {}; if (mooned(p)) return 0; return c.pc || id === "Spire of Industry" ? (make === "C" ? 0 : (c.pc || 1)) : (PAIN[id] || 0); }
/* color "X" asks for generic mana: any colour will do */
function tapFor(p, color, ctx) {
  const id = ident(p), c = C[id] || {};
  const amt = srcAmt(p);
  const cols = sourceColors(p, ctx);
  let make;
  if (color !== "X" && cols.includes(color)) make = color;
  else if (cols.includes("C")) make = "C";
  else make = cols.includes("R") ? "R" : (cols[0] || "C");
  p.tapped = true;
  const out = { make, pain: painFor(p, make) };
  if (id === "Springleaf Drum") { const cr = drumCreature(); if (cr) { cr.tapped = true; out.drum = short(cr.name); } }
  if (out.pain) S.life -= out.pain;
  const vc = vivid(p) ? vividColors() : "", rs = restriction(p);
  if (vc && (color === "X" || vc.includes(color))) { for (const ch of vc) addMana(ch, 1); out.make = vc; }   // one of each colour
  else if (c.manaEach && !mooned(p) && !p.faceDown) { for (const ch of c.mana) addMana(ch, 1); out.make = c.mana; }   // Simic Growth Chamber: {G}{U}
  else if (rs && rs.kind === "creature") { S.rpool = S.rpool || []; for (let i = 0; i < amt; i++) S.rpool.push({ c: make, ...rs }); out.only = rs.label; }   // Somberwald Sage, Gwenna
  else addMana(make, amt);
  if (!isLandP(p) && kinnans()) { addMana(make, kinnans()); out.kinnan = kinnans(); }   // Kinnan: one more of a type it made
  if (p.sprawl) addMana(p.sprawl, 1);   // Utopia Sprawl on this Forest
  if (p.wild) addMana("G", p.wild);     // Wild Growth
  if (id === "The Great Henge") gainLife(2, "The Great Henge");
  if (S.monarch && isLandP(p) && S.bf.some(q => ident(q) === "Regal Behemoth" && !q.frog)) { addMana("A", 1); out.monarch = 1; }
  if (isCreatureP(p) && greenPerCreature()) { out.extraG = greenPerCreature(); addMana("G", out.extraG); }   // Badgermole Cub, Leyline of Abundance
  if (c.sac) { S.bf = S.bf.filter(q => q !== p); if (!p.token) toGy(p.name); }
  return out;
}
/* lower is better: free single-colour sources first, then painlands, Drum, Vault, and one-shot Petal last */
function srcScore(p, color, ctx) {
  const id = ident(p), cols = sourceColors(p, ctx);
  let sc = cols.length;
  if (color === "X" && cols === "C") sc -= 2;
  if (painFor(p, color === "X" ? (cols.includes("C") ? "C" : "R") : color)) sc += 3;
  if (id === "Springleaf Drum") sc += 4;
  if (id === "Mana Vault" || id === "Grim Monolith" || id === "Basalt Monolith") sc += 2;
  if ((C[id] || {}).sac) sc += 6;
  return sc;
}
/* fetch a land that taps for the colour right away: true duals first, then shocks, then basics; tapped lands never help here */
function bestFetchTarget(f, color) {
  const score = n => { const c = C[n] || {}; return (c.shock ? 5 : 0) - 10 * (c.mana || "").length - ((c.mana || "").includes("R") ? 1 : 0); };
  return fetchTargets(f).filter(n => !(C[n] || {}).etb_tapped && (color === "X" || ((C[n] || {}).mana || "").includes(color))).sort((a, b) => score(a) - score(b))[0];
}
function enterLand(name, opts = {}) {
  const c = C[name] || {}, p = { uid: S.nextId++, name, tapped: !!c.etb_tapped || (!!c.town && S.turn > 3), etbTurn: S.turn };   // Starting Town: untapped on turns 1 to 3
  if (c.etbForest) p.tapped = !S.bf.some(q => landTypesP(q).includes("F"));   // Castle Garenbrig, Shifting Woodland
  if (name === "Turbulent Wilderness" || c.opp8) p.tapped = S.turn < 4;   // opponents have eight lands from about your fourth turn
  if (c.snarl) p.tapped = !S.hand.some(n => [...landTypes(n)].some(t => c.snarl.includes(t)));   // reveal an Island or Mountain from hand
  if (c.check) p.tapped = !S.bf.some(q => [...landTypesP(q)].some(t => c.check.includes(t)));   // Sulfur Falls
  if (c.basics2) p.tapped = S.bf.filter(q => isBasic(ident(q)) && isLandP(q)).length < 2;   // Scorched Geyser
  if (c.slow) p.tapped = S.bf.filter(isLandP).length < 2;   // Stormcarved Coast
  if (opts.asLand) p.asLand = true;
  if (opts.byKodama) p.byKodama = opts.byKodama;
  if (c.shock) { if (opts.shock === false) p.tapped = true; else { S.life -= 2; p.paidLife = 2; } }
  if (name === "Dwarven Mine") {   // tapped unless you control three other Mountains; untapped, it makes a Dwarf
    p.tapped = S.bf.filter(q => landTypesP(q).includes("M")).length < 3;
    if (!p.tapped) { S.bf.push({ uid: S.nextId++, name: DWARF, token: true, tapped: false, etbTurn: S.turn }); log("token", { of: "1/1 Dwarf", by: "Dwarven Mine" }); }
  }
  S.bf.push(p);
  if (c.saga && !mooned(p)) { p.lore = 1; const t = trig("chapter", { src: p.uid, ch: 1, name }); if (!S.stack.length && !holdPriority) t.auto = true; S.stack.push(t); }   // Urza's Saga: chapter I
  if (opts.tapped) p.tapped = true;
  noteEnter(p);
  return p;
}
function crackFetch(f, target, opts = {}) {
  S.bf = S.bf.filter(q => q !== f); toGy(f.name); S.life -= 1;
  S.lib.splice(S.lib.indexOf(target), 1); shuffle(S.lib);
  const land = enterLand(target, opts);
  log("fetch", { c: short(f.name), got: short(target), life: -1 - (land.paidLife || 0), tapped: land.tapped || undefined, auto: opts.auto || undefined });
  return land;
}
function anyInf(inf) { return POOL_KEYS.some(k => inf[k]) || inf.T; }
/* pay from the pool first, then untapped lands / rocks (single-colour first), then treasures */
function autoPay(cost, dry, ctx) {
  /* hybrid pips: try each way of splitting them into colours and pay with the first that works */
  if (cost.hyb && cost.hyb.length) {
    const k = Math.min(cost.hyb.length, 6);
    for (let m = 0; m < (1 << k); m++) {
      const c2 = { ...cost, hyb: [] };
      cost.hyb.forEach((h, i) => { const ch = h[i < k ? (m >> i) & 1 : 0]; c2[ch] = (c2[ch] || 0) + 1; });
      if (autoPay(c2, true, ctx).ok) return autoPay(c2, dry, ctx);
    }
    return { ok: false, tapped: [], lifePaid: 0 };
  }
  const saved = JSON.stringify(S);
  const tapped = [];
  let pain = 0;
  const use = (p, color) => { const r = tapFor(p, color, ctx); pain += r.pain; tapped.push(short(p.name) + (r.drum ? ` (Drum: ${r.drum})` : "")); };
  const crack = color => {
    for (const f of S.bf.filter(q => FETCH[q.name] && !q.tapped && !mooned(q))) {
      const t = bestFetchTarget(f.name, color);
      if (t) { const land = crackFetch(f, t, { auto: true }); pain += 1 + (land.paidLife || 0); return true; }
    }
    return false;
  };
  const inf = S.inf || {};
  /* Relic of Legends: tap an untapped legendary creature for any colour (temporary tokens first) */
  const relic = color => {
    if (!onBf(RELIC)) return false;
    const leg = S.bf.filter(q => !q.tapped && isCreatureP(q) && (C[ident(q)] || {}).leg).sort((a, b) => !!b.temp - !!a.temp || !!b.token - !!a.token)[0];
    if (!leg) return false;
    leg.tapped = true; addMana(color === "X" ? "R" : color, 1); tapped.push(`Relic: ${short(ident(leg))}${leg.token ? " token" : ""}`); return true;
  };
  if (!S.rpool) S.rpool = [];
  const rp = S.rpool;
  const takeRestricted = color => {   // restricted mana goes first: it can't pay for anything else
    const i = rp.findIndex(r => (color === "X" || r.c === color) && restrictedOk(r, ctx)); if (i < 0) return false;
    tapped.push(`${COLOR_NAME[rp[i].c]} for ${rp[i].label}`); rp.splice(i, 1); return true;
  };
  const take = color => {
    if (inf[color] || inf.A || inf.T) return true;
    if (takeRestricted(color)) return true;
    if (S.pool[color] > 0) { S.pool[color]--; return true; }
    if (S.pool.A > 0) { S.pool.A--; return true; }
    const srcs = S.bf.filter(p => isManaSource(p, ctx) && sourceColors(p, ctx).includes(color)).sort((a, b) => srcScore(a, color, ctx) - srcScore(b, color, ctx));
    if (srcs.length) { use(srcs[0], color); return take(color); }
    if (crack(color)) return take(color);
    if (relic(color)) return take(color);
    if (S.treasures > 0) { S.treasures--; tapped.push("Treasure"); addMana(color, treasureAmt()); return take(color); }
    return false;
  };
  const takeAny = () => {
    if (anyInf(inf)) return true;
    if (takeRestricted("X")) return true;
    for (const k of ["C", "A", ...COLORS]) if (S.pool[k] > 0) { S.pool[k]--; return true; }
    const srcs = S.bf.filter(p => isManaSource(p, ctx)).sort((a, b) => srcScore(a, "X", ctx) - srcScore(b, "X", ctx));
    if (srcs.length) { use(srcs[0], "X"); return takeAny(); }
    if (crack("X")) return takeAny();
    if (relic("X")) return takeAny();
    if (S.treasures > 0) { S.treasures--; tapped.push("Treasure"); addMana("R", treasureAmt()); return takeAny(); }
    return false;
  };
  let ok = true, lifePaid = 0;
  if (cost.phy) {
    const k = cost.phyN || 1;
    if (cost.phyLife) { S.life -= 2 * k; lifePaid = 2 * k; }
    else cost = { ...cost, [cost.phy]: (cost[cost.phy] || 0) + k };
  }
  for (const col of COLORS) for (let i = 0; i < (cost[col] || 0) && ok; i++) ok = take(col);
  for (let i = 0; i < (cost.g || 0) && ok; i++) ok = takeAny();
  if (dry || !ok) S = JSON.parse(saved);
  return { ok, tapped, lifePaid: lifePaid + pain };
}
function availableMana() {
  const relicLegends = onBf(RELIC) ? S.bf.filter(q => !q.tapped && isCreatureP(q) && (C[ident(q)] || {}).leg).length : 0;
  return Object.values(S.pool).reduce((a, b) => a + b, 0) + S.treasures + relicLegends + S.bf.filter(p => FETCH[p.name] && !p.tapped && !mooned(p) && fetchTargets(p.name).length).length +
    S.bf.filter(p => isManaSource(p)).reduce((s, p) => s + srcAmt(p) + (p.sprawl ? 1 : 0) + (p.wild || 0) + (isCreatureP(p) ? greenPerCreature() : 0) + (!isLandP(p) ? kinnans() : 0), 0);
}

/* ------------------------------------------------------------------ game flow */
function newGame(deckId) {
  if (typeof deckId === "string") useDeck(deckId);
  S = blankState(); undoStack = []; redoStack = []; updateUndoButtons();
  S.lib = shuffle(DECK.cards.filter(n => !COMMANDERS.includes(n)));
  dealSeven();
  saveLocal(); render();
  toast(`New game with ${DECK.name}. Keep or mulligan; the first mulligan is free.`);
}
function dealSeven() {
  S.lib.push(...S.hand); S.hand = []; shuffle(S.lib);
  S.hand = S.lib.splice(0, 7);
  S.opening.push([...S.hand]);
}
function mulligan() {
  snapshotUndo();
  S.mulls++;
  S.bottomSel = [];   // a fresh hand starts with nothing picked for the bottom
  dealSeven();
  S.turnLog.push({ t: 0, a: "mulligan", n: S.mulls, hand: [...S.hand] });
  render();
}
function bottomCount() { return Math.max(0, S.mulls - 1); }
async function keep() {
  const need = bottomCount();
  S.bottomSel = S.bottomSel.filter(n => S.hand.includes(n));
  if (S.bottomSel.length !== need) { toast(`Pick ${need} card${need === 1 ? "" : "s"} to put on the bottom (tap them in your hand).`, "warn"); return; }
  snapshotUndo();
  for (const n of S.bottomSel) { S.hand.splice(S.hand.indexOf(n), 1); S.lib.push(n); }
  S.kept = [...S.hand]; S.bottomSel = [];
  S.turnLog.push({ t: 0, a: "keep", mulligans: S.mulls, kept: [...S.kept] });
  const GC = "Gemstone Caverns";
  if (S.hand.includes(GC) && S.hand.length > 1) {
    const others = S.hand.filter(n => n !== GC);
    let picked = null;
    const list = cardList(others, (n, i, b) => { picked = n; [...list.children].forEach(x => x.classList.remove("sel")); b.classList.add("sel"); });
    pendingArt = GC;
    const v = await openSheet("On the draw? Start with Gemstone Caverns in play with a luck counter and exile a card from your hand.", list, [["Start with it", "go", "primary"], ["No, I'm on the play", null]]);
    if (v === "go" && picked) {
      S.hand.splice(S.hand.indexOf(GC), 1); S.hand.splice(S.hand.indexOf(picked), 1);
      S.ex.push({ n: picked }); S.bf.push({ uid: S.nextId++, name: GC, tapped: false, luck: true });
      S.turnLog.push({ t: 0, a: "Gemstone Caverns", luck: true, exiled: short(picked) });
    }
  }
  await leylineStart();
  S.phase = "play";
  startTurn();
  await miracleCheck();
  await sagaLore();
  saveGameMeta();
}
function startTurn(opponents) {
  S.turn++;
  S.storm = 0; S.landDrop = false; S.landsPlayed = 0; S.lifeAtTurn = S.life;
  S.turnStats = newTurnStats(S.turn);
  S.ashlingRes = 0;
  S.oppSim = opponents && simOpps ? simulateOpponents() : null;   // their turns happen before your untap step
  if (S.phased && S.phased.length) { S.bf.push(...S.phased); S.phased = []; }   // Talon Gates: phased-out creatures come back in the untap step
  const alarm = S.bf.some(q => ident(q) === INTRUDER && !q.frog);   // Intruder Alarm: creatures don't untap
  for (const p of S.bf) if (ident(p) !== "Mana Vault" && !(C[ident(p)] || {}).nountap && !(alarm && isCreatureP(p))) p.tapped = false;   // Mana Vault and Grim Monolith stay tapped unless you pay {4}
  const vaults = S.bf.filter(p => ident(p) === "Mana Vault" && p.tapped);
  if (vaults.length) { S.life -= vaults.length; log("Mana Vault", { life: -vaults.length, note: "tapped at draw step" }); }
  for (const p of S.bf) if (ident(p) === REMORA) S.stack.push(trig("remora", { src: p.uid }));   // cumulative upkeep
  const lands = S.bf.filter(q => (C[ident(q)] || {}).k === "land" || q.asLand).length;
  for (const p of S.bf) {
    if (p.frog) continue;
    if (ident(p) === "Dragonmaster Outcast" && lands >= 6) for (let i = 0, m = mult(p, false); i < m; i++) S.stack.push(trig("outcast", { src: p.uid }));
    if (p.echoDue) S.stack.push(trig("echo", { src: p.uid, name: ident(p) }));   // Mogg War Marshal
  }
  if (S.tTreasures) { S.treasures += S.tTreasures; S.tTreasures = 0; }   // tapped Treasures untap
  const due = (S.delayed || []).filter(d => d.turn <= S.turn);   // Mishra's and Urza's Bauble: a card at the next upkeep
  if (due.length) { S.delayed = S.delayed.filter(d => d.turn > S.turn); for (const d of due) draw(d.n, d.from); S.firstDraw = null; }
  draw(1, "draw step");
  render();
}
/* miracle: the first card drawn this turn may be cast for its miracle cost as it's revealed */
async function miracleCheck() {
  const f = S.firstDraw;
  if (!f || f.turn !== S.turn || f.asked) return;
  f.asked = true;
  const c = C[f.card] || {};
  if (!c.miracle || !S.hand.includes(f.card)) return;
  pendingArt = f.card;
  const v = await openSheet(`Miracle: ${short(f.card)} is the first card you drew this turn. Reveal it and cast it for {${c.miracle}}?`, null, [[`Cast it for {${c.miracle}}`, "go", "primary"], ["Keep it in hand", null]]);
  if (v === "go") await cast(f.card, "hand", { cost: c.miracle, alt: "miracle" });
}
/* precombat main phase: each Saga gets a lore counter, and the new chapter triggers */
async function sagaLore() {
  const items = [];
  for (const p of S.bf) {
    const c = C[ident(p)] || {};
    if (!c.saga || backUp(p) || mooned(p) || (p.lore || 0) >= c.saga) continue;
    p.lore = (p.lore || 0) + 1;
    items.push(trig("chapter", { src: p.uid, ch: p.lore, name: ident(p) }));
  }
  if (!items.length) return;
  const empty = !S.stack.length;
  await putTriggers(items, "lore counters");
  if (empty && items.length === 1 && !holdPriority) items[0].auto = true;
  await settle(); render();
}
function endTurn() {
  kodamaCleanup();
  casualCleanup();
  // end step: dashed creatures return, Breach is sacrificed, Twinflame / Molten / Kiki-Jiki tokens go away, red mana stays with Electro / Ashling
  for (const p of S.bf.filter(q => q.dash)) leaveBf(p, "hand", "dash");
  const breach = S.bf.filter(p => p.name === BREACH);
  if (breach.length) { S.bf = S.bf.filter(p => p.name !== BREACH); toGy(BREACH); }
  S.bf = S.bf.filter(p => !p.temp);
  const keepRed = onBf(ELECTRO) || onBf(ASHLING);
  S.pool = { ...emptyPool(), R: keepRed ? S.pool.R : 0 };
  if (S.inf) { S.inf = { T: S.inf.T, life: S.inf.life, R: keepRed && S.inf.R }; }   // mana empties, Treasures stay
  S.loop = null; S.ralPlus = null; S.combat = null; S.rpool = [];
  for (const p of S.bf) if (p.gogoTurn === S.turn) { delete p.copyOf; delete p.copyBack; delete p.gogoTurn; }   // Gogo is Gogo again
  for (const e of S.ex) if (e.play && e.until <= S.turn) e.play = false;
  log("end turn", { stats: { ...S.turnStats } });
  clearTimeout(turnSaveTimer);
  saveTurn(S.turn, S.turnLog, { ...S.turnStats });
  S.allTurns.push({ turn: S.turn, events: S.turnLog, stats: { ...S.turnStats } });
  S.turnLog = [];
}
/* cleanup step: discard down to the maximum hand size of seven */
const MAX_HAND = 7;
async function cleanupDiscard() {
  if (onBf("Thought Vessel") || noMaxHand()) return true;   // no maximum hand size
  const k = S.hand.length - MAX_HAND;
  if (k <= 0) return true;
  const idx = await multiPick(`End of turn: discard ${k} down to ${MAX_HAND} cards`, S.hand, k, [], true, null, "Discard them");
  if (!idx) { toast("The turn goes on. Pass again when you're ready to discard.", "warn"); return false; }
  const names = idx.map(i => S.hand[i]);
  for (const n of names) { S.hand.splice(S.hand.indexOf(n), 1); toGy(n); }
  log("cleanup discard", { cards: names.map(short), hand: S.hand.length });
  return true;
}
async function nextTurn() {
  if (S.oppTurn != null) return S.oppPlan && S.oppPlan.length ? oppCastNext() : endOppTurn();
  if (S.stack.length) { toast("Resolve or clear the stack before passing the turn.", "warn"); return; }
  if (S.loseAt === S.turn) {   // Final Fortune's delayed trigger at this turn's end step
    pendingArt = "Final Fortune";
    const v = await openSheet("Final Fortune: you lose the game at this turn's end step.", null, [["Lose the game", "lose", "primary"], ["Not yet", null]]);
    if (v === "lose") await endGame({ result: "loss", method: "Other", note: `Final Fortune's extra turn ended on turn ${S.turn}.` });
    return;
  }
  snapshotUndo();
  kodamaEndStep();   // Memory Jar's hands come back at the end step, before cleanup
  troiEndStep();     // Unstoppable Plan
  casualEndStep();   // Y'shtola, Bloodchief Ascension, the monarch
  if (!(await cleanupDiscard())) { dropSnapshot(); return; }   // closing the discard sheet keeps the turn going
  endTurn();
  const extra = (S.extra || []).shift();
  if (!extra && oppWindows() && aliveOpps().length) { S.oppQueue = aliveOpps(); beginOppTurn(); render(); saveLocal(); return; }   // act on each opponent's turn
  await passToYou(extra, false);
}
/* your turn begins: oppsDone when the opponents' turns were played one by one */
async function passToYou(extra, oppsDone) {
  if (!extra && !oppsDone) S.opp.forEach((o, i) => { if (o.lib > 0 && o.life > 0) { o.lib--; o.hand++; oppDrew2(i, 1, false); } });   // opponents only draw when they get a turn
  startTurn(!extra && !oppsDone);
  casualAfterSim(S.oppSim);
  await afterOpponents();
  await kodamaUpkeep();
  await troiUpkeep();
  await casualUpkeep();
  await miracleCheck();
  await sagaLore();
  if (extra) { log("extra turn", { from: extra.from }); if (extra.lose) S.loseAt = S.turn; toast(`Extra turn from ${extra.from}.${extra.lose ? " You lose at its end step." : ""}`, "warn"); render(); }
  saveGameMeta(); saveLocal();
}
function draw(n, why = "draw") {
  const got = [];
  for (let i = 0; i < n; i++) {
    if (!S.lib.length) { toast("Your library is empty. Drawing now would lose the game.", "bad"); break; }
    const c = S.lib.shift(); S.hand.push(c); got.push(c); S.turnStats.draws++;
    if (!S.firstDraw || S.firstDraw.turn !== S.turn) S.firstDraw = { turn: S.turn, card: c };
  }
  if (got.length) log(why, { cards: got.map(short) });
  if (got.length) for (const q of S.bf.filter(q => ident(q) === "Sheoldred, the Apocalypse" && !q.frog)) gainLife(2 * got.length, "Sheoldred");
  return got;
}

/* ------------------------------------------------------------------ casting */
const RAL = "Ral, Monsoon Mage // Ral, Leyline Prodigy";
/* ------------------------------------------------------------------ opponents' turns
   Passing the turn plays each opponent's turn at random: spells cast (creature or not), cards drawn
   on their turn and off it. Your cards that watch opponents trigger from that, and opponents pay the
   taxes now and then. The odds live in OPP_SIM. */
const OPP_SIM = {
  spells: [[0, 15], [1, 30], [2, 30], [3, 15], [4, 10]],   // spells an opponent casts on their turn
  noncreature: 0.75,     // chance a spell is noncreature
  cantrip: 0.35,         // chance a spell draws its caster a card
  offTurnDraw: 0.2,      // chance each other opponent draws a card during someone's turn
  landDrop: 0.75,        // chance an opponent with cards in hand plays a land
  maxHand: 7,            // they discard down to this at their end step
  pay: { "Rhystic Study": 0.3, "Mystic Remora": 0.05, "Esper Sentinel": 0.1, "Smothering Tithe": 0.25 },
};
let simOpps = true;
try { simOpps = localStorage.getItem("cge-sim-opps") !== "off"; } catch (e) { /* default on */ }
function rollFrom(table) { let r = rnd() * table.reduce((a, [, w]) => a + w, 0); for (const [k, w] of table) { if (r < w) return k; r -= w; } return table[0][0]; }
function simulateOpponents(only) {
  const has = n => S.bf.filter(p => ident(p) === n && !p.frog);
  const watch = ["Rhystic Study", REMORA, "Esper Sentinel", "Smothering Tithe", "Tataru Taru", "Gleaming Splendor", "The Queen of Dale", "The Cabbage Merchant", LOTHO];
  const out = { opps: [], got: {}, paid: {}, recruits: 0, watched: watch.some(n => has(n).length) };
  const gain = (src, what, n = 1) => { out.got[src] = out.got[src] || {}; out.got[src][what] = (out.got[src][what] || 0) + n; };
  const taxed = src => { if (rnd() < (OPP_SIM.pay[src] || 0)) { out.paid[src] = (out.paid[src] || 0) + 1; return false; } return true; };
  const alive = aliveOpps();
  for (const i of only || alive) {
    // their hand: a land drop, then spells while they have cards (cantrips refill it), then cleanup
    const o = S.opp[i], want = rollFrom(OPP_SIM.spells), spells = [];
    if (o.hand > 0 && rnd() < OPP_SIM.landDrop) o.hand--;
    let draws = 1;
    while (spells.length < want && o.hand > 0) {
      o.hand--; spells.push(rnd() < OPP_SIM.noncreature ? "noncreature" : "creature");
      if (rnd() < OPP_SIM.cantrip && o.lib > 0) { draws++; o.hand++; o.lib--; }
    }
    o.hand = Math.min(o.hand, OPP_SIM.maxHand);
    const offTurn = alive.filter(j => j !== i && rnd() < OPP_SIM.offTurnDraw);
    for (const j of offTurn) if (S.opp[j].lib > 0) { S.opp[j].lib--; S.opp[j].hand++; }
    out.opps.push({ i, spells, draws, offTurn });
    const nonc = spells.filter(k => k === "noncreature").length;
    for (const p of has("Rhystic Study")) spells.forEach(() => { if (taxed("Rhystic Study")) gain("Rhystic Study", "draw"); });
    for (const p of has(REMORA)) for (let k = 0; k < nonc; k++) if (taxed(REMORA)) gain(REMORA, "draw");
    if (nonc) {
      for (const p of has("Esper Sentinel")) if (taxed("Esper Sentinel")) gain("Esper Sentinel", "draw");
      for (const p of has("The Queen of Dale")) { gain("The Queen of Dale", "recruit"); out.recruits++; }
    }
    for (const p of has("The Cabbage Merchant")) if (nonc) gain("The Cabbage Merchant", "food", nonc);
    if (spells.length >= 2) for (const p of has(LOTHO)) { gain(LOTHO, "treasure"); gain(LOTHO, "life", -1); }
    for (const p of has("Smothering Tithe")) for (let k = 0; k < draws + offTurn.length; k++) if (taxed("Smothering Tithe")) gain("Smothering Tithe", "treasure");
    if (draws >= 2) for (const p of has("Gleaming Splendor")) gain("Gleaming Splendor", "treasure");
    if (offTurn.length && has("Tataru Taru").length) gain("Tataru Taru", "tapped treasure");   // once each turn
  }
  // apply it: draws, Treasures (Tataru's come in tapped and untap in your untap step), Foods, life
  for (const [src, g] of Object.entries(out.got)) {
    if (g.draw) draw(g.draw, short(src));
    if (g.recruit) draw(g.recruit, short(src));   // the discards are asked for once your turn starts
    if (g.treasure) addTreasure(g.treasure);
    if (g["tapped treasure"]) S.tTreasures = (S.tTreasures || 0) + g["tapped treasure"];
    if (g.food) for (let k = 0; k < g.food; k++) S.bf.push({ uid: S.nextId++, name: FOOD, token: true, tapped: false, etbTurn: S.turn });
    if (g.life) S.life += g.life;
  }
  log("opponents' turns", { opponents: out.opps.map(o => `${o.i + 1}: ${o.spells.length} spells (${o.spells.filter(k => k === "noncreature").length} noncreature), drew ${o.draws}, ${S.opp[o.i].hand} in hand${o.offTurn.length ? ", off-turn draws by " + o.offTurn.map(j => j + 1).join(" and ") : ""}`), you: Object.entries(out.got).map(([src, g]) => `${short(src)}: ${Object.entries(g).map(([w, n]) => `${w} ${n}`).join(", ")}`), paid: Object.keys(out.paid).length ? out.paid : undefined });
  return out;
}
function oppSimLines(sim) {
  const word = { draw: n => `you drew ${n}`, recruit: n => `${n} recruit${n === 1 ? "" : "s"}`, treasure: n => `${n} Treasure${n === 1 ? "" : "s"}`, "tapped treasure": n => `${n} tapped Treasure${n === 1 ? "" : "s"}`, food: n => `${n} Food`, life: n => `${n} life` };
  return [...new Set([...Object.keys(sim.got), ...Object.keys(sim.paid)])].map(src => {
    const g = sim.got[src] || {}, paid = sim.paid[src];
    return `${short(src)}: ${Object.entries(g).map(([w, n]) => word[w](n)).join(", ") || "nothing"}${paid ? ` (they paid ${paid} time${paid === 1 ? "" : "s"})` : ""}`;
  });
}
/* after the opponents' turns: recruit discards, then a summary when your cards cared */
async function afterOpponents() {
  const sim = S.oppSim; if (!sim) return;
  for (let k = 0; k < sim.recruits; k++) {
    if (!S.hand.length) break;
    const n = await pickName("The Queen of Dale: recruit. Discard a card", S.hand, S.hand[S.hand.length - 1], "Discard it", "The Queen of Dale") || S.hand[S.hand.length - 1];
    S.hand.splice(S.hand.indexOf(n), 1); toGy(n);
    const land = (C[n] || {}).k === "land";
    if (!land) S.bf.push({ uid: S.nextId++, name: SOLDIER, token: true, tapped: false, etbTurn: S.turn });
    log("recruit", { c: "The Queen of Dale", discarded: short(n), soldier: !land || undefined });
  }
  if (!sim.watched) return;
  const box = document.createElement("div"); box.className = "form";
  const opps = sim.opps.map(o => `Opponent ${o.i + 1}: ${o.spells.length} spell${o.spells.length === 1 ? "" : "s"} (${o.spells.filter(k => k === "noncreature").length} noncreature), drew ${o.draws}, ${S.opp[o.i].hand} in hand now`);
  const mine = oppSimLines(sim);
  box.innerHTML = `<p class="info" style="margin:0">${opps.map(esc).join("<br>")}</p><p style="margin:8px 0 0"><b>${mine.length ? mine.map(esc).join("<br>") : "Nothing for you this time."}</b></p>`;
  render();
  await openSheet("While your opponents played", box, [["OK", null, "primary"]]);
  render(); saveLocal();
}

/* ------------------------------------------------------------------ the stack
   S.stack holds spells, copies and triggered abilities; the last item is the top and resolves first.
   Triggers that trigger at the same time are ordered by the player before they go on the stack. */
const MONK = "Pinnacle Monk // Mystic Peak", DUAL = "Dualcaster Mage", RECRUITER = "Imperial Recruiter";
const TRIG = {
  birgi:      { nm: "Birgi", src: BIRGI, rank: 0, label: () => "Birgi: add R" },
  electro:    { nm: "Electro", src: ELECTRO, rank: 0, label: () => "Electro: add R" },
  scoundrel:  { nm: "Scoundrel", src: SCOUNDREL, rank: 1, label: () => "Tavern Scoundrel: 2 Treasures" },
  kiln:       { nm: "Kiln", src: KILN, rank: 1, label: () => "Storm-Kiln Artist: Treasure" },
  archmage:   { nm: "Archmage", src: ARCHMAGE, rank: 2, label: () => "Archmage Emeritus: draw a card" },
  vivi:       { nm: "Vivi", src: VIVI, rank: 3, label: () => "Vivi: +1 counter, 1 damage to each opponent" },
  ral:        { nm: "Ral", src: RAL, rank: 4, label: () => "Ral: flip a coin" },
  ralp1:      { nm: "Ral +1", src: RAL, rank: 6, label: () => "Ral +1: instants and sorceries cost {1} less until your next turn" },
  ralm2:      { nm: "Ral −2", src: RAL, rank: 6, label: () => "Ral −2: 2 damage, draw if you control another blue permanent" },
  electroX:   { nm: "Electro", src: ELECTRO, rank: 5, label: () => "Electro left: pay X, X damage to target player" },
  ralm8:      { nm: "Ral −8", src: RAL, rank: 6, label: () => "Ral −8: exile the top eight, cast instants and sorceries free" },
  ashling:    { nm: "Ashling", src: ASHLING, rank: 5, label: () => "Ashling: discard, then draw" },
  monk:       { nm: "Monk", src: MONK, rank: 6, label: () => "Pinnacle Monk: return an instant or sorcery" },
  dualcaster: { nm: "Dualcaster", src: DUAL, rank: 6, label: () => "Dualcaster Mage: copy a spell" },
  recruiter:  { nm: "Recruiter", src: RECRUITER, rank: 6, label: () => "Imperial Recruiter: find a creature" },
  kitten:     { nm: "Kitten", src: "Displacer Kitten", rank: 3, label: () => "Displacer Kitten: flicker a nonland permanent" },
  ruler:      { nm: "Ruler", src: "Kefka, Court Mage // Kefka, Ruler of Ruin", rank: 2, label: it => `Kefka, Ruler of Ruin: draw ${it.n}` },
  kefka:      { nm: "Kefka", src: "Kefka, Court Mage // Kefka, Ruler of Ruin", rank: 6, label: it => `Kefka ${it.attack ? "attacks" : "enters"}: each player discards, you draw` },
  oracle:     { nm: "Oracle", src: "Thassa's Oracle", rank: 6, wait: true, label: () => "Thassa's Oracle: look at the top X, win if X ≥ library" },   // wait: never resolves by itself, you respond to it
  snap:       { nm: "Snapcaster", src: "Snapcaster Mage", rank: 6, label: () => "Snapcaster Mage: give an instant or sorcery flashback" },
  drake:      { nm: "Drake", src: "Gilded Drake", rank: 6, label: () => "Gilded Drake: exchange control, or sacrifice it" },
  subtlety:   { nm: "Subtlety", src: "Subtlety", rank: 6, label: () => "Subtlety: put a creature or planeswalker spell on top or bottom" },
  evoke:      { nm: "Evoke", rank: 7, label: it => `Evoke: sacrifice ${short(it.name || "Subtlety")}` },
  remora:     { nm: "Remora", src: "Mystic Remora", rank: 1, label: () => "Mystic Remora: cumulative upkeep {1}" },
  gogo:       { nm: "Gogo", src: "Gogo, Mysterious Mime", rank: 5, label: () => "Gogo: become a copy of another creature" },
  irma:       { nm: "Irma", src: "Irma, Part-Time Mutant", rank: 5, label: () => "Irma: become a copy of another creature, +1/+1 counter" },
  // activated abilities: the cost is paid on activation, the effect waits on the stack
  abWish:     { nm: "Wishclaw", src: "Wishclaw Talisman", rank: 6, label: () => "Wishclaw Talisman: search for a card, then an opponent gains control of it" },
  abKinnan:   { nm: "Kinnan", src: "Kinnan, Bonder Prodigy", rank: 6, label: () => "Kinnan: look at the top five, put a non-Human creature onto the battlefield" },
  abDrsB:     { nm: "Deathrite", src: "Deathrite Shaman", rank: 6, label: it => `Deathrite Shaman: exile ${it.card ? short(it.card) : "an opponent's card"}, each opponent loses 2` },
  abDrsG:     { nm: "Deathrite", src: "Deathrite Shaman", rank: 6, label: it => `Deathrite Shaman: exile ${it.card ? short(it.card) : "an opponent's card"}, you gain 2` },
  abKefka8:   { nm: "Kefka {8}", src: "Kefka, Court Mage // Kefka, Ruler of Ruin", rank: 6, label: () => "Kefka {8}: each opponent sacrifices a permanent, transform Kefka" },
  abIslet:    { nm: "Islet", src: "Fiery Islet", rank: 6, label: () => "Fiery Islet: draw a card" },
  abZone:     { nm: "Emergence Zone", src: "Emergence Zone", rank: 6, label: () => "Emergence Zone: cast spells as though they had flash this turn" },
  abMinamo:   { nm: "Minamo", src: "Minamo, School at Water's Edge", rank: 6, label: it => `Minamo: untap ${it.label || "a legendary permanent"}` },
  abFlip:     { nm: "Scoundrel", src: "Tavern Scoundrel", rank: 6, label: () => "Tavern Scoundrel: flip a coin" },
  abUntap:    { nm: "Untap", rank: 6, label: it => `Untap ${short(it.name)}` },
  abFood:     { nm: "Food", rank: 6, label: () => "Food: you gain 3 life" },
  abGleam:    { nm: "Gleaming", src: "Gleaming Splendor", rank: 6, label: it => `Gleaming Splendor: ${it.targets.map(t => t === "me" ? "you" : `opponent ${t + 1}`).join(" and ")} draw` },
  abOtawara:  { nm: "Otawara", src: "Otawara, Soaring City", rank: 6, label: () => "Otawara channel: return a permanent to its owner's hand" },
  abBoseiju:  { nm: "Boseiju", src: "Boseiju, Who Endures", rank: 6, label: () => "Boseiju channel: destroy an opponent's artifact, enchantment or nonbasic land" },
  abCycle:    { nm: "Wizardcycling", src: "Step Through", rank: 6, label: () => "Wizardcycling: search for a Wizard" },
  abHarnfel:  { nm: "Harnfel", src: "Birgi, God of Storytelling // Harnfel, Horn of Bounty", rank: 6, label: () => "Harnfel: exile the top two, play them this turn" },
  lotho:      { nm: "Lotho", src: "Lotho, Corrupt Shirriff", rank: 1, label: () => "Lotho: you lose 1 life and create a Treasure" },
  ink:        { nm: "Ink-Treader", src: "Ink-Treader Nephilim", rank: 7, label: it => `Ink-Treader Nephilim: copy ${short(it.name)} for each other creature` },
  seeker:     { nm: "Spellseeker", src: "Spellseeker", rank: 6, label: () => "Spellseeker: find an instant or sorcery (MV 2 or less)" },
  epochal:    { nm: "Epochal", src: "Nephilim Epochal", rank: 6, label: () => "Nephilim Epochal: find a Nephilim card" },
  tataru:     { nm: "Tataru", src: "Tataru Taru", rank: 6, label: () => "Tataru Taru: you draw, an opponent may draw" },
  q:          { nm: "Q", src: QSTACK, rank: 6, label: () => "Q: shuffle, exile until a nonland card, which you can copy" },
  aether:     { nm: "Aetherflux", src: AETHER, rank: 1, label: () => "Aetherflux Reservoir: gain 1 life for each spell cast this turn" },
  steamkin:   { nm: "Steam-Kin", src: STEAMKIN, rank: 1, label: () => "Runaway Steam-Kin: a +1/+1 counter (up to three)" },
  star:       { nm: "Chromatic Star", src: STAR, rank: 2, label: () => "Chromatic Star: draw a card" },
  chapter:    { nm: "Chapter", rank: 6, label: it => `${short(it.name)} chapter ${"I".repeat(Math.min(it.ch, 3))}: ${(CHAPTERS[it.name] || [])[it.ch - 1] || "no chapter"}` },
  fury:       { nm: "Fury", src: "Fury", rank: 6, label: () => "Fury: 4 damage divided among creatures and planeswalkers" },
  conscripts: { nm: "Conscripts", src: CONSCRIPTS, rank: 6, label: () => "Zealous Conscripts: gain control of a permanent, untap it, it gains haste" },
  shamanAtk:  { nm: "Goblin Shaman", rank: 1, label: () => "Goblin Shaman attacks: create a Treasure" },
  ragavan:    { nm: "Ragavan", src: RAGAVAN, rank: 2, label: it => `Ragavan: Treasure, exile the top card of opponent ${it.opp + 1}'s library` },
  abQ:        { nm: "Q", rank: 6, label: it => `Q: create a copy of ${short(it.name)}, you may cast it` },
  abFlux:     { nm: "Aetherflux", src: AETHER, rank: 6, label: it => `Aetherflux Reservoir: 50 damage to ${targetLabel(it.target)}` },
  abKiki:     { nm: "Kiki-Jiki", rank: 6, label: it => `${short(it.name)}: a hasty token copy of ${it.label}` },
  abWheel:    { nm: "Magus", src: "Magus of the Wheel", rank: 6, label: () => "Magus of the Wheel: each player discards their hand, then draws seven" },
  abTop3:     { nm: "Top", src: TOP, rank: 6, label: () => "Sensei's Divining Top: look at the top three, put them back in any order" },
  abTopDraw:  { nm: "Top", src: TOP, rank: 6, label: () => "Sensei's Divining Top: draw a card, then put Top on top of your library" },
  abBauble:   { nm: "Bauble", src: "Mishra's Bauble", rank: 6, label: it => `Mishra's Bauble: look at the top card of ${playerWord(it.who)} library` },
  abUBauble:  { nm: "Bauble", src: "Urza's Bauble", rank: 6, label: it => `Urza's Bauble: look at a random card in ${playerWord(it.who)} hand` },
  abCrypt:    { nm: "Crypt", src: "Tormod's Crypt", rank: 6, label: it => `Tormod's Crypt: exile ${playerWord(it.who)} graveyard` },
  abConstruct:{ nm: "Urza's Saga", src: URZA_SAGA, rank: 6, label: () => "Urza's Saga: create a Construct" },
  abPing:     { nm: "Ballista", src: BALLISTA, rank: 6, label: it => `Walking Ballista: 1 damage to ${targetLabel(it.target)}` },
  abBallista: { nm: "Ballista", src: BALLISTA, rank: 6, label: () => "Walking Ballista: put a +1/+1 counter on it" },
  abDraw:     { nm: "Draw", rank: 6, label: it => `${short(it.name)}: draw a card` },
  zada:       { nm: "Zada", src: ZADA, rank: 7, label: it => `Zada: copy ${short(it.name)} for each other creature you control` },
  pyro:       { nm: "Pyromancer", src: PYRO, rank: 1, label: () => "Young Pyromancer: create a 1/1 Elemental" },
  etbtok:     { nm: "Tokens", rank: 2, label: it => `${short(it.name)}: create ${tokenWords((C[it.name] || {}).etbTokens || [])}` },
  tokens:     { nm: "Tokens", rank: 2, label: it => `${short(it.name)}: create ${tokenWords(it.tokens)}` },
  clamp:      { nm: "Skullclamp", src: "Skullclamp", rank: 2, label: () => "Skullclamp: draw two cards" },
  outcast:    { nm: "Outcast", src: "Dragonmaster Outcast", rank: 2, label: () => "Dragonmaster Outcast: create a 5/5 flying Dragon (six or more lands)" },
  echo:       { nm: "Echo", rank: 3, label: it => `${short(it.name)}: pay its echo {${(C[it.name] || {}).echo}} or sacrifice it` },
  lieutenant: { nm: "Lieutenant", rank: 2, label: it => it.name === "Loyal Apprentice" ? "Loyal Apprentice: a 1/1 flying Thopter with haste" : "Siege-Gang Lieutenant: two 1/1 Goblins with haste" },
  kingpin:    { nm: "Kingpin", src: KINGPIN, rank: 2, label: () => "Krenko, Tin Street Kingpin attacks: a +1/+1 counter, then a Goblin for each point of its power" },
  abKrenko:   { nm: "Krenko", src: KRENKO, rank: 6, label: () => "Krenko, Mob Boss: a Goblin for each Goblin you control" },
  abSiege:    { nm: "Siege-Gang", src: "Siege-Gang Lieutenant", rank: 6, label: it => `Siege-Gang Lieutenant: 1 damage to ${targetLabel(it.target)}` },
  abEquip:    { nm: "Equip", rank: 6, label: it => `${short(it.name)}: attach to ${it.label}` },
  storm:      { nm: "Storm", rank: 8, label: it => `Storm: ${it.count} cop${it.count === 1 ? "y" : "ies"} of ${short(it.name)}` },
  krark:      { nm: "Krark", src: KRARK, rank: 9, label: it => `Krark: flip for ${short(it.name)}` },
};
const ETB_TRIG = { [MONK]: "monk", [DUAL]: "dualcaster", [RECRUITER]: "recruiter", [KEFKA]: "kefka", [ORACLE]: "oracle", [SNAPCASTER]: "snap", [DRAKE]: "drake", [SUBTLETY]: "subtlety",
  "Spellseeker": "seeker", "Nephilim Epochal": "epochal", "Tataru Taru": "tataru", [QSTACK]: "q", "Fury": "fury", [CONSCRIPTS]: "conscripts",
  "Beetleback Chief": "etbtok", "Goblin Instigator": "etbtok", "Mogg War Marshal": "etbtok" };
/* the ETB trigger a permanent has: Kefka's back face has none, and a Frog from Amphibian Downpour has no abilities */
function etbEff(p) { if (p.frog || (ident(p) === KEFKA && backUp(p))) return null; return ETB_TRIG[ident(p)] || null; }
let holdPriority = true, askOrder = true, quiet = false, autoOne = true;   // hold priority: nothing resolves until you say so
try { holdPriority = localStorage.getItem("krark-playtest-hold") !== "off"; askOrder = localStorage.getItem("krark-playtest-ask-order") !== "off"; autoOne = localStorage.getItem("cge-auto-one") !== "off"; } catch (e) { /* defaults */ }
/* a choice with only one legal answer makes itself (the log still records what happened); the log drawer turns this off */
function onlyChoice(list, title, label) {
  if (!autoOne || list.length !== 1) return false;
  if (!quiet) toast(`${title.split(/[:?]/)[0]}: ${label} was the only choice.`);
  return true;
}
async function chooseColor(title, cols, art) {
  if (onlyChoice([...cols], title, COLOR_NAME[cols[0]])) return cols[0];
  pendingArt = art;
  return openSheet(title, null, [...cols].map((x, i) => [COLOR_NAME[x], x, i === 0 ? "primary" : ""]));
}
function setPref(key, val) { try { localStorage.setItem(key, val); } catch (e) { /* per-browser only */ } }
function orderPref() { try { return JSON.parse(localStorage.getItem("krark-playtest-order") || "[]"); } catch (e) { return []; } }

function trig(eff, extra = {}) { return { id: S.nextId++, kind: "trigger", eff, ...extra }; }
function stackLabel(it) {
  if (it.oppCast) return `Opponent ${it.owner + 1}: ${short(it.name)}`;
  if (it.kind === "trigger") return TRIG[it.eff].label(it) + (it.copied ? " (copy)" : "");
  const tg = it.target ? " → " + targetLabel(it.target) : "";
  if (it.kind === "copy") return `Copy of ${short(it.name)}${tg}`;
  return short(it.name) + tg;
}
function stackArt(it) { return it.kind === "trigger" ? (TRIG[it.eff].src || it.name) : it.name; }
function summarize(items) {
  const out = [];
  for (const t of items) { const nm = t.kind === "trigger" ? TRIG[t.eff].nm : stackLabel(t); const last = out[out.length - 1]; if (last && last[0] === nm) last[1]++; else out.push([nm, 1]); }
  return out.map(([n, k]) => k > 1 ? `${n} ×${k}` : n).join(", ");
}

function castTriggerItems(name, item) {
  const c = C[name], isIS = isSpell(name), out = [], noncreature = c.k !== "creature" || item.back;
  for (const p of S.bf) {
    if (p.frog) continue;
    const id = ident(p), m = mult(p, isIS);
    const add = (eff, extra) => { for (let i = 0; i < m; i++) out.push(trig(eff, { src: p.uid, ...extra })); };
    if (id === KITTEN && noncreature) add("kitten");
    if (id === "Lotho, Corrupt Shirriff" && S.turnStats.casts === 2) add("lotho");   // your second spell this turn
    if (id === AETHER) add("aether");
    if (id === STEAMKIN && cardColors(name).includes("R") && (p.counters || 0) < 3) add("steamkin");
    if ((id === INK || id === ZADA) && isIS && !c.multi && item.target && item.target.kind === "perm" && item.target.uid === p.uid) add(id === ZADA ? "zada" : "ink", { name, spellId: item.id });   // a spell that targets only it
    if (id === PYRO && isIS) add("pyro");
    if (id === GWENNA && !noncreature && !item.morph && printedPower(name) >= 5) add("gwenna");
    if (id === YSHTOLA && noncreature && (c.mv || 0) >= 3) add("yshtola");
    if (id === "Papalymo Totolymo" && noncreature) add("papalymo");
    if (id === BIRGI && !p.flipped) add("birgi");
    else if (id === ELECTRO && isIS) add("electro");
    else if (id === VIVI && noncreature) add("vivi");
    else if (id === RAL && isIS && !p.flipped) add("ral");
    if (noncreature && isCreatureP(p)) { const pw = ((C[id] || {}).prowess ? 1 : 0) + (p.staff ? 1 : 0); if (pw) pump(p, pw * m); }
  }
  if (isIS) {
    const k = krarkTriggers();
    if (krarkRaw() >= KRARK_CAP && !S.unfailable) { S.unfailable = true; log("Krark cap", { triggers: krarkRaw(), note: "100+ Krark triggers: unfailable" }); }
    for (let i = 0; i < k; i++) out.push(trig("krark", { name, spellId: item.id, mode: item.mode, target: item.target }));
    S.turnStats.krarkTriggers += k;
    out.push(...magecraftItems());
    if (c.storm && S.storm > 1) out.push(trig("storm", { name, count: S.storm - 1, mode: item.mode }));
  } else if (c.storm && S.storm > 1) out.push(trig("storm", { name, count: S.storm - 1 }));   // Amphibian Downpour: copies become tokens
  return out;
}
/* Magecraft: whenever you cast or copy an instant or sorcery */
function magecraftItems() {
  const out = [];
  for (const p of S.bf) {
    if (p.frog) continue;
    const id = ident(p), eff = id === KILN ? "kiln" : id === ARCHMAGE ? "archmage" : id === ASHLING ? "ashling" : null;
    if (id === VEYRAN && isCreatureP(p)) pump(p, mult(p, true));
    if (eff) for (let i = 0, m = mult(p, true); i < m; i++) out.push(trig(eff, { src: p.uid }));
  }
  return out;
}
function flipWonItems() { const out = []; for (const p of S.bf) if (ident(p) === SCOUNDREL) for (let i = 0, m = mult(p, false); i < m; i++) out.push(trig("scoundrel", { src: p.uid })); return out; }

function rankOf(eff, pref) { const i = pref.indexOf(eff); return i >= 0 ? i : 100 + TRIG[eff].rank; }
async function putTriggers(items, why) {
  if (!items.length) return;
  const pref = orderPref();
  let order = [...items].sort((a, b) => rankOf(a.eff, pref) - rankOf(b.eff, pref));   // first in the list resolves first
  const asked = askOrder && !quiet && new Set(order.map(t => t.eff)).size > 1;
  if (asked) order = await orderSheet(order, why);
  for (let i = order.length - 1; i >= 0; i--) S.stack.push(order[i]);
  if (order.length > 1) log("triggers", { why, order: summarize(order), chosen: asked || undefined });
}
async function orderSheet(order, why) {
  const list = [];   // groups of the same kind of trigger, moved as blocks
  for (const t of order) { const g = list.find(x => x.eff === t.eff); if (g) g.items.push(t); else list.push({ eff: t.eff, items: [t] }); }
  const wrap = document.createElement("div"); wrap.className = "orderlist";
  const mk = (label, disabled, fn, aria) => { const b = document.createElement("button"); b.className = "mini"; b.textContent = label; b.disabled = disabled; b.setAttribute("aria-label", aria); b.onclick = fn; return b; };
  const paint = () => {
    wrap.innerHTML = `<p class="info">The top row resolves first. Triggers of the same kind stay together.</p>`;
    list.forEach((g, i) => {
      const t = g.items[0], row = document.createElement("div"); row.className = "orow";
      const art = stackArt(t);
      row.innerHTML = `<span class="onum">${i + 1}</span>${hasArt(art) ? `<img class="othumb" src="${IMG[art].f}" alt="">` : ""}<span class="olab">${esc(stackLabel(t))}${g.items.length > 1 ? ` <b>×${g.items.length}</b>` : ""}</span>`;
      row.append(
        mk("↑", i === 0, () => { [list[i - 1], list[i]] = [list[i], list[i - 1]]; paint(); }, "Move up"),
        mk("↓", i === list.length - 1, () => { [list[i + 1], list[i]] = [list[i], list[i + 1]]; paint(); }, "Move down"),
        mk("First", i === 0, () => { list.unshift(list.splice(i, 1)[0]); paint(); }, "Resolve first"));
      wrap.append(row);
    });
  };
  paint();
  const v = await openSheet(`Order triggers${why ? ": " + why : ""}`, wrap, [["Put them on the stack", "go", "primary"], ["Always use this order", "always"]]);
  const seen = list.map(g => g.eff);
  setPref("krark-playtest-order", JSON.stringify([...seen, ...orderPref().filter(e => !seen.includes(e))]));
  if (v === "always") { askOrder = false; setPref("krark-playtest-ask-order", "off"); toast("Triggers now go on in this order without asking. Turn asking back on under the turn buttons.", "win"); }
  return list.flatMap(g => g.items);
}

/* ------------------------------------------------------------------ loops and repeated casts */
const METRIC_NAMES = { W: "W", U: "U", B: "B", R: "R", G: "G", C: "C", A: "any", treasures: "Treasures", storm: "storm", life: "life", hand: "hand", lib: "library", gy: "graveyard", draws: "draws", copies: "copies", flipsWon: "flips won", krarkTriggers: "Krark triggers", casts: "casts", damage: "damage dealt" };
function metrics() {
  const m = { ...S.pool, treasures: S.treasures, storm: S.storm, life: S.life, hand: S.hand.length, lib: S.lib.length, gy: S.gy.length };
  for (const k of ["draws", "copies", "flipsWon", "krarkTriggers", "casts", "damage"]) m[k] = S.turnStats[k] || 0;
  S.opp.forEach((o, i) => { m["o" + i + "life"] = o.life; m["o" + i + "lib"] = o.lib; });
  return m;
}
function deltaOf(a, b) { const d = {}; for (const k in b) if (b[k] !== a[k]) d[k] = b[k] - a[k]; return d; }
function fmtDelta(d) {
  return Object.entries(d).map(([k, v]) => {
    const o = k.match(/^o(\d)(life|lib)$/);
    const nm = o ? `opponent ${+o[1] + 1} ${o[2] === "life" ? "life" : "library"}` : METRIC_NAMES[k] || k;
    return `${nm} ${v > 0 ? "+" : ""}${v}`;
  }).join(", ") || "no change";
}
function boardSig() { return S.bf.map(p => `${short(ident(p))}${p.token ? " token" : ""}${p.tapped ? " (tapped)" : ""}`).sort(); }
function sigDiff(a, b) {
  const rest = [...b], gone = [];
  for (const x of a) { const i = rest.indexOf(x); if (i >= 0) rest.splice(i, 1); else gone.push(x); }
  return { gone, added: rest };
}
function loopToggle() {
  if (!S.loop) {
    snapshotUndo();
    S.loop = { m: metrics(), sig: boardSig(), stack: S.stack.length, logLen: S.turnLog.length, turn: S.turn };
    log("loop start", {});
    toast("Recording a loop. Play one full iteration, then press End loop.", "win");
    render(); saveLocal(); return;
  }
  endLoop();
}
async function endLoop() {
  const L = S.loop;
  if (L.turn !== S.turn) { S.loop = null; toast("The loop started on another turn, so it was dropped.", "warn"); render(); return; }
  const d = deltaOf(L.m, metrics()), diff = sigDiff(L.sig, boardSig());
  const steps = S.turnLog.slice(L.logLen + 1).filter(e => ["cast", "Krark flip", "resolve", "tap", "copy", "equip Staff", "triggers"].includes(e.a) || e.a.startsWith("Ral")).map(e => e.a + (e.c ? " " + e.c : "") + (e.flip ? " " + e.flip : ""));
  const same = !diff.gone.length && !diff.added.length && S.stack.length === L.stack;
  const box = document.createElement("div"); box.className = "form";
  box.innerHTML = `<p class="info" style="margin:0">Net change per iteration: <b>${esc(fmtDelta(d))}</b></p>
    <p class="info" style="margin:0">${same ? "The board is back where it started, so this repeats." : esc(`Board changed: ${diff.gone.length ? "gone " + diff.gone.join(", ") : ""}${diff.gone.length && diff.added.length ? "; " : ""}${diff.added.length ? "new " + diff.added.join(", ") : ""}${S.stack.length !== L.stack ? "; stack size differs" : ""}. Check that it really repeats.`)}</p>
    <label for="loopName">Name (optional)</label><input id="loopName" placeholder="e.g. Twinflame + Relic Krark army">
    <label for="loopN">Repeat how many more times?</label><input id="loopN" type="number" min="1" value="10" inputmode="numeric">`;
  const v = await openSheet("End loop", box, [["Mark as infinite", "inf", "primary"], ["Repeat the number above", "rep"], ["Just mark it", "mark"], ["Keep recording", "keep"], ["Drop the loop", "drop"]]);
  if (!v || v === "keep") return;
  const name = ($("loopName") && $("loopName").value.trim()) || undefined;
  const n = Math.max(1, Math.floor(+($("loopN") && $("loopN").value) || 1));
  snapshotUndo();
  S.loop = null;
  if (v === "drop") { log("loop dropped", {}); render(); saveLocal(); return; }
  const entry = { name, perIteration: fmtDelta(d), board: same ? "repeats" : "changed", steps: steps.slice(0, 60) };
  if (v === "rep") entry.iterations = 1 + applyRepeats(d, n);
  else if (v === "inf") { entry.iterations = "∞"; entry.infinite = applyInfinite(d); }
  else entry.iterations = 1;
  log("loop", entry);
  toast(v === "inf" ? `Loop marked infinite: ${entry.infinite.join(", ") || "nothing grows, so nothing changed"}.` : v === "rep" ? `Loop ran ${entry.iterations} times in total.` : "Loop marked in the log.", "win");
  render(); saveLocal();
}
/* apply the per-iteration change n more times, stopping early when a resource would run out */
function applyRepeats(d, n) {
  const cur = metrics(); let times = n;
  for (const k of [...POOL_KEYS, "treasures", "life", "lib"]) if ((d[k] || 0) < 0 && !(S.inf && S.inf[k === "treasures" ? "T" : k])) times = Math.min(times, Math.floor((cur[k] - (k === "life" ? 1 : 0)) / -d[k]));
  times = Math.max(0, times);
  for (const k of POOL_KEYS) if (d[k]) S.pool[k] = Math.max(0, S.pool[k] + d[k] * times);
  if (d.treasures) { if (d.treasures > 0) addTreasure(d.treasures * times); else S.treasures += d.treasures * times; }
  if (d.storm) S.storm += d.storm * times;
  if (d.life) S.life += d.life * times;
  for (const k of ["copies", "flipsWon", "krarkTriggers", "casts", "damage"]) if (d[k]) S.turnStats[k] += d[k] * times;
  S.opp.forEach((o, i) => { if (d["o" + i + "life"]) o.life += d["o" + i + "life"] * times; if (d["o" + i + "lib"]) o.lib = Math.max(0, o.lib + d["o" + i + "lib"] * times); });
  if (d.draws > 0) draw(d.draws * times, "loop draws");
  if (times < n) toast(`Only ${times} more iterations fit before something ran out.`, "warn");
  return times;
}
/* everything that grows each iteration becomes unbounded */
function applyInfinite(d) {
  S.inf = S.inf || {};
  const out = [];
  for (const k of POOL_KEYS) if (d[k] > 0) { S.inf[k] = true; out.push(k + " mana"); }
  if (d.treasures > 0) { S.inf.T = true; out.push("Treasures"); }
  if (d.storm > 0) {
    S.inf.storm = true; out.push("storm");
    const bf = S.hand.includes("Brain Freeze") || (onBf(BREACH) && S.gy.includes("Brain Freeze"));
    if (bf) { S.opp.forEach(o => { o.lib = 0; }); out.push("Brain Freeze with infinite storm mills every opponent"); }
  }
  if (d.life > 0) { S.inf.life = true; out.push("life"); }
  if (d.draws > 0) { S.inf.draw = true; out.push("draws (take what you need with Search library)"); }
  if (d.copies > 0 || d.flipsWon > 0) { S.inf.copies = true; out.push("copies"); }
  S.opp.forEach((o, i) => {
    if (d["o" + i + "life"] < 0 && o.life > 0) { o.life = 0; out.push(`opponent ${i + 1} dies to damage`); }
    if (d["o" + i + "lib"] < 0 && o.lib > 0) { o.lib = 0; out.push(`opponent ${i + 1} milled out`); }
  });
  return out;
}
/* every way a card can be paid for, for the repeat menu */
function payModes(name) {
  const c = C[name], ph = parseCost(c.c).phy, rest = (c.c || "").replace(/\{[RU]\/P\}/, "");
  const modes = [["mana", `Mana cost (${ph ? rest + ph : c.c || "0"})`]];
  if (ph) modes.unshift(["life", `${rest ? rest + " + " : ""}2 life for {${ph}/P}`]);
  if (c.free_if || (c.free_cmdr && commanderOut())) modes.unshift(["free", c.free_cmdr ? "Free (you control a commander)" :
    c.free_if === "island" ? "Free (an opponent controls an Island, you control a Mountain)" : c.free_if === "forest" ? "Free (an opponent controls a Forest, you control an Island)" : "Free (trap condition met)"]);
  if (name === "Light Up the Stage") modes.push(["spectacle", "Spectacle {R} (an opponent lost life this turn)"]);
  if (name === "Force of Will") modes.push(["pitch", "Exile a blue card and pay 1 life each time"]);
  return modes;
}
async function castRepeatMenu(name) {
  const box = document.createElement("div"); box.className = "form";
  const modes = payModes(name);
  box.innerHTML = `<p class="info" style="margin:0">Casts ${esc(short(name))} again every time Krark returns it, resolving each stack in your saved trigger order. Stops when it stays in the graveyard or you can't pay.</p>
    <label for="repN">At most how many casts?</label><input id="repN" type="number" min="1" value="10" inputmode="numeric">
    ${modes.length > 1 ? `<label for="repPay">How to pay each time</label><select id="repPay">${modes.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join("")}</select>` : ""}`;
  pendingArt = name;
  const v = await openSheet(`Cast ${short(name)} repeatedly`, box, [["Go", "go", "primary"], ["Cancel", null]]);
  if (v !== "go") return;
  await castRepeat(name, Math.max(1, Math.floor(+$("repN").value || 1)), ($("repPay") && $("repPay").value) || "mana");
}
async function castRepeat(name, n, mode = "mana") {
  if (mode === true) mode = "life";   // older callers passed "pay life" as a flag
  snapshotUndo();
  const before = metrics(), base = S.stack.length;
  let casts = 0, stop = `reached ${n} casts`;
  quiet = true;
  try {
    for (let i = 0; i < n; i++) {
      if (!S.hand.includes(name)) { stop = "it stayed in the graveyard"; break; }
      let opts = { noSnap: true, quietFail: true };
      if (mode === "life") { if (S.life <= 2) { stop = "life too low"; break; } opts.phyLife = true; }
      else if (mode === "free") { opts.free = true; opts.alt = "alt cost"; }
      else if (mode === "spectacle") { if (!(S.turnStats.damage > 0)) { stop = "no opponent has lost life this turn"; break; } opts.cost = "R"; opts.alt = "spectacle"; }
      else if (mode === "pitch") {
        const blues = S.hand.filter(x => x !== name && cardColors(x).includes("U"));
        if (!blues.length) { stop = "no blue card left to pitch"; break; }
        if (S.life <= 1) { stop = "life too low"; break; }
        const pf = pickFrom(blues);
        const r = await openSheet(`Force of Will (cast ${casts + 1}): exile which blue card?`, pf.list, [["Exile it and cast", "go", "primary"], ["Stop here", null]]);
        if (r !== "go") { stop = "you stopped"; break; }
        const x = pf.get(); S.hand.splice(S.hand.indexOf(x), 1); S.ex.push({ n: x }); S.life -= 1;
        log("pitch", { c: "Force of Will", exiled: short(x), life: -1 });
        opts.free = true; opts.alt = "pitched " + short(x);
      }
      if (!(await cast(name, "hand", opts))) { stop = "not enough mana"; break; }
      if (S.unfailable === true) { stop = `${KRARK_CAP}+ Krark triggers reached`; let g = 0; while (S.stack.length > base && g++ < 800) await resolveItem(S.stack.pop()); casts++; break; }
      casts++;
      let g = 0; while (S.stack.length > base && g++ < 800) await resolveItem(S.stack.pop());
    }
  } finally { quiet = false; S.repeatTarget = null; S.repeatTarget2 = null; S.cloneAuto = null; S.copyAuto = null; }
  const d = deltaOf(before, metrics());
  log("repeat", { c: short(name), casts, stop, net: fmtDelta(d) });
  toast(`${short(name)} cast ${casts} time${casts === 1 ? "" : "s"} (${stop}). Net: ${fmtDelta(d)}.`, "win");
  render(); saveLocal();
  if (S.unfailable === true) { S.unfailable = "asked"; await unfailablePrompt(); }
}
function instantSpeed(name) { const c = C[name]; return c.k === "instant" || c.flash || S.flashTurn === S.turn; }
async function cast(name, zone, opts = {}) {
  const c = C[name]; if (!c) return;
  const free = !!opts.free;
  let cost = parseCost(c.c);
  if (zone === "cmd") cost.g += 2 * S.cmd[name];
  if (zone === "flashback") cost = parseCost(fbCost(name));
  if (zone === "harmonize") cost = parseCost("XGGGG");
  if (opts.cost) cost = parseCost(opts.cost);
  if (opts.phyLife) cost.phyLife = true;
  const rals = S.bf.filter(p => ident(p) === RAL && !p.flipped).length + (S.ralPlus && S.ralPlus.turn === S.turn ? S.ralPlus.n : 0);
  if (isSpell(name) && rals) cost.g = Math.max(0, cost.g - rals);
  if (!opts.noSnap) snapshotUndo();
  let fuel = null;
  if (zone === "escape") { fuel = await chooseFuel(name); if (!fuel) { if (!opts.noSnap) dropSnapshot(); return false; } }
  const add = await additionalCost(name, cost, opts, zone);   // bargain, X, convoke, X life, sacrifices, kicker, discards
  if (!add) { if (!opts.noSnap) dropSnapshot(); return false; }
  const less = costReduction(name) + casualReduction(name, zone);   // Ruby Medallion, Cloud Key, Geist, Urza's Incubator, Ghalta...: after X, on the generic part
  if (less) cost.g = Math.max(0, cost.g - less);
  let paid = { ok: true, tapped: [], lifePaid: 0 };
  if (!free) {
    paid = autoPay(cost, false, { name });
    if (!paid.ok) { if (!opts.noSnap) dropSnapshot(); if (opts.quietFail) return false; toast(`Not enough mana for ${short(name)} (${c.c || "0"}${zone === "cmd" && S.cmd[name] ? " + tax " + 2 * S.cmd[name] : ""}). Tap lands or add mana first.`, "bad"); render(); return false; }
  }
  const below = S.stack.length;
  // leave the zone (a copy from Q comes from nowhere)
  let oppCard = false;
  if (zone === "hand") S.hand.splice(S.hand.indexOf(name), 1);
  else if (zone === "exile") { const e = takeExile(name); oppCard = !!e && e.owner != null; }
  else if (zone === "escape" || zone === "flashback" || zone === "gycast" || zone === "harmonize") { S.gy.splice(S.gy.indexOf(name), 1); if (zone === "escape") exileFuel(fuel, name); }
  else if (zone === "cmd") { S.cmdZone = S.cmdZone.filter(x => x !== name); S.cmd[name]++; }
  S.storm++; S.turnStats.casts++;
  if (isSpell(name)) S.turnStats.instsorc++;
  const item = { id: S.nextId++, kind: "spell", name, from: zone, ...add.item };
  if (zone === "qcopy") item.qcopy = true;
  if (oppCard) item.oppCard = true;   // Ragavan's card: it goes back to its owner's graveyard
  if (opts.dash) item.dash = true;
  if (opts.morph) item.morph = true;
  if (opts.overload) item.overload = true;
  if (opts.emet) item.emet = true;
  if (opts.adventure) item.adventure = true;
  if (name === "See Double") {
    item.mode = (await openSheet("See Double: choose one (both if an opponent has eight or more cards in their graveyard)", null, [["Copy target spell", "spell", "primary"], ["Token copy of target creature", "token"], ["Both", "both"]])) || "spell";
    if (item.mode !== "spell") item.target = await chooseCreature(name, "creature");
  }
  if (add.discard) for (const d of add.discard) { const i = S.hand.indexOf(d); if (i >= 0) S.hand.splice(i, 1); toGy(d); }
  if (opts.back) item.back = true;
  if (opts.evoke) item.evoke = true;
  if (add.life) { S.life -= add.life; paid.lifePaid += add.life; }
  if (add.sac) { leaveBf(add.sac, "die", "additional cost"); }
  if (c.burn) { item.target = quiet && S.repeatTarget ? S.repeatTarget : await chooseTarget(`${short(name)}: ${c.burn} damage to what?`, c.burn); if (quiet) S.repeatTarget = item.target; }
  const target2 = async () => { if (name === "Bond of Passion") { item.target2 = quiet && S.repeatTarget2 ? S.repeatTarget2 : await chooseTarget("Bond of Passion: 2 damage to any other target", 2, null, item.target); if (quiet) S.repeatTarget2 = item.target2; } };
  if (name === "Siege Smash") item.mode = (await openSheet("Siege Smash (split second): choose one", null, [["Target creature gets +3/+2 and trample", "pump", "primary"], ["Destroy target artifact", "art"]])) || "pump";
  if ((c.tgt && item.mode !== "art") || (c.clone && (onBf(ZADA) || onBf(INK)))) { item.target = quiet && S.repeatTarget ? S.repeatTarget : await chooseCreature(name, c.tgt || "creature"); if (quiet) S.repeatTarget = item.target; }   // Twinflame aimed on cast so Zada can copy it
  await target2();   // Bond of Passion's second target, chosen as it's cast
  const aimedAt = item.target && item.target.kind === "perm" && S.bf.find(q => q.uid === item.target.uid);
  const why = c.multi && aimedAt && [ZADA, INK].includes(ident(aimedAt)) ? ` ${short(ident(aimedAt))} doesn't copy it: it also has another target, and ${short(ident(aimedAt))} only copies a spell that targets nothing else.` : "";
  if (c.jeska) item.mode = commanderOut() ? "both" : ((await openSheet("Jeska's Will without a commander out: choose one mode", null, [[`Add R for each card in the opponent's hand (${S.opp[S.target].hand})`, "mana", "primary"], ["Exile the top three, play them this turn", "exile"]])) || "mana");
  S.stack.push(item);
  const ev = { c: opts.back ? HARNFEL : short(name), full: name, from: zone, cost: free ? (opts.alt || "free") : (opts.cost ? opts.cost + " (" + opts.alt + ")" : c.c || "0"), tapped: paid.tapped };
  if (paid.lifePaid) ev.life = -paid.lifePaid;
  if (add.discard) ev.discarded = add.discard.map(short);
  if (less && !free) ev.cheaper = less;
  if (below) ev.respondingTo = stackLabel(S.stack[below - 1]);
  if (item.mode) ev.mode = item.mode;
  const trigs = castTriggerItems(name, item);
  const k = trigs.filter(t => t.eff === "krark").length;
  if (k) ev.krark = k;
  if (why) ev.note = why.trim();
  log("cast", ev);
  if (S.unfailable === true && !quiet) { S.unfailable = "asked"; await unfailablePrompt(); if (S.phase === "over") return true; }
  if (S.oppTurn != null && !below && !instantSpeed(name)) toast(`${short(name)} is sorcery speed and it's opponent ${S.oppTurn + 1}'s turn. Logged anyway.`, "warn");
  if (below && !instantSpeed(name)) toast(`${short(name)} is sorcery speed. Fine if you have flash from Borne Upon a Wind or Emergence Zone.`, "warn");
  render();
  await putTriggers(trigs, `${short(name)} was cast`);
  if (!below && !trigs.length && !isSpell(name)) item.auto = true;   // lone permanents resolve by themselves; spells wait so you can respond
  await settle();
  const top = S.stack[S.stack.length - 1];
  if (S.stack.length && !quiet) toast(k ? `${short(name)} is on the stack with ${k} Krark trigger${k === 1 ? "" : "s"} above it. Resolve them one at a time, or respond.`
    : top.kind === "trigger" && TRIG[top.eff].wait ? `${stackLabel(top)}: the trigger is waiting. Respond now (Demonic Consultation, Tainted Pact) or resolve it.` : `${stackLabel(top)} is on the stack. Resolve it or respond.${why}`);
  render(); saveLocal();
  return true;
}
/* resolve without asking when the stack holds one plain item and you are not holding priority */
async function settle() {
  let guard = 0;
  await flushEnter();
  while (!holdPriority && S.stack.length === 1 && S.stack[0].auto && !held(S.stack[0]) && guard++ < 20) { await resolveItem(S.stack.pop()); await flushEnter(); }
}
/* triggers worth responding to (Kodama's) wait on the stack even when you don't hold priority */
function held(it) { return it.kind === "trigger" && !!(TRIG[it.eff] || {}).hold; }
async function resolveTop() {
  if (travelBlocked()) return;
  if (!S.stack.length) { toast("The stack is empty."); return; }
  snapshotUndo();
  await resolveItem(S.stack.pop());
  await settle();
  if (!S.stack.length) { S.cloneAuto = null; S.copyAuto = null; }
  render(); saveLocal();
}
async function resolveAll() {
  let guard = 0;
  while (S.stack.length && $("sheet").hidden && guard++ < 400) {
    const top = S.stack[S.stack.length - 1];
    // a marked stop halts Resolve all before that item; Resolve top still resolves it
    if (top.stop) { toast(`Stopped at ${stackLabel(top)}, your marked stop. Resolve top to go past it.`, "win"); return; }
    await resolveTop();
  }
  if (guard >= 400) toast("Stopped after 400 resolutions. Press again to keep going.", "warn");
}
async function resolveItem(it) {
  if (it.oppCast) await resolveOppSpell(it);
  else if (it.adventure) await resolveAdventure(it);
  else if (it.kind === "trigger") await resolveTrigger(it);
  else if (isSpell(it.name)) await resolveSpell(it);
  else await resolvePermanent(it);
  render();
}
async function resolveSpell(it) {
  log("resolve", { c: stackLabel(it) });
  await resolveEffects(it.name, 1, it);
  if (it.name === "Borne Upon a Wind") S.flashTurn = S.turn;
  if ((C[it.name] || {}).pact) (S.pacts = S.pacts || []).push({ turn: S.turn + 1, name: it.name, cost: C[it.name].pact });   // pay at your next upkeep or lose
  if (it.kind === "spell" && !it.qcopy && !it.oppCard) {   // a copy from Q stops existing; Ragavan's card goes to its owner
    if (it.from === "flashback" || it.from === "harmonize" || it.name === "Eldritch Evolution") S.ex.push({ n: it.name });
    else if (it.emet || (C[it.name] || {}).exileSelf) S.ex.push({ n: it.name });   // Emet-Selch, Teferi's Protection
    else if ((C[it.name] || {}).rebound && it.from === "hand") { S.ex.push({ n: it.name, rebound: S.turn + 1 }); log("rebound", { c: short(it.name), note: "cast it again free at your next upkeep" }); }
    else if (it.name === "Green Sun's Zenith") { S.lib.push(it.name); shuffle(S.lib); log("shuffle", { c: "Green Sun's Zenith", note: "shuffled into the library" }); }
    else toGy(it.name);
  }
}
async function resolvePermanent(it) {
  const extra = {};
  if (it.back) extra.flipped = true;
  if (it.kind === "copy" || it.qcopy) extra.token = true;   // a copy of a permanent spell becomes a token
  if (it.evoke) extra.evoked = true;
  if (it.oppCard) extra.oppCard = true;
  if (it.dash) { extra.dash = true; extra.hasteTurn = S.turn; }
  if (it.morph) extra.faceDown = true;
  if (it.kind === "spell") extra.castFrom = it.from;   // "if you cast it" (Zacama, Wakening Sun's Avatar, The One Ring)
  if ((C[it.name] || {}).xCounters) extra.counters = it.x || 0;   // Walking Ballista
  log("resolve", { c: short(it.name) + (it.kind === "copy" ? " (token copy)" : "") });
  await enterBf(it.name, extra);
}
/* a permanent enters: as-it-enters choices, then its ETB trigger (copies and clones get it too) */
async function enterBf(name, extra = {}) {
  const p = { uid: S.nextId++, name, tapped: false, etbTurn: S.turn, ...extra };
  if ((C[name] || {}).k === "planeswalker" && p.loyalty == null && !p.faceDown) p.loyalty = C[name].loyalty || 0;
  S.bf.push(p);
  render();
  await etb(p);
  const eff = etbEff(p);
  if (eff === "dualcaster") noteDualcasterLoop();
  if ((C[name] || {}).echo) p.echoDue = true;   // echo is paid at your next upkeep
  const items = eff && S.bf.includes(p) ? Array.from({ length: mult(p, false) + panExtra(p) }, () => trig(eff, eff === "etbtok" ? { src: p.uid, name } : { src: p.uid })) : [];
  if (p.evoked && S.bf.includes(p)) items.push(trig("evoke", { src: p.uid, name }));
  if (S.bf.includes(p)) items.push(...enterItems(p));
  if ((C[name] || {}).saga && !p.flipped && S.bf.includes(p) && !mooned(p)) { p.lore = 1; items.push(trig("chapter", { src: p.uid, ch: 1, name })); }
  if (items.length) {
    const empty = !S.stack.length;
    await putTriggers(items, `${short(name)} entered`);
    if (empty && items.length === 1 && !TRIG[items[0].eff].wait) items[0].auto = true;
    kodamaWaiting(items);
    if (items.some(t => TRIG[t.eff].wait)) toast(`${short(name)}'s trigger is waiting on the stack. Respond now (Demonic Consultation, Tainted Pact) or resolve it.`, "win");
  }
  if (isCreatureP(p) && S.bf.includes(p) && toughness(p) <= 0) leaveBf(p, "die", "0 toughness");   // a Walking Ballista for X = 0
  return p;
}
/* an activated ability that uses the stack: its cost is paid already, the effect waits for you to resolve it */
async function pushAbility(eff, extra = {}) {
  const empty = !S.stack.length;
  const it = { id: S.nextId++, kind: "trigger", eff, ability: true, ...extra };
  S.stack.push(it);
  if (empty && !holdPriority) it.auto = true;
  log("activate", { c: TRIG[eff].label(it) });
  if (it.src != null) await bracersCopy(it);   // Battlemage's and Illusionist's Bracers
  render(); await settle();
  if (S.stack.includes(it)) toast(`${TRIG[eff].label(it)}: on the stack. Respond or resolve it.`);
}
async function resolveAbility(it) {
  const e = it.eff, src = S.bf.find(q => q.uid === it.src);
  if (e === "abWish") { await tutor(WISHCLAW); if (src) { giveAway(src, "Wishclaw Talisman"); toast("An opponent controls Wishclaw Talisman now. It waits in your exile pile; take it back from there if it returns."); } }
  else if (e === "abKinnan") {
    const top = S.lib.splice(0, 5);
    const ok = top.filter(n => (C[n] || {}).k === "creature" && !(C[n].ty || []).includes("Human"));
    const n = ok.length ? await pickName(`Kinnan: top five are ${top.map(short).join(", ")}. Put a non-Human creature onto the battlefield?`, ok, ok[0], "Put it in", KINNAN, true) : null;
    S.lib.push(...shuffle(top.filter(x => x !== n)));
    log("Kinnan", { saw: top.map(short), put: n ? short(n) : "nothing" });
    if (n) await enterBf(n);
  } else if (e === "abDrsB" || e === "abDrsG") {
    if (it.card && !S.gy.includes(it.card)) { log("fizzle", { c: "Deathrite Shaman", note: `${short(it.card)} left the graveyard` }); return; }
    if (it.card) { S.gy.splice(S.gy.lastIndexOf(it.card), 1); S.ex.push({ n: it.card }); }
    if (e === "abDrsB") { damageEach(2); log("Deathrite Shaman", { exiled: it.card ? short(it.card) : "an opponent's card", note: "each opponent loses 2" }); }
    else { S.life += 2; log("Deathrite Shaman", { exiled: it.card ? short(it.card) : "an opponent's card", life: 2 }); }
  } else if (e === "abKefka8") {
    if (src && !src.flipped) { src.flipped = true; toast("Kefka, Ruler of Ruin: whenever an opponent loses life during your turn, you draw that many.", "win"); }
    log("Kefka", { ability: "{8}", note: src ? "each opponent sacrificed a permanent; Kefka transformed" : "each opponent sacrificed a permanent; Kefka was gone, so no transform" });
  } else if (e === "abIslet") draw(1, "Fiery Islet");
  else if (e === "abZone") { S.flashTurn = S.turn; log("Emergence Zone", { note: "spells have flash this turn" }); toast("You can cast spells as though they had flash this turn.", "win"); }
  else if (e === "abMinamo") { const t = S.bf.find(q => q.uid === it.target); if (t) { t.tapped = false; log("Minamo", { untapped: permLabel(t) }); } else log("fizzle", { c: "Minamo", note: "the target left" }); }
  else if (e === "abFlip") {
    const win = rnd() < 0.5;
    log("Tavern Scoundrel", { flip: win ? "W" : "L" });
    if (win) { S.turnStats.flipsWon++; await putTriggers(flipWonItems(), "Tavern Scoundrel won a flip"); toast("Won the flip: Tavern Scoundrel's trigger is on the stack.", "win"); }
    else toast("Lost the flip.", "warn");
  } else if (e === "abUntap") { if (src) src.tapped = false; log("untap " + short(it.name), {}); }
  else if (e === "abFood") { S.life += 3; log("Food", { life: 3 }); }
  else if (e === "abGleam") { for (const t of it.targets) { if (t === "me") draw(1, "Gleaming Splendor"); else await oppDrew(t, "Gleaming Splendor"); } }
  else if (e === "abOtawara") {
    const t = await pickPerm("Otawara: return which nonland permanent?", S.bf.filter(q => (C[ident(q)] || {}).k !== "land" && !q.asLand), "Return mine", "An opponent's", "Otawara, Soaring City");
    if (t && t !== "opp") leaveBf(t, "hand", "Otawara"); else log("channel Otawara", { note: "an opponent's permanent" });
  } else if (e === "abBoseiju") log("channel Boseiju", { note: "destroyed an opponent's artifact, enchantment or nonbasic land; they may fetch a basic-typed land" });
  else if (e === "abCycle") {
    const wiz = [...new Set(S.lib.filter(n => (C[n].ty || []).includes("Wizard")))];
    const n = wiz.length ? await pickName("Wizardcycling: find a Wizard", wiz, wiz[0], "Take it", "Step Through") : null;
    if (n) { S.lib.splice(S.lib.indexOf(n), 1); S.hand.push(n); } shuffle(S.lib);
    log("wizardcycle", { found: n ? short(n) : "nothing" });
  } else if (e === "abHarnfel") {
    const ex = S.lib.splice(0, 2);
    for (const n of ex) S.ex.push({ n, play: true, until: S.turn });
    log("Harnfel", { exiled: ex.map(short) });
    toast(`Harnfel exiled ${ex.map(short).join(" and ")}. Play them from exile this turn.`, "win");
  } else await resolveQAbility(it, src);
}
async function resolveTrigger(it) {
  if (it.ability) return resolveAbility(it);
  const e = it.eff;
  if (e === "krark") {
    const win = rnd() < 0.5;
    const orig = S.stack.find(x => x.id === it.spellId);
    if (win) {
      S.turnStats.flipsWon++; S.turnStats.copies++;
      S.stack.push({ id: S.nextId++, kind: "copy", name: it.name, mode: it.mode, target: (orig && orig.target) || it.target, target2: orig && orig.target2 });
      log("Krark flip", { c: short(it.name), flip: "W", result: "copy on the stack" });
      toast(`Krark: won. A copy of ${short(it.name)} is on the stack.`, "win");
      await putTriggers([...magecraftItems(), ...flipWonItems()], `won flip, copy of ${short(it.name)}`);
    } else {
      if (orig) { S.stack = S.stack.filter(x => x !== orig); if (orig.qcopy || orig.oppCard) { /* a copy stops existing; an opponent's card goes back to them */ } else if (orig.from === "flashback" || orig.from === "harmonize") S.ex.push({ n: orig.name }); else S.hand.push(orig.name); }
      log("Krark flip", { c: short(it.name), flip: "L", result: orig ? "back to hand" : "already gone" });
      toast(orig ? `Krark: lost. ${short(it.name)} went back to your hand.` : `Krark: lost, but ${short(it.name)} already left the stack.`, orig ? "warn" : "");
    }
  } else if (e === "storm") {
    const aim = (C[it.name] || {}).burn ? await aimStormCopies(it) : null;   // Grapeshot: each copy gets its own target
    for (let i = 0; i < it.count; i++) S.stack.push({ id: S.nextId++, kind: "copy", name: it.name, mode: it.mode, ...(aim ? { target: aim[i] } : {}) });
    S.turnStats.copies += it.count;
    log("storm", { c: short(it.name), copies: it.count });
    const mc = []; for (let i = 0; i < it.count; i++) mc.push(...magecraftItems());
    await putTriggers(mc, `${it.count} storm copies`);
  } else if (e === "birgi" || e === "electro") { addMana("R", 1); log("resolve", { c: TRIG[e].label(it), mana: "R" }); }
  else if (e === "kiln") { addTreasure(1); log("resolve", { c: TRIG[e].label(it) }); }
  else if (e === "scoundrel") { addTreasure(2); log("resolve", { c: TRIG[e].label(it) }); }
  else if (e === "archmage") draw(1, "Archmage");
  else if (e === "vivi") { const p = S.bf.find(q => q.uid === it.src); if (p) p.counters = (p.counters || 0) + 1; damageEach(1); log("resolve", { c: TRIG[e].label(it) }); }
  else if (e === "ral") {
    const win = rnd() < 0.5;
    if (win) {
      log("Ral flip", { flip: "W" });
      await putTriggers(flipWonItems(), "Ral won a flip");
      const ral = S.bf.find(q => q.uid === it.src && !q.flipped);
      if (ral) { pendingArt = RAL; const t = await openSheet("Ral won his flip. Exile him and return him transformed?", null, [["Transform", "go", "primary"], ["Keep the creature", null]]); if (t === "go") transformRal(ral); }
    } else { S.life -= 1; log("Ral flip", { flip: "L", life: -1 }); toast("Ral lost his flip: 1 damage to you.", "warn"); }
  } else if (e === "ashling") await ashlingLoot();
  else if (e === "electroX") {
    const inf = S.inf && anyInf(S.inf);
    const box = document.createElement("div"); box.className = "form";
    box.innerHTML = `<label for="elX">X (mana you can make now: ${inf ? "∞" : availableMana()})</label><input id="elX" type="number" min="0" value="${inf ? 999 : availableMana()}" inputmode="numeric">
      <label for="elT">Target player</label><select id="elT">${S.opp.map((o, i) => `<option value="${i}" ${i === S.target ? "selected" : ""}>Opponent ${i + 1} · ${o.life} life</option>`).join("")}</select>`;
    pendingArt = ELECTRO;
    const v = await openSheet("Electro left the battlefield: pay X?", box, [["Pay X", "go", "primary"], ["Don't pay", null]]);
    if (v === "go") {
      const x = Math.max(0, Math.floor(+$("elX").value || 0)), i = +$("elT").value;
      const pay = autoPay({ g: x, R: 0, U: 0 }, false);
      if (!pay.ok) { log("Electro", { note: `could not pay ${x}` }); toast(`Couldn't pay ${x}. Lower X and use the opponent buttons if needed.`, "bad"); }
      else { const dmg = inf ? S.opp[i].life : x; dealDamage({ kind: "opp", i }, dmg, ELECTRO); log("Electro", { x: inf ? "∞" : x, target: `opponent ${i + 1}`, tapped: pay.tapped }); }
    } else log("Electro", { note: "paid nothing" });
  }
  else if (e === "ralp1") { S.ralPlus = { turn: S.turn, n: (S.ralPlus && S.ralPlus.turn === S.turn ? S.ralPlus.n : 0) + 1 }; log("resolve", { c: "Ral +1", note: "instants and sorceries cost 1 less" }); }
  else if (e === "ralm2") {
    const ts = it.targets || [{ kind: "opp", i: S.target }];
    ts.forEach(t => dealDamage(t, ts.length === 1 ? 2 : 1, RAL));
    const blue = S.bf.some(q => q.name !== RAL && (C[ident(q)] || {}).k !== "land" && !q.asLand && cardColors(ident(q)).includes("U"));
    log("resolve", { c: "Ral −2", drew: blue || undefined });
    if (blue) draw(1, "Ral −2");
  } else if (e === "ralm8") {
    const ex = S.lib.splice(0, 8);
    for (const n of ex) S.ex.push({ n, play: isSpell(n), free: isSpell(n), until: S.turn });
    log("resolve", { c: "Ral −8", exiled: ex.map(short), castable: ex.filter(isSpell).map(short) });
  }
  else if (e === "monk") await monkReturn();
  else if (e === "recruiter") await recruiterFind();
  else if (e === "dualcaster") await copyFromStack(DUAL, false);
  else await resolveKefkaTrigger(it);
}
/* Ral exiles himself and returns transformed: a new object, loyalty 2 plus one per instant or sorcery cast this turn */
function transformRal(p) {
  const i = S.bf.indexOf(p); if (i < 0) return;
  if (p.staff) p.staff = false;
  const np = { uid: S.nextId++, name: RAL, tapped: false, flipped: true, loyalty: 2 + S.turnStats.instsorc };
  S.bf.splice(i, 1, np);
  log("transform", { c: "Ral", to: "Leyline Prodigy", loyalty: np.loyalty });
  toast(`Ral, Leyline Prodigy enters with ${np.loyalty} loyalty.`, "win");
}
async function ashlingLoot() {
  if (S.hand.length === 1 && onlyChoice(S.hand, "Ashling: discard", short(S.hand[0]))) { const n = S.hand.pop(); toGy(n); log("Ashling", { discarded: short(n) }); }
  else if (S.hand.length) {
    const pf = pickFrom(S.hand, S.hand[S.hand.length - 1]);
    pendingArt = ASHLING;
    await openSheet(`Ashling magecraft (${(S.ashlingRes || 0) + 1}${["st", "nd", "rd"][S.ashlingRes || 0] || "th"} this turn): discard a card, then draw`, pf.list, [["Discard and draw", "go", "primary"]]);
    const n = pf.get(); if (S.hand.includes(n)) { S.hand.splice(S.hand.indexOf(n), 1); toGy(n); }
    log("Ashling", { discarded: short(n) });
  }
  draw(1, "Ashling");
  S.ashlingRes = (S.ashlingRes || 0) + 1;
  if (S.ashlingRes === 2) { damageEach(2); log("Ashling", { damage: 2, note: "each opponent and their creatures" }); }
  else if (S.ashlingRes === 3) { addMana("R", 4); log("Ashling", { mana: "RRRR" }); }
}
async function monkReturn() {
  const gy = [...new Set(S.gy.filter(isSpell))]; if (!gy.length) { log("Pinnacle Monk", { note: "no instant or sorcery in the graveyard" }); return; }
  if (onlyChoice(gy, "Pinnacle Monk: return", short(gy[0]))) { S.gy.splice(S.gy.indexOf(gy[0]), 1); S.hand.push(gy[0]); log("Pinnacle Monk", { returned: short(gy[0]) }); return; }
  const pf = pickFrom(gy, gy.includes("Twinflame") ? "Twinflame" : gy.includes("Molten Duplication") ? "Molten Duplication" : gy[0]);
  pendingArt = MONK;
  const v = await openSheet("Pinnacle Monk: return an instant or sorcery from your graveyard", pf.list, [["Return it", "go", "primary"], ["None", null]]);
  if (v !== "go") return;
  S.gy.splice(S.gy.indexOf(pf.get()), 1); S.hand.push(pf.get()); log("Pinnacle Monk", { returned: short(pf.get()) });
}
async function recruiterFind() {
  const pool = [...new Set(S.lib.filter(n => C[n] && C[n].k === "creature" && printedPower(n) <= 2))].sort((a, b) => short(a).localeCompare(short(b)));
  if (!pool.length) return;
  if (onlyChoice(pool, "Imperial Recruiter: find", short(pool[0]))) { S.lib.splice(S.lib.indexOf(pool[0]), 1); shuffle(S.lib); S.hand.push(pool[0]); log("Imperial Recruiter", { found: short(pool[0]) }); return; }
  const pf = pickFrom(pool, pool.includes(KILN) ? KILN : pool[0]);
  const v = await openSheet("Imperial Recruiter: find a creature with power 2 or less", pf.list, [["Take it", "go", "primary"], ["Fail to find", null]]);
  if (v !== "go") return;
  S.lib.splice(S.lib.indexOf(pf.get()), 1); shuffle(S.lib); S.hand.push(pf.get()); log("Imperial Recruiter", { found: short(pf.get()) });
}
async function stackPicker(title, items, buttons, pre, extra) {
  let picked = pre || items[0];
  const wrap = document.createElement("div"); wrap.className = "picklist";
  items.forEach((it, i) => {
    const b = document.createElement("button"); b.className = "pick" + (it === picked ? " sel" : "");
    b.textContent = stackLabel(it) + (it === S.stack[S.stack.length - 1] ? " (top)" : "");
    b.onclick = () => { picked = it; [...wrap.children].forEach(x => x.classList.remove("sel")); b.classList.add("sel"); };
    wrap.append(b);
  });
  if (extra) wrap.append(extra);
  const v = await openSheet(title, wrap, buttons);
  return v === "go" ? picked : v;
}
/* Fork, Reverberate, Return the Favor and Dualcaster copy something that is on the stack right now */
async function copyFromStack(source, abilities) {
  const cands = S.stack.filter(x => (x.kind !== "trigger" && isSpell(x.name)) || (abilities && x.kind === "trigger")).reverse();
  if (!cands.length) { log("effect", { c: short(source), note: "nothing on the stack to copy" }); toast(`${short(source)}: nothing on the stack to copy.`, "warn"); return; }
  // a choice made for an earlier copy in this chain is reused while that spell (or another copy of it) is on the stack
  const keep = S.copyAuto && S.copyAuto[source];
  let pick = keep && (cands.find(x => x.id === keep.id) || cands.find(x => x.kind === keep.kind && x.name === keep.name && x.eff === keep.eff));
  if (!pick && onlyChoice(cands, `${short(source)}: copy`, stackLabel(cands[0]))) pick = cands[0];   // one thing to copy: no question
  if (!pick) {
    const more = quiet || (source === DUAL ? S.stack.some(x => x.kind === "trigger" && x.eff === "dualcaster") : S.stack.some(x => x.name === source));   // the spell, its copies, or Krark / storm triggers that will make more
    let lab = null;
    if (more) { lab = document.createElement("label"); lab.className = "info"; lab.style.cssText = "display:flex;gap:6px;align-items:center;margin-top:8px;width:100%"; lab.innerHTML = `<input type="checkbox" id="copySame" checked> Same choice for the other copies of ${esc(short(source))}${quiet ? " in this run" : " until the stack is empty"}`; }
    pick = await stackPicker(`${short(source)}: copy what?`, cands, [["Copy it", "go", "primary"], ["Nothing", null]], cands.find(x => x.kind === "trigger" ? x.eff === "krark" : !C[x.name].copier), lab);
    if (!pick || typeof pick !== "object") return;
    if (more && $("copySame") && $("copySame").checked) S.copyAuto = { ...(S.copyAuto || {}), [source]: { id: pick.id, kind: pick.kind, name: pick.name, eff: pick.eff } };
  }
  if (pick.kind === "trigger") S.stack.push({ ...pick, id: S.nextId++, copied: true });
  else for (let k = 0; k <= twinning(); k++) { S.stack.push({ id: S.nextId++, kind: "copy", name: pick.name, mode: pick.mode, target: pick.target, target2: pick.target2 }); S.turnStats.copies++; }   // Twinning Staff: one more
  log("copy", { c: short(source), of: stackLabel(pick), twinning: pick.kind !== "trigger" && twinning() || undefined });
  if (pick.kind !== "trigger") await putTriggers(magecraftItems(), `copy of ${short(pick.name)}`);
  return pick;
}
async function counterFromStack(source) {
  const cands = [...S.stack].reverse();
  if (!cands.length) { log("effect", { c: short(source), note: "used on an opponent's spell or ability" + (C[source].bird ? "; they get a 2/2 Bird" : "") }); return "opp"; }
  const pick = await stackPicker(`${short(source)}: what does it hit?`, cands, [["Counter it", "go", "primary"], ["An opponent's spell or ability", "opp"]]);
  if (!pick || typeof pick !== "object") { log("effect", { c: short(source), note: "used on an opponent's spell or ability" }); return "opp"; }
  removeFromStack(pick, source === "Force of Negation" ? "ex" : "gy");
  log("counter", { c: short(source), hit: stackLabel(pick) });
  if (C[source].bird && pick.kind !== "trigger") { const b = { uid: S.nextId++, name: BIRD, token: true, tapped: false, etbTurn: S.turn }; S.bf.push(b); log("token", { of: "Bird", note: `${short(source)} countered your own spell` }); }
  return pick;
}
function removeFromStack(it, to) {
  S.stack = S.stack.filter(x => x !== it);
  if (it.oppCast) { if (to === "hand") { const o = S.opp[it.owner]; o.hand++; (o.cards = o.cards || []).push(it.name); } log("opponent's spell", { opp: it.owner + 1, c: short(it.name), to: to === "hand" ? "their hand" : "their graveyard" }); return; }
  if (it.kind !== "spell" || it.qcopy || it.oppCard) return;
  if (to === "hand") S.hand.push(it.name);
  else if (to === "ex" || it.from === "flashback" || it.from === "harmonize") S.ex.push({ n: it.name });
  else toGy(it.name);
}
/* put the stack in another order by hand (a fix-up, like Clear): runs of the same item move together */
async function reorderStack() {
  if (S.stack.length < 2) { toast("Nothing to reorder."); return; }
  const list = [];   // top first
  for (const it of [...S.stack].reverse()) { const g = list[list.length - 1], lab = stackLabel(it); if (g && g.label === lab) g.items.push(it); else list.push({ label: lab, items: [it] }); }
  const wrap = document.createElement("div"); wrap.className = "orderlist";
  const mk = (label, disabled, fn, aria) => { const b = document.createElement("button"); b.className = "mini"; b.textContent = label; b.disabled = disabled; b.setAttribute("aria-label", aria); b.onclick = fn; return b; };
  const paint = () => {
    wrap.innerHTML = `<p class="info">The top row resolves first. Identical items next to each other move together.</p>`;
    list.forEach((g, i) => {
      const art = stackArt(g.items[0]), row = document.createElement("div"); row.className = "orow";
      row.innerHTML = `<span class="onum">${i + 1}</span>${hasArt(art) ? `<img class="othumb" src="${IMG[art].f}" alt="">` : ""}<span class="olab">${esc(g.label)}${g.items.length > 1 ? ` <b>×${g.items.length}</b>` : ""}</span>`;
      row.append(
        mk("↑", i === 0, () => { [list[i - 1], list[i]] = [list[i], list[i - 1]]; paint(); }, "Move up"),
        mk("↓", i === list.length - 1, () => { [list[i + 1], list[i]] = [list[i], list[i + 1]]; paint(); }, "Move down"),
        mk("Top", i === 0, () => { list.unshift(list.splice(i, 1)[0]); paint(); }, "Move to the top"));
      wrap.append(row);
    });
  };
  paint();
  const v = await openSheet(`Reorder the stack (${S.stack.length} items)`, wrap, [["Use this order", "go", "primary"], ["Cancel", null]]);
  if (v !== "go") return;
  snapshotUndo();
  S.stack = list.flatMap(g => g.items).reverse();
  log("stack reordered", { top: stackLabel(S.stack[S.stack.length - 1]) });
  render(); saveLocal();
}
async function clearStack() {
  const v = await openSheet(`Clear all ${S.stack.length} items from the stack? Spells go to the graveyard.`, null, [["Clear the stack", "go", "primary"], ["Cancel", null]]);
  if (v !== "go") return;
  snapshotUndo();
  const n = S.stack.length;
  for (const it of [...S.stack]) removeFromStack(it, "gy");
  S.cloneAuto = null; S.copyAuto = null;
  log("stack cleared", { items: n }); render(); saveLocal();
}
async function stackMenu(id) {
  const it = S.stack.find(x => x.id === id); if (!it) return;
  const top = it === S.stack[S.stack.length - 1];
  const btns = [];
  if (top) btns.push(["Resolve", "resolve", "primary"]);
  if (!top) btns.push(["Move to the top", "totop"]);
  if (S.stack.length > 1 && it !== S.stack[0]) btns.push(["Move to the bottom", "tobottom"]);
  btns.push([it.stop ? "Remove the stop" : "Stop Resolve all here", "stop"]);
  if (it.target) btns.push(["Change target", "retarget"]);
  if (it.kind === "spell") btns.push(["Countered (to graveyard)", "gy"], ["Return to hand", "hand"], ["Exile", "ex"]);
  else btns.push(["Countered (remove)", "gy"]);
  btns.push(["Cancel", null]);
  pendingArt = stackArt(it);
  const v = await openSheet(`${stackLabel(it)} · on the stack`, null, btns);
  if (!v) return;
  if (v === "resolve") return resolveTop();
  if (v === "stop") { it.stop = !it.stop; log(it.stop ? "stop set" : "stop removed", { c: stackLabel(it) }); render(); saveLocal(); return; }
  snapshotUndo();
  if (v === "totop" || v === "tobottom") {
    S.stack = S.stack.filter(x => x !== it);
    if (v === "totop") S.stack.push(it); else S.stack.unshift(it);
    log("stack reordered", { c: stackLabel(it), to: v === "totop" ? "top" : "bottom" });
    render(); saveLocal(); return;
  }
  if (v === "retarget") {
    const before = targetLabel(it.target);
    it.target = await chooseTarget(`${stackLabel(it)}: new target`, C[it.name].burn || 0, it.target);
    log("retarget", { c: short(it.name), from: before, to: targetLabel(it.target) });
    render(); saveLocal(); return;
  }
  removeFromStack(it, v);
  log("stack", { c: stackLabel(it), to: v === "gy" ? "countered" : v });
  render(); saveLocal();
}
function pickFrom(names, preselect) {
  let picked = preselect === undefined ? names[0] : preselect;
  const list = cardList(names, (n, i, b) => { picked = n; [...list.children].forEach(x => x.classList.remove("sel")); b.classList.add("sel"); });
  [...list.children].forEach((x, i) => { if (names[i] === picked) x.classList.add("sel"); });
  return { list, get: () => picked };
}
async function etb(p) {   // things that happen as it enters; ETB triggers go on the stack
  const id = p.name;
  if (id === "Chrome Mox") {
    const opts = S.hand.filter(n => C[n] && !cardTypes(n).some(t => t === "land" || t === "artifact"));
    if (!opts.length) { log("imprint", { c: "Chrome Mox", card: "none" }); toast("Chrome Mox: nothing to imprint, so it makes no mana.", "warn"); return; }
    const pf = pickFrom(opts, opts.find(n => !isSpell(n) || n === "Simian Spirit Guide") || opts[0]);
    pendingArt = id;
    const v = await openSheet("Chrome Mox: imprint a nonartifact, nonland card", pf.list, [["Imprint", "go", "primary"], ["No imprint", null]]);
    if (v === "go" && pf.get()) { const n = pf.get(); S.hand.splice(S.hand.indexOf(n), 1); S.ex.push({ n }); p.imprint = n; log("imprint", { c: "Chrome Mox", card: short(n), colors: cardColors(n) || "none" }); }
  } else if (id === "Mox Diamond") {
    const lands = S.hand.filter(n => C[n] && C[n].k === "land");
    let v = null, pf = null;
    if (lands.length) { pf = pickFrom(lands); pendingArt = id; v = await openSheet("Mox Diamond: discard a land, or it goes to the graveyard", pf.list, [["Discard it", "go", "primary"], ["Don't", null]]); }
    if (v === "go" && pf.get()) { const n = pf.get(); S.hand.splice(S.hand.indexOf(n), 1); toGy(n); log("Mox Diamond", { discarded: short(n) }); }
    else { S.bf = S.bf.filter(q => q !== p); toGy(id); log("Mox Diamond", { note: "no land discarded, to graveyard" }); toast("Mox Diamond went to the graveyard.", "warn"); }
  } else if (id === "Phyrexian Metamorph" || id === SAKA) await chooseCopyOf(p);
  else if (id === CAVERN && !(C[id] || {}).cavern) {
    const types = [...new Set(DECK.cards.concat(COMMANDERS).flatMap(n => (C[n] || {}).k === "creature" ? (C[n].ty || []) : []))].sort();
    const pre = types.includes("Wizard") ? "Wizard" : types[0];
    if (onlyChoice(types, "Cavern of Souls: type", types[0])) { p.ctype = types[0]; log("Cavern of Souls", { type: p.ctype }); return; }
    const wrap = document.createElement("div"); wrap.className = "form";
    wrap.innerHTML = `<label for="cavT">Creature type</label><select id="cavT">${types.map(t => `<option ${t === pre ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
    pendingArt = id;
    await openSheet("Cavern of Souls: choose a creature type", wrap, [["Choose it", "go", "primary"]]);
    p.ctype = ($("cavT") && $("cavT").value) || pre;
    log("Cavern of Souls", { type: p.ctype });
  } else if (id === WISHCLAW) p.wish = 3;
  else if (id === "Utopia Sprawl") {
    const forests = S.bf.filter(q => landTypesP(q).includes("F"));
    const land = forests.length ? await pickPerm("Utopia Sprawl: enchant which Forest?", forests, "Enchant it", null, id) : null;
    if (!land || land === "opp") { S.bf = S.bf.filter(q => q !== p); toGy(id); log("Utopia Sprawl", { note: "no Forest to enchant, to graveyard" }); toast("Utopia Sprawl needs a Forest (Bayou, Savannah, Taiga or Tropical Island).", "warn"); return; }
    pendingArt = id;
    const col = await chooseColor("Utopia Sprawl: choose a colour", IDENT || COLORS, id) || (IDENT || "G")[0];
    land.sprawl = col; p.on = land.uid;
    log("Utopia Sprawl", { on: short(land.name), colour: col });
  }
  else if (id === THRONE) {
    const types = [...new Set(DECK.cards.concat(COMMANDERS).flatMap(n => (C[n] || {}).k === "creature" ? (C[n].ty || []) : []))].sort();
    const wrap = document.createElement("div"); wrap.className = "form";
    const pre = types.includes("Goblin") ? "Goblin" : types[0];
    wrap.innerHTML = `<label for="rtT">Creature type</label><select id="rtT">${types.map(t => `<option ${t === pre ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
    pendingArt = id;
    await openSheet("Roaming Throne: choose a creature type. Triggered abilities of your other creatures of that type trigger twice", wrap, [["Choose it", "go", "primary"]]);
    p.ctype = ($("rtT") && $("rtT").value) || pre;
    log("Roaming Throne", { type: p.ctype });
  } else if (id === "Cloud Key") {
    pendingArt = id;
    p.keyType = await openSheet("Cloud Key: spells of which type cost {1} less?", null, [["Artifact", "artifact", "primary"], ["Creature", "creature"], ["Enchantment", "enchantment"], ["Instant", "instant"], ["Sorcery", "sorcery"]]) || "artifact";
    log("Cloud Key", { type: p.keyType });
  } else if (id === "Pithing Needle") {
    const known = [...new Set(Object.values(C).filter(c => !c.token).map(c => c.n))].sort();
    const box = document.createElement("div"); box.className = "form";
    box.innerHTML = `<label for="pnName">Card name (usually one of an opponent's cards)</label><input id="pnName" list="pnList" autocomplete="off" placeholder="e.g. Grim Monolith">
      <datalist id="pnList">${known.map(n => `<option value="${esc(n)}">`).join("")}</datalist>`;
    pendingArt = id;
    await openSheet("Pithing Needle: name a card. Its non-mana activated abilities can't be activated.", box, [["Name it", "go", "primary"]]);
    const typed = (($("pnName") || {}).value || "").trim();
    p.named = known.find(x => x.toLowerCase() === typed.toLowerCase()) || known.find(x => short(x).toLowerCase() === typed.toLowerCase()) || typed || null;
    log("Pithing Needle", { named: p.named || "nothing" });
  }
  else if (id === "Amphibian Downpour") {
    const t = await pickPerm("Amphibian Downpour: enchant which creature?", S.bf.filter(q => q !== p && isCreatureP(q)), "Enchant mine", "An opponent's creature", id);
    if (t && t !== "opp") { t.frog = true; p.on = t.uid; log("enchant", { c: "Amphibian Downpour", on: permLabel(t), note: "it's a 1/1 Frog with no abilities" }); }
    else { p.on = "opp"; log("enchant", { c: "Amphibian Downpour", on: "an opponent's creature" }); }
  }
  else if (id === "Wild Growth") {
    const lands = S.bf.filter(isLandP);
    const land = lands.length ? await pickPerm("Wild Growth: enchant which land?", lands, "Enchant it", null, id) : null;
    if (!land || land === "opp") { S.bf = S.bf.filter(q => q !== p); toGy(id); log("Wild Growth", { note: "no land to enchant, to graveyard" }); return; }
    land.wild = (land.wild || 0) + 1; p.on = land.uid;
    log("enchant", { c: "Wild Growth", on: permLabel(land) });
  }
  await kodamaAsEnters(p);
  await troiAsEnters(p);
  await casualAsEnters(p);
}
/* Sakashima copies another creature you control and keeps its own "no legend rule" ability;
   Phyrexian Metamorph copies any artifact or creature. Both pick as they enter. */
async function chooseCopyOf(p) {   // only as it enters; the choice can't change later (use Undo to fix a misclick)
  const saka = p.name === SAKA;
  const names = [...new Set(S.bf.filter(q => q !== p && C[ident(q)] && (saka ? isCreatureP(q) : isCreatureP(q) || isArtifactP(q))).map(ident))];
  if (!names.length) return;
  const pf = pickFrom(names, p.copyOf && names.includes(p.copyOf) ? p.copyOf : names.includes(KRARK) ? KRARK : names[0]);
  const wrap = document.createElement("div"); wrap.append(pf.list);
  if (saka) { const note = document.createElement("p"); note.className = "info"; note.style.margin = "8px 0 0"; note.textContent = "Sakashima keeps its own ability, so the legend rule stays off for your permanents."; wrap.append(note); }
  pendingArt = p.name;
  const v = await openSheet(`${short(p.name)}: enter as a copy of`, wrap, [["Copy it", "go", "primary"], [saka ? "Enter as Sakashima" : "Nothing", "none"]]);
  if (v === "go") { p.copyOf = pf.get(); log("copy", { c: short(p.name), as: short(p.copyOf) }); }
  else log("copy", { c: short(p.name), as: "itself" });
}
/* pick several cards from a list; returns the chosen indices, or null if the sheet was closed */
async function multiPick(title, names, k, pre, exact, art, okLabel) {
  if (exact && k > 0 && names.length === k && autoOne) { if (!quiet) toast(`${title.split(/[:?]/)[0]}: ${names.map(short).join(", ")} ${k === 1 ? "was the only choice" : "were the only choices"}.`); return names.map((n, i) => i); }
  const sel = [...pre];
  const wrap = document.createElement("div");
  const info = document.createElement("p"); info.className = "info"; info.style.margin = "0 0 8px";
  const say = () => { info.textContent = `${exact ? "Pick" : "Pick up to"} ${k} (${sel.length}/${k} chosen).`; };
  const list = cardList(names, (n, i, b) => {
    const j = sel.indexOf(i);
    if (j >= 0) { sel.splice(j, 1); b.classList.remove("sel"); } else if (sel.length < k) { sel.push(i); b.classList.add("sel"); }
    say();
  });
  [...list.children].forEach((b, i) => { if (sel.includes(i)) b.classList.add("sel"); });
  say(); wrap.append(info, list);
  for (;;) {
    pendingArt = art;
    const v = await openSheet(title, wrap, [[okLabel || "Confirm", "go", "primary"], ["Cancel", null]]);
    if (v !== "go") return null;
    if (!exact || sel.length === k) return sel;
    toast(`Pick exactly ${k}.`, "warn");
  }
}
const FUEL_KEEPERS = ["Lotus Petal", "Brain Freeze", "Jeska's Will", "Desperate Ritual", "Pyretic Ritual", "Rite of Flame", "Gut Shot", "Submerge"];
/* Underworld Breach escape: exile three other cards from the graveyard, chosen by the player
   (preselected: cards you are least likely to want to escape later) */
async function chooseFuel(name) {
  const others = [...S.gy]; others.splice(others.indexOf(name), 1);
  const order = others.map((g, i) => i).sort((a, b) => (FUEL_KEEPERS.includes(others[a]) - FUEL_KEEPERS.includes(others[b])) || (isSpell(others[a]) - isSpell(others[b])));
  const pre = order.slice(0, 3);
  if (quiet) return pre.map(i => others[i]);
  const idx = await multiPick(`Escape ${short(name)}: exile three other cards from your graveyard`, others, 3, pre, true, BREACH, "Exile them and escape");
  return idx ? idx.map(i => others[i]) : null;
}
function exileFuel(chosen, keepName) {
  const gone = chosen;
  for (const g of gone) { S.gy.splice(S.gy.indexOf(g), 1); S.ex.push({ n: g }); }
  log("escape fuel", { exiled: gone.map(short) });
}

function landAmt(p) { return p.asLand ? 1 : ((C[ident(p)] || {}).amt || 1); }
/* discard exactly k cards (or the whole hand if it is smaller), picked by the player */
async function discardCards(k, source) {
  k = Math.min(k, S.hand.length); if (!k) return;
  if (k === S.hand.length && autoOne) {   // the whole hand: nothing to choose
    const names = S.hand.splice(0); toGy(...names);
    log("discard", { c: short(source), cards: names.map(short) });
    if (!quiet) toast(`${short(source)}: discarded your whole hand (${names.map(short).join(", ")}).`);
    return;
  }
  const sel = [];
  const wrap = document.createElement("div");
  const list = cardList(S.hand, (n, i, b) => {
    const j = sel.indexOf(i);
    if (j >= 0) { sel.splice(j, 1); b.classList.remove("sel"); } else if (sel.length < k) { sel.push(i); b.classList.add("sel"); }
    $("discardN").textContent = `${sel.length}/${k}`;
  });
  const info = document.createElement("p"); info.className = "info"; info.style.margin = "0 0 8px"; info.innerHTML = `Pick ${k} card${k === 1 ? "" : "s"} to discard (<span id="discardN">0/${k}</span>).`;
  wrap.append(info, list);
  pendingArt = source;
  for (;;) {
    await openSheet(`${short(source)}: discard ${k}`, wrap, [["Discard them", "go", "primary"]]);
    if (sel.length === k) break;
    toast(`Pick exactly ${k} card${k === 1 ? "" : "s"} to discard.`, "warn");
  }
  const names = sel.map(i => S.hand[i]);
  for (const n of names) { S.hand.splice(S.hand.indexOf(n), 1); toGy(n); }
  log("discard", { c: short(source), cards: names.map(short) });
}
/* Snap: return target creature to its owner's hand (yours, or one of an opponent's the page does not track) */
async function bounceCreature(source) {
  const mine = S.bf.filter(isCreatureP);
  const wrap = document.createElement("div"); wrap.className = "picklist";
  let tgt = null;
  mine.forEach(p => { const b = document.createElement("button"); b.className = "pick mine"; b.textContent = short(p.name) + (p.copyOf && p.copyOf !== p.name ? " as " + short(p.copyOf) : "") + (p.token ? " (token)" : ""); b.onclick = () => { tgt = p; [...wrap.children].forEach(x => x.classList.remove("sel")); b.classList.add("sel"); }; wrap.append(b); });
  pendingArt = source;
  const v = await openSheet(`${short(source)}: return which creature?`, wrap, [["Return mine", "go", "primary"], ["An opponent's creature", "opp"]]);
  if (v === "go" && tgt) leaveBf(tgt, "hand", short(source));
  else log("effect", { c: short(source), note: "returned an opponent's creature" });
}
/* token copies enter the battlefield too, so Dualcaster, Pinnacle Monk and Imperial Recruiter tokens get their ETB trigger */
async function tokenEtb(tokens, target, source) {
  const eff = tokens.length && etbEff(tokens[0]);
  if (!eff || !tokens.length) return;
  if (eff === "dualcaster") noteDualcasterLoop();
  if (eff === "monk" && CLONE_SPELLS.includes(source)) noteMonkLoop(source);
  const items = [];
  for (const tok of tokens) for (let i = 0, m = mult(tok, false); i < m; i++) items.push(trig(eff, eff === "etbtok" ? { src: tok.uid, name: target } : { src: tok.uid }));
  await putTriggers(items, `${tokens.length > 1 ? tokens.length + " " : ""}${short(target)} token${tokens.length > 1 ? "s" : ""} entered`);
}
async function resolveEffects(name, n, opts) {
  if (!n) return;
  const c = C[name];
  if (c.ritual) {
    const base = name === "Cabal Ritual" && S.gy.length >= 7 ? 5 : name === "Rite of Flame" ? 2 + S.gy.filter(x => x === name).length : c.ritual;   // threshold; Rite counts Rites in graveyards
    const col = c.rc || "R", k = base * n;
    addMana(col, k); log("effect", { c: short(name), mana: col + k, threshold: k > c.ritual * n || undefined });
  }
  if (c.jeska) {
    const mode = opts.mode || (commanderOut() ? "both" : "mana"), both = mode === "both";
    const mana = both || mode === "mana" ? S.opp[S.target].hand * n : 0; if (mana) addMana("R", mana);
    const ex = [];
    if (both || mode === "exile") for (let i = 0; i < 3 * n && S.lib.length; i++) { const x = S.lib.shift(); S.ex.push({ n: x, play: true, until: S.turn }); ex.push(short(x)); }
    log("effect", { c: short(name), mana: "R" + mana, exiled: ex });
  }
  if (c.treasure) { addTreasure(c.treasure * n); log("effect", { c: short(name), treasures: c.treasure * n }); }
  if (c.draw) draw(c.draw * n, short(name));
  if (c.discard) await discardCards(c.discard * n, name);
  if (c.bounce) for (let i = 0; i < n; i++) await bounceCreature(name);
  if (c.burn) dealDamage(opts.target, c.burn * n, name);
  if (c.mill) { const i = S.target; S.opp[i].lib = Math.max(0, S.opp[i].lib - c.mill * n); log("effect", { c: short(name), mill: c.mill * n, target: i + 1 }); }
  if (c.untap) for (let r = 0; r < n; r++) {   // each resolution untaps lands of your choice (best ones preselected)
    const tapped = S.bf.filter(p => p.tapped && (C[ident(p)].k === "land" || p.asLand)).sort((a, b) => (landAmt(b) - landAmt(a)) || (sourceColors(b).length - sourceColors(a).length));
    if (!tapped.length) { log("effect", { c: short(name), untapped: [] }); break; }
    let idx = tapped.slice(0, c.untap).map((p, i) => i);
    if (!quiet && tapped.length > c.untap) idx = (await multiPick(`${short(name)}: untap up to ${c.untap} lands`, tapped.map(ident), c.untap, idx, false, name, "Untap them")) || idx;
    idx.forEach(i => { tapped[i].tapped = false; });
    log("effect", { c: short(name), untapped: idx.map(i => short(tapped[i].name)) });
  }
  if (c.exile_play) { const ex = []; for (let i = 0; i < c.exile_play * n && S.lib.length; i++) { const x = S.lib.shift(); S.ex.push({ n: x, play: true, until: S.turn + 1 }); ex.push(short(x)); } log("effect", { c: short(name), exiled: ex }); }
  if (c.look) for (let i = 0; i < n; i++) await lookAt(c.look, name);
  if (c.tutor && name !== "Beseech the Mirror") for (let i = 0; i < n; i++) await tutor(name);
  if (c.clone) {
    const aimed = opts.target && opts.target.kind === "perm" ? S.bf.find(q => q.uid === opts.target.uid) : null;
    if (opts.target && opts.target.kind === "perm" && !aimed) { log("fizzle", { c: short(name), note: `${opts.target.label} is gone` }); return; }
    const target = aimed ? ident(aimed) : await chooseCloneTarget(name, n);
    if (target) {
      const have = S.bf.filter(p => ident(p) === target).length, make = Math.max(0, Math.min(n, KRARK_CAP - have));
      const made = [];
      for (let i = 0; i < make; i++) { const tok = { uid: S.nextId++, name: target, copyOf: target, token: true, temp: true, tapped: false, hasteTurn: S.turn, artifact: name === "Molten Duplication" || undefined }; S.bf.push(tok); made.push(tok); }
      log("effect", { c: short(name), tokens: make, of: short(target), capped: make < n || undefined });
      await tokenEtb(made, target, name);
    }
  }
  if (c.copier) await copyFromStack(name, name === "Return the Favor");
  if (c.k === "instant" && c.protect && name !== "Commandeer") await counterFromStack(name);
  if (KEFKA_SPELLS.includes(name)) for (let i = 0; i < n; i++) await kefkaSpell(name, opts || {});
  if (TFX[name]) for (let i = 0; i < n; i++) await targetFx(name, opts || {});
  if (NEPH_SPELLS.includes(name)) for (let i = 0; i < n; i++) await nephSpell(name, opts || {});
  if (c.tokens) for (let i = 0; i < n; i++) makeTokens(c.tokens, name);
  if (c.humanHaste) for (const q of S.bf) if (isCreatureP(q) && typesOf(q).includes("Human")) q.hasteTurn = S.turn;   // Rally at the Hornburg
  if (c.manaPer) {   // Battle Hymn: creatures you control; Brightstone Ritual: Goblins (yours; opponents' by the pool buttons)
    const k = S.bf.filter(q => isCreatureP(q) && (c.manaPer !== "goblin" || typesOf(q).includes("Goblin"))).length * n;
    addMana("R", k); log("effect", { c: short(name), mana: "R" + k });
  }
  if (c.goblins) { for (let i = 0; i < c.goblins * n; i++) S.bf.push({ uid: S.nextId++, name: GOBLIN, token: true, tapped: false, etbTurn: S.turn }); log("effect", { c: short(name), tokens: c.goblins * n, of: "1/1 Goblin" }); }
  if (c.wheel) for (let i = 0; i < n; i++) await wheelHands(name);
  if (Q_SPELLS.includes(name)) for (let i = 0; i < n; i++) await qSpell(name, opts || {});
  if (KODAMA_SPELLS.includes(name)) for (let i = 0; i < n; i++) await kodamaSpell(name, opts || {});
  if (TROI_SPELLS.includes(name)) for (let i = 0; i < n; i++) await troiSpell(name, opts || {});
  if (CASUAL_SPELLS.includes(name)) for (let i = 0; i < n; i++) await casualSpell(name, opts || {});
}
const KEFKA_SPELLS = ["Beseech the Mirror", "Chain of Vapor", "Commandeer", "Demonic Consultation", "Essence Flux", "Final Fortune", "Fire Covenant", "Flashback",
  "Reanimate", "Redirect Lightning", "Saw in Half", "Snuff Out", "Tainted Pact", "Toxic Deluge", "Unsubstantiate", "Yawgmoth's Will"];

/* ------------------------------------------------------------------ Kefka deck: blue-black-red cards
   Flicker, Thassa's Oracle, tutors, Kefka's discards and the rest. Choices an opponent would make
   (what they discard, whether they pay for Rhystic Study) are asked of you. */
const KIND_WORD = { land: "Land", creature: "Creature", instant: "Instant", sorcery: "Sorcery", artifact: "Artifact", enchantment: "Enchantment", planeswalker: "Planeswalker", battle: "Battle" };
function permLabel(p) { return short(p.name) + (p.copyOf && p.copyOf !== p.name ? " as " + short(p.copyOf) : "") + (p.token ? " (token)" : ""); }
/* one of your permanents, or something an opponent controls that the page doesn't track */
async function pickPerm(title, perms, okLabel, oppLabel, art, oppFirst, optional) {   // optional: "may" or "up to one", so declining is a real answer
  if (!oppLabel && !optional && onlyChoice(perms, title, permLabel(perms[0] || { name: "" }))) return perms[0];
  const wrap = document.createElement("div"); wrap.className = "picklist";
  let tgt = perms[0] || null;
  perms.forEach(p => { const b = document.createElement("button"); b.className = "pick mine" + (p === tgt ? " sel" : ""); b.textContent = permLabel(p); b.onclick = () => { tgt = p; [...wrap.children].forEach(x => x.classList.remove("sel")); b.classList.add("sel"); }; wrap.append(b); });
  if (!perms.length) wrap.innerHTML = `<p class="info">You control nothing that fits.</p>`;
  pendingArt = art;
  const btns = [];
  if (oppFirst && oppLabel) btns.push([oppLabel, "opp", "primary"]);   // removal usually goes at an opponent's permanent
  if (perms.length) btns.push([okLabel, "go", oppFirst ? "" : "primary"]);
  if (oppLabel && !oppFirst) btns.push([oppLabel, "opp", perms.length ? "" : "primary"]);
  btns.push(["Nothing", null]);
  const v = await openSheet(title, wrap, btns);
  return v === "go" ? tgt : v === "opp" ? "opp" : null;
}
async function pickName(title, names, pre, okLabel, art, optional) {
  const uniq = [...new Set(names)];
  if (!optional && onlyChoice(uniq, title, short(uniq[0] || ""))) return uniq[0];
  pendingArt = art;
  if (names.length > 12) {   // long lists (tutors, Consultation, Chord) get grouping and a search box
    let picked = pre === undefined ? null : pre;
    const box = groupedPicker(names, n => { picked = n; });
    if (picked) box.querySelectorAll(".pick").forEach(b => { if (b.dataset.q === picked.toLowerCase()) b.classList.add("sel"); });
    const v = await openSheet(title, box, [[okLabel || "Take it", "go", "primary"], ["Cancel", null]]);
    return v === "go" ? picked : null;
  }
  const pf = pickFrom(names, pre);
  const v = await openSheet(title, pf.list, [[okLabel || "Take it", "go", "primary"], ["Cancel", null]]);
  return v === "go" ? pf.get() : null;
}
/* exile a permanent you control and return it: a new object, untapped, with its ETB trigger again */
async function flicker(p, source) {
  if (!S.bf.includes(p)) return null;
  S.bf = S.bf.filter(q => q !== p);
  bounceCleanup(p);
  log("flicker", { c: permLabel(p), by: short(source) });
  if (p.token) { toast(`${permLabel(p)} was a token, so it stays in exile and stops existing.`, "warn"); return null; }
  return enterBf(p.name);
}
function hasSwamp() { return S.bf.some(p => landTypesP(p).includes("S")); }
function delirium() { return new Set(S.gy.flatMap(cardTypes)).size >= 4; }
function devotion(col) {
  return S.bf.reduce((s, p) => s + (backUp(p) || p.asLand ? 0 : [...((C[ident(p)] || {}).c || "")].filter(ch => ch === col).length), 0);
}
function giveAway(p, why) {   // an opponent gains control; the card waits in exile until you take it back
  S.bf = S.bf.filter(q => q !== p); bounceCleanup(p);
  if (!p.token) S.ex.push({ n: p.name, given: true, wish: p.wish });
  log("control", { c: permLabel(p), to: "an opponent", why });
}
async function legendRule() {   // Sakashima turns it off; otherwise keep one of each legendary name
  if (sakaOut()) return;
  const byName = {};
  for (const p of S.bf) { const k = ident(p); if ((C[ident(p)] || {}).leg && !p.asLand && !p.nonLegend) (byName[k] = byName[k] || []).push(p); }
  for (const [n, ps] of Object.entries(byName)) {
    if (ps.length < 2) continue;
    const keep = await pickPerm(`Legend rule: keep which ${short(n)}?`, ps, "Keep it", null, n) || ps[0];
    for (const q of ps) if (q !== keep && keep !== "opp") leaveBf(q, "die", "legend rule");
  }
}
/* additional costs paid as the spell is cast */
async function additionalCost(name, cost, opts = {}, zone) {
  const out = { item: {} };
  const c = C[name] || {};
  if (cost.x && !opts.free) {   // X, then convoke or harmonize to pay for it
    const box = document.createElement("div"); box.className = "form";
    box.innerHTML = `<label for="xVal">X (mana you can make now: ${availableMana()})</label><input id="xVal" type="number" min="0" value="${Math.max(0, Math.min(4, availableMana() - costTotal(cost)))}" inputmode="numeric">`;
    pendingArt = name;
    const v = await openSheet(`${short(name)}: choose X`, box, [["Cast it", "go", "primary"], ["Cancel", null]]);
    if (v !== "go") return null;
    out.item.x = Math.max(0, Math.floor(+$("xVal").value || 0)); cost.g += out.item.x * cost.x;
  }
  if (c.convoke && !opts.free) {
    const crs = S.bf.filter(q => isCreatureP(q) && !q.tapped);
    if (crs.length) {
      const idx = await multiPick(`${short(name)}: convoke? Tap creatures to pay {1} or {G} each`, crs.map(ident), crs.length, [], false, name, "Tap them and cast");
      if (idx === null) return null;
      const used = idx.map(i => crs[i]);
      for (const q of used) { q.tapped = true; if (cost.G && cardColors(ident(q)).includes("G")) cost.G--; else if (cost.g) cost.g--; }
      if (used.length) out.item.convoke = used.map(permLabel);
    }
  }
  if (zone === "harmonize") {   // tap a creature to take its power off the generic part
    const crs = S.bf.filter(q => isCreatureP(q) && !q.tapped && power(q) > 0);
    const q = crs.length ? await pickPerm("Harmonize: tap a creature to reduce the cost by its power?", crs, "Tap it", null, name, false, true) : null;
    if (q && q !== "opp") { q.tapped = true; cost.g = Math.max(0, cost.g - power(q)); out.item.harmonized = permLabel(q); }
  }
  if (name === "Eldritch Evolution") {
    const crs = S.bf.filter(isCreatureP);
    const q = crs.length ? await pickPerm("Eldritch Evolution: sacrifice which creature?", crs, "Sacrifice it", null, name) : null;
    if (!q || q === "opp") { toast("Eldritch Evolution needs a creature to sacrifice.", "bad"); return null; }
    out.sac = q; out.item.maxMv = 2 + ((C[ident(q)] || {}).mv || 0);
  }
  if (name === "Crop Rotation") {
    const lands = S.bf.filter(isLandP).sort((a, b) => b.tapped - a.tapped);
    const q = lands.length ? await pickPerm("Crop Rotation: sacrifice which land?", lands, "Sacrifice it", null, name) : null;
    if (!q || q === "opp") { toast("Crop Rotation needs a land to sacrifice.", "bad"); return null; }
    out.sac = q;
  }
  if (name === "Orim's Chant" && !opts.free) {
    const v = await openSheet("Orim's Chant: pay kicker {W}?", null, [["Kick it", "kick", "primary"], ["No kicker", "no"]]);
    if (v === "kick") { cost.W++; out.item.kicked = true; }
  }
  if (name === "Beseech the Mirror") {
    const fodder = S.bf.filter(p => p.token || ["artifact", "enchantment"].some(k => cardTypes(ident(p)).includes(k)));
    if (fodder.length) {
      const p = await pickPerm("Beseech the Mirror: bargain? Sacrifice an artifact, enchantment or token", fodder, "Sacrifice it", null, name, false, true);
      if (p && p !== "opp") { out.sac = p; out.item.bargain = true; }
    }
  } else if (name === "Fire Covenant" || name === "Toxic Deluge") {
    const box = document.createElement("div"); box.className = "form";
    box.innerHTML = `<label for="xLife">X: life to pay (you have ${S.life})</label><input id="xLife" type="number" min="0" value="${name === "Toxic Deluge" ? 3 : 4}" inputmode="numeric">`;
    pendingArt = name;
    const v = await openSheet(`${short(name)}: pay X life`, box, [["Pay it", "go", "primary"], ["Cancel", null]]);
    if (v !== "go") return null;
    out.item.x = Math.max(0, Math.floor(+$("xLife").value || 0)); out.life = out.item.x;
  } else if (name === "Redirect Lightning") {
    pendingArt = name;
    const v = await openSheet("Redirect Lightning: additional cost", null, [["Pay 5 life", "life", "primary"], ["Pay {2}", "mana"], ["Cancel", null]]);
    if (!v) return null;
    if (v === "life") out.life = 5; else cost.g += 2;
  }
  if (c.dcost) {   // Big Score, Unexpected Windfall, Thrill of Possibility: discarded once the spell is paid for
    const others = [...S.hand]; if (zone === "hand") others.splice(others.indexOf(name), 1);
    if (others.length < c.dcost) { toast(`${short(name)} needs another card in your hand to discard.`, "bad"); return null; }
    const idx = await multiPick(`${short(name)}: discard a card to cast it`, others, c.dcost, [others.length - 1], true, name, "Discard and cast");
    if (!idx) return null;
    out.discard = idx.map(i => others[i]);
  }
  return out;
}
/* every spell effect of the Kefka list that isn't a plain flag */
async function kefkaSpell(name, it) {
  if (name === "Beseech the Mirror") {
    const pool = [...S.lib].sort((a, b) => short(a).localeCompare(short(b)));
    const x = await pickName(`Beseech the Mirror${it.bargain ? " (bargained)" : ""}: search your library`, pool, pool[0], "Exile it face down", name);
    if (!x) return;
    S.lib.splice(S.lib.indexOf(x), 1); shuffle(S.lib);
    const c = C[x] || {};
    if (it.bargain && c.k !== "land" && (c.mv || 0) <= 4) {
      pendingArt = x;
      const v = await openSheet(`Cast ${short(x)} without paying its mana cost?`, null, [["Cast it free", "go", "primary"], ["Put it into your hand", null]]);
      if (v === "go") { S.ex.push({ n: x }); log("Beseech the Mirror", { found: short(x), cast: true }); await cast(x, "exile", { free: true, alt: "Beseech the Mirror", noSnap: true }); return; }
    }
    S.hand.push(x); log("Beseech the Mirror", { found: short(x), to: "hand" });
  } else if (name === "Chain of Vapor") {
    const p = await pickPerm("Chain of Vapor: return which nonland permanent?", S.bf.filter(q => (C[ident(q)] || {}).k !== "land" && !q.asLand), "Return mine", "An opponent's", name);
    if (p === "opp" || !p) { log("effect", { c: "Chain of Vapor", note: p ? "returned an opponent's permanent" : "no target" }); return; }
    leaveBf(p, "hand", "Chain of Vapor");
    const lands = S.bf.filter(q => (C[ident(q)] || {}).k === "land" || q.asLand);
    if (!lands.length) return;
    const l = await pickPerm("Chain of Vapor: sacrifice a land to copy it?", lands, "Sacrifice and copy", null, name, false, true);
    if (!l || l === "opp") return;
    leaveBf(l, "die", "Chain of Vapor copy");
    S.stack.push({ id: S.nextId++, kind: "copy", name }); S.turnStats.copies++;
    log("copy", { c: "Chain of Vapor", note: "sacrificed " + short(l.name) });
    await putTriggers(magecraftItems(), "copy of Chain of Vapor");
  } else if (name === "Commandeer") {
    log("effect", { c: "Commandeer", note: "gained control of an opponent's noncreature spell" });
    toast("Commandeer: you control that opponent's spell now. Play it out by hand.");
  } else if (name === "Demonic Consultation") {
    const names = [...new Set(S.lib)].sort((a, b) => short(a).localeCompare(short(b)));
    const NONE = "A card that isn't in your library";
    const oracle = S.hand.includes(ORACLE) || S.stack.some(x => x.name === ORACLE || x.eff === "oracle") || onBf(ORACLE);
    const n = await pickName("Demonic Consultation: name a card", [NONE, ...names], oracle ? NONE : names[0], "Name it", name);
    if (!n) return;
    const ex = S.lib.splice(0, 6);
    let found = null;
    while (S.lib.length) { const x = S.lib.shift(); if (x === n) { found = x; break; } ex.push(x); }
    for (const x of ex) S.ex.push({ n: x });
    if (found) S.hand.push(found);
    log("Demonic Consultation", { named: n === NONE ? "a card not in the library" : short(n), exiled: ex.length, found: found ? short(found) : "nothing", library: S.lib.length });
    toast(found ? `Demonic Consultation found ${short(found)} and exiled ${ex.length} cards.` : `Demonic Consultation exiled your library (${ex.length} cards).`, found ? "" : "warn");
  } else if (name === "Essence Flux") {
    const p = await pickPerm("Essence Flux: exile and return which creature?", S.bf.filter(isCreatureP), "Flicker it", null, name);
    if (!p || p === "opp") return;
    const spirit = typesOf(p).includes("Spirit");
    const np = await flicker(p, name);
    if (np && spirit) { np.counters = (np.counters || 0) + 1; log("counter", { c: short(np.name), counters: np.counters }); }
  } else if (name === "Final Fortune") {
    (S.extra = S.extra || []).push({ from: "Final Fortune", lose: true });
    log("effect", { c: "Final Fortune", note: "extra turn after this one; you lose at its end step" });
  } else if (name === "Fire Covenant") {
    const mine = S.bf.filter(isCreatureP);
    const box = document.createElement("div"); box.className = "form";
    box.innerHTML = `<p class="info" style="margin:0">${it.x || 0} damage to divide. Whatever you don't give your own creatures goes to opponents' creatures.</p>` +
      mine.map(p => `<label for="fc${p.uid}">${esc(permLabel(p))} · ${power(p)}/${toughness(p)}</label><input id="fc${p.uid}" type="number" min="0" value="0" inputmode="numeric">`).join("");
    pendingArt = name;
    await openSheet(`Fire Covenant: ${it.x || 0} damage`, box, [["Deal it", "go", "primary"]]);
    let left = it.x || 0;
    for (const p of mine) { const d = Math.min(left, Math.max(0, Math.floor(+(($("fc" + p.uid) || {}).value) || 0))); if (d) { left -= d; damagePerm(p, d, name); } }
    log("effect", { c: "Fire Covenant", x: it.x || 0, toOpponents: left });
  } else if (name === "Flashback") await grantFlashback(name);
  else if (name === "Reanimate") {
    const gy = [...new Set(S.gy.filter(n => (C[n] || {}).k === "creature"))];
    const n = gy.length ? await pickName("Reanimate: return which creature card?", gy, gy[0], "Return it", name, true) : null;
    if (!n) { log("effect", { c: "Reanimate", note: "a creature from an opponent's graveyard (by hand)" }); return; }
    S.gy.splice(S.gy.lastIndexOf(n), 1);
    const mv = (C[n] || {}).mv || 0; S.life -= mv;
    log("Reanimate", { c: short(n), life: -mv });
    await enterBf(n);
  } else if (name === "Redirect Lightning") {
    const cands = S.stack.filter(x => x.target).reverse();
    if (!cands.length) { log("effect", { c: "Redirect Lightning", note: "changed the target of an opponent's spell or ability" }); return; }
    const pick = await stackPicker("Redirect Lightning: change the target of what?", cands, [["Change its target", "go", "primary"], ["An opponent's spell or ability", "opp"]]);
    if (!pick || typeof pick !== "object") { log("effect", { c: "Redirect Lightning", note: "changed the target of an opponent's spell or ability" }); return; }
    const before = targetLabel(pick.target);
    pick.target = await chooseTarget(`${stackLabel(pick)}: new target`, (C[pick.name] || {}).burn || 0, pick.target);
    log("retarget", { c: short(pick.name), from: before, to: targetLabel(pick.target), by: "Redirect Lightning" });
  } else if (name === "Saw in Half") {
    const p = await pickPerm("Saw in Half: destroy which creature?", S.bf.filter(isCreatureP), "Destroy mine", "An opponent's creature", name);
    if (!p || p === "opp") { log("effect", { c: "Saw in Half", note: p ? "an opponent's creature: they get two half-size copies" : "no target" }); return; }
    const id = ident(p), back = backUp(p), pt = [Math.ceil(power(p) / 2), Math.ceil(toughness(p) / 2)];
    leaveBf(p, "die", "Saw in Half");
    const toks = [0, 1].map(() => { const t = { uid: S.nextId++, name: id, copyOf: id, token: true, tapped: false, etbTurn: S.turn, setPT: pt }; if (back) t.copyBack = true; S.bf.push(t); return t; });
    log("effect", { c: "Saw in Half", tokens: 2, of: short(id), pt: pt.join("/") });
    render();
    await tokenEtb(toks, id, name);
    await legendRule();
  } else if (name === "Snuff Out") {
    const p = await pickPerm("Snuff Out: destroy which nonblack creature?", S.bf.filter(q => isCreatureP(q) && !cardColors(ident(q)).includes("B")), "Destroy mine", "An opponent's creature", name);
    if (p && p !== "opp") leaveBf(p, "die", "Snuff Out"); else log("effect", { c: "Snuff Out", note: p ? "destroyed an opponent's creature" : "no target" });
  } else if (name === "Tainted Pact") {
    const seen = [];
    for (;;) {
      const x = S.lib[0];
      if (!x) { log("Tainted Pact", { note: "library empty", exiled: seen.length }); toast(`Tainted Pact exiled your whole library (${seen.length} cards).`, "warn"); return; }
      S.lib.shift();
      if (seen.includes(x)) { S.ex.push({ n: x }); log("Tainted Pact", { note: "two with the same name", exiled: seen.length + 1 }); return; }
      pendingArt = x;
      const v = await openSheet(`Tainted Pact: exiled ${short(x)} (${seen.length + 1} so far, ${S.lib.length} left)`, null, [["Put it into your hand", "take", "primary"], ["Keep going", "next"], ["Exile the whole library", "all"]]);
      if (v === "take") { S.hand.push(x); log("Tainted Pact", { took: short(x), exiled: seen.length }); return; }
      S.ex.push({ n: x }); seen.push(x);
      if (v === "all") { while (S.lib.length) { const y = S.lib.shift(); S.ex.push({ n: y }); seen.push(y); } }
    }
  } else if (name === "Toxic Deluge") {
    const x = it.x || 0;
    for (const p of S.bf.filter(isCreatureP)) pump(p, -x);
    log("effect", { c: "Toxic Deluge", x, note: "all creatures get -X/-X" });
    for (const p of S.bf.filter(q => isCreatureP(q) && toughness(q) <= 0)) leaveBf(p, "die", "Toxic Deluge");
  } else if (name === "Unsubstantiate") {
    const spells = S.stack.filter(x => x.kind === "spell").reverse();
    const box = document.createElement("div");
    let pick = null;
    const mine = S.bf.filter(isCreatureP);
    const list = document.createElement("div"); list.className = "picklist";
    [...spells.map(x => ({ x, label: stackLabel(x) + " (spell)" })), ...mine.map(p => ({ p, label: permLabel(p) }))].forEach((o, i) => {
      const b = document.createElement("button"); b.className = "pick" + (i === 0 ? " sel" : ""); b.textContent = o.label; if (i === 0) pick = o;
      b.onclick = () => { pick = o; [...list.children].forEach(y => y.classList.remove("sel")); b.classList.add("sel"); }; list.append(b);
    });
    box.append(list);
    pendingArt = name;
    const v = await openSheet("Unsubstantiate: return which spell or creature to its owner's hand?", box, [["Return it", "go", "primary"], ["An opponent's", "opp"]]);
    if (v === "go" && pick && pick.x) { removeFromStack(pick.x, "hand"); log("effect", { c: "Unsubstantiate", returned: stackLabel(pick.x) }); }
    else if (v === "go" && pick && pick.p) leaveBf(pick.p, "hand", "Unsubstantiate");
    else log("effect", { c: "Unsubstantiate", note: "returned an opponent's spell or creature" });
  } else if (name === "Yawgmoth's Will") {
    S.ywill = S.turn;
    log("effect", { c: "Yawgmoth's Will", note: "play lands and cast spells from your graveyard this turn; cards headed there are exiled" });
    toast("Yawgmoth's Will: tap a graveyard card to cast it. Cards that would go to your graveyard are exiled this turn.", "win");
  }
}
async function grantFlashback(source) {
  const gy = [...new Set(S.gy.filter(isSpell))];
  const n = gy.length ? await pickName(`${short(source)}: give which instant or sorcery flashback?`, gy, gy[0], "Give it flashback", source, source === SNAPCASTER) : null;
  if (!n) { log("effect", { c: short(source), note: "no instant or sorcery in the graveyard" }); return; }
  S.fb = { ...(S.fb || {}), [n]: S.turn };
  log("flashback", { c: short(n), by: short(source), cost: C[n].c || "0" });
  toast(`${short(n)} has flashback this turn. Open your graveyard to cast it.`, "win");
}
function hasFlashback(n) { return !!((C[n] || {}).fb || (S.fb && S.fb[n] === S.turn)); }
/* flashback given this turn (Snapcaster, Past in Flames) costs the card's mana cost; otherwise its own flashback cost */
function fbCost(n) { const c = C[n] || {}; return S.fb && S.fb[n] === S.turn ? c.c || "0" : c.fb || c.c || "0"; }
/* what a cEDH opponent's random discard is, by card type: roughly the make-up of a cEDH hand */
const OPP_HAND = [["instant", 30], ["land", 26], ["creature", 14], ["artifact", 13], ["sorcery", 11], ["enchantment", 5], ["planeswalker", 1]];
function randomOppDiscard(i) {
  if (S.opp[i].hand <= 0) return "";   // that opponent's tracked hand is empty
  let r = rnd() * OPP_HAND.reduce((a, [, w]) => a + w, 0);
  for (const [k, w] of OPP_HAND) { if (r < w) return k; r -= w; }
  return "land";
}
/* Kefka enters or attacks: each player discards a card, then you draw one for each card type among them */
async function kefkaDiscards(it) {
  // opponents discard at random (a type rolled from a typical cEDH hand); you choose your own card
  const alive = aliveOpps();
  S.kefkaOpp = [];
  for (const i of alive) S.kefkaOpp[i] = randomOppDiscard(i);
  const box = document.createElement("div"); box.className = "form";
  const said = alive.map(i => `Opponent ${i + 1} discards ${S.kefkaOpp[i] ? "a" + (/^[aeiou]/i.test(KIND_WORD[S.kefkaOpp[i]]) ? "n " : " ") + KIND_WORD[S.kefkaOpp[i]].toLowerCase() : "nothing (empty hand)"}${S.opp[i].hand > 0 ? ` (${S.opp[i].hand - 1} left in hand)` : ""}.`);
  box.innerHTML = `<p class="info" style="margin:0">${said.join("<br>")}</p>`;
  let mine = null;
  if (S.hand.length) {
    const lab = document.createElement("p"); lab.className = "info"; lab.style.margin = "8px 0 0"; lab.textContent = "You discard:";
    const pf = pickFrom(S.hand, S.hand[S.hand.length - 1]); box.append(lab, pf.list); mine = pf;
  }
  pendingArt = KEFKA;
  await openSheet(`Kefka ${it.attack ? "attacks" : "enters"}: each player discards a card`, box, [["Discard and draw", "go", "primary"]]);
  const types = new Set();
  const ev = {};
  if (mine) { const n = mine.get(); S.hand.splice(S.hand.indexOf(n), 1); toGy(n); cardTypes(n).forEach(t => types.add(t)); ev.discarded = short(n); }
  for (const i of alive) { const k = S.kefkaOpp[i]; if (k) { types.add(k); S.opp[i].hand = Math.max(0, S.opp[i].hand - 1); } }
  ev.opponents = alive.map(i => S.kefkaOpp[i] || "nothing").join(", ");
  ev.types = types.size;
  log("Kefka", ev);
  draw(types.size, "Kefka");
}
async function oracleResolve() {
  const x = devotion("U"), n = S.lib.length;
  if (x >= n) {
    log("Thassa's Oracle", { devotion: x, library: n, win: true });
    pendingArt = ORACLE;
    const v = await openSheet(`Thassa's Oracle: devotion to blue ${x}, library ${n}. You win the game.`, null, [["End as a win", "win", "primary"], ["Keep playing", null]]);
    if (v === "win") await endGame({ result: "win", method: "Thassa's Oracle", note: `Thassa's Oracle with devotion ${x} and ${n} cards left on turn ${S.turn}.` });
    return;
  }
  const top = S.lib.splice(0, x);
  let keep = top[0];
  if (top.length > 1) keep = await pickName(`Thassa's Oracle: devotion ${x}, library ${n + 0}. Keep one on top, the rest go to the bottom`, top, top[0], "Keep it on top", ORACLE);
  const rest = shuffle(top.filter(c => c !== keep));
  if (keep) S.lib.unshift(keep);
  S.lib.push(...rest);
  log("Thassa's Oracle", { devotion: x, library: n, top: keep ? short(keep) : "none", bottom: rest.length });
}
async function drakeExchange(it) {
  const p = S.bf.find(q => q.uid === it.src);
  pendingArt = DRAKE;
  const v = await openSheet("Gilded Drake: exchange control with an opponent's creature?", null, [["Exchange", "go", "primary"], ["Don't (sacrifice the Drake)", null]]);
  if (!p) { log("Gilded Drake", { note: "the Drake already left" }); return; }
  if (v === "go") { giveAway(p, "Gilded Drake exchange"); toast("You took an opponent's creature. Track it by hand; the Drake waits in exile as theirs."); }
  else leaveBf(p, "die", "Gilded Drake: no exchange");
}
async function subtletyResolve() {
  const cands = S.stack.filter(x => x.kind !== "trigger" && ["creature", "planeswalker"].includes((C[x.name] || {}).k)).reverse();
  const pick = cands.length ? await stackPicker("Subtlety: put which creature or planeswalker spell on its owner's library?", cands, [["Choose", "go", "primary"], ["An opponent's spell", "opp"], ["Nothing", null]]) : "opp";
  if (!pick || typeof pick !== "object") { log("Subtlety", { note: pick === "opp" ? "an opponent's spell goes on top or bottom of their library" : "no target" }); return; }
  const v = await openSheet(`Subtlety: ${short(pick.name)} goes on top or bottom?`, null, [["Top", "top", "primary"], ["Bottom", "bottom"]]);
  S.stack = S.stack.filter(x => x !== pick);
  if (pick.kind === "spell") { if (v === "bottom") S.lib.push(pick.name); else S.lib.unshift(pick.name); }
  log("Subtlety", { c: short(pick.name), to: v === "bottom" ? "bottom" : "top" });
}
async function remoraUpkeep(it) {
  const p = S.bf.find(q => q.uid === it.src); if (!p) return;
  p.age = (p.age || 0) + 1;
  pendingArt = REMORA;
  const v = await openSheet(`Mystic Remora: cumulative upkeep. Pay {${p.age}} or sacrifice it.`, null, [[`Pay {${p.age}}`, "pay", "primary"], ["Sacrifice it", "sac"]]);
  if (v === "pay") { const pay = autoPay({ g: p.age }, false); if (pay.ok) { log("Mystic Remora", { paid: p.age, tapped: pay.tapped }); return; } toast(`Couldn't pay {${p.age}}, so Mystic Remora is sacrificed.`, "warn"); }
  leaveBf(p, "die", "cumulative upkeep");
}
/* Gogo copies another creature until end of turn; Irma for good, keeping her own ability */
async function copyCreature(it, who) {
  const p = S.bf.find(q => q.uid === it.src); if (!p) return;
  const t = await pickPerm(`${short(p.name)}: become a copy of which creature?`, S.bf.filter(q => q !== p && isCreatureP(q)), "Copy it", null, p.name, false, true);
  if (who === "irma") p.counters = (p.counters || 0) + 1;
  if (!t || t === "opp") { log(short(p.name), { note: "copied nothing" }); return; }
  p.copyOf = ident(t); if (backUp(t)) p.copyBack = true; else delete p.copyBack;
  if (who === "gogo") {
    p.gogoTurn = S.turn;
    for (const q of [p, t]) { q.ppump = { turn: S.turn, n: ppumpOf(q) + 2 }; q.hasteTurn = S.turn; }
  }
  log("copy", { c: short(p.name), as: short(ident(t)), until: who === "gogo" ? "end of turn" : undefined });
}
async function resolveKefkaTrigger(it) {
  const e = it.eff;
  if (e === "kitten") {
    const p = await pickPerm("Displacer Kitten: exile and return which nonland permanent?", S.bf.filter(q => (C[ident(q)] || {}).k !== "land" && !q.asLand), "Flicker it", null, KITTEN, false, true);
    if (p && p !== "opp") await flicker(p, KITTEN); else log("Displacer Kitten", { note: "no target" });
  } else if (e === "ruler") draw(it.n, "Kefka, Ruler of Ruin");
  else if (e === "kefka") await kefkaDiscards(it);
  else if (e === "oracle") await oracleResolve();
  else if (e === "snap") await grantFlashback(SNAPCASTER);
  else if (e === "drake") await drakeExchange(it);
  else if (e === "subtlety") await subtletyResolve();
  else if (e === "evoke") { const p = S.bf.find(q => q.uid === it.src); if (p) leaveBf(p, "die", "evoke"); else log("evoke", { note: `${short(it.name || SUBTLETY)} already left, so it stays` }); }
  else if (e === "remora") await remoraUpkeep(it);
  else if (e === "gogo" || e === "irma") await copyCreature(it, e);
  else await resolveNephTrigger(it);
}
/* ------------------------------------------------------------------ combat
   Beginning of combat (Gogo, Irma), declare attackers (Kefka's attack trigger), then combat damage
   to the targeted opponent. Blocks are up to you: remove blocked attackers' damage by hand. */
function combatLabel() { const st = S.combat && S.combat.turn === S.turn ? S.combat.step : null; return st === "declare" ? "⚔ Attack" : st === "damage" ? "⚔ Damage" : st === "done" ? "⚔ Combat done" : "⚔ Combat"; }
async function combat() {
  if (S.phase !== "play") return;
  if (S.oppTurn != null) { toast(`It's opponent ${S.oppTurn + 1}'s turn: no combat for you now.`, "warn"); return; }
  if (S.stack.length) { toast("Resolve the stack first.", "warn"); return; }
  const cb = S.combat && S.combat.turn === S.turn ? S.combat : null;
  if (cb && cb.step === "done") { toast("You already had combat this turn.", "warn"); return; }
  snapshotUndo();
  if (!cb) {
    S.combat = { turn: S.turn, step: "declare" };
    const items = [];
    for (const p of S.bf) {
      if (p.frog) continue;
      const m = mult(p, false);
      if (ident(p) === GOGO) for (let i = 0; i < m; i++) items.push(trig("gogo", { src: p.uid }));
      if (["Loyal Apprentice", "Siege-Gang Lieutenant"].includes(ident(p)) && commanderOut()) for (let i = 0; i < m; i++) items.push(trig("lieutenant", { src: p.uid, name: ident(p) }));   // Lieutenant
      if (p.name === IRMA || ident(p) === IRMA) for (let i = 0; i < m; i++) items.push(trig("irma", { src: p.uid }));
      if (ident(p) === RIGGING) for (let i = 0; i < m; i++) items.push(trig("rigging", { src: p.uid }));
      if (ident(p) === "Brudiclad, Telchor Engineer") for (let i = 0; i < m; i++) items.push(trig("brudiclad", { src: p.uid }));
      if (ident(p) === "Sting, the Glinting Dagger") { const t = S.bf.find(q => q.uid === p.on); if (t) items.push(trig("sting", { src: p.uid, target: t.uid, label: permLabel(t) })); }
    }
    for (let i = 0; i < (S.tezEmblem || 0); i++) items.push(trig("robot"));
    log("combat", { step: "beginning of combat", triggers: items.length || undefined });
    if (items.length) { await putTriggers(items, "beginning of combat"); render(); toast("Beginning of combat: resolve the triggers, then press Attack."); saveLocal(); return; }
  }
  if (S.combat.step === "declare") {
    const cands = S.bf.filter(p => isCreatureP(p) && !p.tapped);
    if (!cands.length) { S.combat.step = "done"; log("combat", { note: "no untapped creatures" }); toast("No untapped creature can attack."); render(); return; }
    const pre = cands.map((p, i) => i).filter(i => !sick(cands[i]));
    const idx = await multiPick(`Attack opponent ${S.target + 1}: choose attackers (tap an opponent to change the target)`, cands.map(p => ident(p)), cands.length, pre, false, null, "Attack");
    if (!idx || !idx.length) { dropSnapshot(); return; }
    const att = idx.map(i => cands[i]);
    att.forEach(p => { if (!(C[ident(p)] || {}).vig) p.tapped = true; });   // vigilance keeps it untapped
    const exalted = S.bf.filter(q => (C[ident(q)] || {}).exalted && !q.frog).length;
    if (att.length === 1 && exalted) { pump(att[0], exalted); log("exalted", { c: permLabel(att[0]), bonus: `+${exalted}/+${exalted}` }); }
    S.combat = { turn: S.turn, step: "damage", attackers: att.map(p => p.uid), opp: S.target };
    log("attack", { attackers: att.map(permLabel), target: `opponent ${S.target + 1}` });
    const items = [];
    for (const p of att) if (ident(p) === KEFKA && !backUp(p) && !p.frog) for (let i = 0, m = mult(p, false); i < m; i++) items.push(trig("kefka", { src: p.uid, attack: true }));
    for (const p of att) if (ident(p) === SHAMAN_TOKEN && !p.frog) items.push(trig("shamanAtk", { src: p.uid }));   // Fable's Goblin Shaman
    for (const p of att) if (ident(p) === KINGPIN && !p.frog) for (let i = 0, m = mult(p, false); i < m; i++) items.push(trig("kingpin", { src: p.uid }));
    items.push(...casualAttack(att));
    if (items.length) await putTriggers(items, "attack triggers");
    render(); saveLocal(); return;
  }
  if (S.combat.step === "damage") {
    const att = S.combat.attackers.map(u => S.bf.find(p => p.uid === u)).filter(p => p && isCreatureP(p));
    const ds = p => ((C[ident(p)] || {}).ds && !backUp(p) && !p.frog) || (S.combat.ds || []).includes(p.uid) || S.dsTurn === S.turn;   // double strike (Fury, Atarka, Akroma's Will) hits twice
    const per = att.map(p => [p, Math.max(0, power(p)) * (ds(p) ? 2 : 1)]);
    const myr = (S.combat.myriad || []).map(u => S.bf.find(q => q.uid === u)).filter(Boolean);
    const dmg = per.reduce((a, [, n]) => a + n, 0);
    S.combat.step = "done";
    const hits = [];
    for (const [p, n] of per) if (n) { dealDamage({ kind: "opp", i: S.combat.opp }, n, ident(p)); hits.push(...casualHit(p, n, S.combat.opp)); }
    for (const q of myr) { const n = Math.max(0, power(q)); if (n) { dealDamage({ kind: "opp", i: q.attacking }, n, "myriad"); hits.push(...casualHit(q, n, q.attacking)); } }
    if (myr.length) S.bf = S.bf.filter(q => !myr.includes(q));   // myriad tokens are exiled at end of combat
    const trampled = per.filter(([p, n]) => n && hasTrample(p)).reduce((a, [, n]) => a + n, 0);
    if (trampled) for (const q of S.bf.filter(q => ident(q) === "Quartzwood Crasher" && !q.frog)) makeTokens([[T_("dinoBeast"), 1]], "Quartzwood Crasher", { setPT: [trampled, trampled] });
    if (S.lifelinkTurn === S.turn && dmg) gainLife(dmg, "lifelink");
    log("combat damage", { amount: dmg, target: `opponent ${S.combat.opp + 1}`, myriad: myr.length || undefined });
    if (hits.length) await putTriggers(hits, "combat damage");
    const rag = att.filter(p => ident(p) === RAGAVAN && !p.frog && power(p) > 0);
    if (rag.length) await putTriggers(rag.flatMap(p => Array.from({ length: mult(p, false) }, () => trig("ragavan", { src: p.uid, opp: S.combat.opp }))), "Ragavan dealt combat damage");
    render(); saveLocal();
  }
}

/* ------------------------------------------------------------------ Nephilim deck: five colours, mana creatures
   Ink-Treader Nephilim copies a spell that targets only it for each other creature, so the cheap
   creature cantrips below each resolve once per creature. Opponents' draws and spells, which the page
   can't see, are buttons on the cards that care about them. */
const LOTHO = "Lotho, Corrupt Shirriff", FOOD = "Food Token", SOLDIER = "Human Soldier Token";
C[FOOD] = { n: FOOD, s: "Food", k: "artifact", c: "", token: 1 };
const OPP_CREATURE = "Opponent's creature";   // a copy of one of the rolled creatures opponents control
C[OPP_CREATURE] = { n: OPP_CREATURE, s: "Opponent's creature", k: "creature", c: "", pt: [2, 2], token: 1 };
C[SOLDIER] = { n: SOLDIER, s: "Human Soldier", k: "creature", c: "W", pt: [1, 1], ty: ["Human", "Soldier"], token: 1 };
/* what each creature-targeting spell does to its target, then the cantrip part */
const TFX = {
  "Aphotic Wisps": { draw: 1, note: "black, fear" }, "Cerulean Wisps": { untap: 1, draw: 1, note: "blue" }, "Charge Through": { draw: 1, note: "trample" },
  "Crimson Wisps": { haste: 1, draw: 1, note: "red" }, "Defiant Strike": { pp: 1, draw: 1 }, "Expedite": { haste: 1, draw: 1 }, "Leap": { draw: 1, note: "flying" },
  "Niveous Wisps": { tap: 1, draw: 1, note: "white" }, "Shadow Rift": { draw: 1, note: "shadow" }, "Viridescent Wisps": { pp: 1, draw: 1, note: "green" },
  "Might of the Meek": { draw: 1, mountainPP: 1, note: "trample" },
  "Ancestors' Aid": { pp: 2, treasure: 1, note: "first strike" }, "Sudden Breakthrough": { pp: 2, treasure: 1, note: "first strike" },
  "Reckless Ransacking": { pp: 1, pump: 2, treasure: 1 },
  "Kari Zev's Expertise": { untap: 1, haste: 1, kari: 1 }, "Heat Shimmer": { copy: "shimmer" }, "Flash Photography": { copy: "photo" }, "Croaking Counterpart": { copy: "frog" },
  "Accelerate": { haste: 1, draw: 1 }, "Ancestral Anger": { anger: 1, draw: 1, note: "trample" }, "Blazing Crescendo": { pp: 2, pump: 1, exile: "next" },
  "Boiling Blood": { draw: 1, note: "attacks this turn if able" }, "Felonious Rage": { pp: 2, haste: 1, dies: DETECTIVE }, "Fists of Flame": { draw: 1, fists: 1, note: "trample" },
  "Haste Magic": { pp: 2, pump: 1, haste: 1, exile: "turn" }, "Otherworldly Outburst": { pp: 1, dies: HORROR }, "Renegade Tactics": { draw: 1, note: "can't block this turn" },
  "Stun": { draw: 1, note: "can't block this turn" }, "Siege Smash": { pp: 1, pump: 2, note: "trample" }, "Titan's Strength": { pp: 2, pump: 1, scry: 1 },
  "Spark of Creativity": { spark: 1 }, "Bond of Passion": { untap: 1, haste: 1, steal: 1, bond: 1 }, "Involuntary Employment": { untap: 1, haste: 1, steal: 1, treasure: 1 },
  "Press into Service": { untap: 1, haste: 1, steal: 1, support: 2 }, "Traitorous Greed": { untap: 1, haste: 1, steal: 1, mana: 2 },
};
async function chooseCreature(name, kind) {
  const mine = S.bf.filter(p => kind === "permanent" ? true : isCreatureP(p));
  const opts = mine.map(p => ({ t: { kind: "perm", uid: p.uid, label: short(ident(p)) }, label: `${permLabel(p)}${isCreatureP(p) ? ` · ${power(p)}/${toughness(p)}` : ""}${p.tapped ? " (tapped)" : ""}` }));
  opts.push({ t: { kind: "other" }, label: `An opponent's ${kind}` });
  let picked = opts.find(o => o.t.kind === "perm" && [INK, ZADA].includes(ident(S.bf.find(q => q.uid === o.t.uid)))) || opts[0];
  const wrap = document.createElement("div"); wrap.className = "picklist";
  opts.forEach(o => { const b = document.createElement("button"); b.className = "pick" + (o === picked ? " sel" : "") + (o.t.kind === "perm" ? " mine" : ""); b.textContent = o.label; b.onclick = () => { picked = o; [...wrap.children].forEach(x => x.classList.remove("sel")); b.classList.add("sel"); }; wrap.append(b); });
  pendingArt = name;
  await openSheet(`${short(name)}: target which ${kind}?`, wrap, [["Target it", "go", "primary"]]);
  return picked.t;
}
/* name an opponent's permanent for a copy effect: any card the page knows, or a new one with its type */
async function nameOppPermanent(source, kind, verb = "copy", okLabel = "Make the token") {
  const known = Object.values(C).filter(c => !c.token && (kind !== "creature" || c.k === "creature")).map(c => c.n).sort();
  const box = document.createElement("div"); box.className = "form";
  const kinds = kind === "creature" ? ["creature"] : ["creature", "artifact", "enchantment", "land", "planeswalker"];
  box.innerHTML = `<label for="ocName">Which card? Start typing</label><input id="ocName" list="ocList" autocomplete="off" placeholder="e.g. ${kind === "creature" ? "Dockside Extortionist" : "Sol Ring"}">
    <datalist id="ocList">${known.map(n => `<option value="${esc(n)}">`).join("")}</datalist>
    <p class="info" style="margin:0">For a card the playtester doesn't know, set its type${kind === "creature" ? "" : " (and power and toughness for a creature)"}:</p>
    <label for="ocKind">Type</label><select id="ocKind">${kinds.map(k => `<option>${k}</option>`).join("")}</select>
    <label for="ocPT">Power/toughness</label><input id="ocPT" value="2/2" inputmode="numeric">`;
  pendingArt = source;
  const v = await openSheet(`${short(source)}: ${verb} which of your opponent's ${kind === "creature" ? "creatures" : "permanents"}?`, box, [[okLabel, "go", "primary"], ["Skip", null]]);
  const n = v === "go" && $("ocName").value.trim();
  if (!n) return null;
  const hit = known.find(x => x.toLowerCase() === n.toLowerCase());
  if (hit) return hit;
  const k = $("ocKind").value, pt = ($("ocPT").value.match(/(\d+)\s*\/\s*(\d+)/) || [0, 2, 2]).slice(1).map(Number);
  const card = { n, s: n, k, c: "", manual: 1, ...(k === "creature" ? { pt } : {}) };
  C[n] = card; S.extraCards = { ...(S.extraCards || {}), [n]: card };   // kept with the game so undo and reloads know it
  return n;
}
/* gain control of an opponent's permanent until end of turn: it sits on your side untapped with haste, then goes back
   (temp), and it never goes to your graveyard (oppCard). Taking control isn't entering, so no ETB. */
async function borrow(source, name, kind) {
  const n = name || await nameOppPermanent(source, kind, "gain control of", "Take it");
  if (!n) return null;
  const b = { uid: S.nextId++, name: n, tapped: false, etbTurn: S.turn, hasteTurn: S.turn, temp: true, oppCard: true, borrowed: true };
  S.bf.push(b);
  log("control", { c: short(n), from: "an opponent", until: "end of turn", by: short(source) });
  return b;
}
function tokenCopy(p, extra = {}) {
  const t = { uid: S.nextId++, name: ident(p), copyOf: ident(p), token: true, tapped: false, etbTurn: S.turn, ...extra };
  if (backUp(p)) t.copyBack = true;
  S.bf.push(t); noteEnter(t);
  for (let k = 1; k < tokenMult(); k++) { const t2 = { ...t, uid: S.nextId++ }; S.bf.push(t2); noteEnter(t2); }   // Parallel Lives
  return t;
}
/* one resolution of a creature-targeting spell; a target that left means the spell does nothing */
async function targetFx(name, it) {
  const fx = TFX[name], t = it.target || { kind: "other" };
  if (name === "Siege Smash" && it.mode === "art") {
    const a = await pickPerm("Siege Smash: destroy which artifact?", S.bf.filter(isArtifactP), "Destroy mine", "An opponent's artifact", name, true);
    if (a && a !== "opp") leaveBf(a, "die", name); else log("effect", { c: "Siege Smash", note: a ? "destroyed an opponent's artifact" : "no target" });
    return;
  }
  const p = t.kind === "perm" ? S.bf.find(q => q.uid === t.uid) : null;
  const bond = async () => { if (fx.bond) dealDamage(it.target2 || await chooseTarget("Bond of Passion: 2 damage to any other target", 2, null, t), 2, name); };
  if (t.kind === "perm" && !p) { log("fizzle", { c: short(name), note: `${t.label} is gone` }); await bond(); return; }   // the other target still takes its damage
  const ev = { c: short(name), target: p ? permLabel(p) : "an opponent's creature" };
  if (p) {
    if (fx.untap) p.tapped = false;
    if (fx.tap) p.tapped = true;
    if (fx.haste) p.hasteTurn = S.turn;
    if (fx.dies) (p.dieFx = p.dieFx || []).push({ turn: S.turn, token: fx.dies, from: name });   // when it dies this turn, a token
    const pp = (fx.pp || 0) + (fx.mountainPP && S.bf.some(q => landTypesP(q).includes("M")) ? 1 : 0) + (fx.anger ? 1 + S.gy.filter(n => n === name).length : 0);
    if (pp) p.ppump = { turn: S.turn, n: ppumpOf(p) + pp };
    if (fx.pump) pump(p, fx.pump);
    if (fx.copy) {
      const tok = tokenCopy(p, fx.copy === "shimmer" ? { temp: true, hasteTurn: S.turn } : fx.copy === "frog" ? { setPT: [1, 1] } : {});
      ev.token = short(ident(p)) + (fx.copy === "frog" ? " (1/1 Frog)" : fx.copy === "shimmer" ? " (haste, exiled at end step)" : "");
      render(); await tokenEtb([tok], ident(p), name);
    }
  } else if (fx.copy) {   // the page doesn't know the opponent's board: Ink-Treader's copies make a plain token, a spell you aim yourself asks
    const n = t.ink ? OPP_CREATURE : await nameOppPermanent(name, C[name].tgt);
    if (n) {
      const extra = fx.copy === "shimmer" ? { temp: true, hasteTurn: S.turn } : fx.copy === "frog" ? { setPT: [1, 1] } : {};
      const tok = { uid: S.nextId++, name: n, copyOf: n, token: true, tapped: false, etbTurn: S.turn, ...extra };
      S.bf.push(tok);
      ev.token = short(n) + " (an opponent's)";
      render(); await tokenEtb([tok], n, name);
    } else ev.note = "copied an opponent's permanent by hand";
  }
  if (fx.note) ev.gains = fx.note;
  if (fx.steal && !p) {   // their creature joins your side, untapped and hasty, until end of turn
    const b = await borrow(name, t.ink ? OPP_CREATURE : null, "creature");
    ev.note = b ? `you control ${short(b.name)} until end of turn` : "you control an opponent's creature until end of turn: play it by hand";
  }
  if (fx.exile) { const x = S.lib.shift(); if (x) { S.ex.push({ n: x, play: true, until: fx.exile === "next" ? S.turn + 1 : S.turn }); ev.exiled = short(x); } }
  if (fx.spark) await sparkOf(name, p, ev);
  if (fx.mana) {   // one colour for every copy of the same spell on this stack
    const keep = S.manaAuto && S.manaAuto.name === name && S.manaAuto.turn === S.turn && S.stack.some(x => x.name === name) ? S.manaAuto.col : null;
    const col = keep || await chooseColor(`${short(name)}: two mana of which colour?`, IDENT || COLORS, name) || "R";
    S.manaAuto = { name, turn: S.turn, col };
    addMana(col, fx.mana); ev.mana = col + fx.mana;
  }
  log("effect", ev);
  if (fx.treasure) addTreasure(fx.treasure);
  if (fx.draw) draw(fx.draw, short(name));
  if (fx.fists && p && S.bf.includes(p)) { p.ppump = { turn: S.turn, n: ppumpOf(p) + S.turnStats.draws }; log("effect", { c: short(name), power: `+${S.turnStats.draws}/+0 (cards drawn this turn)` }); }
  if (fx.scry) await scry(name);
  await bond();
  if (fx.support && it.kind === "spell") {   // support 2 on the spell itself, not its copies
    const mine = S.bf.filter(q => isCreatureP(q) && q !== p);
    const idx = mine.length ? await multiPick("Press into Service: support 2. A +1/+1 counter on up to two other creatures", mine.map(q => q.name), 2, [], false, name, "Put the counters") : null;
    for (const i of idx || []) { mine[i].counters = (mine[i].counters || 0) + 1; }
    if (idx && idx.length) log("support", { c: "Press into Service", on: idx.map(i => permLabel(mine[i])) });
  }
  if (fx.kari) {   // may cast a spell with mana value 2 or less from hand for free
    const ok = S.hand.filter(n => C[n] && C[n].k !== "land" && (C[n].mv || 0) <= 2);
    if (ok.length) {
      const n = await pickName("Kari Zev's Expertise: cast a spell with mana value 2 or less for free?", ok, ok[0], "Cast it free", name, true);
      if (n) await cast(n, "hand", { free: true, alt: "Kari Zev's Expertise", noSnap: true });
    }
  }
}
/* Ink-Treader Nephilim: copy the spell for each other creature it could target */
async function inkCopies(it) {
  const ink = S.bf.find(q => q.uid === it.src);
  const mine = S.bf.filter(q => q.uid !== it.src && (C[it.name].tgt === "permanent" ? isCreatureP(q) : isCreatureP(q)));
  if (it.eff === "zada") {   // Zada: only creatures you control
    for (const q of mine) S.stack.push({ id: S.nextId++, kind: "copy", name: it.name, mode: it.mode, target: { kind: "perm", uid: q.uid, label: short(ident(q)) } });
    S.turnStats.copies += mine.length;
    log("Zada", { c: short(it.name), copies: mine.length, zadaGone: ink ? undefined : true });
    toast(`Zada: ${mine.length} cop${mine.length === 1 ? "y" : "ies"} of ${short(it.name)}, one for each other creature you control.`, "win");
    await copyMagecraft(mine.length, it.name);
    return;
  }
  const board = oppBoard(), alive = aliveOpps();
  const opp = alive.reduce((a, i) => a + board.n[i], 0);
  for (const q of mine) S.stack.push({ id: S.nextId++, kind: "copy", name: it.name, target: { kind: "perm", uid: q.uid, label: short(ident(q)) } });
  for (let i = 0; i < opp; i++) S.stack.push({ id: S.nextId++, kind: "copy", name: it.name, target: { kind: "other", ink: true } });
  S.turnStats.copies += mine.length + opp;
  log("Ink-Treader Nephilim", { c: short(it.name), copies: mine.length + opp, yours: mine.length, opponents: alive.map(i => board.n[i]).join("+"), inkGone: ink ? undefined : true });
  toast(`Ink-Treader: ${mine.length + opp} cop${mine.length + opp === 1 ? "y" : "ies"} of ${short(it.name)}, ${mine.length} for your creatures and ${opp} for opponents' (${alive.map(i => board.n[i]).join(" + ")}).`, "win");
  await copyMagecraft(mine.length + opp, it.name);
}
/* copying an instant or sorcery triggers magecraft (Storm-Kiln Artist, Archmage Emeritus) once per copy */
async function copyMagecraft(k, name) {
  const mc = [];
  for (let i = 0; i < k; i++) mc.push(...magecraftItems());
  await putTriggers(mc, `${k} cop${k === 1 ? "y" : "ies"} of ${short(name)}`);
}
/* opponents' creatures, which the page doesn't track: rolled once a turn (0 to 4 each, 1.65 on average)
   so every spell that turn sees the same boards */
const OPP_CREATURES = [[0, 20], [1, 30], [2, 25], [3, 15], [4, 10]];
function oppBoard() {
  if (S.oppBoard && S.oppBoard.turn === S.turn) return S.oppBoard;
  const roll = () => { let r = rnd() * 100; for (const [k, w] of OPP_CREATURES) { if (r < w) return k; r -= w; } return 0; };
  S.oppBoard = { turn: S.turn, n: S.opp.map(() => roll()) };
  log("opponents' creatures", { rolled: S.oppBoard.n.join(", ") });
  return S.oppBoard;
}
/* put a creature from the library onto the battlefield (Chord, Green Sun's Zenith, Nature's Rhythm, Eldritch Evolution) */
async function creatureToBf(source, maxMv, ok = () => true) {
  const pool = [...new Set(S.lib.filter(n => cardTypes(n).includes("creature") && (C[n].mv || 0) <= maxMv && ok(n)))].sort((a, b) => short(a).localeCompare(short(b)));
  const n = pool.length ? await pickName(`${short(source)}: put a creature with mana value ${maxMv} or less onto the battlefield`, pool, pool[0], "Put it in", source) : null;
  shuffle(S.lib);
  if (!n) { log("tutor", { c: short(source), found: "nothing", max: maxMv }); return; }
  S.lib.splice(S.lib.indexOf(n), 1); shuffle(S.lib);
  log("tutor", { c: short(source), found: short(n), to: "battlefield", max: maxMv });
  if (isLandCard(n)) enterLand(n); else await enterBf(n);   // Dryad Arbor
}
async function nephSpell(name, it) {
  if (name === "Chord of Calling" || name === "Nature's Rhythm") await creatureToBf(name, it.x || 0);
  else if (name === "Green Sun's Zenith") await creatureToBf(name, it.x || 0, n => cardColors(n).includes("G"));
  else if (name === "Eldritch Evolution") await creatureToBf(name, it.maxMv || 2);
  else if (name === "Silence" || name === "Orim's Chant") {
    const note = name === "Silence" ? "your opponents can't cast spells this turn" : `target player can't cast spells this turn${it.kicked ? "; creatures can't attack" : ""}`;
    log("effect", { c: short(name), note }); toast(`${short(name)}: ${note}.`, "win");
  }
}
const NEPH_SPELLS = ["Chord of Calling", "Nature's Rhythm", "Green Sun's Zenith", "Eldritch Evolution", "Silence", "Orim's Chant"];
/* Gleaming Splendor's {2}{W}: two target players each draw. Aimed at two opponents with Smothering Tithe out it makes
   Treasures and decks them, so it can repeat until it can't be paid or nobody is left to draw */
async function gleamingSplendor() {
  const alive = aliveOpps();
  const players = [{ id: "me", label: "You" }, ...alive.map(i => ({ id: i, label: `Opponent ${i + 1} · library ${S.opp[i].lib}` }))];
  const pre = alive.length >= 2 ? [S.target, ...alive.filter(i => i !== S.target)].filter(i => alive.includes(i)).slice(0, 2) : ["me", ...alive.slice(0, 1)];
  const box = document.createElement("div"); box.className = "form";
  box.innerHTML = `<p class="info" style="margin:0">Pick two players to draw a card each.</p>` +
    players.map(pl => `<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" class="gsT" value="${pl.id}" ${pre.includes(pl.id) ? "checked" : ""}> ${esc(pl.label)}</label>`).join("") +
    `<label for="gsN">Activate how many times? (it stops when you can't pay or a target runs out of cards)</label><input id="gsN" type="number" min="1" value="1" inputmode="numeric">
    <label for="gsPay">Do opponents pay {2} for Smothering Tithe?</label><select id="gsPay"><option value="ask">Ask me each time</option><option value="never">Never</option><option value="sometimes">Sometimes (${Math.round(OPP_SIM.pay["Smothering Tithe"] * 100)}%)</option></select>`;
  pendingArt = "Gleaming Splendor";
  const open = openSheet("Gleaming Splendor: {2}{W}, two target players each draw a card", box, [["Activate", "go", "primary"], ["Cancel", null]]);
  $("gsPay").value = S.tithePay || "ask";
  if ((await open) !== "go") return false;
  const targets = [...document.querySelectorAll(".gsT:checked")].map(x => x.value === "me" ? "me" : +x.value);
  if (targets.length !== 2) { toast("Gleaming Splendor needs exactly two target players.", "bad"); return false; }
  S.tithePay = $("gsPay").value;
  const n = Math.max(1, Math.floor(+$("gsN").value || 1));
  const t0 = S.treasures;
  let done = 0, stop = `activated ${n} time${n === 1 ? "" : "s"}`;
  for (; done < n; done++) {
    if (targets.some(t => t !== "me" && S.opp[t].lib <= 0)) { stop = "a target has no cards left"; break; }
    const pay = autoPay({ g: 2, W: 1 }, false);
    if (!pay.ok) { stop = "out of mana"; break; }
    if (n === 1) { log("Gleaming Splendor", { tapped: pay.tapped }); await pushAbility("abGleam", { targets }); return true; }   // one activation waits on the stack
    for (const t of targets) { if (t === "me") draw(1, "Gleaming Splendor"); else await oppDrew(t, "Gleaming Splendor"); }   // the repeat is a shortcut
  }
  log("Gleaming Splendor", { activations: done, targets: targets.map(t => t === "me" ? "you" : `opponent ${t + 1}`), stop, treasures: S.treasures - t0 });
  if (!done) { toast(`Gleaming Splendor: ${stop === "out of mana" ? "its ability costs {2}{W}" : stop}.`, "bad"); return false; }
  toast(`Gleaming Splendor: ${done} activation${done === 1 ? "" : "s"} (${stop}). Treasures ${S.treasures - t0 >= 0 ? "+" : ""}${S.treasures - t0}.`, "win");
  render(); saveLocal();
  return true;
}
/* an opponent draws: Smothering Tithe, Tataru Taru's Secretary and Gleaming Splendor care */
async function oppDrew(i, why) {
  S.oppDraws = S.oppDraws && S.oppDraws.turn === S.turn ? S.oppDraws : { turn: S.turn, n: [0, 0, 0] };
  S.oppDraws.n[i]++;
  const o = S.opp[i]; if (o.lib > 0) o.hand++; o.lib = Math.max(0, o.lib - 1);
  log("opponent draws", { opp: i + 1, why, nth: S.oppDraws.n[i], library: o.lib });
  if (!o.lib) toast(`Opponent ${i + 1} has no cards left in their library.`, "win");
  for (const p of S.bf.filter(q => ident(q) === "Smothering Tithe")) {
    let paid;   // S.tithePay: "ask" (default), "never" or "sometimes" (the opponents'-turn odds)
    if ((S.tithePay || "ask") === "ask") {
      pendingArt = "Smothering Tithe";
      paid = (await openSheet(`Smothering Tithe: does opponent ${i + 1} pay {2}?`, null, [["They don't: Treasure", "no", "primary"], ["They pay", "pay"]])) === "pay";
    } else paid = S.tithePay === "sometimes" && rnd() < OPP_SIM.pay["Smothering Tithe"];
    if (!paid) { addTreasure(1); log("Smothering Tithe", { treasures: 1 }); } else log("Smothering Tithe", { note: `opponent ${i + 1} paid {2}` });
  }
  if (S.bf.some(q => ident(q) === "Tataru Taru" && !q.frog) && S.tataruTurn !== S.turn) {   // it's never their turn while you goldfish
    S.tataruTurn = S.turn; S.tTreasures = (S.tTreasures || 0) + 1; log("Tataru Taru", { treasure: "tapped" });
  }
  if (S.oppDraws.n[i] === 2) for (const p of S.bf.filter(q => ident(q) === "Gleaming Splendor")) { addTreasure(1); log("Gleaming Splendor", { treasures: 1, opp: i + 1 }); }
}
async function recruit(source) {   // draw, discard; a nonland discard makes a 1/1 Human Soldier
  draw(1, short(source));
  if (!S.hand.length) return;
  const n = await pickName(`${short(source)}: recruit. Discard a card`, S.hand, S.hand[S.hand.length - 1], "Discard it", source) || S.hand[S.hand.length - 1];
  S.hand.splice(S.hand.indexOf(n), 1); toGy(n);
  const land = (C[n] || {}).k === "land";
  if (!land) S.bf.push({ uid: S.nextId++, name: SOLDIER, token: true, tapped: false, etbTurn: S.turn });
  log("recruit", { c: short(source), discarded: short(n), soldier: !land || undefined });
}
async function resolveNephTrigger(it) {
  const e = it.eff;
  if (e === "ink" || e === "zada") await inkCopies(it);
  else if (e === "lotho") { S.life -= 1; addTreasure(1); log("Lotho", { note: "second spell this turn", life: -1, treasures: 1 }); toast("Lotho: you lost 1 life and made a Treasure.", "win"); }
  else if (e === "seeker") {
    const pool = [...new Set(S.lib.filter(n => isSpell(n) && (C[n].mv || 0) <= 2))].sort((a, b) => short(a).localeCompare(short(b)));
    const n = pool.length ? await pickName("Spellseeker: find an instant or sorcery with mana value 2 or less", pool, pool[0], "Take it", "Spellseeker") : null;
    if (n) { S.lib.splice(S.lib.indexOf(n), 1); S.hand.push(n); }
    shuffle(S.lib); log("tutor", { c: "Spellseeker", found: n ? short(n) : "nothing" });
  } else if (e === "epochal") {
    const pool = [...new Set(S.lib.filter(n => (C[n].ty || []).includes("Nephilim")))];
    const n = pool.length ? await pickName("Nephilim Epochal: find a Nephilim card", pool, pool[0], "Take it", EPOCHAL) : null;
    if (n) { S.lib.splice(S.lib.indexOf(n), 1); S.hand.push(n); }
    shuffle(S.lib); log("tutor", { c: "Nephilim Epochal", found: n ? short(n) : "nothing" });
  } else if (e === "tataru") {
    draw(1, "Tataru Taru");
    pendingArt = "Tataru Taru";
    const v = await openSheet(`Tataru Taru: does opponent ${S.target + 1} draw a card?`, null, [["They draw", "yes", "primary"], ["They don't", null]]);
    if (v === "yes") await oppDrew(S.target, "Tataru Taru");
  } else await resolveQTrigger(it);
}

/* ------------------------------------------------------------------ Q deck: mono-red storm
   Q, Stacking the Deck exiles a nonland card you can copy for a card from your hand; wheels refill the hand,
   rituals and cost reducers pay for the copies, and Grapeshot, Aetherflux Reservoir or Kiki-Jiki finish.
   What the page can't see (opponents' lands, their choices, the cards Ragavan steals) you fill in. */
const Q_SPELLS = ["Abrade", "Chaos Warp", "Inner Fire", "Mana Geyser", "Past in Flames", "Shatterskull Smashing // Shatterskull, the Hammer Pass",
  "Sundering Eruption // Volcanic Fissure", "Tibalt's Trickery", "Valakut Awakening // Valakut Stoneforge", "Wheel of Misfortune"];
const PERM_KINDS = ["creature", "artifact", "enchantment", "land", "planeswalker", "battle"];
function playerWord(who) { return who === "me" ? "your" : `opponent ${+who + 1}'s`; }
/* Ruby Medallion and Cloud Key take {1} off the generic part of the spells they cover */
function costReduction(name) {
  let r = 0;
  for (const p of S.bf) {
    if (p.frog) continue;
    if (ident(p) === "Ruby Medallion" && cardColors(name).includes("R")) r++;
    else if (ident(p) === "Sapphire Medallion" && cardColors(name).includes("U")) r++;
    else if (ident(p) === "Cloud Key" && p.keyType && cardTypes(name).includes(p.keyType)) r++;
  }
  return r;
}
function needled(n) { return S.bf.some(q => ident(q) === "Pithing Needle" && q.named === n); }
/* Q enters: shuffle, exile from the top until a nonland card; that card gains the copy ability */
function qExile() {
  shuffle(S.lib);
  const lands = [];
  let hit = null;
  while (S.lib.length) { const x = S.lib.shift(); if ((C[x] || {}).k === "land") { lands.push(x); S.ex.push({ n: x }); } else { hit = x; break; } }
  if (hit) S.ex.push({ n: hit, q: true });
  log("Q", { exiled: [...lands, ...(hit ? [hit] : [])].map(short), copyable: hit ? short(hit) : "nothing" });
  if (hit) toast(`Q exiled ${short(hit)}${lands.length ? ` after ${lands.length} land${lands.length === 1 ? "" : "s"}` : ""}. Open your exile to copy it for a card from your hand.`, "win");
}
/* the exiled card's ability: exile a card from your hand, then a copy of it may be cast */
async function qActivate(name) {
  if (needled(name)) { toast(`Pithing Needle names ${short(name)}, so its copy ability can't be activated.`, "bad"); return; }
  if (!S.hand.length) { toast("Q's ability needs a card in your hand to exile.", "warn"); return; }
  snapshotUndo();
  const x = await pickName(`${short(name)} (Q): exile which card from your hand?`, S.hand, S.hand[S.hand.length - 1], "Exile it", name);
  if (!x) { dropSnapshot(); return; }
  S.hand.splice(S.hand.indexOf(x), 1); S.ex.push({ n: x });
  log("Q", { exiled: short(x), copying: short(name) });
  await pushAbility("abQ", { name });
  render(); saveLocal();
}
/* a shortcut: one card at a time, each copy cast and its stack resolved before the next */
async function qRepeat(name) {
  if (needled(name)) { toast(`Pithing Needle names ${short(name)}, so its copy ability can't be activated.`, "bad"); return; }
  if (!S.hand.length) { toast("Q's ability needs cards in your hand to exile.", "warn"); return; }
  const idx = await multiPick(`${short(name)} (Q): exile which cards? Each one casts a copy`, S.hand, S.hand.length, [], false, name, "Exile and cast copies");
  if (!idx || !idx.length) return;
  const picks = idx.map(i => S.hand[i]);
  snapshotUndo();
  const before = metrics(), base = S.stack.length;
  let casts = 0, stop = `exiled ${picks.length} card${picks.length === 1 ? "" : "s"}`;
  quiet = true;
  try {
    for (const x of picks) {
      if (!S.hand.includes(x)) continue;   // a wheel took it
      S.hand.splice(S.hand.indexOf(x), 1); S.ex.push({ n: x });
      if (!(await cast(name, "qcopy", { noSnap: true, quietFail: true }))) { takeExile(x); S.hand.push(x); stop = "not enough mana for the next copy"; break; }   // you wouldn't have activated it
      log("Q", { exiled: short(x), copying: short(name) });
      casts++;
      let g = 0; while (S.stack.length > base && g++ < 800) await resolveItem(S.stack.pop());
    }
  } finally { quiet = false; S.repeatTarget = null; }
  const d = deltaOf(before, metrics());
  log("repeat", { c: "Q: " + short(name), casts, stop, net: fmtDelta(d) });
  toast(`Q cast ${casts} cop${casts === 1 ? "y" : "ies"} of ${short(name)} (${stop}). Net: ${fmtDelta(d)}.`, "win");
  render(); saveLocal();
}
/* each player discards their hand, then draws seven; opponents' hands are counts */
async function wheelHands(source, who = { me: true, opps: aliveOpps() }) {
  if (who.me) { const old = S.hand.splice(0); toGy(...old); log("discard", { c: short(source), cards: old.map(short) }); draw(7, short(source)); }
  const watch = S.bf.some(q => ["Smothering Tithe", "Tataru Taru", "Gleaming Splendor"].includes(ident(q)));
  for (const i of who.opps) {
    const o = S.opp[i]; o.hand = 0;
    for (let k = 0; k < 7 && o.lib > 0; k++) { if (watch) await oppDrew(i, short(source)); else { o.lib--; o.hand++; } }
  }
  log("wheel", { c: short(source), you: who.me || undefined, opponents: who.opps.map(i => i + 1).join(", ") || "none" });
}
/* Grapeshot's storm copies: how many at each opponent (or their creatures); the rest go at the targeted opponent */
async function aimStormCopies(it) {
  const n = it.count, dmg = C[it.name].burn, alive = aliveOpps();
  const order = [S.target, ...alive.filter(i => i !== S.target)].filter(i => alive.includes(i));
  const counts = {}; let left = n;
  for (const i of order) { const k = Math.min(left, Math.ceil(Math.max(0, S.opp[i].life) / dmg)); counts[i] = k; left -= k; }
  if (left && order.length) counts[order[0]] += left;
  if (!quiet && alive.length) {
    const box = document.createElement("div"); box.className = "form";
    box.innerHTML = `<p class="info" style="margin:0">${n} cop${n === 1 ? "y" : "ies"}, ${dmg} damage each. Copies you don't place go at opponent ${S.target + 1}.</p>` +
      alive.map(i => `<label for="aim${i}">Opponent ${i + 1} · ${S.opp[i].life} life</label><input id="aim${i}" type="number" min="0" value="${counts[i] || 0}" inputmode="numeric">`).join("") +
      `<label for="aimOther">An opponent's creature or planeswalker</label><input id="aimOther" type="number" min="0" value="0" inputmode="numeric">`;
    pendingArt = it.name;
    await openSheet(`${short(it.name)}: aim the storm copies`, box, [["Aim them", "go", "primary"]]);
    for (const i of alive) counts[i] = Math.max(0, Math.floor(+$("aim" + i).value || 0));
    counts.other = Math.max(0, Math.floor(+$("aimOther").value || 0));
  }
  const out = [];
  for (const i of alive) for (let k = 0; k < (counts[i] || 0) && out.length < n; k++) out.push({ kind: "opp", i });
  for (let k = 0; k < (counts.other || 0) && out.length < n; k++) out.push({ kind: "other" });
  while (out.length < n) out.push({ kind: "opp", i: S.target });
  log("storm aim", { c: short(it.name), targets: alive.map(i => `opponent ${i + 1}: ${out.filter(t => t.kind === "opp" && t.i === i).length}`).join(", ") });
  return out.reverse();   // the last copy pushed resolves first
}
/* damage divided as you choose: your creatures (and Ral) get what you type, the rest goes to opponents' creatures and planeswalkers */
async function divideDamage(source, total, title) {
  const mine = S.bf.filter(q => isCreatureP(q) || isRalPW(q));
  if (!mine.length || !total) return total;
  const box = document.createElement("div"); box.className = "form";
  box.innerHTML = `<p class="info" style="margin:0">${total} damage to divide. Whatever you don't give your own goes to opponents' creatures and planeswalkers.</p>` +
    mine.map(p => `<label for="dv${p.uid}">${esc(permLabel(p))}${isCreatureP(p) ? ` · ${power(p)}/${toughness(p)}` : ""}</label><input id="dv${p.uid}" type="number" min="0" value="0" inputmode="numeric">`).join("");
  pendingArt = source;
  await openSheet(title, box, [["Deal it", "go", "primary"]]);
  let left = total;
  for (const p of mine) { const d = Math.min(left, Math.max(0, Math.floor(+(($("dv" + p.uid) || {}).value) || 0))); if (d) { left -= d; damagePerm(p, d, source); } }
  return left;
}
/* Sensei's Divining Top: put the top cards back in the order you set */
async function arrangeTop(k, source) {
  const list = S.lib.slice(0, k);
  if (list.length < 2) { log(short(source), { saw: list.map(short) }); return; }
  const wrap = document.createElement("div"); wrap.className = "orderlist";
  const mk = (label, disabled, fn, aria) => { const b = document.createElement("button"); b.className = "mini"; b.textContent = label; b.disabled = disabled; b.setAttribute("aria-label", aria); b.onclick = fn; return b; };
  const paint = () => {
    wrap.innerHTML = `<p class="info">The top row goes on top of your library.</p>`;
    list.forEach((n, i) => {
      const row = document.createElement("div"); row.className = "orow";
      row.innerHTML = `<span class="onum">${i + 1}</span>${hasArt(n) ? `<img class="othumb" src="${IMG[n].f}" alt="">` : ""}<span class="olab">${esc(short(n))}</span>`;
      row.append(mk("↑", i === 0, () => { [list[i - 1], list[i]] = [list[i], list[i - 1]]; paint(); }, "Move up"), mk("↓", i === list.length - 1, () => { [list[i + 1], list[i]] = [list[i], list[i + 1]]; paint(); }, "Move down"));
      wrap.append(row);
    });
  };
  paint();
  pendingArt = source;
  await openSheet(`${short(source)}: put the top ${list.length} back in any order`, wrap, [["Put them back", "go", "primary"]]);
  S.lib.splice(0, list.length, ...list);
  log(short(source), { order: list.map(short) });
}
/* Saga chapters: Urza's Saga gains its abilities and finds a cheap artifact; Fable makes a Goblin, loots, then flips */
async function sagaChapter(it) {
  const p = S.bf.find(q => q.uid === it.src);
  if (it.name === KYOSHI) return kyoshiChapter(it, p);
  if (it.name === WELCOME) return welcomeChapter(it, p);
  if (it.name === URZA_SAGA) {
    if (it.ch === 1) { if (p) p.sagaMana = true; log("Urza's Saga", { chapter: "I", note: "taps for {C}" }); }
    else if (it.ch === 2) { if (p) p.sagaConstruct = true; log("Urza's Saga", { chapter: "II", note: "{2}, {T}: create a Construct" }); toast("Urza's Saga: tap it and pay {2} to make a Construct.", "win"); }
    else {
      const pool = [...new Set(S.lib.filter(n => cardTypes(n).includes("artifact") && ["0", "1"].includes((C[n] || {}).c)))];
      const n = pool.length ? await pickName("Urza's Saga: put an artifact with mana cost {0} or {1} onto the battlefield", pool, pool[0], "Put it in", URZA_SAGA) : null;
      shuffle(S.lib);
      log("tutor", { c: "Urza's Saga", found: n ? short(n) : "nothing", to: n ? "battlefield" : undefined });
      if (n) { S.lib.splice(S.lib.indexOf(n), 1); await enterBf(n); }
      if (p && S.bf.includes(p)) leaveBf(p, "die", "its last chapter");
    }
    return;
  }
  if (it.ch === 1) { S.bf.push({ uid: S.nextId++, name: SHAMAN_TOKEN, token: true, tapped: false, etbTurn: S.turn }); log("Fable", { chapter: "I", token: "2/2 Goblin Shaman (a Treasure each time it attacks)" }); }
  else if (it.ch === 2) {
    const idx = S.hand.length ? await multiPick("Fable chapter II: discard up to two cards, then draw that many", S.hand, Math.min(2, S.hand.length), [], false, FABLE, "Discard and draw") : null;
    const gone = (idx || []).map(i => S.hand[i]);
    for (const n of gone) { S.hand.splice(S.hand.indexOf(n), 1); toGy(n); }
    log("Fable", { chapter: "II", discarded: gone.map(short) });
    if (gone.length) draw(gone.length, "Fable");
  } else if (p && S.bf.includes(p)) {
    const np = { uid: S.nextId++, name: FABLE, tapped: false, flipped: true, etbTurn: S.turn };   // exiled and returned: a new creature, summoning sick
    S.bf.splice(S.bf.indexOf(p), 1, np);
    log("transform", { c: "Fable", to: "Reflection of Kiki-Jiki" });
    toast("Reflection of Kiki-Jiki: {1}, {T} copies another nonlegendary creature (from next turn, it entered now).", "win");
  }
}
/* Zealous Conscripts: untap one of yours (and give it haste); a token copy untapping Kiki-Jiki is the infinite loop */
async function conscriptsEtb(it) {
  const src = S.bf.find(q => q.uid === it.src);
  const kiki = q => ident(q) === KIKI && !backUp(q);
  const perms = [...S.bf].sort((a, b) => kiki(b) - kiki(a) || (ident(b) === FABLE && backUp(b)) - (ident(a) === FABLE && backUp(a)));
  const t = await pickPerm("Zealous Conscripts: gain control of which permanent until end of turn? Untap it, it gains haste", perms, "Untap mine", "An opponent's permanent", CONSCRIPTS);
  if (t === "opp") { const b = await borrow(CONSCRIPTS, null, "permanent"); if (!b) log("Zealous Conscripts", { note: "you control an opponent's permanent until end of turn: play it by hand" }); return; }
  if (!t) { log("Zealous Conscripts", { note: "no target" }); return; }
  t.tapped = false; t.hasteTurn = S.turn;
  log("Zealous Conscripts", { untapped: permLabel(t), haste: true });
  if (src && src.token && kiki(t)) S.pendingWin = { key: "kiki", method: "Kiki-Jiki + Zealous Conscripts",
    why: "A Zealous Conscripts token untapped Kiki-Jiki: Kiki copies Conscripts again and again, so you make infinite hasty attackers",
    note: `Kiki-Jiki + Zealous Conscripts on turn ${S.turn}.` };
}
/* Ragavan connects: a Treasure, and the top card of that library is exiled; name it if you want to cast it this turn */
async function ragavanHit(it) {
  addTreasure(1);
  const o = S.opp[it.opp]; if (o.lib > 0) o.lib--;
  const known = [...new Set(Object.values(C).filter(c => !c.token && c.k !== "land").map(c => c.n))].sort();
  const box = document.createElement("div"); box.className = "form";
  box.innerHTML = `<p class="info" style="margin:0">A Treasure, and the top card of opponent ${it.opp + 1}'s library is exiled. You may cast it this turn.</p>
    <label for="ragName">Which card was it? (optional)</label><input id="ragName" list="ragList" autocomplete="off"><datalist id="ragList">${known.map(n => `<option value="${esc(n)}">`).join("")}</datalist>`;
  pendingArt = RAGAVAN;
  const v = await openSheet("Ragavan dealt combat damage", box, [["Done", "go", "primary"]]);
  const typed = v === "go" ? $("ragName").value.trim() : "";
  const hit = typed && known.find(x => x.toLowerCase() === typed.toLowerCase());
  if (hit) S.ex.push({ n: hit, play: true, until: S.turn, owner: it.opp });
  log("Ragavan", { treasures: 1, exiled: hit ? short(hit) : typed || "a card", opp: it.opp + 1, castable: hit ? true : undefined });
  if (typed && !hit) toast(`${typed} isn't a card the playtester knows. Cast it by hand if you want to.`, "warn");
  else if (hit) toast(`${short(hit)} is in your exile: cast it from there this turn.`, "win");
}
async function resolveQTrigger(it) {
  const e = it.eff, src = S.bf.find(q => q.uid === it.src);
  if (e === "q") qExile();
  else if (e === "aether") { const n = S.turnStats.casts; S.life += n; log("Aetherflux Reservoir", { life: n }); }
  else if (e === "steamkin") { if (src && (src.counters || 0) < 3) { src.counters = (src.counters || 0) + 1; log("Runaway Steam-Kin", { counters: src.counters }); } }
  else if (e === "star") draw(1, "Chromatic Star");
  else if (e === "chapter") await sagaChapter(it);
  else if (e === "fury") { const left = await divideDamage("Fury", 4, "Fury: divide 4 damage among creatures and planeswalkers"); log("Fury", { damage: 4, toOpponents: left }); }
  else if (e === "conscripts") await conscriptsEtb(it);
  else if (e === "shamanAtk") { addTreasure(1); log("Goblin Shaman", { treasures: 1 }); }
  else if (e === "ragavan") await ragavanHit(it);
  else await resolveZadaTrigger(it);
}
async function resolveQAbility(it, src) {
  const e = it.eff;
  if (e === "abQ") {
    pendingArt = it.name;
    const v = await openSheet(`Q: a copy of ${short(it.name)}. Cast it?`, null, [...payButtons(it.name, " the copy"), ["Don't cast it", null]]);
    if (v && v.startsWith("pay:")) await castWith(it.name, "qcopy", v.slice(4));
    else log("Q", { c: short(it.name), note: "the copy wasn't cast, so it stopped existing" });
  } else if (e === "abFlux") dealDamage(it.target, 50, AETHER);
  else if (e === "abKiki") {
    const t = S.bf.find(q => q.uid === it.target);
    if (!t || !isCreatureP(t)) { log("fizzle", { c: short(it.name), note: `${it.label} is gone` }); return; }
    const tok = tokenCopy(t, { temp: true, hasteTurn: S.turn });
    log(short(it.name), { token: permLabel(tok), note: "haste, sacrificed at the end step" });
    render(); await tokenEtb([tok], ident(t), it.name);
  } else if (e === "abWheel") await wheelHands("Magus of the Wheel");
  else if (e === "abTop3") await arrangeTop(3, TOP);
  else if (e === "abTopDraw") {
    draw(1, "Sensei's Divining Top");
    if (src) { S.bf = S.bf.filter(q => q !== src); bounceCleanup(src); if (!src.token) S.lib.unshift(TOP); log("Sensei's Divining Top", { note: "on top of your library" }); }
  } else if (e === "abBauble" || e === "abUBauble") {
    (S.delayed = S.delayed || []).push({ turn: S.turn + 1, n: 1, from: short(it.name) });
    let saw = "";
    if (e === "abBauble" && it.who === "me") { saw = S.lib[0] ? short(S.lib[0]) : "nothing"; if (S.lib[0]) { pendingArt = S.lib[0]; await openSheet(`Mishra's Bauble: the top card of your library is ${saw}.`, null, [["OK", null, "primary"]]); } }
    else if (e === "abUBauble" && it.who !== "me") { const k = randomOppDiscard(+it.who); saw = k ? "a" + (/^[aeiou]/i.test(k) ? "n " : " ") + k : "nothing (empty hand)"; toast(`Urza's Bauble: a random card in opponent ${+it.who + 1}'s hand is ${saw}.`); }
    log(short(it.name), { looked: playerWord(it.who), saw: saw || undefined, note: "you draw a card at the next upkeep" });
  } else if (e === "abCrypt") {
    if (it.who === "me") { const n = S.gy.length; S.ex.push(...S.gy.map(x => ({ n: x }))); S.gy = []; log("Tormod's Crypt", { exiled: n, from: "your graveyard" }); }
    else log("Tormod's Crypt", { note: `exiled opponent ${+it.who + 1}'s graveyard` });
  } else if (e === "abConstruct") { S.bf.push({ uid: S.nextId++, name: CONSTRUCT, token: true, tapped: false, etbTurn: S.turn }); log("Urza's Saga", { token: "Construct" }); }
  else if (e === "abPing") dealDamage(it.target, 1, BALLISTA);
  else if (e === "abBallista") { if (src) { src.counters = (src.counters || 0) + 1; log("Walking Ballista", { counters: src.counters }); } }
  else if (e === "abDraw") draw(1, short(it.name));
  else await resolveZadaAbility(it, src);
}
/* the Q deck's spells that aren't plain flags */
async function qSpell(name, it) {
  if (name === "Abrade") {
    pendingArt = name;
    const v = await openSheet("Abrade: choose one", null, [["3 damage to target creature", "dmg", "primary"], ["Destroy target artifact", "art"]]) || "dmg";
    const perms = S.bf.filter(v === "dmg" ? isCreatureP : isArtifactP);
    const p = await pickPerm(v === "dmg" ? "Abrade: 3 damage to which creature?" : "Abrade: destroy which artifact?", perms, v === "dmg" ? "Damage mine" : "Destroy mine", v === "dmg" ? "An opponent's creature" : "An opponent's artifact", name, true);
    if (p && p !== "opp") { if (v === "dmg") damagePerm(p, 3, name); else leaveBf(p, "die", name); }
    else log("effect", { c: "Abrade", note: p ? (v === "dmg" ? "3 damage to an opponent's creature" : "destroyed an opponent's artifact") : "no target" });
  } else if (name === "Chaos Warp") {
    const p = await pickPerm("Chaos Warp: its owner shuffles which permanent into their library?", S.bf, "Shuffle mine in", "An opponent's permanent", name, true);
    if (!p || p === "opp") { log("effect", { c: "Chaos Warp", note: p ? "an opponent shuffled a permanent in and revealed their top card; a permanent card goes onto the battlefield" : "no target" }); return; }
    S.bf = S.bf.filter(q => q !== p); bounceCleanup(p);
    if (!p.token) { if (COMMANDERS.includes(p.name)) S.cmdZone.push(p.name); else S.lib.push(p.name); }   // a commander may go to the command zone instead
    shuffle(S.lib);
    const top = S.lib[0], perm = top && PERM_KINDS.includes((C[top] || {}).k);
    log("Chaos Warp", { shuffled: permLabel(p), revealed: top ? short(top) : "nothing", onto: perm ? "battlefield" : undefined });
    if (perm) { S.lib.shift(); if (C[top].k === "land") enterLand(top); else await enterBf(top); }
  } else if (name === "Inner Fire") { const n = S.hand.length; addMana("R", n); log("effect", { c: "Inner Fire", mana: "R" + n }); }
  else if (name === "Mana Geyser") {
    const est = aliveOpps().length * Math.min(5, Math.max(1, S.turn));
    const box = document.createElement("div"); box.className = "form";
    box.innerHTML = `<label for="geyN">How many lands do your opponents have tapped? The page doesn't track them; this guess is ${Math.min(5, Math.max(1, S.turn))} for each opponent still in.</label><input id="geyN" type="number" min="0" value="${est}" inputmode="numeric">`;
    pendingArt = name;
    await openSheet("Mana Geyser: add R for each tapped land your opponents control", box, [["Add the mana", "go", "primary"]]);
    const n = Math.max(0, Math.floor(+$("geyN").value || 0));
    addMana("R", n); log("effect", { c: "Mana Geyser", mana: "R" + n });
  } else if (name === "Past in Flames") {
    const gy = [...new Set(S.gy.filter(isSpell))];
    for (const n of gy) S.fb = { ...(S.fb || {}), [n]: S.turn };
    log("Past in Flames", { flashback: gy.map(short) });
    toast(gy.length ? `Past in Flames: ${gy.length} instant${gy.length === 1 ? "" : "s"} and sorceries have flashback this turn. Cast them from your graveyard.` : "Past in Flames: no instant or sorcery in your graveyard.", gy.length ? "win" : "warn");
  } else if (name === "Shatterskull Smashing // Shatterskull, the Hammer Pass") {
    const x = it.x || 0, dmg = x >= 6 ? 2 * x : x;
    const left = await divideDamage(name, dmg, `Shatterskull Smashing: ${dmg} damage among up to two creatures or planeswalkers`);
    log("effect", { c: "Shatterskull Smashing", x, damage: dmg, toOpponents: left });
  } else if (name === "Sundering Eruption // Volcanic Fissure") {
    const lands = S.bf.filter(q => (C[ident(q)] || {}).k === "land" || q.asLand);
    const p = await pickPerm("Sundering Eruption: destroy which land?", lands, "Destroy mine", "An opponent's land", name, true);
    if (p && p !== "opp") {
      leaveBf(p, "die", "Sundering Eruption");
      const basics = [...new Set(S.lib.filter(isBasic))];
      const b = basics.length ? await pickName("Sundering Eruption: search for a basic land? It enters tapped", basics, basics[0], "Put it in", name) : null;
      if (b) { S.lib.splice(S.lib.indexOf(b), 1); enterLand(b).tapped = true; log("search", { found: short(b), to: "battlefield tapped" }); }
      shuffle(S.lib);
    } else if (p) log("effect", { c: "Sundering Eruption", note: "destroyed an opponent's land; they may fetch a basic land tapped" });
    log("effect", { c: "Sundering Eruption", note: "creatures without flying can't block this turn" });
    toast("Sundering Eruption: creatures without flying can't block this turn.", "win");
  } else if (name === "Tibalt's Trickery") {
    const cands = S.stack.filter(x => x.kind !== "trigger").reverse();
    const pick = cands.length ? await stackPicker("Tibalt's Trickery: counter which spell?", cands, [["Counter it", "go", "primary"], ["An opponent's spell", "opp"]]) : "opp";
    if (!pick || typeof pick !== "object") { log("effect", { c: "Tibalt's Trickery", note: "countered an opponent's spell; they mill 1 to 3 and may cast their next nonland card free" }); return; }
    removeFromStack(pick, "gy");
    const k = 1 + Math.floor(rnd() * 3), milled = S.lib.splice(0, k);
    toGy(...milled);
    const ex = []; let hit = null;
    while (S.lib.length) { const x = S.lib.shift(); if ((C[x] || {}).k !== "land" && x !== pick.name) { hit = x; break; } ex.push(x); }
    log("Tibalt's Trickery", { countered: stackLabel(pick), milled: milled.map(short), exiled: ex.map(short), found: hit ? short(hit) : "nothing" });
    let done = false;
    if (hit) {
      pendingArt = hit;
      const v = await openSheet(`Tibalt's Trickery: cast ${short(hit)} without paying its mana cost?`, null, [["Cast it free", "go", "primary"], ["Don't", null]]);
      if (v === "go") { const entry = { n: hit }; S.ex.push(entry); done = !!(await cast(hit, "exile", { free: true, alt: "Tibalt's Trickery", noSnap: true })); if (!done && S.ex.includes(entry)) S.ex.splice(S.ex.indexOf(entry), 1); }
    }
    S.lib.push(...shuffle([...ex, ...(hit && !done ? [hit] : [])]));   // the rest go on the bottom in a random order
  } else if (name === "Valakut Awakening // Valakut Stoneforge") {
    const idx = S.hand.length ? await multiPick("Valakut Awakening: put any number of cards from your hand on the bottom", S.hand, S.hand.length, [], false, name, "Put them on the bottom") : [];
    const gone = (idx || []).map(i => S.hand[i]);
    for (const n of gone) { S.hand.splice(S.hand.indexOf(n), 1); S.lib.push(n); }
    log("Valakut Awakening", { bottom: gone.map(short) });
    draw(gone.length + 1, "Valakut Awakening");
  } else if (name === "Wheel of Misfortune") {
    const alive = aliveOpps();
    const box = document.createElement("div"); box.className = "form";
    box.innerHTML = `<p class="info" style="margin:0">Each player secretly picks a number. The highest takes that much damage; everyone who didn't pick the lowest wheels.</p>
      <label for="womMe">Your number</label><input id="womMe" type="number" min="0" value="1" inputmode="numeric">` +
      alive.map(i => `<label for="wom${i}">Opponent ${i + 1}</label><input id="wom${i}" type="number" min="0" value="0" inputmode="numeric">`).join("");
    pendingArt = name;
    await openSheet("Wheel of Misfortune", box, [["Reveal", "go", "primary"]]);
    const num = id => Math.max(0, Math.floor(+$(id).value || 0));
    const me = num("womMe"), theirs = Object.fromEntries(alive.map(i => [i, num("wom" + i)]));
    const all = [me, ...Object.values(theirs)], hi = Math.max(...all), lo = Math.min(...all);
    if (me === hi && hi) { S.life -= hi; log("damage", { from: "Wheel of Misfortune", amount: hi, target: "you" }); }
    for (const i of alive) if (theirs[i] === hi && hi) dealDamage({ kind: "opp", i }, hi, name);
    log("Wheel of Misfortune", { you: me, opponents: alive.map(i => theirs[i]).join(", "), highest: hi, lowest: lo });
    await wheelHands(name, { me: me !== lo, opps: alive.filter(i => theirs[i] !== lo) });
  }
}
/* battlefield buttons for the Q deck's permanents; false means nothing happened */
const Q_ACTS = ["kiki", "mwheel", "flux", "ping", "pingall", "ballista+", "steamkin", "top3", "topdraw", "mindstone", "warroom", "chroma", "bauble", "crypt", "construct"];
const NEEDLE_ACTS = ["kiki", "mwheel", "flux", "ping", "pingall", "ballista+", "top3", "topdraw", "mindstone", "warroom", "bauble", "crypt", "construct",
  "krenko", "siegegang", "equip", "vault", "kefka8", "wish", "drsB", "drsG", "kinnan", "gleam", "eat", "islet", "ezone", "minamo", "scoundrel", "harnfel", "staff", "equipFrom"];   // Pithing Needle stops these (not mana abilities)
async function qPermAct(p, v) {
  const uid = p.uid, me = () => S.bf.find(x => x.uid === uid);
  const tapAndPay = (cost, what) => {   // tap it first so it can't pay for itself; autoPay rolls back the whole state when it fails
    p.tapped = true; const pay = autoPay(cost, false);
    if (!pay.ok) { const q = me(); if (q) q.tapped = false; toast(`${what} needs ${costText(cost)}.`, "bad"); return null; }
    return pay;
  };
  if (v === "kiki") {
    const reflection = backUp(p);
    const cands = S.bf.filter(q => q !== p && isCreatureP(q) && !(C[ident(q)] || {}).leg).sort((a, b) => (ident(b) === CONSCRIPTS) - (ident(a) === CONSCRIPTS));
    if (!cands.length) { toast("It needs a nonlegendary creature you control to copy.", "warn"); return false; }
    const t = await pickPerm(`${reflection ? "Reflection of Kiki-Jiki" : "Kiki-Jiki"}: copy which nonlegendary creature?`, cands, "Copy it", null, FABLE === p.name ? FABLE : KIKI);
    if (!t || t === "opp") return false;
    const tuid = t.uid;
    if (reflection) { if (!tapAndPay({ g: 1 }, "Reflection of Kiki-Jiki")) return false; } else p.tapped = true;
    await pushAbility("abKiki", { src: uid, target: tuid, label: permLabel(t), name: reflection ? "Reflection of Kiki-Jiki" : KIKI });
  } else if (v === "mwheel") {
    if (!tapAndPay({ g: 1, R: 1 }, "Magus of the Wheel")) return false;
    leaveBf(me(), "die", "Magus of the Wheel");
    await pushAbility("abWheel");
  } else if (v === "flux") {
    if (S.life < 50) { toast(`You need 50 life to pay for it (you have ${S.life}).`, "bad"); return false; }
    const t = await chooseTarget("Aetherflux Reservoir: 50 damage to what?", 50);
    S.life -= 50; log("Aetherflux Reservoir", { life: -50 });
    await pushAbility("abFlux", { target: t });
  } else if (v === "ping" || v === "pingall") {
    const k = v === "ping" ? 1 : p.counters || 0;
    const t = await chooseTarget(`Walking Ballista: ${k} damage to what?`, k);
    const q = me(); q.counters = (q.counters || 0) - k;
    log("Walking Ballista", { removed: k, counters: q.counters });
    for (let i = 0; i < k; i++) await pushAbility("abPing", { target: t });
    if (toughness(q) <= 0 && S.bf.includes(q)) leaveBf(q, "die", "no counters left");
  } else if (v === "ballista+") {
    const pay = autoPay({ g: 4 }, false);
    if (!pay.ok) { toast("Walking Ballista's counter costs {4}.", "bad"); return false; }
    await pushAbility("abBallista", { src: uid });
  } else if (v === "steamkin") { p.counters -= 3; addMana("R", 3); log("Runaway Steam-Kin", { removed: 3, mana: "RRR" }); }
  else if (v === "top3") {
    const pay = autoPay({ g: 1 }, false);
    if (!pay.ok) { toast("Sensei's Divining Top needs {1}.", "bad"); return false; }
    await pushAbility("abTop3", { src: uid });
  } else if (v === "topdraw") { p.tapped = true; await pushAbility("abTopDraw", { src: uid }); }
  else if (v === "mindstone" || v === "warroom") {
    if (!tapAndPay({ g: v === "mindstone" ? 1 : 3 }, short(p.name))) return false;
    if (v === "mindstone") leaveBf(me(), "die", "Mind Stone");
    else { S.life -= IDENT.length; log("War Room", { life: -IDENT.length }); }
    await pushAbility("abDraw", { name: p.name });
  } else if (v === "chroma") {
    if (!tapAndPay({ g: 1 }, short(p.name))) return false;
    pendingArt = p.name;
    const col = await openSheet(`${short(p.name)}: which colour?`, null, [...COLORS].map(x => [COLOR_NAME[x], x, x === (IDENT || "R")[0] ? "primary" : ""])) || (IDENT || "R")[0];
    addMana(col, 1);
    log(short(p.name), { mana: col, sacrificed: true });
    leaveBf(me(), "die", short(p.name));   // Chromatic Star's draw trigger goes on the stack
    if (ident(p) === "Chromatic Sphere") draw(1, "Chromatic Sphere");
    await settle();
  } else if (v === "bauble" || v === "crypt") {
    const mishra = ident(p) === "Mishra's Bauble";
    const opts = [["You", "me", mishra ? "primary" : ""], ...aliveOpps().map(i => [`Opponent ${i + 1}`, String(i), !mishra && i === S.target ? "primary" : ""])];
    pendingArt = p.name;
    const who = await openSheet(`${short(p.name)}: target which player?`, null, [...opts, ["Cancel", null]]);
    if (!who) return false;
    leaveBf(me(), "die", short(p.name));
    await pushAbility(v === "crypt" ? "abCrypt" : mishra ? "abBauble" : "abUBauble", { who, name: p.name });
  } else if (v === "construct") {
    if (!tapAndPay({ g: 2 }, "Urza's Saga's Construct")) return false;
    await pushAbility("abConstruct", { src: uid });
  }
  return true;
}
/* ------------------------------------------------------------------ Zada and the Goblins
   Zada, Hedron Grinder copies a spell that targets only Zada for each other creature you control (Ink-Treader
   without the opponents' creatures), so token makers, threaten effects and cantrips multiply. Equipment
   attaches with q.on; Lieutenant needs your commander on the battlefield. */
function tokenWords(list) { return list.map(([n, k]) => `${k} ${(C[n] || {}).s || short(n)}${k === 1 ? "" : "s"}`).join(" and "); }
function makeTokens(list, source, extra = {}) {
  const made = [];
  for (const [n, k] of list) for (let i = 0; i < k * tokenMult(); i++) { const t = { uid: S.nextId++, name: n, token: true, tapped: false, etbTurn: S.turn, ...extra }; S.bf.push(t); made.push(t); noteEnter(t); }   // Parallel Lives doubles them
  log("token", { c: short(source), tokens: tokenWords(list) });
  return made;
}
async function scry(source) {
  const top = S.lib[0]; if (!top) return;
  pendingArt = top;
  const v = await openSheet(`${short(source)}: scry 1. The top card is ${short(top)}.`, null, [["Keep it on top", "top", "primary"], ["Put it on the bottom", "bottom"]]);
  if (v === "bottom") S.lib.push(S.lib.shift());
  log("scry", { c: short(source), card: short(top), to: v === "bottom" ? "bottom" : "top" });
}
/* Spark of Creativity: the exiled card is damage to the target, or a card you may play this turn */
async function sparkOf(name, p, ev) {
  const x = S.lib.shift(); if (!x) return;
  const mv = (C[x] || {}).mv || 0;
  pendingArt = x;
  const v = await openSheet(`Spark of Creativity exiled ${short(x)} (mana value ${mv}). Deal ${mv} damage to ${p ? permLabel(p) : "the opponent's creature"}, or play it this turn?`, null, [["Play it this turn", "play", "primary"], [`Deal ${mv} damage`, "dmg"]]);
  ev.exiled = short(x);
  if (v === "dmg") { S.ex.push({ n: x }); ev.damage = mv; if (p && mv) damagePerm(p, mv, name); }
  else { S.ex.push({ n: x, play: true, until: S.turn }); ev.playable = true; }
}
async function resolveZadaTrigger(it) {
  const e = it.eff, src = S.bf.find(q => q.uid === it.src);
  if (KODAMA_TRIGS.includes(e)) return resolveKodamaTrigger(it, src);
  if (TROI_TRIGS.includes(e)) return resolveTroiTrigger(it, src);
  if (CASUAL_TRIGS.includes(e)) return resolveCasualTrigger(it, src);
  if (e === "pyro") makeTokens([[ELEMENTAL, 1]], PYRO);
  else if (e === "etbtok") makeTokens((C[it.name] || {}).etbTokens || [], it.name);
  else if (e === "tokens") makeTokens(it.tokens, it.name);
  else if (e === "clamp") draw(2, "Skullclamp");
  else if (e === "outcast") {
    const lands = S.bf.filter(q => (C[ident(q)] || {}).k === "land" || q.asLand).length;
    if (lands >= 6) makeTokens([[DRAGON, 1]], "Dragonmaster Outcast"); else log("Dragonmaster Outcast", { note: `only ${lands} lands now` });
  } else if (e === "echo") {
    if (!src) return;
    src.echoDue = false;
    pendingArt = it.name;
    const v = await openSheet(`${short(it.name)}: echo. Pay {${C[it.name].echo}} or sacrifice it.`, null, [[`Pay {${C[it.name].echo}}`, "pay", "primary"], ["Sacrifice it", "sac"]]);
    if (v === "pay") { const pay = autoPay(parseCost(C[it.name].echo), false); if (pay.ok) { log("echo", { c: short(it.name), paid: C[it.name].echo, tapped: pay.tapped }); return; } toast(`Couldn't pay the echo, so ${short(it.name)} is sacrificed.`, "warn"); }
    const q = S.bf.find(x => x.uid === it.src); if (q) leaveBf(q, "die", "echo not paid");
  } else if (e === "lieutenant") {
    if (it.name === "Loyal Apprentice") makeTokens([[THOPTER, 1]], it.name, { hasteTurn: S.turn });
    else makeTokens([[GOBLIN, 2]], it.name, { hasteTurn: S.turn });
  } else if (e === "kingpin") {
    if (!src) { log("Krenko, Tin Street Kingpin", { note: "it left, so no Goblins" }); return; }
    src.counters = (src.counters || 0) + 1;
    const k = Math.max(0, power(src));
    makeTokens([[GOBLIN, k]], KINGPIN);
  }
}
async function resolveZadaAbility(it, src) {
  const e = it.eff;
  if (e.startsWith("abKd")) return resolveKodamaAbility(it, src);
  if (e.startsWith("abTr")) return resolveTroiAbility(it, src);
  if (e === "abKrenko") {
    const k = S.bf.filter(q => isCreatureP(q) && typesOf(q).includes("Goblin")).length;
    makeTokens([[GOBLIN, k]], KRENKO);
  } else if (e === "abSiege") dealDamage(it.target, 1, "Siege-Gang Lieutenant");
  else if (e === "abEquip") {
    const t = S.bf.find(q => q.uid === it.target);
    if (!src || !t || !isCreatureP(t)) { log("fizzle", { c: short(it.name), note: "the equipment or the creature left" }); return; }
    src.on = t.uid;
    log("equip", { c: short(src.name), on: permLabel(t) });
    checkDeaths();   // Skullclamp on a 1/1
  }
}
/* battlefield buttons for Krenko, Siege-Gang Lieutenant and Equipment; false means nothing happened */
const ZADA_ACTS = ["krenko", "siegegang", "equip"];
async function zadaPermAct(p, v) {
  const uid = p.uid;
  if (v === "krenko") { p.tapped = true; await pushAbility("abKrenko", { src: uid }); }
  else if (v === "siegegang") {
    const gobs = S.bf.filter(q => isCreatureP(q) && typesOf(q).includes("Goblin"));
    const g = await pickPerm("Siege-Gang Lieutenant: sacrifice which Goblin?", gobs, "Sacrifice it", null, p.name);
    if (!g || g === "opp") return false;
    const guid = g.uid, pay = autoPay({ g: 2 }, false);
    if (!pay.ok) { toast("Siege-Gang Lieutenant's ability costs {2}.", "bad"); return false; }
    const t = await chooseTarget("Siege-Gang Lieutenant: 1 damage to what?", 1);
    leaveBf(S.bf.find(q => q.uid === guid), "die", "Siege-Gang Lieutenant");
    await pushAbility("abSiege", { src: uid, target: t });
  } else if (v === "equip") {
    if (S.stack.length) { toast("Equip is sorcery speed: resolve the stack first.", "warn"); return false; }
    const c = C[ident(p)], crs = S.bf.filter(isCreatureP);
    const t = await pickPerm(`${short(p.name)}: equip which creature? {${c.equip}}`, crs, "Equip it", null, p.name);
    if (!t || t === "opp") return false;
    const tuid = t.uid, label = permLabel(t), pay = autoPay({ g: c.equip }, false);
    if (!pay.ok) { toast(`Equip costs {${c.equip}}.`, "bad"); return false; }
    log("equip", { c: short(p.name), cost: c.equip, tapped: pay.tapped });
    await pushAbility("abEquip", { src: uid, target: tuid, label, name: p.name });
  }
  return true;
}
function costText(c) { return "{" + [c.g ? c.g : "", ...[...COLORS].map(ch => (c[ch] || 0) ? ch.repeat(c[ch]) : "")].join("") + "}"; }

/* ------------------------------------------------------------------ Kodama of the East Tree and Sakashima
   Kodama: whenever another permanent you control enters, unless this Kodama put it there, you may put a permanent card
   with equal or lesser mana value from your hand onto the battlefield. A second Kodama (Sakashima or Phantasmal Image
   copying it) answers the first, so each land, Treasure or creature can chain into the next card. Everything that
   enters goes through noteEnter: enterLand, makeTokens, tokenCopy and addTreasure queue their triggers in S.enterQ
   and settle() puts them on the stack; enterBf adds them to its own ETB triggers. Landfall, Ashaya's creature lands,
   Yavimaya's Forests and the extra {G} from Badgermole Cub and Leyline of Abundance live here too. */
if (C["Pact of Negation"] && !C["Pact of Negation"].pact) C["Pact of Negation"].pact = "3UU";
TFX["Legolas's Quick Reflexes"] = { untap: 1, note: "reach, hexproof, and when it becomes tapped it deals damage equal to its power to up to one target creature" };
Object.assign(TRIG, {
  kodama:     { nm: "Kodama", src: KODAMA, rank: 6, hold: true, label: it => `Kodama: ${it.name} entered, put a permanent card with mana value ${it.mv} or less from your hand onto the battlefield` },
  curio:      { nm: "Curio", src: CURIO, rank: 6, label: it => `Cloudstone Curio: ${it.name} entered, return another ${it.kinds.join(" or ")} you control` },
  tezCap:     { nm: "Tezzeret", src: TEZ_CAP, rank: 1, label: () => "Tezzeret, Cruel Captain: an artifact entered, a loyalty counter" },
  aesi:       { nm: "Aesi", src: AESI, rank: 2, label: () => "Aesi landfall: draw a card" },
  cobra:      { nm: "Cobra", src: "Lotus Cobra", rank: 0, label: () => "Lotus Cobra landfall: one mana of any colour" },
  nissa:      { nm: "Nissa", src: NISSA, rank: 0, label: () => "Nissa landfall: one mana of any colour, the second time an Elf or Elemental too" },
  provision:  { nm: "Provisioner", src: "Tireless Provisioner", rank: 2, label: () => "Tireless Provisioner landfall: a Food or a Treasure" },
  earthbend:  { nm: "Earthbend", rank: 4, label: it => `${short(it.name)}: earthbend ${it.n || 1}` },
  disciple:   { nm: "Disciple", src: "Disciple of Freyalise // Garden of Freyalise", rank: 5, label: () => "Disciple of Freyalise: sacrifice another creature, gain life and draw for its power" },
  endurance:  { nm: "Endurance", src: "Endurance", rank: 5, label: () => "Endurance: a player puts their graveyard on the bottom of their library" },
  speaker:    { nm: "Speaker", src: "Formidable Speaker", rank: 5, label: () => "Formidable Speaker: discard a card to find a creature" },
  pickpocket: { nm: "Pickpocket", src: "Psychic Pickpocket", rank: 5, label: () => "Psychic Pickpocket: connive, then return a nonland permanent" },
  trophy:     { nm: "Trophy Mage", src: "Trophy Mage", rank: 5, label: () => "Trophy Mage: find an artifact with mana value 3" },
  bellower:   { nm: "Bellower", src: "Woodland Bellower", rank: 5, label: () => "Woodland Bellower: a nonlegendary green creature (MV 3 or less) onto the battlefield" },
  zegana:     { nm: "Zegana", src: "Prime Speaker Zegana", rank: 5, label: () => "Prime Speaker Zegana: draw cards equal to its power" },
  jewel:      { nm: "Jewel", src: "Coveted Jewel", rank: 5, label: () => "Coveted Jewel: draw three cards" },
  cam:        { nm: "Cam", src: CAM, rank: 5, label: () => "Sewer-veillance Cam: tap or untap a creature" },
  hideaway:   { nm: "Hideaway", src: RIGGING, rank: 5, label: () => "Fight Rigging: hideaway 5" },
  rigging:    { nm: "Rigging", src: RIGGING, rank: 5, label: () => "Fight Rigging: a +1/+1 counter, then play the hidden card with power 7 or more" },
  robot:      { nm: "Emblem", src: TEZ_CAP, rank: 5, label: () => "Tezzeret's emblem: three +1/+1 counters on an artifact" },
  surveilLand:{ nm: "Surveil", rank: 5, label: it => `${short(it.name)}: surveil 1` },
  chamber:    { nm: "Chamber", src: "Simic Growth Chamber", rank: 5, label: () => "Simic Growth Chamber: return a land you control to your hand" },
  desert:     { nm: "Desert", src: "Sunscorched Desert", rank: 5, label: () => `Sunscorched Desert: 1 damage to opponent ${S.target + 1}` },
  talon:      { nm: "Talon Gates", src: "Talon Gates of Madara", rank: 5, label: () => "Talon Gates: up to one creature phases out" },
  gwenna:     { nm: "Gwenna", src: GWENNA, rank: 2, label: () => "Gwenna: a +1/+1 counter and untap" },
  abKdUntap:  { nm: "Untap", rank: 6, label: it => `${short(it.name)}: untap ${it.label}` },
  abKdMeloku: { nm: "Meloku", src: "Meloku the Clouded Mirror", rank: 6, label: () => "Meloku: a 1/1 flying Illusion" },
  abKdSearch: { nm: "Search", rank: 6, label: it => `${short(it.name)}: search for a land card${it.bf ? ", onto the battlefield tapped" : ""}` },
  abKdJar:    { nm: "Memory Jar", src: "Memory Jar", rank: 6, label: () => "Memory Jar: each player exiles their hand and draws seven" },
  abKdReturn: { nm: "Return", rank: 6, label: it => `${short(it.name)}: return ${it.label} to your hand` },
  abKdDraw:   { nm: "Draw", rank: 6, label: it => `${short(it.name)}: draw ${it.n > 1 ? it.n + " cards" : "a card"}` },
  abKdToken:  { nm: "Token", rank: 6, label: it => `${short(it.name)}: create a ${it.treasure ? "Treasure" : "1/1 Fish"}` },
  abKdFlip:   { nm: "Gold Saucer", src: "The Gold Saucer", rank: 6, label: () => "The Gold Saucer: flip a coin, a Treasure if you win" },
  abKdShift:  { nm: "Woodland", src: "Shifting Woodland", rank: 6, label: it => `Shifting Woodland: becomes a copy of ${short(it.card)} until end of turn` },
  abKdDestroy:{ nm: "Staff", src: "Staff of Compleation", rank: 6, label: it => `Staff of Compleation: destroy ${it.label}` },
  abKdProlif: { nm: "Proliferate", src: "Staff of Compleation", rank: 6, label: () => "Staff of Compleation: proliferate" },
  abKdLeyline:{ nm: "Leyline", src: "Leyline of Abundance", rank: 6, label: () => "Leyline of Abundance: a +1/+1 counter on each creature you control" },
  abKdTez:    { nm: "Tezzeret", rank: 6, label: it => `${short(it.name)} ${it.label}` },
});
const KODAMA_TRIGS = ["kodama", "curio", "tezCap", "aesi", "cobra", "nissa", "provision", "earthbend", "disciple", "endurance", "speaker", "pickpocket", "trophy", "bellower",
  "zegana", "jewel", "cam", "hideaway", "rigging", "robot", "surveilLand", "chamber", "desert", "talon", "gwenna"];
/* each permanent's own "when this enters" trigger; lands get theirs from wherever they enter */
const OWN_ETB = { "Badgermole Cub": "earthbend", "Disciple of Freyalise // Garden of Freyalise": "disciple", "Endurance": "endurance", "Formidable Speaker": "speaker",
  "Psychic Pickpocket": "pickpocket", "Trophy Mage": "trophy", "Woodland Bellower": "bellower", "Prime Speaker Zegana": "zegana", "Coveted Jewel": "jewel",
  [CAM]: "cam", [RIGGING]: "hideaway", "Hedge Maze": "surveilLand", "Simic Growth Chamber": "chamber", "Sunscorched Desert": "desert", "Talon Gates of Madara": "talon" };
function greatestPower(not) { return Math.max(0, ...S.bf.filter(q => q !== not && isCreatureP(q)).map(power)); }
function greenPerCreature() { return S.bf.filter(q => ["Badgermole Cub", "Leyline of Abundance"].includes(ident(q)) && !q.frog && !q.faceDown).length; }
/* mana that depends on the spell or the board: Somberwald Sage and Gwenna only for creature spells, Avatar Kyoshi's X */
function kodamaColors(p, ctx) {
  const id = ident(p);
  if (p.faceDown) return "";
  if (id === "Somberwald Sage" || id === GWENNA) return ctx && cardTypes(ctx.name).includes("creature") ? COLORS : "";
  if (id === KYOSHI) return backUp(p) && greatestPower() > 0 ? COLORS : "";
  return null;
}
function kodamaAmt(p) {
  const id = ident(p), c = C[id] || {};
  if (id === "Somberwald Sage") return 3;
  if (id === GWENNA) return 2;
  if (id === KYOSHI && backUp(p)) return greatestPower();
  if (c.manaEach && !p.faceDown) return c.mana.length;
  return 0;
}
/* a permanent's mana value for Kodama: a land, a face-down creature or a plain token is 0 */
function permMv(p) { if (p.faceDown || p.asLand || (p.token && !p.copyOf)) return 0; return (C[ident(p)] || {}).mv || 0; }
function permKinds(p) {
  const out = [];
  if (isArtifactP(p)) out.push("artifact");
  if (isCreatureP(p)) out.push("creature");
  if (!p.faceDown && cardTypes(ident(p)).includes("enchantment")) out.push("enchantment");
  if (isLandP(p)) out.push("land");
  if (isPW(p)) out.push("planeswalker");
  return out;
}
function kodamaCands(mv) { return [...new Set(S.hand.filter(n => PERM_KINDS.some(k => cardTypes(n).includes(k)) && ((C[n] || {}).mv || 0) <= mv))]; }
/* the triggers a permanent entering sets off: its own ETB, Kodama, Cloudstone Curio, Tezzeret and landfall */
function enterItems(p) {
  const out = [];
  if (p.uid != null && !S.bf.includes(p)) return out;
  const id = ident(p), own = !p.frog && !p.faceDown && !p.asLand && OWN_ETB[id];
  if (own) for (let i = 0, m = mult(p, false) + panExtra(p); i < m; i++) out.push(trig(own, { src: p.uid, name: id, n: 1 }));
  const land = isLandP(p), art = isArtifactP(p), mv = permMv(p), label = permLabel(p);
  for (const q of S.bf) {
    if (q.frog || q.faceDown) continue;
    const qi = ident(q), add = (eff, extra) => { for (let i = 0, m = mult(q, false) + panExtra(p); i < m; i++) out.push(trig(eff, { src: q.uid, ...extra })); };
    casualEnter(p, q, qi, add);
    if (qi === KODAMA && q !== p && p.byKodama !== q.uid) add("kodama", { mv, name: label, ent: p.uid });   // it triggers even with nothing in hand: you can respond (Quirion Ranger, Meloku) and fill it
    if (qi === CURIO && !art) add("curio", { ent: p.uid, kinds: permKinds(p), name: label });
    if (qi === TEZ_CAP && art && isPW(q)) add("tezCap");
    if (qi === INTRUDER && isCreatureP(p)) add("alarm");
    if (land) {
      if (qi === AESI) add("aesi");
      if (qi === "Lotus Cobra") add("cobra");
      if (qi === NISSA) add("nissa");
      if (qi === "Tireless Provisioner") add("provision");
    }
  }
  return out;
}
function kodamaWaiting(items) {
  const k = items.filter(t => t.eff === "kodama").length;
  if (k && !quiet) toast(`${k} Kodama trigger${k === 1 ? " is" : "s are"} on the stack. Respond now (Quirion Ranger, Meloku, Oboro) or resolve ${k === 1 ? "it" : "them"}.`, "win");
}
function noteEnter(p) { const items = enterItems(p); if (items.length) (S.enterQ = S.enterQ || []).push(...items); }
async function flushEnter() {
  const q = S.enterQ; if (!q || !q.length) return;
  S.enterQ = [];
  const empty = !S.stack.length;
  await putTriggers(q, "permanents entered");
  if (empty && q.length === 1 && !holdPriority) q[0].auto = true;
  kodamaWaiting(q);
}
async function shockAsk(n) {
  if (!(C[n] || {}).shock) return undefined;
  return (await openSheet(`${short(n)}: pay 2 life to have it enter untapped?`, null, [["Pay 2 life", "pay", "primary"], ["Enter tapped", "tap"]])) !== "tap";
}
/* put a card from anywhere onto the battlefield: a land through enterLand, anything else through enterBf */
async function putOntoBf(n, extra = {}) {
  if (isLandCard(n)) { const p = enterLand(n, { ...extra, shock: await shockAsk(n) }); await etb(p); return p; }
  return enterBf(n, extra);
}
async function libPick(title, ok, art, optional = true) {
  const pool = [...new Set(S.lib.filter(ok))].sort((a, b) => short(a).localeCompare(short(b)));
  const n = pool.length ? await pickName(title, pool, pool[0], "Take it", art, optional) : null;
  if (n) S.lib.splice(S.lib.indexOf(n), 1);
  shuffle(S.lib);
  return n;
}
/* earthbend N: a land you control becomes a 0/0 creature with haste, still a land, with N +1/+1 counters */
async function earthbend(n, source, island) {
  const lands = S.bf.filter(isLandP);
  const t = lands.length ? await pickPerm(`${short(source)}: earthbend ${n}. Which land becomes a 0/0 creature with haste?`, lands, "Earthbend it", null, source) : null;
  if (!t || t === "opp") { log("earthbend", { c: short(source), note: "no land" }); return; }
  t.earth = true; t.counters = (t.counters || 0) + n;
  if (island) t.island = true;
  log("earthbend", { c: short(source), land: permLabel(t), counters: t.counters, island: island || undefined });
}
/* as it enters: Phantasmal Image copies a creature, Prime Speaker Zegana gets its counters */
async function kodamaAsEnters(p) {
  if (p.name === "Phantasmal Image" && !p.copyOf) {
    const names = [...new Set(S.bf.filter(q => q !== p && isCreatureP(q) && C[ident(q)]).map(ident))];
    if (names.length) {
      const pf = pickFrom(names, names.includes(KODAMA) ? KODAMA : names[0]);
      pendingArt = p.name;
      const v = await openSheet("Phantasmal Image: enter as a copy of which creature? (It's sacrificed when it becomes a target.)", pf.list, [["Copy it", "go", "primary"], ["An opponent's creature (play it by hand)", null]]);
      if (v === "go") { p.copyOf = pf.get(); log("copy", { c: "Phantasmal Image", as: short(p.copyOf) }); }
    }
    if (!p.copyOf) { log("copy", { c: "Phantasmal Image", as: "nothing of yours, so a 0/0" }); }
    if (p.copyOf && (C[p.copyOf] || {}).leg) await legendRule();
  }
  if (ident(p) === "Prime Speaker Zegana" && S.bf.includes(p)) { p.counters = (p.counters || 0) + greatestPower(p); log("Prime Speaker Zegana", { counters: p.counters }); }
}
function kodamaLeft(p, to) {
  if (p.earth && !p.token && (to === "die" || to === "exile")) {   // an earthbent land comes back tapped
    if (to === "die") { const i = S.gy.lastIndexOf(p.name); if (i >= 0) S.gy.splice(i, 1); }
    else { const i = S.ex.map(e => e.n).lastIndexOf(p.name); if (i >= 0) S.ex.splice(i, 1); }
    enterLand(p.name, { tapped: true, asLand: p.asLand });
    log("earthbend", { c: short(p.name), note: "returned to the battlefield tapped" });
  }
  if (ident(p) === CAM && !p.frog && !p.faceDown) { const t = trig("cam", { src: p.uid, name: CAM }); if (!S.stack.length && !holdPriority) t.auto = true; S.stack.push(t); }
}
/* opening hand: Leyline of Abundance can start on the battlefield */
async function leylineStart() {
  for (const n of [...new Set(S.hand.filter(x => (C[x] || {}).leyline))]) {
    for (let k = S.hand.filter(x => x === n).length; k > 0; k--) {
      pendingArt = n;
      const v = await openSheet(`${short(n)} is in your opening hand. Begin the game with it on the battlefield?`, null, [["Put it on the battlefield", "go", "primary"], ["Keep it in hand", null]]);
      if (v !== "go") break;
      S.hand.splice(S.hand.indexOf(n), 1); S.bf.push({ uid: S.nextId++, name: n, tapped: false, etbTurn: 0 });
      S.turnLog.push({ t: 0, a: "leyline", c: short(n) });
    }
  }
}
/* your upkeep: suspended cards lose a time counter, pacts are paid */
async function kodamaUpkeep() {
  for (const e of S.ex.filter(x => x.suspend > 0)) {
    e.suspend--;
    log("suspend", { c: short(e.n), counters: e.suspend });
    if (e.suspend) continue;
    pendingArt = e.n;
    const v = await openSheet(`${short(e.n)}: the last time counter is gone. Cast it without paying its mana cost?`, null, [["Cast it free", "go", "primary"], ["Leave it in exile", null]]);
    if (v === "go") { const i = S.ex.indexOf(e); if (i >= 0) S.ex.splice(i, 1); S.ex.push({ n: e.n, play: true, until: S.turn }); await cast(e.n, "exile", { free: true, alt: "suspend", noSnap: true }); }
  }
  const due = (S.pacts || []).filter(x => x.turn <= S.turn);
  S.pacts = (S.pacts || []).filter(x => x.turn > S.turn);
  for (const pc of due) {
    pendingArt = pc.name;
    const v = await openSheet(`${short(pc.name)}: pay {${pc.cost}} or lose the game.`, null, [[`Pay {${pc.cost}}`, "pay", "primary"], ["Don't pay (you lose)", "lose"]]);
    if (v !== "lose") { const pay = autoPay(parseCost(pc.cost), false); if (pay.ok) { log("pact", { c: short(pc.name), paid: pc.cost, tapped: pay.tapped }); continue; } toast(`You can't pay {${pc.cost}} for ${short(pc.name)}.`, "bad"); }
    await endGame({ result: "loss", method: "Other", note: `Didn't pay for ${short(pc.name)} on turn ${S.turn}.` });
    return;
  }
  render();
}
/* end step: Memory Jar gives the old hands back */
function kodamaEndStep() {
  for (const j of S.jars || []) {
    toGy(...S.hand); S.hand = [...j.cards];
    S.opp.forEach((o, i) => { if (j.opp[i] != null) o.hand = j.opp[i]; });
    log("Memory Jar", { note: "you discarded your hand and got the exiled cards back", hand: S.hand.length });
  }
  S.jars = [];
}
/* cleanup: "until end of turn" ends */
function kodamaCleanup() {
  for (const p of S.bf) if (p.shiftTurn === S.turn) { delete p.copyOf; delete p.shiftTurn; }   // Shifting Woodland is itself again
}
async function kyoshiChapter(it, p) {
  if (it.ch === 1) { const n = greatestPower(); log("The Legend of Kyoshi", { chapter: "I", draws: n }); draw(n, "The Legend of Kyoshi"); }
  else if (it.ch === 2) await earthbend(S.hand.length, KYOSHI, true);
  else if (p && S.bf.includes(p)) {
    const np = { uid: S.nextId++, name: KYOSHI, tapped: false, flipped: true, etbTurn: S.turn };   // exiled and returned transformed: a new object
    S.bf.splice(S.bf.indexOf(p), 1, np);
    log("transform", { c: "The Legend of Kyoshi", to: "Avatar Kyoshi" });
    toast("Avatar Kyoshi: lands you control have trample and hexproof; {T} adds X mana of one colour, X = the greatest power among your creatures.", "win");
    noteEnter(np);
  }
}
/* the Kodama deck's triggers */
async function resolveKodamaTrigger(it, src) {
  const e = it.eff;
  if (e === "kodama") {
    const cands = kodamaCands(it.mv);
    if (!cands.length) { log("Kodama", { note: `nothing in hand with mana value ${it.mv} or less` }); toast(`Kodama: nothing in your hand with mana value ${it.mv} or less.`, "warn"); return; }
    const pre = cands.find(isLandCard) || cands[0];
    const n = await pickName(`Kodama: ${it.name} entered. Put a permanent card with mana value ${it.mv} or less from your hand onto the battlefield?`, cands, pre, "Put it in", KODAMA, true);
    if (!n) { log("Kodama", { note: "put nothing in" }); return; }
    S.hand.splice(S.hand.indexOf(n), 1);
    log("Kodama", { put: short(n), mv: it.mv, after: it.name });
    await putOntoBf(n, { byKodama: it.src });
  } else if (e === "curio") {
    const perms = S.bf.filter(q => q.uid !== it.ent && permKinds(q).some(k => it.kinds.includes(k)));
    const t = perms.length ? await pickPerm(`Cloudstone Curio: ${it.name} entered. Return another ${it.kinds.join(" or ")} you control to your hand?`, perms, "Return it", null, CURIO, false, true) : null;
    if (t && t !== "opp") leaveBf(t, "hand", "Cloudstone Curio"); else log("Cloudstone Curio", { note: "returned nothing" });
  } else if (e === "tezCap") { if (src) { src.loyalty = (src.loyalty || 0) + 1; log("Tezzeret, Cruel Captain", { loyalty: src.loyalty }); } }
  else if (e === "aesi") draw(1, "Aesi");
  else if (e === "cobra") { addMana("A", 1); log("Lotus Cobra", { mana: "any colour" }); }
  else if (e === "nissa") {
    addMana("A", 1);
    if (!S.nissaRes || S.nissaRes.turn !== S.turn) S.nissaRes = { turn: S.turn, by: {} };
    const k = S.nissaRes.by[it.src] = (S.nissaRes.by[it.src] || 0) + 1;
    const ev = { mana: "any colour", resolved: k };
    if (k === 2) {
      const seen = []; let hit = null;
      while (S.lib.length) { const x = S.lib.shift(); const ty = (C[x] || {}).ty || []; if (ty.includes("Elf") || ty.includes("Elemental")) { hit = x; break; } seen.push(x); }
      if (hit) S.hand.push(hit);
      S.lib.push(...shuffle(seen));
      ev.revealed = seen.length + (hit ? 1 : 0); ev.found = hit ? short(hit) : "nothing";
      if (hit) toast(`Nissa found ${short(hit)}.`, "win");
    }
    log("Nissa", ev);
  } else if (e === "provision") {
    pendingArt = "Tireless Provisioner";
    const v = quiet ? "treasure" : await openSheet("Tireless Provisioner: a Food or a Treasure?", null, [["Treasure", "treasure", "primary"], ["Food", "food"]]);
    if (v === "food") makeTokens([[FOOD, 1]], "Tireless Provisioner"); else { addTreasure(1); log("Tireless Provisioner", { treasures: 1 }); }
  } else if (e === "earthbend") await earthbend(it.n || 1, it.name);
  else if (e === "disciple") {
    const crs = S.bf.filter(q => q !== src && isCreatureP(q));
    const t = crs.length ? await pickPerm("Disciple of Freyalise: sacrifice another creature? You gain life and draw cards equal to its power", crs, "Sacrifice it", null, it.name, false, true) : null;
    if (!t || t === "opp") { log("Disciple of Freyalise", { note: "sacrificed nothing" }); return; }
    const x = Math.max(0, power(t));
    leaveBf(t, "die", "Disciple of Freyalise");
    S.life += x; draw(x, "Disciple of Freyalise");
    log("Disciple of Freyalise", { sacrificed: permLabel(t), life: x, draws: x });
  } else if (e === "endurance") {
    pendingArt = "Endurance";
    const who = await openSheet("Endurance: which player puts their graveyard on the bottom of their library?", null, [["You", "me", "primary"], [`Opponent ${S.target + 1}`, "opp"], ["Nobody", null]]);
    if (who === "me") { const n = S.gy.length; S.lib.push(...shuffle([...S.gy])); S.gy = []; log("Endurance", { you: n + " cards to the bottom" }); }
    else log("Endurance", { note: who ? `opponent ${S.target + 1}'s graveyard went to the bottom of their library` : "no target" });
  } else if (e === "speaker") {
    if (!S.hand.length) { log("Formidable Speaker", { note: "no card to discard" }); return; }
    const d = await pickName("Formidable Speaker: discard a card to search for a creature card?", S.hand, S.hand[S.hand.length - 1], "Discard it", it.name, true);
    if (!d) { log("Formidable Speaker", { note: "discarded nothing" }); return; }
    S.hand.splice(S.hand.indexOf(d), 1); toGy(d);
    const n = await libPick("Formidable Speaker: find a creature card", x => cardTypes(x).includes("creature"), it.name, false);
    if (n) S.hand.push(n);
    log("Formidable Speaker", { discarded: short(d), found: n ? short(n) : "nothing" });
  } else if (e === "pickpocket") {
    draw(1, "Psychic Pickpocket");
    const d = S.hand.length ? await pickName("Psychic Pickpocket connives: discard a card", S.hand, S.hand[S.hand.length - 1], "Discard it", it.name) : null;
    if (d) { S.hand.splice(S.hand.indexOf(d), 1); toGy(d); if (!isLandCard(d) && src) src.counters = (src.counters || 0) + 1; }
    const t = await pickPerm("Psychic Pickpocket: return up to one nonland permanent to its owner's hand?", S.bf.filter(q => !isLandP(q)), "Return mine", "An opponent's permanent", it.name, true, true);
    if (t && t !== "opp") leaveBf(t, "hand", "Psychic Pickpocket");
    log("Psychic Pickpocket", { discarded: d ? short(d) : "nothing", counter: d && !isLandCard(d) ? true : undefined, returned: t === "opp" ? "an opponent's permanent" : t ? permLabel(t) : "nothing" });
  } else if (e === "trophy") {
    const n = await libPick("Trophy Mage: find an artifact card with mana value 3?", x => cardTypes(x).includes("artifact") && (C[x].mv || 0) === 3, it.name);
    if (n) S.hand.push(n);
    log("tutor", { c: "Trophy Mage", found: n ? short(n) : "nothing" });
  } else if (e === "bellower") await creatureToBf("Woodland Bellower", 3, x => cardColors(x).includes("G") && !(C[x] || {}).leg);
  else if (e === "zegana") { const n = src ? Math.max(0, power(src)) : 0; log("Prime Speaker Zegana", { draws: n }); draw(n, "Prime Speaker Zegana"); }
  else if (e === "jewel") draw(3, "Coveted Jewel");
  else if (e === "cam") {
    const t = await pickPerm("Sewer-veillance Cam: tap or untap which creature?", S.bf.filter(isCreatureP), "Tap or untap it", "An opponent's creature", CAM, false, true);
    if (t && t !== "opp") { t.tapped = !t.tapped; log("Sewer-veillance Cam", { c: permLabel(t), now: t.tapped ? "tapped" : "untapped" }); }
    else log("Sewer-veillance Cam", { note: t ? "an opponent's creature" : "no target" });
  } else if (e === "hideaway") {
    const top = S.lib.splice(0, (C[it.name] || {}).hideaway || 5);
    if (!top.length) return;
    const n = await pickName(`${short(it.name)}: hideaway. Exile which card face down?`, top, top.find(x => !isLandCard(x)) || top[0], "Exile it", it.name);
    const hid = n || top[0];
    S.ex.push({ n: hid, hidden: true, by: it.src });
    if (src) src.hidden = hid;
    S.lib.push(...shuffle(top.filter((x, i) => i !== top.indexOf(hid))));
    log("hideaway", { c: "Fight Rigging", exiled: short(hid) });
  } else if (e === "rigging") {
    const crs = S.bf.filter(isCreatureP);
    const t = crs.length ? await pickPerm("Fight Rigging: a +1/+1 counter on which creature?", crs, "Put it there", null, RIGGING) : null;
    if (t && t !== "opp") { t.counters = (t.counters || 0) + 1; log("Fight Rigging", { counter: permLabel(t) }); }
    const hid = src && src.hidden, entry = hid && S.ex.find(x => x.n === hid && x.hidden && x.by === it.src);
    if (!entry || !S.bf.some(q => isCreatureP(q) && power(q) >= 7)) return;
    pendingArt = hid;
    const v = await openSheet(`Fight Rigging: you control a creature with power 7 or more. Play ${short(hid)} without paying its mana cost?`, null, [["Play it free", "go", "primary"], ["Not now", null]]);
    if (v !== "go") return;
    S.ex.splice(S.ex.indexOf(entry), 1); src.hidden = null;
    if (isLandCard(hid)) { S.landDrop = true; S.landsPlayed = (S.landsPlayed || 0) + 1; enterLand(hid, { shock: await shockAsk(hid) }); log("land", { c: short(hid), from: "Fight Rigging" }); }
    else { S.ex.push({ n: hid, play: true, until: S.turn }); await cast(hid, "exile", { free: true, alt: "Fight Rigging", noSnap: true }); }
  } else if (e === "robot") {
    const arts = S.bf.filter(isArtifactP);
    const t = arts.length ? await pickPerm("Tezzeret's emblem: three +1/+1 counters on which artifact?", arts, "Put them there", null, TEZ_CAP) : null;
    if (!t || t === "opp") return;
    if (!isCreatureP(t)) t.robot = true;
    t.counters = (t.counters || 0) + 3;
    log("Tezzeret emblem", { c: permLabel(t), counters: t.counters, robot: t.robot || undefined });
  } else if (e === "surveilLand") await surveil(it.name);
  else if (e === "chamber") {
    const lands = S.bf.filter(isLandP);
    const t = lands.length ? await pickPerm("Simic Growth Chamber: return a land you control to your hand", lands, "Return it", null, "Simic Growth Chamber") : null;
    if (t && t !== "opp") leaveBf(t, "hand", "Simic Growth Chamber");
  } else if (e === "desert") dealDamage({ kind: "opp", i: S.target }, 1, "Sunscorched Desert");
  else if (e === "talon") {
    const t = await pickPerm("Talon Gates: phase out up to one creature until its controller's next untap step?", S.bf.filter(isCreatureP), "Phase mine out", "An opponent's creature", "Talon Gates of Madara", true, true);
    if (t && t !== "opp") { S.bf = S.bf.filter(q => q !== t); (S.phased = S.phased || []).push(t); log("phase out", { c: permLabel(t), note: "back in your next untap step" }); }
    else log("Talon Gates", { note: t ? "an opponent's creature phased out" : "no target" });
  } else if (e === "gwenna") { if (src) { src.counters = (src.counters || 0) + 1; src.tapped = false; log("Gwenna", { counters: src.counters, untapped: true }); } }
}
/* the Kodama deck's activated abilities on the stack */
async function resolveKodamaAbility(it, src) {
  const e = it.eff;
  if (e === "abKdUntap") {
    for (const u of it.targets) {
      const t = S.bf.find(q => q.uid === u);
      if (!t) continue;
      t.tapped = false;
      if (it.tezC && isArtifactP(t) && isCreatureP(t)) t.counters = (t.counters || 0) + 1;
    }
    log(short(it.name), { untapped: it.label });
  } else if (e === "abKdMeloku") makeTokens([[ILLUSION, 1]], "Meloku");
  else if (e === "abKdSearch") {
    const n = await libPick(`${short(it.name)}: search for a land card`, isLandCard, it.name, false);
    if (n && it.bf) enterLand(n, { tapped: true }); else if (n) S.hand.push(n);
    log("tutor", { c: short(it.name), found: n ? short(n) : "nothing", to: n ? (it.bf ? "battlefield tapped" : "hand") : undefined });
  } else if (e === "abKdJar") {
    const j = { cards: [...S.hand], opp: S.opp.map(o => o.hand) };
    S.hand = []; draw(7, "Memory Jar");
    S.opp.forEach(o => { if (o.life > 0) { o.lib = Math.max(0, o.lib - 7); o.hand = 7; } });
    (S.jars = S.jars || []).push(j);
    log("Memory Jar", { exiled: j.cards.length, note: "each player drew seven; the old hands come back at the end step" });
  } else if (e === "abKdReturn") { const t = S.bf.find(q => q.uid === it.target); if (t) leaveBf(t, "hand", short(it.name)); else log("fizzle", { c: short(it.name), note: "the land left" }); }
  else if (e === "abKdDraw") draw(it.n || 1, short(it.name));
  else if (e === "abKdToken") { if (it.treasure) { addTreasure(1); log(short(it.name), { treasures: 1 }); } else makeTokens([[FISH, 1]], it.name); }
  else if (e === "abKdFlip") { const win = rnd() < 0.5; log("The Gold Saucer", { flip: win ? "W" : "L" }); if (win) { addTreasure(1); toast("Won the flip: a Treasure.", "win"); } else toast("Lost the flip.", "warn"); }
  else if (e === "abKdShift") {
    if (!src || !S.gy.includes(it.card)) { log("fizzle", { c: "Shifting Woodland", note: "the card or the land is gone" }); return; }
    src.copyOf = it.card; src.shiftTurn = S.turn;
    log("Shifting Woodland", { copy: short(it.card), note: "until end of turn" });
  } else if (e === "abKdDestroy") { const t = S.bf.find(q => q.uid === it.target); if (t) leaveBf(t, "die", "Staff of Compleation"); }
  else if (e === "abKdProlif") {
    const hit = [];
    for (const q of S.bf) { if (q.counters > 0) { q.counters++; hit.push(permLabel(q)); } else if (isPW(q) && q.loyalty > 0) { q.loyalty++; hit.push(permLabel(q) + " loyalty"); } }
    log("proliferate", { c: "Staff of Compleation", added: hit });
  } else if (e === "abKdLeyline") { for (const q of S.bf.filter(isCreatureP)) q.counters = (q.counters || 0) + 1; log("Leyline of Abundance", { note: "a +1/+1 counter on each creature you control" }); }
  else if (e === "abKdTez") {
    if (it.mode === "sX" || it.mode === "c3") {
      const max = it.mode === "c3" ? 1 : it.x;
      const n = await libPick(`${short(it.name)}: find an artifact card with mana value ${max} or less`, x => cardTypes(x).includes("artifact") && (C[x].mv || 0) <= max, it.name, false);
      log("tutor", { c: short(it.name), found: n ? short(n) : "nothing", to: n ? (it.mode === "sX" ? "battlefield" : "hand") : undefined });
      if (n && it.mode === "sX") await putOntoBf(n); else if (n) S.hand.push(n);
    } else if (it.mode === "s5") { for (const q of S.bf.filter(isArtifactP)) q.tez5 = S.turn; log("Tezzeret the Seeker", { note: "artifacts you control are 5/5 artifact creatures until end of turn" }); }
    else if (it.mode === "c7") { S.tezEmblem = (S.tezEmblem || 0) + 1; log("Tezzeret, Cruel Captain", { emblem: S.tezEmblem }); toast("Tezzeret's emblem: at the beginning of combat on your turn, three +1/+1 counters on an artifact you control.", "win"); }
  }
}
const KODAMA_SPELLS = ["Crop Rotation", "Summoner's Pact", "Tidal Bore"];
async function kodamaSpell(name, it) {
  if (name === "Crop Rotation") {
    const n = await libPick("Crop Rotation: put a land card onto the battlefield", isLandCard, name, false);
    if (n) await putOntoBf(n);
    log("tutor", { c: "Crop Rotation", found: n ? short(n) : "nothing", to: n ? "battlefield" : undefined });
  } else if (name === "Summoner's Pact") {
    const n = await libPick("Summoner's Pact: find a green creature card", x => cardTypes(x).includes("creature") && cardColors(x).includes("G"), name, false);
    if (n) S.hand.push(n);
    log("tutor", { c: "Summoner's Pact", found: n ? short(n) : "nothing", note: "pay {2}{G}{G} at your next upkeep" });
  } else if (name === "Tidal Bore") {
    const t = it.target && it.target.kind === "perm" ? S.bf.find(q => q.uid === it.target.uid) : null;
    if (it.target && it.target.kind === "perm" && !t) { log("fizzle", { c: "Tidal Bore", note: "the creature left" }); return; }
    if (!t) { log("effect", { c: "Tidal Bore", note: "tapped or untapped an opponent's creature" }); return; }
    t.tapped = !t.tapped; log("effect", { c: "Tidal Bore", target: permLabel(t), now: t.tapped ? "tapped" : "untapped" });
  }
}
/* the colours four mana from Baxter Building (or two from Gwenna) come in */
async function comboMana(title, n, art) {
  const cols = IDENT || COLORS;
  if (cols.length === 1) return { [cols]: n };
  const box = document.createElement("div"); box.className = "form";
  box.innerHTML = [...cols].map((ch, i) => `<label for="cm${ch}">${COLOR_NAME[ch]}</label><input id="cm${ch}" type="number" min="0" max="${n}" value="${i === 0 ? n : 0}" inputmode="numeric">`).join("");
  pendingArt = art;
  await openSheet(title, box, [["Add it", "go", "primary"]]);
  const out = {}; let left = n;
  for (const ch of cols) { const k = Math.max(0, Math.min(left, Math.floor(+(($("cm" + ch) || {}).value) || 0))); if (k) out[ch] = k; left -= k; }
  if (left) out[cols[0]] = (out[cols[0]] || 0) + left;
  return out;
}
const KODAMA_HAND = ["kSuspend", "kTalonHand"];
function kodamaHandButtons(name) {
  const c = C[name] || {}, out = [];
  if (c.suspend) out.push([`Suspend ${c.suspend} for {0} (exile it with ${c.suspend} time counters)`, "kSuspend", c.noCast ? "primary" : ""]);
  if (name === "Talon Gates of Madara") out.push(["{4}: put it onto the battlefield", "kTalonHand"]);
  return out;
}
async function kodamaHandAct(name, v) {
  if (v === "kSuspend") {
    S.hand.splice(S.hand.indexOf(name), 1); S.ex.push({ n: name, suspend: C[name].suspend });
    log("suspend", { c: short(name), counters: C[name].suspend });
    toast(`${short(name)} is suspended: a time counter comes off at each of your upkeeps.`);
  } else if (v === "kTalonHand") {
    const pay = autoPay({ g: 4 }, false);
    if (!pay.ok) { toast("Talon Gates costs {4} to put onto the battlefield.", "bad"); return false; }
    S.hand.splice(S.hand.indexOf(name), 1);
    log("activate", { c: "Talon Gates of Madara", note: "put onto the battlefield from hand", tapped: pay.tapped });
    await etb(enterLand(name));
    await settle();
  }
  return true;
}
const KODAMA_ACTS = ["kArbor", "kAlch", "kFaceUp", "kSpeaker", "kRanger", "kBreeze", "kMeloku", "kSage", "kGwenna", "kLeyline", "kMap", "kJar", "kCam", "kSignet",
  "kStaff1", "kStaff2", "kStaff3", "kStaff4", "kRoutes", "kRoutesDraw", "kTezS1", "kTezSX", "kTezS5", "kTezC0", "kTezC3", "kTezC7", "kBaxter", "kBaxterDraw", "kEnclave",
  "kCastle", "kVein", "kFountDraw", "kFountFish", "kFountTreasure", "kOboro", "kShift", "kTalon", "kSaucer", "kSaucerDraw", "kCave"];
function kodamaButtons(p, btns) {
  const id = ident(p), free = !p.tapped, ready = free && (!sick(p) || elixirOn()), land = !mooned(p);
  if (p.faceDown) {
    if (!p.manifest) btns.unshift(["Turn face up for {U} (morph)", "kFaceUp", "primary"]);
    else if (cardTypes(p.name).includes("creature")) btns.unshift([`Turn face up for {${C[p.name].c}} (manifested creature)`, "kFaceUp", "primary"]);
    return;
  }
  if (p.frog) return;
  const pw = (label, v) => { if (p.pwTurn !== S.turn) btns.unshift([label, v]); };
  if (id === "Arbor Elf" && ready) btns.unshift(["{T}: untap target Forest", "kArbor", "primary"]);
  if (id === "Aphetto Alchemist" && ready) btns.unshift(["{T}: untap target artifact or creature", "kAlch", "primary"]);
  if (id === "Formidable Speaker" && ready) btns.unshift(["{1}, {T}: untap another target permanent", "kSpeaker", "primary"]);
  if (id === "Quirion Ranger" && p.rangerTurn !== S.turn) btns.unshift(["Return a Forest you control: untap target creature (once a turn)", "kRanger", "primary"]);
  if (id === "Oboro Breezecaller") btns.unshift(["{2}, return a land you control: untap target land", "kBreeze", "primary"]);
  if (id === "Meloku the Clouded Mirror") btns.unshift(["{1}, return a land you control: a 1/1 flying Illusion", "kMeloku", "primary"]);
  if (id === "Somberwald Sage" && ready) btns.unshift(["{T}: three mana of one colour (only for creature spells)", "kSage", "primary"]);
  if (id === GWENNA && ready) btns.unshift(["{T}: two mana in any colours (only for creature spells)", "kGwenna", "primary"]);
  if (id === "Leyline of Abundance") btns.push(["{6}{G}{G}: a +1/+1 counter on each creature you control", "kLeyline"]);
  if (id === "Expedition Map" && free) btns.unshift(["{2}, {T}, sacrifice: search for a land card", "kMap", "primary"]);
  if (id === "Memory Jar" && free) btns.unshift(["{T}, sacrifice: each player exiles their hand and draws seven", "kJar", "primary"]);
  if (id === CAM) btns.push(["{3}{U}, sacrifice: draw two cards", "kCam"]);
  if (id === "Simic Signet" && free) btns.unshift(["{1}, {T}: add {G}{U}", "kSignet", "primary"]);
  if (id === "Staff of Compleation" && free) btns.unshift(["{T}, 2 life: one mana of any colour", "kStaff2", "primary"], ["{T}, 4 life: draw a card", "kStaff4"], ["{T}, 3 life: proliferate", "kStaff3"], ["{T}, 1 life: destroy a permanent you own", "kStaff1"]);
  if (id === "Trade Routes") btns.push(["{1}: return a land you control to your hand", "kRoutes"], ["{1}, discard a land card: draw a card", "kRoutesDraw"]);
  if (id === TEZ_SEEKER && isPW(p)) { pw("−5: artifacts become 5/5 artifact creatures until end of turn", "kTezS5"); pw("−X: an artifact with mana value X or less onto the battlefield", "kTezSX"); pw("+1: untap up to two artifacts", "kTezS1"); }
  if (id === TEZ_CAP && isPW(p)) { pw("−7: emblem (three +1/+1 counters on an artifact each combat)", "kTezC7"); pw("−3: an artifact with mana value 1 or less to your hand", "kTezC3"); pw("0: untap an artifact or creature", "kTezC0"); }
  if (isPW(p) && !isRalPW(p)) btns.push(["Loyalty +1", "loy+"], ["Loyalty −1", "loy-"]);
  if (!land) return;
  if (id === "Baxter Building" && free) { btns.push(["{4}, {T}: four mana in any combination of colours", "kBaxter"]); if (S.bf.some(q => isCreatureP(q) && toughness(q) >= 4)) btns.push(["{4}, {T}: draw a card", "kBaxterDraw"]); }
  if (id === "Bonders' Enclave" && free && S.bf.some(q => isCreatureP(q) && power(q) >= 4)) btns.push(["{3}, {T}: draw a card", "kEnclave"]);
  if (id === "Castle Garenbrig" && free) btns.push(["{2}{G}{G}, {T}: six {G} for creature spells", "kCastle"]);
  if (id === "Crystal Vein" && free) btns.push(["{T}, sacrifice: add {C}{C}", "kVein"]);
  if (id === "Fountainport" && free) btns.push(["{2}, {T}, sacrifice a token: draw a card", "kFountDraw"], ["{3}, {T}, pay 1 life: a 1/1 Fish", "kFountFish"], ["{4}, {T}: a Treasure", "kFountTreasure"]);
  if (id === "Oboro, Palace in the Clouds") btns.push(["{1}: return Oboro to your hand", "kOboro"]);
  if (p.name === "Shifting Woodland" && !p.shiftTurn && delirium()) btns.push(["Delirium {2}{G}{G}: a copy of a permanent card in your graveyard until end of turn", "kShift"]);
  if (id === "Talon Gates of Madara" && free) btns.push(["{1}, {T}: one mana of any colour", "kTalon"]);
  if (id === "The Gold Saucer" && free) btns.push(["{2}, {T}: flip a coin, a Treasure if you win", "kSaucer"], ["{3}, {T}, sacrifice two artifacts: draw a card", "kSaucerDraw"]);
  if (id === "Urza's Cave" && free) btns.push(["{3}, {T}, sacrifice: a land card onto the battlefield tapped", "kCave"]);
}
async function kodamaPermAct(p, v) {
  const uid = p.uid, me = () => S.bf.find(x => x.uid === uid), name = ident(p);
  const tapAndPay = (cost, what) => {   // tap it first so it can't pay for itself; autoPay rolls the state back when it fails
    p.tapped = true;
    const pay = autoPay(cost, false);
    if (!pay.ok) { const q = me(); if (q) q.tapped = false; toast(`${what} needs ${costText(cost)}.`, "bad"); return null; }
    if (pay.tapped.length) log("pay", { c: short(name), tapped: pay.tapped });
    return pay;
  };
  const pay = (cost, what) => { const r = autoPay(cost, false); if (!r.ok) { toast(`${what} needs ${costText(cost)}.`, "bad"); return null; } if (r.tapped.length) log("pay", { c: short(name), tapped: r.tapped }); return r; };
  const untapAb = async (title, perms, extra = {}) => {
    const t = await pickPerm(title, perms, "Untap it", null, p.name);
    if (!t || t === "opp") return false;
    return { uid: t.uid, label: permLabel(t), ...extra };
  };
  const returnLand = async (title) => {
    const lands = S.bf.filter(isLandP).sort((a, b) => b.tapped - a.tapped);
    const l = await pickPerm(title, lands, "Return it", null, p.name);
    if (!l || l === "opp") return null;
    return l;
  };
  if (v === "kFaceUp") {
    if (!pay(p.manifest ? parseCost(C[p.name].c) : { g: 0, U: 1 }, "Turning it face up")) return false;
    p.faceDown = false; log("morph", { c: short(p.name), note: "turned face up" });
  } else if (v === "kArbor" || v === "kAlch" || v === "kSpeaker" || v === "kTezC0") {
    const perms = v === "kArbor" ? S.bf.filter(q => landTypesP(q).includes("F")) : v === "kSpeaker" ? S.bf.filter(q => q !== p) : S.bf.filter(q => isArtifactP(q) || isCreatureP(q));
    perms.sort((a, b) => b.tapped - a.tapped);
    const t = await untapAb(`${short(name)}: untap which ${v === "kArbor" ? "Forest" : v === "kSpeaker" ? "permanent" : "artifact or creature"}?`, perms);
    if (!t) return false;
    if (v === "kSpeaker") { if (!tapAndPay({ g: 1 }, "Formidable Speaker")) return false; }
    else if (v === "kTezC0") { if (S.stack.length) { toast("Loyalty abilities are sorcery speed: resolve the stack first.", "warn"); return false; } p.pwTurn = S.turn; log("loyalty", { c: short(name), ability: "0", loyalty: p.loyalty }); }
    else p.tapped = true;
    await pushAbility("abKdUntap", { src: uid, targets: [t.uid], label: t.label, name, tezC: v === "kTezC0" || undefined });
  } else if (v === "kRanger") {
    const forests = S.bf.filter(q => landTypesP(q).includes("F")).sort((a, b) => b.tapped - a.tapped);
    const f = await pickPerm("Quirion Ranger: return which Forest you control to your hand?", forests, "Return it", null, p.name);
    if (!f || f === "opp") return false;
    const crs = S.bf.filter(q => q !== f && isCreatureP(q)).sort((a, b) => b.tapped - a.tapped);
    const t = await untapAb("Quirion Ranger: untap which creature?", crs);
    if (!t) return false;
    p.rangerTurn = S.turn;
    leaveBf(f, "hand", "Quirion Ranger");
    await pushAbility("abKdUntap", { src: uid, targets: [t.uid], label: t.label, name });
  } else if (v === "kBreeze") {
    const l = await returnLand("Oboro Breezecaller: return which land you control to your hand?");
    if (!l) return false;
    const t = await untapAb("Oboro Breezecaller: untap which land?", S.bf.filter(q => q !== l && isLandP(q)).sort((a, b) => b.tapped - a.tapped));
    if (!t) return false;
    if (!pay({ g: 2 }, "Oboro Breezecaller")) return false;
    leaveBf(S.bf.find(q => q.uid === l.uid), "hand", "Oboro Breezecaller");
    await pushAbility("abKdUntap", { src: uid, targets: [t.uid], label: t.label, name });
  } else if (v === "kMeloku") {
    const l = await returnLand("Meloku: return which land you control to your hand?");
    if (!l) return false;
    const luid = l.uid;
    if (!pay({ g: 1 }, "Meloku")) return false;
    const q = S.bf.find(x => x.uid === luid); if (q) leaveBf(q, "hand", "Meloku");
    await pushAbility("abKdMeloku", { src: uid });
  } else if (v === "kSage" || v === "kGwenna") {
    const n = v === "kSage" ? 3 : 2, r = restriction(p);
    let mix;
    if (v === "kSage") { const col = await chooseColor("Somberwald Sage: three mana of which colour?", IDENT || COLORS, p.name); if (!col) return false; mix = { [col]: 3 }; }
    else mix = await comboMana("Gwenna: two mana in any combination of colours (only for creature spells)", 2, p.name);
    p.tapped = true;
    S.rpool = S.rpool || [];
    for (const [ch, k] of Object.entries(mix)) for (let i = 0; i < k; i++) S.rpool.push({ c: ch, ...r });
    if (kinnans()) { const ch = Object.keys(mix)[0]; addMana(ch, kinnans()); }
    if (greenPerCreature()) addMana("G", greenPerCreature());
    log("tap", { c: short(p.name), mana: Object.entries(mix).map(([ch, k]) => ch + k).join(" "), only: r.label, extraG: greenPerCreature() || undefined });
    toast(`${n} mana for creature spells only. It pays for the next one you cast.`, "win");
  } else if (v === "kLeyline") { if (!pay({ g: 6, G: 2 }, "Leyline of Abundance")) return false; await pushAbility("abKdLeyline", { src: uid }); }
  else if (v === "kMap" || v === "kCave") {
    if (!tapAndPay({ g: v === "kMap" ? 2 : 3 }, short(name))) return false;
    leaveBf(me(), "die", short(name));
    await pushAbility("abKdSearch", { name, bf: v === "kCave" || undefined });
  } else if (v === "kJar") { p.tapped = true; leaveBf(me(), "die", "Memory Jar"); await pushAbility("abKdJar"); }
  else if (v === "kCam") {
    if (!pay({ g: 3, U: 1 }, "Sewer-veillance Cam")) return false;
    S.stack.push({ id: S.nextId++, kind: "trigger", eff: "abKdDraw", ability: true, name, n: 2 }); log("activate", { c: "Sewer-veillance Cam: draw two cards" });
    leaveBf(me(), "die", "Sewer-veillance Cam");   // sacrificed as the cost: its leaves trigger goes on top
    await settle();
  }
  else if (v === "kSignet") { if (!tapAndPay({ g: 1 }, "Simic Signet")) return false; addMana("G", 1); addMana("U", 1); if (kinnans()) addMana("G", kinnans()); log("tap", { c: "Simic Signet", mana: "GU" }); }
  else if (v.startsWith("kStaff")) {
    const life = +v.slice(6);
    if (v === "kStaff1") {
      const t = await pickPerm("Staff of Compleation: destroy which permanent you own?", S.bf.filter(q => !q.borrowed), "Destroy it", null, p.name);
      if (!t || t === "opp") return false;
      p.tapped = true; S.life -= 1; log("Staff of Compleation", { life: -1 });
      await pushAbility("abKdDestroy", { src: uid, target: t.uid, label: permLabel(t) });
    } else if (v === "kStaff2") {
      const col = await chooseColor("Staff of Compleation: which colour?", IDENT || COLORS, p.name); if (!col) return false;
      p.tapped = true; S.life -= 2; addMana(col, 1); if (kinnans()) addMana(col, kinnans());
      log("tap", { c: "Staff of Compleation", mana: col, life: -2 });
    } else { p.tapped = true; S.life -= life; log("Staff of Compleation", { life: -life }); await pushAbility(life === 3 ? "abKdProlif" : "abKdDraw", { src: uid, name: p.name, n: 1 }); }
  } else if (v === "kRoutes" || v === "kOboro") {
    const l = v === "kOboro" ? p : await returnLand("Trade Routes: return which land you control to your hand?");
    if (!l) return false;
    if (!pay({ g: 1 }, short(name))) return false;
    await pushAbility("abKdReturn", { src: uid, target: l.uid, label: permLabel(l), name });
  } else if (v === "kRoutesDraw") {
    const lands = S.hand.filter(isLandCard);
    if (!lands.length) { toast("Trade Routes needs a land card in your hand to discard.", "warn"); return false; }
    const d = await pickName("Trade Routes: discard which land card?", lands, lands[0], "Discard it", p.name);
    if (!d) return false;
    if (!pay({ g: 1 }, "Trade Routes")) return false;
    S.hand.splice(S.hand.indexOf(d), 1); toGy(d); log("discard", { c: short(d), by: "Trade Routes" });
    await pushAbility("abKdDraw", { name: p.name, n: 1 });
  } else if (v.startsWith("kTez")) {
    if (S.stack.length) { toast("Loyalty abilities are sorcery speed: resolve the stack first.", "warn"); return false; }
    const cost = { kTezS1: 1, kTezS5: -5, kTezC3: -3, kTezC7: -7 }[v];
    let x = 0, label = "";
    if (v === "kTezSX") {
      const box = document.createElement("div"); box.className = "form";
      box.innerHTML = `<label for="tezX">X (loyalty ${p.loyalty || 0})</label><input id="tezX" type="number" min="0" max="${p.loyalty || 0}" value="${Math.min(3, p.loyalty || 0)}" inputmode="numeric">`;
      pendingArt = p.name;
      if ((await openSheet("Tezzeret the Seeker: −X", box, [["Search", "go", "primary"], ["Cancel", null]])) !== "go") return false;
      x = Math.max(0, Math.min(p.loyalty || 0, Math.floor(+$("tezX").value || 0)));
    }
    const delta = v === "kTezSX" ? -x : cost;
    if ((p.loyalty || 0) + delta < 0) { toast(`${short(name)} needs ${-delta} loyalty for that.`, "bad"); return false; }
    let targets = null;
    if (v === "kTezS1") {
      const arts = S.bf.filter(isArtifactP).sort((a, b) => b.tapped - a.tapped);
      const idx = arts.length ? await multiPick("Tezzeret the Seeker +1: untap up to two artifacts", arts.map(permLabel), Math.min(2, arts.length), arts.map((a, i) => i).filter(i => arts[i].tapped).slice(0, 2), false, p.name, "Untap them") : [];
      if (idx === null) return false;
      targets = idx.map(i => arts[i].uid); label = idx.map(i => permLabel(arts[i])).join(" and ") || "nothing";
    }
    p.loyalty = (p.loyalty || 0) + delta; p.pwTurn = S.turn;
    log("loyalty", { c: short(name), ability: v === "kTezSX" ? "−" + x : (delta > 0 ? "+" : "") + delta, loyalty: p.loyalty });
    if (targets) await pushAbility("abKdUntap", { src: uid, targets, label, name });
    else await pushAbility("abKdTez", { src: uid, name, mode: { kTezSX: "sX", kTezS5: "s5", kTezC3: "c3", kTezC7: "c7" }[v], x, label: { kTezSX: `−${x}: find an artifact with mana value ${x} or less`, kTezS5: "−5: artifacts become 5/5 until end of turn", kTezC3: "−3: find an artifact with mana value 1 or less", kTezC7: "−7: emblem" }[v] });
    const q = me(); if (q && q.loyalty <= 0) leaveBf(q, "die", "no loyalty");
  } else if (v === "kBaxter") {
    if (!tapAndPay({ g: 4 }, "Baxter Building")) return false;
    const mix = await comboMana("Baxter Building: four mana in any combination of colours", 4, p.name);
    for (const [ch, k] of Object.entries(mix)) addMana(ch, k);
    log("tap", { c: "Baxter Building", mana: Object.entries(mix).map(([ch, k]) => ch + k).join(" ") });
  } else if (v === "kBaxterDraw" || v === "kEnclave") { if (!tapAndPay({ g: v === "kEnclave" ? 3 : 4 }, short(name))) return false; await pushAbility("abKdDraw", { name, n: 1 }); }
  else if (v === "kCastle") {
    if (!tapAndPay({ g: 2, G: 2 }, "Castle Garenbrig")) return false;
    S.rpool = S.rpool || []; for (let i = 0; i < 6; i++) S.rpool.push({ c: "G", kind: "creature", label: "creature spells" });
    log("tap", { c: "Castle Garenbrig", mana: "G6", only: "creature spells" });
    toast("Six {G} for creature spells only. It pays for the next one you cast.", "win");
  } else if (v === "kVein") { p.tapped = true; leaveBf(me(), "die", "Crystal Vein"); addMana("C", 2); log("tap", { c: "Crystal Vein", mana: "CC", sacrificed: true }); }
  else if (v === "kFountDraw") {
    const toks = S.bf.filter(q => q.token);
    if (!toks.length && !S.treasures) { toast("Fountainport needs a token to sacrifice.", "warn"); return false; }
    let t = null;
    if (toks.length) { t = await pickPerm("Fountainport: sacrifice which token?", toks, "Sacrifice it", S.treasures ? "A Treasure" : null, p.name); if (!t) return false; }
    else t = "opp";
    if (!tapAndPay({ g: 2 }, "Fountainport")) return false;
    if (t === "opp") { S.treasures--; log("sacrifice", { c: "Treasure", by: "Fountainport" }); } else leaveBf(S.bf.find(q => q.uid === t.uid), "die", "Fountainport");
    await pushAbility("abKdDraw", { name, n: 1 });
  } else if (v === "kFountFish" || v === "kFountTreasure") {
    if (!tapAndPay({ g: v === "kFountFish" ? 3 : 4 }, "Fountainport")) return false;
    if (v === "kFountFish") S.life -= 1;
    await pushAbility("abKdToken", { name, treasure: v === "kFountTreasure" || undefined });
  } else if (v === "kShift") {
    const cards = [...new Set(S.gy.filter(n => PERM_KINDS.some(k => cardTypes(n).includes(k))))];
    if (!cards.length) { toast("No permanent card in your graveyard.", "warn"); return false; }
    const n = await pickName("Shifting Woodland: become a copy of which permanent card in your graveyard?", cards, cards[0], "Copy it", p.name);
    if (!n) return false;
    if (!pay({ g: 2, G: 2 }, "Shifting Woodland")) return false;
    await pushAbility("abKdShift", { src: uid, card: n });
  } else if (v === "kTalon") {
    if (!tapAndPay({ g: 1 }, "Talon Gates")) return false;
    const col = await chooseColor("Talon Gates: which colour?", IDENT || COLORS, p.name) || (IDENT || "G")[0];
    addMana(col, 1); log("tap", { c: "Talon Gates of Madara", mana: col });
  } else if (v === "kSaucer") { if (!tapAndPay({ g: 2 }, "The Gold Saucer")) return false; await pushAbility("abKdFlip", { src: uid }); }
  else if (v === "kSaucerDraw") {
    const arts = S.bf.filter(isArtifactP), names = [...arts.map(permLabel), ...Array(S.treasures).fill("Treasure")];
    if (names.length < 2) { toast("The Gold Saucer needs two artifacts to sacrifice.", "warn"); return false; }
    const idx = await multiPick("The Gold Saucer: sacrifice two artifacts", names, 2, names.map((n, i) => i).filter(i => i >= arts.length).slice(0, 2), true, p.name, "Sacrifice them");
    if (!idx) return false;
    if (!tapAndPay({ g: 3 }, "The Gold Saucer")) return false;
    for (const i of idx) { if (i >= arts.length) S.treasures--; else leaveBf(arts[i], "die", "The Gold Saucer"); }
    await pushAbility("abKdDraw", { name, n: 1 });
  }
  return true;
}
/* ------------------------------------------------------------------ Cmdr. Troi and opponents' turns
   Troi's ability works only on an opponent's turn, so while you control it (or Marvin borrowing it) passing the
   turn walks through each opponent's turn: S.oppTurn is whose turn it is, your permanents stay tapped (Bender's
   Waterskin untaps), and you act at instant speed until you end their turn. Each opponent plays one of the other
   built-in decks and holds real cards from it, so Troi's offer has a spell to copy: they take it when they hold
   a nonland card and a roll against your "they take it" chance succeeds, casting their most expensive spell.
   The deck's activated abilities live in TABILS so Marvin can borrow the creature ones and the Bracers can copy them. */
const TROI = "Cmdr. Troi, Outgoing Empath", MARVIN = "Marvin, Murderous Mimic", TWINNING = "Twinning Staff", INTRUDER = "Intruder Alarm";
const MYR = "Phyrexian Myr Token", APE = "Ape Token", FROGLIZ = "Frog Lizard Token";
C[MYR] = { n: MYR, s: "Phyrexian Myr", k: "creature", kt: ["artifact", "creature"], c: "U", pt: [2, 1], ty: ["Phyrexian", "Myr"], token: 1 };
C[APE] = { n: APE, s: "Ape", k: "creature", c: "G", pt: [3, 3], ty: ["Ape"], token: 1 };
C[FROGLIZ] = { n: FROGLIZ, s: "Frog Lizard", k: "creature", c: "G", pt: [3, 3], ty: ["Frog", "Lizard"], token: 1 };
Object.assign(TFX, {
  "Magic Damper": { untap: 1, pump: 1, note: "hexproof until end of turn" }, "Octopus Form": { untap: 1, pump: 1, note: "hexproof until end of turn" },
  "Shore Up": { untap: 1, pump: 1, note: "hexproof until end of turn" }, "Refocus": { untap: 1, draw: 1 },
});
Object.assign(TRIG, {
  abTrOffer:  { nm: "Troi", src: TROI, rank: 6, label: it => `${short(it.name || TROI)}: opponent ${it.opp + 1} may cast a spell free; you copy it, or you draw` },
  abTrUntap:  { nm: "Untap", rank: 6, label: it => `${short(it.name)}: untap ${it.label}` },
  abTrTap:    { nm: "Tap", rank: 6, label: it => `${short(it.name)}: ${it.label}` },
  abTrCopy:   { nm: "Copy", rank: 6, label: it => `${short(it.name)}: copy ${it.label}` },
  abTrNote:   { nm: "Ability", rank: 6, label: it => `${short(it.name)}: ${it.label}` },
  alarm:      { nm: "Intruder Alarm", src: INTRUDER, rank: 3, label: () => "Intruder Alarm: a creature entered, untap all creatures" },
  sting:      { nm: "Sting", src: "Sting, the Glinting Dagger", rank: 3, label: it => `Sting: untap ${it.label}` },
  brudiclad:  { nm: "Brudiclad", src: "Brudiclad, Telchor Engineer", rank: 4, label: () => "Brudiclad: a 2/1 Myr, then your other tokens may become copies of one" },
  vizier:     { nm: "Vizier", src: "Vizier of Tumbling Sands", rank: 5, label: () => "Vizier of Tumbling Sands: cycled, untap target permanent" },
});
const TROI_TRIGS = ["alarm", "sting", "brudiclad", "vizier"];
const leg = q => !!(C[ident(q)] || {}).leg && !q.nonLegend;
function twinning() { return S.bf.filter(q => ident(q) === TWINNING && !q.frog).length; }
function elixirOn() { return S.bf.some(q => ident(q) === "Thousand-Year Elixir" && !q.frog); }
function turnKey() { return S.oppTurn != null ? `o${S.turn}.${S.oppTurn}` : `y${S.turn}`; }
/* ---- the activated abilities: id -> what it is; card name -> its abilities */
const TA = {
  troi:        { label: "{T}: an opponent whose turn it is may cast a spell free; you copy it, or you draw", tap: 1 },
  untapAny:    { label: "{T}: untap another target permanent", tap: 1, pool: "other" },
  untapMine:   { label: "{T}: untap another target permanent you control", tap: 1, pool: "other" },
  untapArtCr:  { label: "{T}: untap target artifact or creature", tap: 1, pool: "artcr" },
  untapLegends:{ label: "{T}: untap two other target legendary creatures", tap: 1, pool: "legendOther", n: 2 },
  untapTapper: { label: "{1}, {T}: untap target creature with a {T} ability", tap: 1, cost: { g: 1 }, pool: "tapper" },
  untapCreature:{ label: "{1}, {T}: untap target creature", tap: 1, cost: { g: 1 }, pool: "creature" },
  untapLegendMine: { label: "{1}, {T}: untap target legendary creature you control", tap: 1, cost: { g: 1 }, pool: "legend" },
  auraUntap:   { label: "{U}: untap enchanted creature", cost: { g: 0, U: 1 }, pool: "enchanted" },
  auraTap:     { label: "{U}: tap enchanted creature", cost: { g: 0, U: 1 } },
  pemFly:      { label: "{U}: enchanted creature gains flying until end of turn", cost: { g: 0, U: 1 }, note: "gains flying until end of turn" },
  pemShroud:   { label: "{U}: enchanted creature gains shroud until end of turn", cost: { g: 0, U: 1 }, note: "gains shroud until end of turn" },
  pemPT:       { label: "{1}: enchanted creature gets +1/−1 or −1/+1 until end of turn", cost: { g: 1 } },
  evidence:    { label: "{T}, collect evidence 3: tap target creature you don't control", tap: 1 },
  kelpieTap:   { label: "{T}: tap target permanent (eight or more lands)", tap: 1, need: () => S.bf.filter(isLandP).length >= 8 },
  waterbend:   { label: "Waterbend {3}, {T}: tap target creature an opponent controls", tap: 1, cost: { g: 3 } },
  errant:      { label: "{1}{U}, {T}: copy target spell you control that wasn't cast", tap: 1, cost: { g: 1, U: 1 } },
  staffCopy:   { label: "{7}, {T}: copy target instant or sorcery spell you control", tap: 1, cost: { g: 7 } },
};
const TABILS = {
  [TROI]: ["troi"], "Forensic Researcher": ["untapMine", "evidence"], "Ioreth of the Healing House": ["untapAny", "untapLegends"], "Kelpie Guide": ["untapMine", "kelpieTap"],
  "North Pole Patrol": ["untapMine", "waterbend"], "Vizier of Tumbling Sands": ["untapAny"], "Errant, Street Artist": ["errant"], "Aphetto Alchemist": ["untapArtCr"],
  "Magewright's Stone": ["untapTapper"], "Thousand-Year Elixir": ["untapCreature"], "Patriar's Seal": ["untapLegendMine"], [TWINNING]: ["staffCopy"],
  "Freed from the Real": ["auraUntap", "auraTap"], "Pemmin's Aura": ["auraUntap", "pemFly", "pemShroud", "pemPT"],
};
const OWN_BUTTON_ELSEWHERE = ["Aphetto Alchemist"];   // its own button comes from the Kodama section; Marvin still borrows it
/* a permanent's abilities from the table: Marvin has those of your other creatures with another name */
function abilitiesOf(p) {
  if (p.frog || p.faceDown) return [];
  const id = ident(p), own = (TABILS[id] || []).map(a => ({ id: a, from: id }));
  if (id !== MARVIN) return own;
  const out = [...own], seen = new Set();
  for (const q of S.bf) {
    const qi = ident(q);
    if (qi === MARVIN || q.frog || q.faceDown || !isCreatureP(q)) continue;
    for (const a of TABILS[qi] || []) if (!seen.has(a + qi)) { seen.add(a + qi); out.push({ id: a, from: qi }); }
  }
  return out;
}
function hasTapAbility(q) { return abilitiesOf(q).some(a => TA[a.id].tap) || (isCreatureP(q) && !!(C[ident(q)] || {}).mana) || ["Arbor Elf", "Aphetto Alchemist", "Formidable Speaker", "Somberwald Sage", GWENNA, "Kinnan, Bonder Prodigy"].includes(ident(q)); }
function troiOut() { return S.bf.some(q => abilitiesOf(q).some(a => a.id === "troi")); }
function poolFor(kind, src) {
  const other = q => q !== src;
  const list = { other: S.bf.filter(other), artcr: S.bf.filter(q => isArtifactP(q) || isCreatureP(q)), legendOther: S.bf.filter(q => other(q) && isCreatureP(q) && leg(q)),
    tapper: S.bf.filter(q => isCreatureP(q) && hasTapAbility(q)), creature: S.bf.filter(isCreatureP), legend: S.bf.filter(q => isCreatureP(q) && leg(q)),
    enchanted: S.bf.filter(q => src && q.uid === src.on) }[kind] || [];
  return list.sort((a, b) => b.tapped - a.tapped);
}
/* ---- opponents: a deck each, and a hand of real cards from it */
function oppDecks() {
  const all = DECKS.filter(d => d.id !== DECK.id && !d.commanders.some(n => COMMANDERS.includes(n))), casual = all.filter(d => d.casual);
  return casual.length ? casual : all;   // the casual decks are the opponents when there are any
}
function oppDeckOf(i) {
  const o = S.opp[i], pool = oppDecks();
  if (!pool.length) return null;
  if (!o.deck || !pool.some(d => d.id === o.deck)) o.deck = pool[i % pool.length].id;   // one deck per seat
  return pool.find(d => d.id === o.deck);
}
/* the cards opponent i holds: kept between activations, topped up from their deck when they draw, trimmed when they spend cards */
function oppCards(i) {
  const o = S.opp[i], d = oppDeckOf(i);
  if (!d) return [];
  o.cards = (o.cards || []).filter(n => C[n]);
  while (o.cards.length > o.hand) o.cards.splice(Math.floor(rnd() * o.cards.length), 1);
  while (o.cards.length < o.hand) o.cards.push(d.cards[Math.floor(rnd() * d.cards.length)]);
  return o.cards;
}
function troiChance() { try { const v = +localStorage.getItem("cge-troi-accept"); return v >= 0 && v <= 100 && localStorage.getItem("cge-troi-accept") !== null ? v : 50; } catch (e) { return 50; } }
/* ---- opponents' turns */
function beginOppTurn() {
  const i = S.oppQueue.shift();
  S.oppTurn = i;
  const o = S.opp[i];
  const woke = [];
  for (const p of S.bf) if ((C[ident(p)] || {}).otherUntap && p.tapped && !p.frog) { p.tapped = false; woke.push(short(p.name)); }   // Bender's Waterskin
  if (o.lib > 0) { o.lib--; o.hand++; oppDrew2(i, 1, false); }
  log("opponent's turn", { opp: i + 1, hand: o.hand, untapped: woke.length ? woke : undefined });
  if (simOpps) planOppTurn(i);
  toast(`Opponent ${i + 1}'s turn (${o.hand} cards in hand)${S.oppPlan && S.oppPlan.length ? `. They will cast ${S.oppPlan.length} spell${S.oppPlan.length === 1 ? "" : "s"}: press the turn button to see each one` : ""}. Act at instant speed, then end their turn.`, "win");
}
/* stepping through opponents' turns without Troi: when you hold a counter or copy spell and the simulation is on */
let stepOpps = true;
try { stepOpps = localStorage.getItem("cge-opp-steps") !== "off"; } catch (e) { /* default on */ }
const ANSWERS = ["Narset's Reversal", "See Double", "Tempt with Mayhem", "Mana Drain", "Arcane Denial", "Theoretical Duplication", "Nix", "Rewind", "Unwind"];
function holdsAnswer() { return S.hand.some(n => { const c = C[n] || {}; return (c.k === "instant" || c.flash) && (c.protect || c.copier || ANSWERS.includes(n)); }); }
function oppWindows() { return troiOut() || (simOpps && stepOpps && holdsAnswer()); }
/* their turn is simulated as it starts, and the spells it rolled become real cards from their hand, cast one at a time */
function planOppTurn(i) {
  const o = S.opp[i];
  oppCards(i);
  const sim = simulateOpponents([i]);
  S.oppSim = sim; S.oppPlanned = i;
  const plan = [];
  for (const k of ((sim.opps[0] || {}).spells || [])) {
    const castable = (o.cards || []).filter(n => C[n] && !isLandCard(n) && !C[n].protect && !C[n].copier);   // they don't fire counters into an empty stack
    const kind = castable.filter(n => cardTypes(n).includes("creature") === (k === "creature"));
    const pool = kind.length ? kind : castable;
    if (!pool.length) break;
    const n = pool[Math.floor(rnd() * pool.length)];
    o.cards.splice(o.cards.indexOf(n), 1);
    plan.push(n);
  }
  S.oppPlan = plan;
  if (plan.length) log("opponent's plan", { opp: i + 1, spells: plan.length });
}
async function oppCastNext() {
  if (S.stack.length) { toast("Resolve the stack before they cast their next spell.", "warn"); return; }
  snapshotUndo();
  const i = S.oppTurn, n = S.oppPlan.shift();
  S.stack.push({ id: S.nextId++, kind: "spell", name: n, oppCast: true, owner: i });
  log("opponent casts", { opp: i + 1, c: short(n) });
  toast(`Opponent ${i + 1} casts ${short(n)}. Respond with an instant (counter it, copy it), or resolve it.`, "win");
  render(); saveLocal();
}
async function resolveOppSpell(it) {
  const c = C[it.name] || {}, i = it.owner;
  log("resolve", { c: `opponent ${i + 1}'s ${short(it.name)}`, note: "it resolves for them" });
  if (cardTypes(it.name).includes("creature") && S.theoDup === turnKey()) theoDupCopy(it.name);
  if (c.wheel || c.tgt || /Swords|Path to|Vindicate|Void Rend|Anguished|Rollick|Dismember|Gift|Beast Within|Chaos Warp|Cyclonic|Farewell|Blasphemous|Toxic Deluge/.test(it.name))
    toast(`Opponent ${i + 1}'s ${short(it.name)} resolved. If it hits you or your permanents, apply that by hand.`, "warn");
}
async function endOppTurn() {
  if (S.stack.length) { toast("Resolve or clear the stack before ending their turn.", "warn"); return; }
  snapshotUndo();
  const i = S.oppTurn;
  if (S.oppPlanned !== i) S.oppSim = simOpps ? simulateOpponents([i]) : null;   // a planned turn was simulated as it began
  S.oppPlanned = null; S.oppPlan = null;
  casualAfterSim(S.oppSim);
  await afterOpponents();
  S.pool = emptyPool(); S.rpool = [];
  log("opponent's turn ends", { opp: i + 1 });
  S.oppQueue = (S.oppQueue || []).filter(j => aliveOpps().includes(j));
  if (S.oppQueue.length) { beginOppTurn(); render(); saveLocal(); return; }
  S.oppTurn = null; S.oppQueue = null;
  await passToYou(null, true);
}
/* ---- copying spells: Twinning Staff adds one each time */
async function copySpell(n, source, count = 1, extra = {}) {
  const k = count + twinning(), c = C[n] || {};
  for (let j = 0; j < k; j++) {
    const item = { id: S.nextId++, kind: "copy", name: n, ...extra };
    if (c.burn) item.target = await chooseTarget(`Copy of ${short(n)}: ${c.burn} damage to what?`, c.burn);
    else if (c.tgt) item.target = await chooseCreature(n, c.tgt);
    S.stack.push(item); S.turnStats.copies++;
    if (isSpell(n)) await putTriggers(magecraftItems(), `copy of ${short(n)}`);
  }
  log("copy", { c: short(source), of: short(n), copies: k, twinning: twinning() || undefined });
  return k;
}
/* a spell to copy: one on the stack, or an opponent's that you name */
async function pickSpell(source, ok, oppOk, mine) {
  const cands = S.stack.filter(x => x.kind !== "trigger" && ok(x.name) && (!mine || mine(x))).reverse();
  const btns = [["Copy it", "go", "primary"], ...(oppOk ? [["An opponent's spell", "opp"]] : []), ["Nothing", null]];
  const pick = cands.length ? (!oppOk && onlyChoice(cands, `${short(source)}: copy`, stackLabel(cands[0])) ? cands[0] : await stackPicker(`${short(source)}: which spell?`, cands, btns, cands[0])) : (oppOk ? "opp" : null);
  if (pick === "opp") { const n = await nameCard(`${short(source)}: which spell did the opponent cast?`, x => (C[x] || {}).k && !isLandCard(x), source); return n ? { opp: n } : null; }
  return pick && typeof pick === "object" ? { item: pick } : null;
}
async function nameCard(title, ok, art, pre = "") {
  const known = [...new Set(Object.values(C).filter(c => !c.token && ok(c.n)).map(c => c.n))].sort();
  const box = document.createElement("div"); box.className = "form";
  box.innerHTML = `<label for="ncName">Card name</label><input id="ncName" list="ncList" autocomplete="off" value="${esc(pre)}"><datalist id="ncList">${known.map(n => `<option value="${esc(n)}">`).join("")}</datalist>`;
  pendingArt = art;
  if ((await openSheet(title, box, [["That one", "go", "primary"], ["Cancel", null]])) !== "go") return null;
  const t = ($("ncName").value || "").trim().toLowerCase();
  const hit = known.find(x => x.toLowerCase() === t) || known.find(x => short(x).toLowerCase() === t);
  if (!hit && t) toast(`${$("ncName").value} isn't a card the playtester knows.`, "warn");
  return hit || null;
}
/* Troi's offer resolves: the opponent whose turn it is casts a spell free and you copy it, or you draw */
async function troiOffer(it) {
  const i = it.opp, o = i == null ? null : S.opp[i];
  if (!o || o.life <= 0) { log("Cmdr. Troi", { note: "no opponent to make the offer to" }); return; }
  const hand = oppCards(i), spells = hand.filter(n => !isLandCard(n)), d = oppDeckOf(i);
  const best = [...spells].sort((a, b) => ((C[b] || {}).mv || 0) - ((C[a] || {}).mv || 0))[0];
  const pct = troiChance();
  const box = document.createElement("div"); box.className = "form";
  box.innerHTML = `<p class="info" style="margin:0">Opponent ${i + 1}${d ? ` plays the ${esc(d.name)} list and` : ""} holds ${o.hand} card${o.hand === 1 ? "" : "s"}, ${spells.length} of them spell${spells.length === 1 ? "" : "s"}. With a spell in hand they take the offer this often, casting their most expensive one${best ? ` (${esc(short(best))})` : ""}.</p>
    <label for="troiPct">They take it (%)</label><input id="troiPct" type="number" min="0" max="100" value="${pct}" inputmode="numeric">`;
  pendingArt = TROI;
  const v = quiet ? "roll" : await openSheet(`Cmdr. Troi: opponent ${i + 1} may cast a spell from their hand without paying its mana cost`, box, [["See what they do", "roll", "primary"], ["They cast a spell…", "pick"], ["They decline: you draw", "no"]]);
  const p2 = $("troiPct") ? Math.max(0, Math.min(100, Math.floor(+$("troiPct").value))) : pct;
  if (!Number.isNaN(p2)) setPref("cge-troi-accept", String(p2));
  let n = null;
  if (v === "roll") n = spells.length && rnd() * 100 < p2 ? best : null;
  else if (v === "pick") n = await nameCard(`Opponent ${i + 1} casts which spell?`, x => (C[x] || {}).k && !isLandCard(x), TROI, best || "");
  if (!n) {
    log("Cmdr. Troi", { opp: i + 1, took: "no", why: v === "roll" ? (spells.length ? "they declined" : "no spell in hand") : "declined" });
    draw(1, "Cmdr. Troi");
    toast(`Opponent ${i + 1} declined${v === "roll" && !spells.length ? " (no spell in hand)" : ""}: you drew a card.`);
    return;
  }
  const at = o.cards.indexOf(n); if (at >= 0) o.cards.splice(at, 1);
  o.hand = Math.max(0, o.hand - 1);
  log("Cmdr. Troi", { opp: i + 1, took: "yes", cast: short(n), note: "their spell resolves for them; you copy it" });
  toast(`Opponent ${i + 1} cast ${short(n)} for free. Your copy is on the stack.${(C[n] || {}).wheel ? " Their own spell affects you too: apply it by hand." : ""}`, "win");
  await copySpell(n, it.name || TROI);
  if (S.theoDup === turnKey() && cardTypes(n).includes("creature")) theoDupCopy(n);
}
function theoDupCopy(n) {
  const tok = { uid: S.nextId++, name: n, copyOf: n, token: true, tapped: false, etbTurn: S.turn };
  S.bf.push(tok); noteEnter(tok);
  log("Theoretical Duplication", { token: short(n) });
}
async function theoDupManual() {
  const n = await nameCard("Theoretical Duplication: which nontoken creature entered under an opponent's control?", x => cardTypes(x).includes("creature"), "Theoretical Duplication");
  if (!n) return;
  snapshotUndo(); theoDupCopy(n); await settle(); render(); saveLocal();
}
/* Battlemage's and Illusionist's Bracers: an ability of the equipped creature is copied */
async function bracersCopy(it) {
  const src = S.bf.find(q => q.uid === it.src);
  if (!src || !isCreatureP(src)) return;
  for (const eq of equipOn(src)) {
    const kind = (C[ident(eq)] || {}).bracers; if (!kind) continue;
    if (kind === "pay") {
      pendingArt = eq.name;
      const v = await openSheet(`Battlemage's Bracers: pay {1} to copy "${TRIG[it.eff].label(it)}"?`, null, [["Pay {1} and copy", "go", "primary"], ["Don't", null]]);
      if (v !== "go") continue;
      const pay = autoPay({ g: 1 }, false); if (!pay.ok) { toast("Not enough mana to copy it.", "warn"); continue; }
    }
    const copy = { ...it, id: S.nextId++, copied: true, auto: false };
    if (it.pool && it.targets) {   // you may choose new targets for the copy
      const t = await pickPerm(`Copy of the untap (${short(eq.name)}): untap which? Nothing keeps ${it.label}`, poolFor(it.pool, src), "Untap it", null, eq.name, false, true);
      if (t && t !== "opp") { copy.targets = [t.uid]; copy.label = permLabel(t); }
    }
    S.stack.push(copy);
    log("copy", { c: short(eq.name), of: TRIG[it.eff].label(it) });
  }
}
/* ---- battlefield buttons */
const TROI_ACTS = ["tAb", "tSignet", "tBluffs"];
function troiButtons(p, btns) {
  if (p.frog || p.faceDown) return;
  const c = C[ident(p)] || {}, free = !p.tapped;
  abilitiesOf(p).forEach((a, k) => {
    if (OWN_BUTTON_ELSEWHERE.includes(a.from) && a.from === ident(p)) return;
    const d = TA[a.id];
    if (d.tap && p.tapped) return;
    if (d.need && !d.need()) return;
    const tag = a.from !== ident(p) ? ` (${short(a.from)})` : "";
    const off = a.id === "troi" && S.oppTurn == null ? " (on an opponent's turn)" : "";
    btns.unshift([d.label + tag + off, "tAb:" + k, a.id === "troi" || /^untap/.test(a.id) ? "primary" : ""]);
  });
  if (c.signet && free) btns.unshift([`{1}, {T}: add ${[...c.signet].map(x => "{" + x + "}").join("")}`, "tSignet", "primary"]);
  if (c.filter && free && !mooned(p)) btns.push([`{${c.filter[0]}/${c.filter[1]}}, {T}: two mana (${c.filter[0]}${c.filter[0]}, ${c.filter}, ${c.filter[1]}${c.filter[1]})`, "tBluffs"]);
}
async function troiPermAct(p, v) {
  const uid = p.uid, name = ident(p);
  const payFor = (cost, what, tap) => {
    if (tap) p.tapped = true;
    const pay = autoPay(cost, false);
    if (!pay.ok) { const q = S.bf.find(x => x.uid === uid); if (q && tap) q.tapped = false; toast(`${what} needs ${costText(cost)}.`, "bad"); return null; }
    if (pay.tapped.length) log("pay", { c: short(name), tapped: pay.tapped });
    return pay;
  };
  if (v === "tSignet") { if (!payFor({ g: 1 }, short(name), true)) return false; for (const ch of C[name].signet) addMana(ch, 1); if (kinnans()) addMana(C[name].signet[0], kinnans()); log("tap", { c: short(name), mana: C[name].signet }); return true; }
  if (v === "tBluffs") {
    const f = C[name].filter;
    if (!payFor(parseCost(`{${f[0]}/${f[1]}}`), short(name), true)) return false;
    pendingArt = name;
    const m = await openSheet(`${short(name)}: which two?`, null, [[f[0] + f[0], f[0] + f[0], "primary"], [f, f], [f[1] + f[1], f[1] + f[1]]]) || f;
    for (const ch of m) addMana(ch, 1);
    log("tap", { c: short(name), mana: m });
    return true;
  }
  const a = abilitiesOf(p)[+v.split(":")[1]]; if (!a) return false;
  const d = TA[a.id], from = a.from, label0 = d.label;
  if (d.tap && sick(p) && !elixirOn() && isCreatureP(p)) { toast(`${short(p.name)} arrived this turn: no {T} abilities yet (no haste).`, "warn"); return false; }
  if (a.id === "troi") {
    if (S.oppTurn == null) { toast("Troi's ability targets the opponent whose turn it is. With Troi out, passing the turn walks you through each opponent's turn: use it there.", "warn"); return false; }
    p.tapped = true;
    await pushAbility("abTrOffer", { src: uid, opp: S.oppTurn, name: p.name === name ? TROI : p.name });
    return true;
  }
  if (d.pool) {
    const n = d.n || 1, cands = poolFor(d.pool, p);
    if (!cands.length) { toast("Nothing to untap.", "warn"); return false; }
    let picked;
    if (n > 1) {
      const idx = await multiPick(`${short(from)}: ${label0}`, cands.map(permLabel), Math.min(n, cands.length), cands.map((q, i) => i).slice(0, n), false, from, "Untap them");
      if (!idx || !idx.length) return false;
      picked = idx.map(i => cands[i]);
    } else {
      const t = await pickPerm(`${short(from)}: untap which?`, cands, "Untap it", null, from);
      if (!t || t === "opp") return false;
      picked = [t];
    }
    if (d.cost && !payFor(d.cost, short(p.name), !!d.tap)) return false;
    if (d.tap) p.tapped = true;
    await pushAbility("abTrUntap", { src: uid, targets: picked.map(q => q.uid), label: picked.map(permLabel).join(" and "), name: p.name, pool: d.pool });
    return true;
  }
  if (a.id === "errant" || a.id === "staffCopy") {
    const ok = a.id === "errant" ? (x => x.kind === "copy") : (x => isSpell(x.name));
    const cands = S.stack.filter(x => x.kind !== "trigger" && ok(x)).reverse();
    if (!cands.length) { toast(a.id === "errant" ? "Errant copies a spell you control that wasn't cast: a copy on the stack." : "No instant or sorcery spell of yours on the stack.", "warn"); return false; }
    const t = onlyChoice(cands, `${short(from)}: copy`, stackLabel(cands[0])) ? cands[0] : await stackPicker(`${short(from)}: copy which spell?`, cands, [["Copy it", "go", "primary"], ["Cancel", null]], cands[0]);
    if (!t || typeof t !== "object") return false;
    if (!payFor(d.cost, short(p.name), true)) return false;
    await pushAbility("abTrCopy", { src: uid, name: p.name, spell: t.name, label: stackLabel(t) });
    return true;
  }
  if (a.id === "auraTap" || a.id === "pemFly" || a.id === "pemShroud" || a.id === "pemPT" || a.id === "evidence" || a.id === "kelpieTap" || a.id === "waterbend") {
    if (a.id === "evidence") {
      const gy = S.gy.map((n, i) => ({ n, i }));
      const idx = gy.length ? await multiPick("Collect evidence 3: exile cards with total mana value 3 or more from your graveyard", gy.map(x => x.n), gy.length, [], false, from, "Exile them") : null;
      const pickedNames = (idx || []).map(i => gy[i].n), total = pickedNames.reduce((s, n) => s + ((C[n] || {}).mv || 0), 0);
      if (total < 3) { toast("Collect evidence 3 needs cards with total mana value 3 or more.", "bad"); return false; }
      for (const n of pickedNames) { S.gy.splice(S.gy.indexOf(n), 1); S.ex.push({ n }); }
      log("collect evidence", { c: short(from), exiled: pickedNames.map(short), total });
    }
    if (d.cost && !payFor(d.cost, short(p.name), !!d.tap)) return false;
    if (d.tap) p.tapped = true;
    let label = d.note || label0.replace(/^[^:]+: /, "");
    if (a.id === "pemPT") label = (await openSheet("Pemmin's Aura: which way?", null, [["+1/−1", "+1/−1", "primary"], ["−1/+1", "−1/+1"]]) || "+1/−1") + " until end of turn";
    await pushAbility(a.id === "auraTap" ? "abTrTap" : "abTrNote", { src: uid, name: p.name, label, target: p.on });
    return true;
  }
  return false;
}
/* ---- hand: Vizier's cycling */
const TROI_HAND = ["tCycle"];
function troiHandButtons(name) { const c = C[name] || {}; return c.cycling ? [[`Cycling {${c.cycling}}`, "tCycle"]] : []; }
async function troiHandAct(name, v) {
  if (v !== "tCycle") return false;
  const pay = autoPay(parseCost(C[name].cycling), false);
  if (!pay.ok) { toast(`Cycling costs {${C[name].cycling}}.`, "bad"); return false; }
  S.hand.splice(S.hand.indexOf(name), 1); toGy(name);
  log("cycle", { c: short(name), tapped: pay.tapped });
  draw(1, "cycling");
  if (name === "Vizier of Tumbling Sands") { const t = trig("vizier", { name }); if (!S.stack.length && !holdPriority) t.auto = true; S.stack.push(t); await settle(); }
  return true;
}
/* ---- as it enters: Spark Double copies, the Auras attach */
async function troiAsEnters(p) {
  if (p.name === "Spark Double" && !p.copyOf) {
    const names = [...new Set(S.bf.filter(q => q !== p && (isCreatureP(q) || isPW(q)) && C[ident(q)]).map(ident))];
    if (names.length) {
      const pf = pickFrom(names, names.includes(TROI) ? TROI : names[0]);
      pendingArt = p.name;
      const v = onlyChoice(names, "Spark Double: copy", short(names[0])) ? "go" : await openSheet("Spark Double: enter as a copy of which creature or planeswalker you control?", pf.list, [["Copy it", "go", "primary"], ["Nothing", null]]);
      if (v === "go") {
        p.copyOf = names.length === 1 ? names[0] : pf.get(); p.nonLegend = true;
        if (isPW(p)) p.loyalty = ((C[p.copyOf] || {}).loyalty || 0) + 1; else p.counters = (p.counters || 0) + 1;
        log("copy", { c: "Spark Double", as: short(p.copyOf), note: "not legendary, one extra counter" });
      }
    }
  }
  if ((C[p.name] || {}).aura && !p.on) {
    const crs = S.bf.filter(q => q !== p && isCreatureP(q)).sort((a, b) => (ident(b) === TROI) - (ident(a) === TROI));
    const t = crs.length ? await pickPerm(`${short(p.name)}: enchant which creature?`, crs, "Enchant it", "An opponent's creature", p.name) : "opp";
    if (t && t !== "opp") { p.on = t.uid; log("enchant", { c: short(p.name), on: permLabel(t) }); }
    else { p.on = "opp"; log("enchant", { c: short(p.name), on: "an opponent's creature" }); }
  }
}
/* ---- triggers and abilities */
async function resolveTroiTrigger(it, src) {
  const e = it.eff;
  if (e === "alarm") { const n = S.bf.filter(q => isCreatureP(q) && q.tapped); n.forEach(q => { q.tapped = false; }); log("Intruder Alarm", { untapped: n.map(permLabel) }); }
  else if (e === "sting") { const t = S.bf.find(q => q.uid === it.target); if (t) { t.tapped = false; log("Sting", { untapped: permLabel(t) }); } }
  else if (e === "brudiclad") {
    makeTokens([[MYR, 1]], "Brudiclad");
    const toks = S.bf.filter(q => q.token);
    const t = toks.length > 1 ? await pickPerm("Brudiclad: choose a token. Each other token you control becomes a copy of it", toks, "Copy this one", null, "Brudiclad, Telchor Engineer", false, true) : null;
    if (t && t !== "opp") { const as = ident(t); for (const q of toks) if (q !== t) { q.copyOf = as; delete q.copyBack; if (t.copyBack) q.copyBack = true; } log("Brudiclad", { tokens: toks.length - 1, become: short(as) }); }
  } else if (e === "vizier") {
    const t = await pickPerm("Vizier of Tumbling Sands: untap which permanent?", poolFor("creature", null).concat(S.bf.filter(q => !isCreatureP(q))).sort((a, b) => b.tapped - a.tapped), "Untap it", "An opponent's permanent", "Vizier of Tumbling Sands", false, true);
    if (t && t !== "opp") { t.tapped = false; log("Vizier of Tumbling Sands", { untapped: permLabel(t) }); }
  }
}
async function resolveTroiAbility(it, src) {
  const e = it.eff;
  if (e === "abTrOffer") await troiOffer(it);
  else if (e === "abTrUntap") {
    const done = [];
    for (const u of it.targets) { const t = S.bf.find(q => q.uid === u); if (t) { t.tapped = false; done.push(permLabel(t)); } }
    log(short(it.name), { untapped: done.length ? done : "nothing (the target left)" });
  } else if (e === "abTrTap") { const t = S.bf.find(q => q.uid === it.target); if (t) { t.tapped = true; log(short(it.name), { tapped: permLabel(t) }); } else log(short(it.name), { note: "tapped an opponent's creature" }); }
  else if (e === "abTrNote") { const t = S.bf.find(q => q.uid === it.target); log(short(it.name), { c: t ? permLabel(t) : "the creature", note: it.label }); if (t) toast(`${permLabel(t)} ${it.label}.`); }
  else if (e === "abTrCopy") await copySpell(it.spell, it.name);
}
/* ---- spells */
const TROI_SPELLS = ["Aetherize", "Arcane Denial", "Cyclonic Rift", "Dramatic Reversal", "Irenicus's Vile Duplication", "Mana Drain", "Narset's Reversal", "Pongify", "Rapid Hybridization",
  "Quantum Misalignment", "Reality Shift", "See Double", "Tempt with Mayhem", "Theoretical Duplication"];
async function troiSpell(name, it) {
  const tgt = it.target && it.target.kind === "perm" ? S.bf.find(q => q.uid === it.target.uid) : null;
  const gone = it.target && it.target.kind === "perm" && !tgt;
  if (gone) { log("fizzle", { c: short(name), note: `${it.target.label} is gone` }); return; }
  if (name === "Aetherize") {
    const att = S.combat && S.combat.turn === S.turn && S.oppTurn == null ? (S.combat.attackers || []).map(u => S.bf.find(q => q.uid === u)).filter(Boolean) : [];
    for (const p of att) leaveBf(p, "hand", "Aetherize");
    log("Aetherize", { returned: att.length ? att.map(permLabel) : "the attacking creatures (opponents' are untracked)" });
  } else if (name === "Arcane Denial" || name === "Mana Drain") {
    const pick = await counterFromStack(name);
    const mine = pick && typeof pick === "object" && pick.kind !== "trigger" && !pick.oppCast;
    if (name === "Arcane Denial") {
      (S.delayed = S.delayed || []).push({ turn: S.turn + 1, n: mine && pick.kind === "spell" ? 3 : 1, from: "Arcane Denial" });
      if (!mine) { const o = S.opp[pick && pick.oppCast ? pick.owner : S.oppTurn ?? S.target]; o.hand += 2; o.lib = Math.max(0, o.lib - 2); }
      log("Arcane Denial", { note: mine ? "you draw three at your next upkeep (one, plus up to two for your countered spell)" : "you draw one at your next upkeep; the opponent draws two" });
    } else {
      let mv = mine || (pick && pick.oppCast) ? ((C[pick.name] || {}).mv || 0) + (pick.x || 0) : null;
      if (mv == null) {
        const box = document.createElement("div"); box.className = "form";
        box.innerHTML = `<label for="drainMv">Mana value of the countered spell</label><input id="drainMv" type="number" min="0" value="3" inputmode="numeric">`;
        pendingArt = name; await openSheet("Mana Drain", box, [["OK", "go", "primary"]]);
        mv = Math.max(0, Math.floor(+$("drainMv").value || 0));
      }
      if (S.oppTurn != null) { S.drainC = (S.drainC || 0) + mv; log("Mana Drain", { note: `{C}×${mv} at your next main phase` }); }
      else { addMana("C", mv); log("Mana Drain", { mana: "C" + mv, note: "your next main phase is this turn's" }); }
    }
  } else if (name === "Cyclonic Rift") {
    log("Cyclonic Rift", { note: it.overload ? "overloaded: each nonland permanent you don't control returned to its owner's hand" : "returned an opponent's nonland permanent to its owner's hand" });
    toast(it.overload ? "Cyclonic Rift overloaded: your opponents' nonland permanents are back in their hands." : "Cyclonic Rift returned an opponent's nonland permanent.", "win");
  } else if (name === "Dramatic Reversal") {
    const n = S.bf.filter(q => !isLandP(q) && q.tapped); n.forEach(q => { q.tapped = false; });
    log("Dramatic Reversal", { untapped: n.map(permLabel) });
  } else if (name === "Irenicus's Vile Duplication" || name === "Quantum Misalignment" || (name === "See Double" && it.mode === "token")) {
    if (!tgt) {
      const n = await nameOppPermanent(name, "creature");
      if (n) { const tok = { uid: S.nextId++, name: n, copyOf: n, token: true, tapped: false, etbTurn: S.turn, nonLegend: name !== "See Double" || undefined }; S.bf.push(tok); noteEnter(tok); log("token", { c: short(name), of: short(n) + " (an opponent's)" }); }
      return;
    }
    const tok = tokenCopy(tgt, { nonLegend: name !== "See Double" || undefined, flying: name === "Irenicus's Vile Duplication" || undefined });
    log("token", { c: short(name), of: permLabel(tgt), note: name === "Irenicus's Vile Duplication" ? "flying, not legendary" : name === "Quantum Misalignment" ? "not legendary" : undefined });
    render(); await tokenEtb([tok], ident(tgt), name);
    if (leg(tok)) await legendRule();   // See Double's copy of a legend is legendary
  } else if (name === "Pongify" || name === "Rapid Hybridization") {
    const tok = name === "Pongify" ? APE : FROGLIZ;
    if (tgt) { leaveBf(tgt, "die", name); makeTokens([[tok, 1]], name); }
    else log(short(name), { note: "destroyed an opponent's creature; they get a 3/3" });
  } else if (name === "Reality Shift") {
    if (!tgt) { log("Reality Shift", { note: "exiled an opponent's creature; they manifest their top card" }); return; }
    leaveBf(tgt, "exile", "Reality Shift");
    const top = S.lib.shift();
    if (top) { const m = { uid: S.nextId++, name: top, faceDown: true, manifest: true, tapped: false, etbTurn: S.turn }; S.bf.push(m); noteEnter(m); }
    log("Reality Shift", { exiled: permLabel(tgt), manifested: top ? "the top card of your library (" + short(top) + ")" : "nothing" });
  } else if (name === "Narset's Reversal") {
    const p = await pickSpell(name, isSpell, true);
    if (!p) return;
    if (p.opp) { await copySpell(p.opp, name); const o = S.opp[S.oppTurn ?? S.target]; o.hand++; log("Narset's Reversal", { note: `${short(p.opp)} went back to its owner's hand` }); return; }
    if (p.item.oppCast) { await copySpell(p.item.name, name); removeFromStack(p.item, "hand"); return; }
    await copySpell(p.item.name, name, 1, { mode: p.item.mode, target: p.item.target, target2: p.item.target2 });
    removeFromStack(p.item, "hand");
    log("Narset's Reversal", { returned: stackLabel(p.item) });
  } else if (name === "See Double") {
    if (it.mode === "spell" || it.mode === "both") {
      const p = await pickSpell(name, n => !!C[n], true);
      if (p) await copySpell(p.opp || p.item.name, name, 1, p.item ? { mode: p.item.mode } : {});
    }
    if (it.mode === "both") await troiSpell(name, { ...it, mode: "token" });
  } else if (name === "Tempt with Mayhem") {
    const p = await pickSpell(name, isSpell, true);
    if (!p) return;
    const box = document.createElement("div"); box.className = "form";
    box.innerHTML = `<label for="temptN">How many opponents copy it too? Each one gives you another copy.</label><input id="temptN" type="number" min="0" max="${aliveOpps().length}" value="0" inputmode="numeric">`;
    pendingArt = name; await openSheet("Tempt with Mayhem: tempting offer", box, [["OK", "go", "primary"]]);
    const k = Math.max(0, Math.min(aliveOpps().length, Math.floor(+$("temptN").value || 0)));
    await copySpell(p.opp || p.item.name, name, 1 + k, p.item ? { mode: p.item.mode } : {});
    if (k) log("Tempt with Mayhem", { note: `${k} opponent${k === 1 ? "" : "s"} copied it too` });
  } else if (name === "Theoretical Duplication") {
    S.theoDup = turnKey();
    log("Theoretical Duplication", { note: "this turn, each nontoken creature an opponent's creature entering gives you a token copy" });
    toast("Theoretical Duplication: Troi's offer copies their creature again; for others use Game menu → An opponent's creature entered.", "win");
  }
}
/* ---- your upkeep, main phase and end step */
async function troiUpkeep() {
  for (const e of S.ex.filter(x => x.rebound && x.rebound <= S.turn)) {
    delete e.rebound;
    pendingArt = e.n;
    const v = await openSheet(`Rebound: cast ${short(e.n)} from exile without paying its mana cost?`, null, [["Cast it free", "go", "primary"], ["Leave it", null]]);
    if (v === "go") { e.play = true; e.until = S.turn; await cast(e.n, "exile", { free: true, alt: "rebound", noSnap: true }); }
  }
  if (S.drainC) { addMana("C", S.drainC); log("Mana Drain", { mana: "C" + S.drainC }); S.drainC = 0; }
}
function troiEndStep() {
  if (!S.bf.some(q => ident(q) === "Unstoppable Plan" && !q.frog)) return;
  const n = S.bf.filter(q => !isLandP(q) && q.tapped); n.forEach(q => { q.tapped = false; });
  log("Unstoppable Plan", { untapped: n.map(permLabel) });
}
/* ------------------------------------------------------------------ the casual decks: Y'shtola, Pantlaza Dinosaurs, Miirym Dragons
   Built to be Troi's opponents (each opponent plays one of them, so Troi copies their real spells) and playable
   decks of their own. Shared pieces: cost reducers (c.reduce, c.selfReduce), enter watchers (casualEnter), the life
   hooks (gainLife, oppLost), combat triggers (casualAttack, casualHit), damage to your creatures (enrage), Panharmonicon,
   Parallel Lives and Delney through the trigger counts, and your upkeep, first main phase and end step. Effects on the
   opponents' boards, which the page doesn't track, are logged as notes. */
const YSHTOLA = "Y'shtola, Night's Blessed", PANTLAZA = "Pantlaza, Sun-Favored", MIIRYM = "Miirym, Sentinel Wyrm", DELNEY = "Delney, Streetwise Lookout";
const WELCOME = "Welcome to . . . // Jurassic Park", MANUAL = "Monster Manual // Zoological Study", ETALI = "Etali, Primal Conqueror // Etali, Primal Sickness";
const TOK = {
  dino33: ["Dinosaur 3/3 Token", { s: "Dinosaur", c: "G", pt: [3, 3], ty: ["Dinosaur"], trample: 1 }], dino31: ["Dinosaur 3/1 Token", { s: "Dinosaur", c: "R", pt: [3, 1], ty: ["Dinosaur"] }],
  fungus: ["Fungus Dinosaur Token", { s: "Fungus Dinosaur", c: "G", pt: [0, 0], ty: ["Fungus", "Dinosaur"] }], dinoBeast: ["Dinosaur Beast Token", { s: "Dinosaur Beast", c: "G", pt: [0, 0], ty: ["Dinosaur", "Beast"], trample: 1 }],
  orcs: ["Orc Army Token", { s: "Orc Army", c: "B", pt: [0, 0], ty: ["Orc", "Army"] }], shifter: ["Shapeshifter Token", { s: "Shapeshifter", c: "", pt: [3, 2], ty: ["Shapeshifter"] }],
  elephant: ["Elephant Token", { s: "Elephant", c: "G", pt: [3, 3], ty: ["Elephant"] }], beast: ["Beast Token", { s: "Beast", c: "G", pt: [3, 3], ty: ["Beast"] }],
  vampire: ["Vampire Token", { s: "Vampire", c: "W", pt: [1, 1], ty: ["Vampire"] }], dragon66: ["Dragon 6/6 Token", { s: "Dragon", c: "R", pt: [6, 6], ty: ["Dragon"], flying: 1 }],
  dinoX: ["Dinosaur X/X Token", { s: "Dinosaur", c: "G", pt: [0, 0], ty: ["Dinosaur"], trample: 1 }],
};
for (const [n, d] of Object.values(TOK)) C[n] = { n, k: "creature", token: 1, ...d };
const T_ = k => TOK[k][0];
CHAPTERS[WELCOME] = ["an opponent's noncreature artifact becomes a 0/4 Wall", "a 3/3 Dinosaur with trample and haste", "destroy all Walls, then transform into Jurassic Park"];
if (C["Enlightened Tutor"]) C["Enlightened Tutor"].tutorType = ["artifact", "enchantment"];
if (C["Worldly Tutor"]) C["Worldly Tutor"].tutorType = ["creature"];
if (C["Teferi's Protection"]) C["Teferi's Protection"].exileSelf = 1;
const on = n => S.bf.filter(q => ident(q) === n && !q.frog && !q.faceDown);
const hasTy = (p, t) => typesOf(p).includes(t);
const cardTy = (n, t) => ((C[n] || {}).ty || []).includes(t);
const dragons = () => S.bf.filter(q => isCreatureP(q) && hasTy(q, "Dragon"));
function totalPower() { return S.bf.filter(isCreatureP).reduce((s, q) => s + Math.max(0, power(q)), 0); }
function panExtra(p) { return p && (isArtifactP(p) || isCreatureP(p)) ? on("Panharmonicon").length : 0; }   // an artifact or creature entering: triggers once more
function tokenMult() { return 2 ** on("Parallel Lives").length; }
function treasureAmt() { return S.bf.some(q => ident(q) === "Goldspan Dragon" && !q.frog) ? 2 : 1; }   // Goldspan: Treasures make two
function noMaxHand() { return !!S.noMaxHand || S.bf.some(q => (C[ident(q)] || {}).noMax && !q.frog); }
function landDrops() { return 1 + S.bf.filter(q => (C[ident(q)] || {}).extraLand && !q.frog).length; }
/* cost: reducers you control, and spells that get cheaper by themselves */
function casualReduction(name, zone) {
  const c = C[name] || {}, creature = cardTypes(name).includes("creature");
  let r = 0;
  for (const p of S.bf) {
    const d = (C[ident(p)] || {}).reduce; if (!d || p.frog) continue;
    const [n, what] = d;
    if (what === "noncreature" ? !creature : what === "creature" ? creature : what === "chosen" ? creature && !!p.ctype && cardTy(name, p.ctype)
      : what === "graveyard" ? ["gycast", "flashback", "escape", "harmonize"].includes(zone) : cardTy(name, what)) r += n;
  }
  const s = c.selfReduce;
  if (s === "power") r += greatestPower();
  else if (s === "totalPower") r += totalPower();
  else if (s === "dragonMv") r += dragons().reduce((a, q) => a + ((C[ident(q)] || {}).mv || 0), 0);
  else if (s === "creatures") r += S.bf.filter(isCreatureP).length;
  return r;
}
/* ---- life */
function gainLife(n, why) {
  if (n <= 0) return;
  S.life += n; log("gain life", { c: short(why), life: n });
  for (const p of [...on("Vito, Thorn of the Dusk Rose"), ...on("Enduring Tenacity")]) oppLoses(S.target, n, ident(p));   // target opponent loses that much
}
/* every point an opponent loses: Mindcrank mills, Bloodchief Ascension drains, Emet-Selch wakes up, Y'shtola counts it */
function oppLost(i, n, src) {
  if (n <= 0) return;
  const L = S.lost && S.lost.key === turnKey() ? S.lost : (S.lost = { key: turnKey(), opp: {} });
  L.opp[i] = (L.opp[i] || 0) + n;
  const o = S.opp[i];
  if (on("Mindcrank").length) {
    const k = Math.min(o.lib, n * on("Mindcrank").length);
    o.lib -= k;
    if (k && on("Bloodchief Ascension").some(q => (q.counters || 0) >= 3) && !S.inLoop) {   // each milled card drains 2, which mills more: a loop
      S.inLoop = true;
      const victims = on("Vito, Thorn of the Dusk Rose").length + on("Enduring Tenacity").length ? aliveOpps() : [i];
      for (const j of victims) { const before = S.opp[j].life; S.opp[j].life = Math.min(0, S.opp[j].life); S.opp[j].lib = 0; S.life += 2 * Math.max(0, before); }
      log("Mindcrank + Bloodchief Ascension", { note: `each milled card drains 2, which mills more: opponent${victims.length > 1 ? "s " + victims.map(j => j + 1).join(", ") : " " + (i + 1)} drained out` });
      toast("Mindcrank + Bloodchief Ascension loop: the drained opponents are out.", "win");
      S.inLoop = false; return;
    }
    if (k) log("Mindcrank", { opp: i + 1, milled: k });
  }
  if (on("Emet-Selch of the Third Seat").length && S.emetKey !== turnKey() && S.gy.some(isSpell)) { S.emetKey = turnKey(); (S.enterQ = S.enterQ || []).push(trig("emet", { src: on("Emet-Selch of the Third Seat")[0].uid })); }
}
function lostThisTurn() { const L = S.lost && S.lost.key === turnKey() ? S.lost.opp : {}; return Object.values(L); }
/* an opponent draws: Sheoldred drains them; extra draws set off Orcish Bowmasters */
function oppDrew2(i, n, extra) {
  for (const p of on("Sheoldred, the Apocalypse")) oppLoses(i, 2 * n, "Sheoldred");
  if (extra) for (const p of on("Orcish Bowmasters")) for (let k = 0; k < n; k++) { dealDamage({ kind: "opp", i }, 1, "Orcish Bowmasters"); amass(1); }
}
function amass(n) {
  let a = S.bf.find(q => ident(q) === T_("orcs"));
  if (!a) a = makeTokens([[T_("orcs"), 1]], "amass")[0];
  if (a) { a.counters = (a.counters || 0) + n; log("amass", { orcs: n, counters: a.counters }); }
}
/* ---- watchers when a permanent enters (called from enterItems for each permanent q you control) */
function casualEnter(p, q, qi, add) {
  const cr = isCreatureP(p), pw = cr ? power(p) : 0, self = p === q, nontoken = !p.token;
  if (!cr) return;
  if (qi === "Garruk's Uprising" && pw >= 4) add("cDraw", { label: "Garruk's Uprising: a creature with power 4 or more entered, draw" });
  if (qi === "Elemental Bond" && pw >= 3) add("cDraw", { label: "Elemental Bond: a creature with power 3 or more entered, draw" });
  if (qi === "Temur Ascendancy" && pw >= 4) add("cDraw", { label: "Temur Ascendancy: a creature with power 4 or more entered, draw" });
  if (qi === "Vaultborn Tyrant" && pw >= 4) add("vaultborn", {});
  if (qi === "The Great Henge" && nontoken) add("henge", { ent: p.uid });
  if (qi === "Cream of the Crop" && pw > 0) add("cream", { n: pw });
  if (qi === "Terror of the Peaks" && !self) add("terror", { n: pw, name: permLabel(p) });
  if (qi === "Marauding Raptor" && !self) add("marauding", { ent: p.uid });
  if (qi === "Kindred Discovery" && q.ctype && hasTy(p, q.ctype)) add("cDraw", { label: `Kindred Discovery: a ${q.ctype} entered, draw` });
  const dragon = hasTy(p, "Dragon");
  if (dragon && nontoken && !self && qi === MIIRYM) add("miirym", { ent: p.uid });
  if (dragon && nontoken && !self && qi === "Lathliss, Dragon Queen") add("lathliss", {});
  if (dragon && qi === "Ganax, Astral Hunter") add("ganax", {});
  if (dragon && (qi === "Scourge of Valkas" || qi === "Dragon Tempest")) add("valkas", { ent: p.uid, name: permLabel(p) });
  if (dragon && qi === "Dragon's Hoard") add("hoard", {});
  if (dragon && qi === "Sarkhan, Soul Aflame" && !self) add("sarkhan", { ent: p.uid, name: permLabel(p) });
  if (qi === "Dragon Tempest" && (C[ident(p)] || {}).flying) add("tempest", { ent: p.uid });
  if (hasTy(p, "Dinosaur") && qi === PANTLAZA && S.pantlazaKey !== turnKey()) add("pantlaza", { n: toughness(p), name: permLabel(p) });
}
const CASUAL_ETB = { "Earthshaker Dreadmaw": "dreadmaw", "Topiary Stomper": "stomper", [ETALI]: "etali", "Apex Altisaur": "apex", "Bronzebeak Foragers": "bronzebeak",
  "Regisaur Alpha": "regisaur", "Regal Behemoth": "monarch", "Wakening Sun's Avatar": "wakening", "Zacama, Primal Calamity": "zacama", "Ghalta, Stampede Tyrant": "stampede",
  "Trumpeting Carnosaur": "discover5", "Astral Dragon": "astral", "Ureni of the Unwritten": "ureni", "Orcish Bowmasters": "bowmasters", "Garruk's Uprising": "uprising",
  "Mosswort Bridge": "hideaway", "The One Ring": "ring" };
Object.assign(OWN_ETB, CASUAL_ETB);
/* ---- as it enters */
async function casualAsEnters(p) {
  const id = ident(p), c = C[id] || {};
  if (c.chooseType && !p.ctype) p.ctype = await chooseCreatureType(`${short(id)}: choose a creature type`, id);
  if (c.cavern === "choose" && !p.ctype) p.ctype = await chooseCreatureType(`${short(id)}: choose a creature type for its coloured mana`, id);
  if (c.cavern && c.cavern !== "choose") p.ctype = c.cavern;
  if (p.name === "Cursed Mirror" && !p.copyOf) {
    const names = [...new Set(S.bf.filter(q => q !== p && isCreatureP(q)).map(ident))];
    if (names.length) {
      const n = await pickName("Cursed Mirror: become a copy of a creature until end of turn (with haste)?", names, names[0], "Copy it", p.name, true);
      if (n) { p.copyOf = n; p.mirrorTurn = S.turn; p.hasteTurn = S.turn; log("Cursed Mirror", { copy: short(n), note: "until end of turn, with haste" }); }
    }
  }
  if (id === "Ravenous Tyrannosaurus") {
    const crs = S.bf.filter(q => q !== p && isCreatureP(q));
    const idx = crs.length ? await multiPick("Devour 3: sacrifice any number of creatures (three +1/+1 counters each)", crs.map(permLabel), crs.length, [], false, id, "Devour them") : [];
    for (const i of idx || []) leaveBf(crs[i], "die", "devour");
    if ((idx || []).length) { p.counters = (p.counters || 0) + 3 * idx.length; log("devour", { c: "Ravenous Tyrannosaurus", counters: p.counters }); }
  }
  if (id === "Talion, the Kindly Lord" && !p.number) {
    const box = document.createElement("div"); box.className = "form";
    box.innerHTML = `<label for="talionN">A number from 1 to 10</label><input id="talionN" type="number" min="1" max="10" value="3" inputmode="numeric">`;
    pendingArt = id; await openSheet("Talion: choose a number", box, [["Choose it", "go", "primary"]]);
    p.number = Math.max(1, Math.min(10, Math.floor(+$("talionN").value || 3))); log("Talion", { number: p.number });
  }
  if (isCreatureP(p) && !p.token && on("Rhythm of the Wild").length && p.riot == null) {   // riot
    pendingArt = "Rhythm of the Wild";
    const v = quiet ? "haste" : await openSheet(`Riot: ${permLabel(p)} enters with a +1/+1 counter or haste?`, null, [["Haste", "haste", "primary"], ["+1/+1 counter", "counter"]]);
    p.riot = v || "haste";
    if (p.riot === "counter") p.counters = (p.counters || 0) + 1; else p.hasteTurn = S.turn;
  }
}
async function chooseCreatureType(title, art) {
  const types = [...new Set(DECK.cards.concat(COMMANDERS).flatMap(n => cardTypes(n).includes("creature") ? (C[n].ty || []) : []))].sort();
  const counts = Object.fromEntries(types.map(t => [t, DECK.cards.filter(n => cardTy(n, t)).length]));
  const pre = [...types].sort((a, b) => counts[b] - counts[a])[0] || "Human";
  if (quiet) return pre;
  const wrap = document.createElement("div"); wrap.className = "form";
  wrap.innerHTML = `<label for="ctT">Creature type</label><select id="ctT">${types.map(t => `<option ${t === pre ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
  pendingArt = art; await openSheet(title, wrap, [["Choose it", "go", "primary"]]);
  const t = ($("ctT") && $("ctT").value) || pre;
  log(short(art), { type: t });
  return t;
}
/* ---- discover N: exile from the top until a nonland card with mana value N or less; cast it free or take it */
async function discover(n, source) {
  const seen = []; let hit = null;
  while (S.lib.length) { const x = S.lib.shift(); if (!isLandCard(x) && ((C[x] || {}).mv || 0) <= n) { hit = x; break; } seen.push(x); }
  S.lib.push(...shuffle(seen));
  log("discover", { c: short(source), n, exiled: seen.length, found: hit ? short(hit) : "nothing" });
  if (!hit) return;
  pendingArt = hit;
  const v = quiet ? "cast" : await openSheet(`${short(source)}: discover ${n} found ${short(hit)}. Cast it without paying its mana cost, or put it into your hand?`, null, [["Cast it free", "cast", "primary"], ["Put it into your hand", "hand"]]);
  if (v === "hand") { S.hand.push(hit); return; }
  S.ex.push({ n: hit, play: true, until: S.turn });
  await cast(hit, "exile", { free: true, alt: "discover", noSnap: true });
}
/* the top card of an opponent's library: a random card from the deck they play */
function oppTop(i) { const d = oppDeckOf(i); return d ? d.cards[Math.floor(rnd() * d.cards.length)] : null; }
async function castFreeFrom(cards, source) {   // [{n, owner}] exiled: cast any number of the nonland ones free
  const spells = cards.filter(x => x.n && !isLandCard(x.n));
  for (const x of cards) S.ex.push({ n: x.n, owner: x.owner });
  if (!spells.length) return;
  const idx = await multiPick(`${short(source)}: cast any of these without paying their mana costs`, spells.map(x => x.n + (x.owner != null ? ` (opponent ${x.owner + 1}'s)` : "")), spells.length, spells.map((x, i) => i), false, source, "Cast them");
  for (const i of idx || []) {
    const x = spells[i], e = S.ex.find(z => z.n === x.n && z.owner === x.owner && !z.play);
    if (e) { e.play = true; e.until = S.turn; }
    await cast(x.n, "exile", { free: true, alt: short(source), noSnap: true });
  }
}
/* ---- combat */
function casualAttack(att) {
  const items = [], add = (eff, extra, m = 1) => { for (let i = 0; i < m; i++) items.push(trig(eff, extra)); };
  const dragonsAtt = att.filter(p => hasTy(p, "Dragon"));
  for (const p of att) {
    const id = ident(p), m = mult(p, false);
    if (id === "Etali, Primal Storm") add("etaliStorm", { src: p.uid }, m);
    if (id === "Ravenous Tyrannosaurus") add("cNote", { label: `Ravenous Tyrannosaurus deals ${power(p)} damage to up to one other target creature (excess to its controller)` }, m);
    if (id === "Scion of Calamity") add("myriad", { src: p.uid }, m);
    if (p.name === "Sunfrill Imitator") add("sunfrill", { src: p.uid }, m);
    if (id === "Klauth, Unrivaled Ancient") add("klauth", { src: p.uid }, m);
    if (id === "Savage Ventmaw") add("ventmaw", { src: p.uid }, m);
    if (id === "Thrakkus the Butcher") add("thrakkus", { src: p.uid }, m);
    if (id === "Goldspan Dragon") add("goldspan", { src: p.uid }, m);
    if (id === "Ureni of the Unwritten") add("ureni", { src: p.uid }, m);
  }
  for (const q of S.bf) {
    const qi = ident(q); if (q.frog) continue;
    if (qi === "Ghalta and Mavren") add("mavren", { src: q.uid, n: att.length });
    for (const d of dragonsAtt) {
      if (qi === "Atarka, World Render") add("atarka", { target: d.uid, label: permLabel(d) });
      if (qi === "Utvara Hellkite") add("utvara", {});
    }
    if (qi === "Kindred Discovery" && q.ctype) for (const p of att) if (hasTy(p, q.ctype)) add("cDraw", { label: `Kindred Discovery: a ${q.ctype} attacked, draw` });
  }
  return items;
}
/* combat damage to a player: per attacker */
function casualHit(p, n, opp) {
  const items = [], id = ident(p), add = (eff, extra) => items.push(trig(eff, { src: p.uid, n, opp, ...extra }));
  if (n <= 0) return items;
  if (id === "Ancient Copper Dragon") add("copper", {});
  if (id === "Ancient Silver Dragon") add("silver", {});
  if (id === "Balefire Dragon") add("cNote", { label: `Balefire Dragon deals ${n} damage to each creature opponent ${opp + 1} controls` });
  if (id === "Gishath, Sun's Avatar") add("gishath", {});
  if (id === "Scion of Calamity") add("cNote", { label: `Scion of Calamity: destroy an artifact or enchantment opponent ${opp + 1} controls` });
  if (id === "Etali, Primal Conqueror // Etali, Primal Sickness" && backUp(p)) { S.opp[opp].poison = (S.opp[opp].poison || 0) + n; log("poison", { opp: opp + 1, counters: S.opp[opp].poison }); if (S.opp[opp].poison >= 10) { S.opp[opp].life = 0; toast(`Opponent ${opp + 1} has ten poison counters.`, "win"); } }
  for (const q of on("Old Gnawbone")) items.push(trig("gnawbone", { n }));
  if (hasTy(p, "Dinosaur")) for (const q of on("Curious Altisaur")) items.push(trig("cDraw", { label: "Curious Altisaur: a Dinosaur dealt combat damage, draw" }));
  for (const a of S.bf.filter(q => q.on === p.uid)) {
    const an = ident(a);
    if (an === "Curiosity" || an === "Ophidian Eye") items.push(trig("cDraw", { label: `${an}: the enchanted creature dealt damage, draw` }));
    if (an === "Helm of the Ghastlord") { if (cardColors(id).includes("U")) items.push(trig("cDraw", { label: "Helm of the Ghastlord: draw" })); if (cardColors(id).includes("B")) items.push(trig("cNote", { label: `Helm of the Ghastlord: opponent ${opp + 1} discards a card` })); }
  }
  return items;
}
function hasTrample(p) { return !!(C[ident(p)] || {}).trample || on("Garruk's Uprising").length > 0 || (p.trampleTurn === S.turn); }
/* ---- damage to your creatures: enrage, Wrathful Raptors / Red Dragon, Temple Altisaur */
function casualPrevent(p, n) {
  if (hasTy(p, "Dinosaur") && S.bf.some(q => q !== p && ident(q) === "Temple Altisaur" && !q.frog) && n > 1) { log("Temple Altisaur", { c: permLabel(p), prevented: n - 1 }); return 1; }
  return n;
}
function casualDamaged(p, n) {
  const items = [], id = ident(p);
  if (id === "Polyraptor") items.push(trig("polyraptor", { name: permLabel(p), ent: p.uid }));
  if (id === "Apex Altisaur") items.push(trig("cNote", { label: "Apex Altisaur's enrage: it fights up to one creature you don't control" }));
  if (hasTy(p, "Dinosaur")) for (const q of on("Wrathful Raptors")) items.push(trig("wrathful", { n, name: permLabel(p) }));
  if (hasTy(p, "Dragon")) for (const q of on("Wrathful Red Dragon")) items.push(trig("wrathful", { n, name: permLabel(p) }));
  if (items.length) { const empty = !S.stack.length; S.stack.push(...items); if (empty && items.length === 1 && !holdPriority) items[0].auto = true; }
}
/* ---- your turn: upkeep (after the draw here), first main phase, end step, cleanup */
async function casualUpkeep() {
  for (const p of on("The One Ring")) if (p.burden) { S.life -= p.burden; log("The One Ring", { life: -p.burden }); }
  for (const p of on("Bonehoard Dracosaur")) {
    const ex = S.lib.splice(0, 2);
    for (const x of ex) S.ex.push({ n: x, play: true, until: S.turn });
    if (ex.some(isLandCard)) makeTokens([[T_("dino31"), 1]], "Bonehoard Dracosaur");
    if (ex.some(x => !isLandCard(x))) { addTreasure(1); log("Bonehoard Dracosaur", { treasures: 1 }); }
    log("Bonehoard Dracosaur", { exiled: ex.map(short), note: "play them this turn" });
  }
  for (const p of on("Descendants' Path")) {
    const top = S.lib[0]; if (!top) break;
    const share = cardTypes(top).includes("creature") && S.bf.some(q => isCreatureP(q) && typesOf(q).some(t => cardTy(top, t)));
    pendingArt = top;
    const v = share && !quiet ? await openSheet(`Descendants' Path: ${short(top)} shares a creature type with one of yours. Cast it without paying its mana cost?`, null, [["Cast it free", "go", "primary"], ["Put it on the bottom", null]]) : null;
    if (v === "go") { S.lib.shift(); S.ex.push({ n: top, play: true, until: S.turn }); await cast(top, "exile", { free: true, alt: "Descendants' Path", noSnap: true }); }
    else { S.lib.push(S.lib.shift()); log("Descendants' Path", { revealed: short(top), to: "bottom" }); }
  }
  if (on("Sylvan Library").length && S.lib.length >= 2 && !quiet) {
    const got = draw(2, "Sylvan Library");
    const box = cardList(got, () => {});
    pendingArt = "Sylvan Library";
    const v = await openSheet(`Sylvan Library: you drew ${got.map(short).join(" and ")}. Keep them for 4 life each, or put them back?`, box, [["Put both back", "back", "primary"], ["Keep one (4 life)", "one"], ["Keep both (8 life)", "both"]]);
    const keep = v === "both" ? 2 : v === "one" ? 1 : 0;
    const back = got.slice(keep);
    for (const n of back.reverse()) { S.hand.splice(S.hand.lastIndexOf(n), 1); S.lib.unshift(n); }
    S.life -= 4 * keep; S.turnStats.draws -= back.length;
    log("Sylvan Library", { kept: keep, life: -4 * keep });
  }
  // first main phase
  for (const p of on("Hulking Raptor")) { addMana("G", 2); log("Hulking Raptor", { mana: "GG" }); }
  for (const p of on("Black Market Connections")) {
    const box = document.createElement("div"); box.className = "form";
    box.innerHTML = [["bmT", "Sell Contraband: a Treasure, lose 1 life", true], ["bmD", "Buy Information: draw a card, lose 2 life", true], ["bmS", "Hire a Mercenary: a 3/2 Shapeshifter, lose 3 life", false]]
      .map(([id, l, c]) => `<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="${id}" ${c ? "checked" : ""}> ${l}</label>`).join("");
    pendingArt = "Black Market Connections";
    if (!quiet) await openSheet("Black Market Connections: choose one or more", box, [["Do it", "go", "primary"]]);
    const ck = id => quiet ? id !== "bmS" : !!($(id) && $(id).checked);
    if (ck("bmT")) { addTreasure(1); S.life -= 1; }
    if (ck("bmD")) { draw(1, "Black Market Connections"); S.life -= 2; }
    if (ck("bmS")) { makeTokens([[T_("shifter"), 1]], "Black Market Connections"); S.life -= 3; }
  }
  render();
}
function casualEndStep() {
  if (on(YSHTOLA).length && (lostThisTurn().some(n => n >= 4) || (S.lifeAtTurn != null && S.lifeAtTurn - S.life >= 4))) for (const p of on(YSHTOLA)) for (let k = 0, m = mult(p, false); k < m; k++) draw(1, "Y'shtola");
  for (const p of on("Bloodchief Ascension")) if (lostThisTurn().some(n => n >= 2)) { p.counters = (p.counters || 0) + 1; log("Bloodchief Ascension", { quest: p.counters }); }
  if (S.monarch) draw(1, "the monarch");
}
function casualCleanup() {
  for (const p of S.bf) if ((p.mirrorTurn === S.turn || p.sarkTurn === S.turn)) { delete p.copyOf; delete p.mirrorTurn; delete p.sarkTurn; }
  if (S.combat && S.combat.myriad) { S.bf = S.bf.filter(q => !S.combat.myriad.includes(q.uid)); }
}
/* ---- triggers */
Object.assign(TRIG, {
  cDraw:      { nm: "Draw", rank: 2, label: it => it.label },
  cNote:      { nm: "Note", rank: 5, label: it => it.label },
  yshtola:    { nm: "Y'shtola", src: YSHTOLA, rank: 2, label: () => "Y'shtola: 2 damage to each opponent, you gain 2 life" },
  papalymo:   { nm: "Papalymo", src: "Papalymo Totolymo", rank: 2, label: () => "Papalymo: 1 damage to each opponent, you gain 1 life" },
  emet:       { nm: "Emet-Selch", src: "Emet-Selch of the Third Seat", rank: 5, label: () => "Emet-Selch: cast an instant or sorcery from your graveyard" },
  vaultborn:  { nm: "Vaultborn", src: "Vaultborn Tyrant", rank: 2, label: () => "Vaultborn Tyrant: gain 3 life, draw a card" },
  henge:      { nm: "Henge", src: "The Great Henge", rank: 2, label: () => "The Great Henge: a +1/+1 counter, draw a card" },
  cream:      { nm: "Cream", src: "Cream of the Crop", rank: 4, label: it => `Cream of the Crop: look at the top ${it.n}` },
  terror:     { nm: "Terror", src: "Terror of the Peaks", rank: 3, label: it => `Terror of the Peaks: ${it.n} damage to any target (${it.name} entered)` },
  marauding:  { nm: "Marauding", src: "Marauding Raptor", rank: 3, label: () => "Marauding Raptor: 2 damage to the creature that entered" },
  miirym:     { nm: "Miirym", src: MIIRYM, rank: 3, label: () => "Miirym: a token copy of the Dragon, not legendary" },
  lathliss:   { nm: "Lathliss", src: "Lathliss, Dragon Queen", rank: 3, label: () => "Lathliss: a 5/5 flying Dragon" },
  ganax:      { nm: "Ganax", src: "Ganax, Astral Hunter", rank: 2, label: () => "Ganax: a Treasure" },
  valkas:     { nm: "Dragon damage", rank: 3, label: it => `${it.name} entered: X damage to any target (X = your Dragons)` },
  hoard:      { nm: "Hoard", src: "Dragon's Hoard", rank: 2, label: () => "Dragon's Hoard: a gold counter" },
  sarkhan:    { nm: "Sarkhan", src: "Sarkhan, Soul Aflame", rank: 4, label: it => `Sarkhan: become a copy of ${it.name} until end of turn` },
  tempest:    { nm: "Tempest", src: "Dragon Tempest", rank: 2, label: () => "Dragon Tempest: it gains haste" },
  pantlaza:   { nm: "Pantlaza", src: PANTLAZA, rank: 4, label: it => `Pantlaza: discover ${it.n} (${it.name} entered)` },
  dreadmaw:   { nm: "Dreadmaw", src: "Earthshaker Dreadmaw", rank: 4, label: () => "Earthshaker Dreadmaw: draw for each other Dinosaur" },
  stomper:    { nm: "Stomper", src: "Topiary Stomper", rank: 4, label: () => "Topiary Stomper: a basic land onto the battlefield tapped" },
  etali:      { nm: "Etali", src: ETALI, rank: 4, label: () => "Etali: each player exiles from the top until a nonland card; cast them free" },
  apex:       { nm: "Apex", src: "Apex Altisaur", rank: 4, label: () => "Apex Altisaur: it fights up to one creature you don't control" },
  bronzebeak: { nm: "Bronzebeak", src: "Bronzebeak Foragers", rank: 4, label: () => "Bronzebeak Foragers: exile a nonland permanent from each opponent" },
  regisaur:   { nm: "Regisaur", src: "Regisaur Alpha", rank: 2, label: () => "Regisaur Alpha: a 3/3 Dinosaur with trample" },
  monarch:    { nm: "Monarch", src: "Regal Behemoth", rank: 2, label: () => "Regal Behemoth: you become the monarch" },
  wakening:   { nm: "Wakening", src: "Wakening Sun's Avatar", rank: 4, label: () => "Wakening Sun's Avatar: destroy all non-Dinosaur creatures" },
  zacama:     { nm: "Zacama", src: "Zacama, Primal Calamity", rank: 4, label: () => "Zacama: untap all lands you control" },
  stampede:   { nm: "Ghalta", src: "Ghalta, Stampede Tyrant", rank: 4, label: () => "Ghalta: put any number of creature cards from your hand onto the battlefield" },
  discover5:  { nm: "Discover", src: "Trumpeting Carnosaur", rank: 4, label: () => "Trumpeting Carnosaur: discover 5" },
  astral:     { nm: "Astral", src: "Astral Dragon", rank: 4, label: () => "Astral Dragon: two 3/3 flying Dragon copies of a noncreature permanent" },
  ureni:      { nm: "Ureni", src: "Ureni of the Unwritten", rank: 4, label: () => "Ureni: look at the top eight, a Dragon onto the battlefield" },
  bowmasters: { nm: "Bowmasters", src: "Orcish Bowmasters", rank: 3, label: () => "Orcish Bowmasters: 1 damage to any target, amass Orcs 1" },
  uprising:   { nm: "Uprising", src: "Garruk's Uprising", rank: 2, label: () => "Garruk's Uprising: draw if you control a creature with power 4 or more" },
  ring:       { nm: "Ring", src: "The One Ring", rank: 4, label: () => "The One Ring: protection from everything until your next turn (if you cast it)" },
  etaliStorm: { nm: "Etali", src: "Etali, Primal Storm", rank: 4, label: () => "Etali, Primal Storm: exile the top card of each library, cast them free" },
  myriad:     { nm: "Myriad", src: "Scion of Calamity", rank: 3, label: () => "Myriad: a token copy attacking each other opponent" },
  sunfrill:   { nm: "Sunfrill", src: "Sunfrill Imitator", rank: 4, label: () => "Sunfrill Imitator: become a copy of another Dinosaur" },
  klauth:     { nm: "Klauth", src: "Klauth, Unrivaled Ancient", rank: 2, label: () => "Klauth: mana equal to the attackers' total power" },
  ventmaw:    { nm: "Ventmaw", src: "Savage Ventmaw", rank: 2, label: () => "Savage Ventmaw: add RRRGGG" },
  thrakkus:   { nm: "Thrakkus", src: "Thrakkus the Butcher", rank: 3, label: () => "Thrakkus: double the power of each Dragon you control" },
  goldspan:   { nm: "Goldspan", src: "Goldspan Dragon", rank: 2, label: () => "Goldspan Dragon: a Treasure" },
  mavren:     { nm: "Mavren", src: "Ghalta and Mavren", rank: 3, label: () => "Ghalta and Mavren: a Dinosaur or Vampires" },
  atarka:     { nm: "Atarka", src: "Atarka, World Render", rank: 3, label: it => `Atarka: ${it.label} gains double strike` },
  utvara:     { nm: "Utvara", src: "Utvara Hellkite", rank: 2, label: () => "Utvara Hellkite: a 6/6 flying Dragon" },
  copper:     { nm: "Copper", src: "Ancient Copper Dragon", rank: 2, label: () => "Ancient Copper Dragon: roll a d20, that many Treasures" },
  silver:     { nm: "Silver", src: "Ancient Silver Dragon", rank: 2, label: () => "Ancient Silver Dragon: roll a d20, draw that many" },
  gishath:    { nm: "Gishath", src: "Gishath, Sun's Avatar", rank: 4, label: it => `Gishath: reveal ${it.n}, Dinosaurs onto the battlefield` },
  gnawbone:   { nm: "Gnawbone", src: "Old Gnawbone", rank: 2, label: it => `Old Gnawbone: ${it.n} Treasures` },
  polyraptor: { nm: "Polyraptor", src: "Polyraptor", rank: 3, hold: true, label: () => "Polyraptor: a token copy of it" },
  wrathful:   { nm: "Wrathful", rank: 3, label: it => `${it.name} was dealt ${it.n}: that much damage to any target` },
  welcome:    { nm: "Welcome", src: WELCOME, rank: 6, label: it => `Welcome to . . . chapter ${"I".repeat(it.ch)}` },
});
const CASUAL_TRIGS = Object.keys(TRIG).filter(k => ["cDraw", "cNote", "yshtola", "papalymo", "emet", "vaultborn", "henge", "cream", "terror", "marauding", "miirym", "lathliss", "ganax", "valkas", "hoard", "sarkhan", "tempest", "pantlaza",
  "dreadmaw", "stomper", "etali", "apex", "bronzebeak", "regisaur", "monarch", "wakening", "zacama", "stampede", "discover5", "astral", "ureni", "bowmasters", "uprising", "ring", "etaliStorm", "myriad", "sunfrill",
  "klauth", "ventmaw", "thrakkus", "goldspan", "mavren", "atarka", "utvara", "copper", "silver", "gishath", "gnawbone", "polyraptor", "wrathful"].includes(k));
async function anyTarget(title, n) { return chooseTarget(title, n); }
async function landsTo(source, ok, bf, tapped, k = 1) {
  const got = [];
  for (let i = 0; i < k; i++) {
    const n = await libPick(`${short(source)}: search for ${k > 1 ? `land ${i + 1} of ${k}` : "a land"}`, ok, source, true);
    if (!n) break;
    got.push(n);
  }
  shuffle(S.lib);
  return got;
}
async function resolveCasualTrigger(it, src) {
  const e = it.eff;
  if (e === "cDraw") draw(1, it.label.split(":")[0]);
  else if (e === "cNote") { log("note", { c: it.label }); toast(it.label + " (an opponent's board: do it by hand)."); }
  else if (e === "yshtola") { damageEach(2); gainLife(2, "Y'shtola"); }
  else if (e === "papalymo") { damageEach(1); gainLife(1, "Papalymo"); }
  else if (e === "emet") {
    const spells = [...new Set(S.gy.filter(isSpell))];
    const n = spells.length ? await pickName("Emet-Selch: cast which instant or sorcery from your graveyard? (exiled afterwards)", spells, spells[0], "Cast it", "Emet-Selch of the Third Seat", true) : null;
    if (n) await cast(n, "gycast", { emet: true });
  } else if (e === "vaultborn") { gainLife(3, "Vaultborn Tyrant"); draw(1, "Vaultborn Tyrant"); }
  else if (e === "henge") { const t = S.bf.find(q => q.uid === it.ent); if (t) t.counters = (t.counters || 0) + 1; draw(1, "The Great Henge"); }
  else if (e === "cream") {
    const top = S.lib.slice(0, it.n);
    if (top.length < 2) return;
    const n = await pickName(`Cream of the Crop: the top ${top.length}. Which one stays on top? The rest go to the bottom`, top, top[0], "Keep it on top", "Cream of the Crop", true);
    if (!n) return;
    S.lib.splice(0, top.length); const rest = top.filter((x, i) => i !== top.indexOf(n));
    S.lib.unshift(n); S.lib.push(...rest);
    log("Cream of the Crop", { top: short(n), bottom: rest.length });
  } else if (e === "terror" || e === "valkas") {
    const n = e === "terror" ? it.n : dragons().length;
    if (n <= 0) return;
    dealDamage(await anyTarget(`${e === "terror" ? "Terror of the Peaks" : short(src ? ident(src) : "Dragon")}: ${n} damage to what?`, n), n, src ? ident(src) : "Dragon");
  } else if (e === "marauding") {
    const t = S.bf.find(q => q.uid === it.ent);
    if (!t) return;
    damagePerm(t, 2, "Marauding Raptor");
    if (hasTy(t, "Dinosaur") && src) { src.ppump = { turn: S.turn, n: ppumpOf(src) + 2 }; }
  } else if (e === "miirym") {
    const t = S.bf.find(q => q.uid === it.ent); if (!t) return;
    const tok = tokenCopy(t, { nonLegend: true });
    log("Miirym", { token: permLabel(tok) }); render(); await tokenEtb([tok], ident(t), MIIRYM);
  } else if (e === "lathliss") makeTokens([[DRAGON, 1]], "Lathliss");
  else if (e === "ganax") { addTreasure(1); log("Ganax", { treasures: 1 }); }
  else if (e === "hoard") { if (src) { src.gold = (src.gold || 0) + 1; log("Dragon's Hoard", { gold: src.gold }); } }
  else if (e === "sarkhan") {
    if (!src) return;
    const v = await openSheet(`Sarkhan: become a copy of ${it.name} until end of turn?`, null, [["Become a copy", "go", "primary"], ["No", null]]);
    const t = S.bf.find(q => q.uid === it.ent);
    if (v === "go" && t) { src.copyOf = ident(t); src.sarkTurn = S.turn; log("Sarkhan", { copy: short(ident(t)) }); }
  } else if (e === "tempest") { const t = S.bf.find(q => q.uid === it.ent); if (t) t.hasteTurn = S.turn; }
  else if (e === "pantlaza") { if (S.pantlazaKey === turnKey()) return; S.pantlazaKey = turnKey(); await discover(it.n, PANTLAZA); }
  else if (e === "dreadmaw") draw(S.bf.filter(q => q !== src && isCreatureP(q) && hasTy(q, "Dinosaur")).length, "Earthshaker Dreadmaw");
  else if (e === "stomper") { const n = await libPick("Topiary Stomper: a basic land onto the battlefield tapped", isBasic, "Topiary Stomper"); if (n) enterLand(n, { tapped: true }); }
  else if (e === "etali") {
    const mine = []; let hit = null;
    while (S.lib.length) { const x = S.lib.shift(); if (!isLandCard(x)) { hit = x; break; } mine.push(x); }
    for (const x of mine) S.ex.push({ n: x });
    const cards = hit ? [{ n: hit }] : [];
    for (const i of aliveOpps()) { let x = oppTop(i), g = 0; while (x && isLandCard(x) && g++ < 30) x = oppTop(i); if (x) { cards.push({ n: x, owner: i }); S.opp[i].lib = Math.max(0, S.opp[i].lib - 1); } }
    log("Etali", { exiled: cards.map(x => short(x.n) + (x.owner != null ? ` (opponent ${x.owner + 1})` : "")) });
    await castFreeFrom(cards, ETALI);
  } else if (e === "apex" || e === "bronzebeak") { log("note", { c: TRIG[e].label(it) }); toast(TRIG[e].label(it) + ": opponents' boards aren't tracked, do it by hand."); }
  else if (e === "regisaur") makeTokens([[T_("dino33"), 1]], "Regisaur Alpha");
  else if (e === "monarch") { S.monarch = true; log("monarch", { note: "you draw at your end step" }); }
  else if (e === "wakening") {
    if (!src || src.castFrom !== "hand") { log("Wakening Sun's Avatar", { note: "not cast from your hand: nothing happens" }); return; }
    for (const q of S.bf.filter(q => isCreatureP(q) && !hasTy(q, "Dinosaur"))) leaveBf(q, "die", "Wakening Sun's Avatar");
    log("Wakening Sun's Avatar", { note: "destroyed all non-Dinosaur creatures (opponents' too)" });
  } else if (e === "zacama") { if (src && src.castFrom) { S.bf.filter(isLandP).forEach(q => { q.tapped = false; }); log("Zacama", { note: "untapped all your lands" }); } }
  else if (e === "stampede") {
    const crs = S.hand.filter(n => cardTypes(n).includes("creature"));
    const idx = crs.length ? await multiPick("Ghalta: put any number of creature cards from your hand onto the battlefield", crs, crs.length, crs.map((n, i) => i), false, "Ghalta, Stampede Tyrant", "Put them in") : [];
    const ns = (idx || []).map(i => crs[i]);
    for (const n of ns) S.hand.splice(S.hand.indexOf(n), 1);
    for (const n of ns) await enterBf(n);
  } else if (e === "discover5") await discover(5, "Trumpeting Carnosaur");
  else if (e === "astral") {
    const perms = S.bf.filter(q => !isCreatureP(q) && !isLandP(q));
    const t = perms.length ? await pickPerm("Astral Dragon: two copies of which noncreature permanent? (3/3 flying Dragons)", perms, "Copy it", "An opponent's permanent", "Astral Dragon") : "opp";
    if (t === "opp") { const n = await nameOppPermanent("Astral Dragon", "permanent"); if (n) for (let k = 0; k < 2 * tokenMult(); k++) { const tok = { uid: S.nextId++, name: n, copyOf: n, token: true, tapped: false, etbTurn: S.turn, setPT: [3, 3], anim: "Dragon" }; S.bf.push(tok); noteEnter(tok); } return; }
    if (!t) return;
    for (let k = 0; k < 2; k++) tokenCopy(t, { setPT: [3, 3], anim: "Dragon" });
    log("Astral Dragon", { copies: 2, of: permLabel(t) });
  } else if (e === "ureni") {
    const top = S.lib.splice(0, 8);
    const ok = top.filter(n => cardTypes(n).includes("creature") && cardTy(n, "Dragon"));
    const n = ok.length ? await pickName(`Ureni: the top eight are ${top.map(short).join(", ")}. Put a Dragon creature onto the battlefield?`, ok, ok[0], "Put it in", "Ureni of the Unwritten", true) : null;
    S.lib.push(...shuffle(top.filter((x, i) => i !== top.indexOf(n))));
    log("Ureni", { saw: top.length, put: n ? short(n) : "nothing" });
    if (n) await enterBf(n);
  } else if (e === "bowmasters") { dealDamage(await anyTarget("Orcish Bowmasters: 1 damage to what?", 1), 1, "Orcish Bowmasters"); amass(1); }
  else if (e === "uprising") { if (S.bf.some(q => isCreatureP(q) && power(q) >= 4)) draw(1, "Garruk's Uprising"); }
  else if (e === "ring") { if (src && src.castFrom) { S.protectedUntil = S.turn + 1; log("The One Ring", { note: "protection from everything until your next turn" }); } }
  else if (e === "etaliStorm") {
    const cards = [];
    const mine = S.lib.shift(); if (mine) cards.push({ n: mine });
    for (const i of aliveOpps()) { const x = oppTop(i); if (x) { cards.push({ n: x, owner: i }); S.opp[i].lib = Math.max(0, S.opp[i].lib - 1); } }
    log("Etali, Primal Storm", { exiled: cards.map(x => short(x.n) + (x.owner != null ? ` (opponent ${x.owner + 1})` : "")) });
    await castFreeFrom(cards, "Etali, Primal Storm");
  } else if (e === "myriad") {
    if (!src) return;
    const others = aliveOpps().filter(i => i !== (S.combat || {}).opp);
    S.combat.myriad = S.combat.myriad || [];
    for (const i of others) { const tok = tokenCopy(src, { tapped: true, attacking: i }); S.combat.myriad.push(tok.uid); }
    log("myriad", { tokens: others.length, note: "each attacks another opponent; exiled at end of combat" });
  } else if (e === "sunfrill") {
    const dinos = S.bf.filter(q => q !== src && isCreatureP(q) && hasTy(q, "Dinosaur"));
    const t = dinos.length && src ? await pickPerm("Sunfrill Imitator: become a copy of which Dinosaur? (keeps its name and this ability)", dinos, "Copy it", null, "Sunfrill Imitator", false, true) : null;
    if (t && t !== "opp") { src.copyOf = ident(t); log("Sunfrill Imitator", { copy: short(ident(t)) }); }
  } else if (e === "klauth") { const x = (S.combat.attackers || []).map(u => S.bf.find(q => q.uid === u)).filter(Boolean).reduce((a, q) => a + Math.max(0, power(q)), 0); addMana("A", x); log("Klauth", { mana: x, note: "only for spells; it stays until end of turn" }); }
  else if (e === "ventmaw") { addMana("R", 3); addMana("G", 3); log("Savage Ventmaw", { mana: "RRRGGG" }); }
  else if (e === "thrakkus") { for (const q of dragons()) q.ppump = { turn: S.turn, n: ppumpOf(q) + Math.max(0, power(q)) }; log("Thrakkus", { note: "Dragons' power doubled" }); }
  else if (e === "goldspan") { addTreasure(1); log("Goldspan Dragon", { treasures: 1 }); }
  else if (e === "mavren") {
    const others = (S.combat.attackers || []).map(u => S.bf.find(q => q.uid === u)).filter(q => q && q !== src);
    const big = Math.max(0, ...others.map(power));
    pendingArt = "Ghalta and Mavren";
    const v = await openSheet("Ghalta and Mavren: choose one", null, [[`A tapped and attacking ${big}/${big} Dinosaur with trample`, "dino", "primary"], [`${others.length} 1/1 Vampires with lifelink`, "vamp"]]) || "dino";
    if (v === "dino" && big > 0) { const t = makeTokens([[T_("dinoX"), 1]], "Ghalta and Mavren", { tapped: true, setPT: [big, big] }); S.combat.attackers.push(...t.map(q => q.uid)); }
    else if (v === "vamp" && others.length) makeTokens([[T_("vampire"), others.length]], "Ghalta and Mavren");
  } else if (e === "atarka") { S.combat.ds = [...(S.combat.ds || []), it.target]; }
  else if (e === "utvara") makeTokens([[T_("dragon66"), 1]], "Utvara Hellkite");
  else if (e === "copper") { const r = 1 + Math.floor(rnd() * 20); addTreasure(r); log("Ancient Copper Dragon", { d20: r, treasures: r }); toast(`Rolled ${r}: ${r} Treasures.`, "win"); }
  else if (e === "silver") { const r = 1 + Math.floor(rnd() * 20); S.noMaxHand = true; log("Ancient Silver Dragon", { d20: r }); draw(r, "Ancient Silver Dragon"); }
  else if (e === "gishath") {
    const top = S.lib.splice(0, it.n);
    const ok = top.filter(n => cardTypes(n).includes("creature") && cardTy(n, "Dinosaur"));
    const idx = ok.length ? await multiPick(`Gishath: revealed ${top.length}. Put any number of Dinosaurs onto the battlefield`, ok, ok.length, ok.map((n, i) => i), false, "Gishath, Sun's Avatar", "Put them in") : [];
    const put = (idx || []).map(i => ok[i]), rest = [...top];
    for (const n of put) rest.splice(rest.indexOf(n), 1);
    S.lib.push(...shuffle(rest));
    log("Gishath", { revealed: top.length, put: put.map(short) });
    for (const n of put) await enterBf(n);
  } else if (e === "gnawbone") { addTreasure(it.n); log("Old Gnawbone", { treasures: it.n }); }
  else if (e === "polyraptor") {
    const t = S.bf.find(q => q.uid === it.ent) || null;
    const tok = t ? tokenCopy(t) : (() => { const x = { uid: S.nextId++, name: "Polyraptor", copyOf: "Polyraptor", token: true, tapped: false, etbTurn: S.turn }; S.bf.push(x); noteEnter(x); return x; })();
    log("Polyraptor", { token: permLabel(tok) });
    if (on("Marauding Raptor").length) toast("Polyraptor and Marauding Raptor loop: each new token is dealt 2 and copies itself. Use Start loop to record it, or mark it infinite.", "win");
  } else if (e === "wrathful") dealDamage(await anyTarget(`${it.name} was dealt ${it.n}: deal ${it.n} to what? (not a Dinosaur or Dragon)`, it.n), it.n, "Wrathful");
}
async function welcomeChapter(it, p) {
  if (it.ch === 1) log("Welcome to . . .", { chapter: "I", note: "an opponent's noncreature artifact becomes a 0/4 Wall (by hand)" });
  else if (it.ch === 2) makeTokens([[T_("dino33"), 1]], "Welcome to . . .", { hasteTurn: S.turn });
  else if (p && S.bf.includes(p)) {
    const np = { uid: S.nextId++, name: WELCOME, tapped: false, flipped: true, etbTurn: S.turn };
    S.bf.splice(S.bf.indexOf(p), 1, np);
    log("transform", { c: "Welcome to . . .", to: "Jurassic Park", note: "Walls destroyed" });
    toast("Jurassic Park: Dinosaur cards in your graveyard have escape; {T} adds G for each Dinosaur.", "win");
    noteEnter(np);
  }
}
/* ---- activated abilities on the battlefield */
const CASUAL_ACTS = ["cRing", "cCitadel", "cCitadelSac", "cPapalymo", "cVito", "cTeferi1", "cTeferi3", "cZacR", "cZacG", "cZacW", "cManual", "cSkull", "cPassage", "cMosswort", "cOtepec",
  "cLathliss", "cScourge", "cHoard", "cHaven", "cMaelstrom", "cEtali", "cKorlessa", "cKambal", "cTalion", "cOppDrew", "cBronze"];
function casualButtons(p, btns) {
  if (p.frog || p.faceDown) return;
  const id = ident(p), free = !p.tapped, ready = free && (!sick(p) || elixirOn() || !isCreatureP(p));
  const pw = (l, v) => { if (p.pwTurn !== S.turn) btns.unshift([l, v]); };
  if (id === "The One Ring" && free) btns.unshift([`{T}: a burden counter, then draw ${(p.burden || 0) + 1}`, "cRing", "primary"]);
  if (id === "Bolas's Citadel" || (id === "Korlessa, Scale Singer" && S.lib[0] && cardTy(S.lib[0], "Dragon"))) {
    const top = S.lib[0];
    if (top) btns.unshift([id === "Korlessa, Scale Singer" ? `Cast ${short(top)} from the top of your library` : isLandCard(top) ? `Play ${short(top)} from the top of your library` : `Cast ${short(top)} from the top for ${(C[top] || {}).mv || 0} life`, id === "Korlessa, Scale Singer" ? "cKorlessa" : "cCitadel", "primary"]);
    if (id === "Bolas's Citadel" && free) btns.push(["{T}, sacrifice ten nonland permanents: each opponent loses 10", "cCitadelSac"]);
  }
  if (id === "Papalymo Totolymo" && ready) btns.push(["{4}, {T}, sacrifice: each opponent who lost life sacrifices their biggest creature", "cPapalymo"]);
  if (id === "Vito, Thorn of the Dusk Rose") btns.push(["{3}{B}{B}: creatures you control gain lifelink until end of turn", "cVito"]);
  if (id === "Teferi, Time Raveler" && isPW(p)) { pw("−3: return an artifact, creature or enchantment, draw a card", "cTeferi3"); pw("+1: sorceries have flash until your next turn", "cTeferi1"); }
  if (id === "Zacama, Primal Calamity") btns.push(["{2}{R}: 3 damage to target creature", "cZacR"], ["{2}{G}: destroy target artifact or enchantment", "cZacG"], ["{2}{W}: gain 3 life", "cZacW"]);
  if (id === "Monster Manual // Zoological Study" && free) btns.unshift(["{1}{G}, {T}: put a creature card from your hand onto the battlefield", "cManual", "primary"]);
  if (id === "The Skullspore Nexus" && free) btns.push(["{2}, {T}: double a creature's power until end of turn", "cSkull"]);
  if (id === "Rogue's Passage" && free) btns.push(["{4}, {T}: target creature can't be blocked this turn", "cPassage"]);
  if (id === "Mosswort Bridge" && free && p.hidden) btns.push([`{G}, {T}: play ${short(p.hidden)} free (total power ${totalPower()}/10)`, "cMosswort"]);
  if (id === "Otepec Huntmaster" && ready) btns.push(["{T}: target Dinosaur gains haste", "cOtepec"]);
  if (id === "Lathliss, Dragon Queen") btns.push(["{1}{R}: Dragons you control get +1/+0", "cLathliss"]);
  if (id === "Scourge of Valkas") btns.push(["{R}: +1/+0 until end of turn", "cScourge"]);
  if (id === "Dragon's Hoard" && free && p.gold) btns.unshift([`{T}, remove a gold counter (${p.gold}): draw a card`, "cHoard"]);
  if (id === "Haven of the Spirit Dragon" && free) btns.push(["{2}, {T}, sacrifice: return a Dragon card from your graveyard", "cHaven"]);
  if (id === "Maelstrom of the Spirit Dragon" && free) btns.push(["{4}, {T}, sacrifice: search for a Dragon card", "cMaelstrom"]);
  if (id === ETALI && !backUp(p)) btns.push(["{9}{G/P}: transform Etali (sorcery speed)", "cEtali"]);
  if (id === "Kambal, Consul of Allocation") btns.unshift(["An opponent cast a noncreature spell: they lose 2, you gain 2", "cKambal", "primary"]);
  if (id === "Talion, the Kindly Lord") btns.unshift([`An opponent cast a spell with ${p.number || "the chosen number"}: they lose 2, you draw`, "cTalion", "primary"]);
  if (["Sheoldred, the Apocalypse", "Orcish Bowmasters"].includes(id)) btns.unshift([`Opponent ${S.target + 1} drew a card${id === "Orcish Bowmasters" ? " (not their first in the draw step)" : ""}`, "cOppDrew", "primary"]);
  if (id === "Bronzebeak Foragers") btns.push(["{X}{W}: a card it exiled to its owner's graveyard, gain X life", "cBronze"]);
}
async function casualPermAct(p, v) {
  const uid = p.uid, name = ident(p), me = () => S.bf.find(x => x.uid === uid);
  const payFor = (cost, tap) => {
    if (tap) p.tapped = true;
    const pay = autoPay(cost, false);
    if (!pay.ok) { const q = me(); if (q && tap) q.tapped = false; toast(`${short(name)} needs ${costText(cost)}.`, "bad"); return null; }
    if (pay.tapped.length) log("pay", { c: short(name), tapped: pay.tapped });
    return pay;
  };
  if (v === "cRing") { p.tapped = true; p.burden = (p.burden || 0) + 1; await pushAbility("abKdDraw", { name, n: p.burden }); }
  else if (v === "cCitadel") {
    const top = S.lib[0]; if (!top) return false;
    if (isLandCard(top)) { S.lib.shift(); S.landDrop = true; S.landsPlayed = (S.landsPlayed || 0) + 1; const l = enterLand(top, { shock: await shockAsk(top) }); await etb(l); log("land", { c: short(top), from: "library (Bolas's Citadel)" }); await settle(); }
    else { const mv = (C[top] || {}).mv || 0; S.lib.shift(); S.ex.push({ n: top, play: true, until: S.turn }); S.life -= mv; log("Bolas's Citadel", { cast: short(top), life: -mv }); await cast(top, "exile", { free: true, alt: `${mv} life (Bolas's Citadel)`, noSnap: true }); }
  } else if (v === "cKorlessa") { const top = S.lib.shift(); S.ex.push({ n: top, play: true, until: S.turn }); if (!(await cast(top, "exile", { noSnap: true }))) { const e = S.ex.find(x => x.n === top && x.play); if (e) S.ex.splice(S.ex.indexOf(e), 1); S.lib.unshift(top); return false; } }
  else if (v === "cCitadelSac") {
    const perms = S.bf.filter(q => q !== p && !isLandP(q));
    if (perms.length + 1 < 10) { toast(`Bolas's Citadel needs ten nonland permanents to sacrifice (you have ${perms.length + 1}).`, "warn"); return false; }
    const idx = await multiPick("Bolas's Citadel: sacrifice nine others (Citadel is the tenth)", perms.map(permLabel), 9, perms.map((q, i) => i).slice(0, 9), true, p.name, "Sacrifice them");
    if (!idx) return false;
    for (const i of idx) leaveBf(perms[i], "die", "Bolas's Citadel");
    leaveBf(me(), "die", "Bolas's Citadel");
    damageEach(10); log("Bolas's Citadel", { note: "each opponent loses 10" });
  } else if (v === "cPapalymo") { if (!payFor({ g: 4 }, true)) return false; leaveBf(me(), "die", "Papalymo"); log("Papalymo", { note: "each opponent who lost life this turn sacrifices their biggest creature" }); }
  else if (v === "cVito") { if (!payFor({ g: 3, B: 2 }, false)) return false; S.lifelinkTurn = S.turn; log("Vito", { note: "your creatures have lifelink this turn" }); }
  else if (v === "cTeferi1" || v === "cTeferi3") {
    if (S.stack.length) { toast("Loyalty abilities are sorcery speed.", "warn"); return false; }
    const d = v === "cTeferi1" ? 1 : -3;
    if ((p.loyalty || 0) + d < 0) { toast("Not enough loyalty.", "bad"); return false; }
    p.loyalty += d; p.pwTurn = S.turn;
    if (v === "cTeferi1") { S.flashTurn = S.turn; log("Teferi +1", { loyalty: p.loyalty, note: "sorceries have flash" }); }
    else {
      const t = await pickPerm("Teferi −3: return up to one artifact, creature or enchantment to its owner's hand", S.bf.filter(q => q !== p && (isArtifactP(q) || isCreatureP(q) || cardTypes(ident(q)).includes("enchantment"))), "Return mine", "An opponent's", p.name, true, true);
      if (t && t !== "opp") leaveBf(t, "hand", "Teferi"); draw(1, "Teferi");
      log("Teferi −3", { loyalty: p.loyalty, returned: t === "opp" ? "an opponent's permanent" : t ? permLabel(t) : "nothing" });
    }
    if (p.loyalty <= 0) leaveBf(p, "die", "no loyalty");
  } else if (v === "cZacR") { if (!payFor({ g: 2, R: 1 }, false)) return false; const t = await chooseCreature("Zacama, Primal Calamity", "creature"); if (t.kind === "perm") damagePerm(S.bf.find(q => q.uid === t.uid), 3, "Zacama"); else log("Zacama", { note: "3 damage to an opponent's creature" }); }
  else if (v === "cZacG") { if (!payFor({ g: 2, G: 1 }, false)) return false; log("Zacama", { note: "destroyed an artifact or enchantment" }); }
  else if (v === "cZacW") { if (!payFor({ g: 2, W: 1 }, false)) return false; gainLife(3, "Zacama"); }
  else if (v === "cManual") {
    const crs = S.hand.filter(n => cardTypes(n).includes("creature"));
    if (!crs.length) { toast("No creature card in your hand.", "warn"); return false; }
    const n = await pickName("Monster Manual: put which creature card onto the battlefield?", crs, crs[0], "Put it in", p.name);
    if (!n) return false;
    if (!payFor({ g: 1, G: 1 }, true)) return false;
    S.hand.splice(S.hand.indexOf(n), 1); await enterBf(n);
  } else if (v === "cSkull") { const t = await pickPerm("The Skullspore Nexus: double which creature's power?", S.bf.filter(isCreatureP), "Double it", null, p.name); if (!t || t === "opp") return false; if (!payFor({ g: 2 }, true)) return false; t.ppump = { turn: S.turn, n: ppumpOf(t) + Math.max(0, power(t)) }; log("Skullspore Nexus", { doubled: permLabel(t), power: power(t) }); }
  else if (v === "cPassage") { if (!payFor({ g: 4 }, true)) return false; log("Rogue's Passage", { note: "a creature can't be blocked this turn" }); }
  else if (v === "cMosswort") {
    if (totalPower() < 10) { toast(`Your creatures' total power is ${totalPower()}: Mosswort Bridge needs 10.`, "warn"); return false; }
    if (!payFor({ g: 0, G: 1 }, true)) return false;
    const hid = p.hidden, e = S.ex.find(x => x.n === hid && x.hidden); if (e) S.ex.splice(S.ex.indexOf(e), 1); p.hidden = null;
    if (isLandCard(hid)) { enterLand(hid); log("land", { c: short(hid), from: "Mosswort Bridge" }); }
    else { S.ex.push({ n: hid, play: true, until: S.turn }); await cast(hid, "exile", { free: true, alt: "Mosswort Bridge", noSnap: true }); }
  } else if (v === "cOtepec") { const t = await pickPerm("Otepec Huntmaster: which Dinosaur gains haste?", S.bf.filter(q => isCreatureP(q) && hasTy(q, "Dinosaur")), "Give it haste", null, p.name); if (!t || t === "opp") return false; p.tapped = true; t.hasteTurn = S.turn; log("Otepec Huntmaster", { haste: permLabel(t) }); }
  else if (v === "cLathliss") { if (!payFor({ g: 1, R: 1 }, false)) return false; for (const q of dragons()) q.ppump = { turn: S.turn, n: ppumpOf(q) + 1 }; log("Lathliss", { note: "Dragons +1/+0" }); }
  else if (v === "cScourge") { if (!payFor({ g: 0, R: 1 }, false)) return false; p.ppump = { turn: S.turn, n: ppumpOf(p) + 1 }; }
  else if (v === "cHoard") { p.tapped = true; p.gold--; draw(1, "Dragon's Hoard"); }
  else if (v === "cHaven" || v === "cMaelstrom") {
    if (!payFor({ g: v === "cHaven" ? 2 : 4 }, true)) return false;
    leaveBf(me(), "die", short(name));
    if (v === "cHaven") { const ds = [...new Set(S.gy.filter(n => cardTy(n, "Dragon")))]; const n = ds.length ? await pickName("Haven: return which Dragon card?", ds, ds[0], "Return it", name) : null; if (n) { S.gy.splice(S.gy.indexOf(n), 1); S.hand.push(n); } log("Haven of the Spirit Dragon", { returned: n ? short(n) : "nothing" }); }
    else { const n = await libPick("Maelstrom: search for a Dragon card", x => cardTy(x, "Dragon"), name, false); if (n) S.hand.push(n); log("Maelstrom of the Spirit Dragon", { found: n ? short(n) : "nothing" }); }
  } else if (v === "cEtali") { if (S.stack.length) { toast("Sorcery speed: resolve the stack first.", "warn"); return false; } if (!payFor(parseCost("9{G/P}"), false)) return false; p.flipped = true; log("transform", { c: "Etali", to: "Etali, Primal Sickness" }); }
  else if (v === "cKambal") { oppLoses(S.target, 2, "Kambal"); gainLife(2, "Kambal"); }
  else if (v === "cTalion") { oppLoses(S.target, 2, "Talion"); draw(1, "Talion"); }
  else if (v === "cOppDrew") { const o = S.opp[S.target]; if (o.lib > 0) { o.lib--; o.hand++; } oppDrew2(S.target, 1, name === "Orcish Bowmasters"); log("opponent drew", { opp: S.target + 1, c: short(name) }); }
  else if (v === "cBronze") log("Bronzebeak Foragers", { note: "a card it exiled went to its owner's graveyard; gain X life by hand" });
  else return false;
  return true;
}
/* ---- hand: Zoological Study, Trumpeting Carnosaur */
const CASUAL_HAND = ["cAdventure", "cCarnosaur"];
function casualHandButtons(name) {
  const c = C[name] || {}, out = [];
  if (c.adventure) out.push([`Cast ${c.adventure.n} (adventure) {${c.adventure.c}}`, "cAdventure"]);
  if (name === "Trumpeting Carnosaur") out.push(["{2}{R}, discard it: 3 damage to target creature or planeswalker", "cCarnosaur"]);
  return out;
}
async function casualHandAct(name, v) {
  if (v === "cAdventure") return !!(await cast(name, "hand", { cost: C[name].adventure.c, alt: "adventure", adventure: true, noSnap: true }));
  if (v === "cCarnosaur") {
    const pay = autoPay({ g: 2, R: 1 }, false); if (!pay.ok) { toast("That costs {2}{R}.", "bad"); return false; }
    S.hand.splice(S.hand.indexOf(name), 1); toGy(name);
    const t = await chooseCreature(name, "creature");
    if (t.kind === "perm") damagePerm(S.bf.find(q => q.uid === t.uid), 3, name); else log("Trumpeting Carnosaur", { note: "3 damage to an opponent's creature or planeswalker" });
    return true;
  }
  return false;
}
async function resolveAdventure(it) {
  log("resolve", { c: C[it.name].adventure.n });
  const top = S.lib.splice(0, 5); toGy(...top);
  const crs = top.filter(n => cardTypes(n).includes("creature"));
  const n = crs.length ? await pickName(`Zoological Study: milled ${top.map(short).join(", ")}. Return a creature card to your hand`, crs, crs[0], "Return it", it.name) : null;
  if (n) { S.gy.splice(S.gy.lastIndexOf(n), 1); S.hand.push(n); }
  S.ex.push({ n: it.name, play: true, until: 99999, adventure: true });
  log("Zoological Study", { milled: top.map(short), returned: n ? short(n) : "nothing", note: "Monster Manual waits in exile: cast it from there" });
}
/* ---- spells */
const CASUAL_SPELLS = ["Anguished Unmaking", "Deadly Rollick", "Dismember", "Flawless Maneuver", "Swords to Plowshares", "Path to Exile", "Teferi's Protection", "Void Rend", "Vindicate",
  "Exsanguinate", "Farewell", "Risky Shortcut", "Akroma's Will", "Ephemerate", "Generous Gift", "Beast Within", "Heroic Intervention", "Blasphemous Act", "Cultivate", "Kodama's Reach", "Farseek",
  "Finale of Devastation", "Nature's Lore", "Three Visits", "Rampant Growth", "Savage Order"];
async function casualSpell(name, it) {
  const tgt = it.target && it.target.kind === "perm" ? S.bf.find(q => q.uid === it.target.uid) : null;
  if (it.target && it.target.kind === "perm" && !tgt) { log("fizzle", { c: short(name), note: `${it.target.label} is gone` }); return; }
  const anyPerm = async (title, ok = () => true) => { const t = await pickPerm(title, S.bf.filter(ok), "Mine", "An opponent's", name, true); return t; };
  if (["Anguished Unmaking", "Void Rend", "Vindicate", "Generous Gift", "Beast Within"].includes(name)) {
    const nonland = name === "Anguished Unmaking" || name === "Void Rend";
    const t = await anyPerm(`${short(name)}: ${name === "Anguished Unmaking" ? "exile" : "destroy"} which ${nonland ? "nonland " : ""}permanent?`, q => !nonland || !isLandP(q));
    if (t && t !== "opp") leaveBf(t, name === "Anguished Unmaking" ? "exile" : "die", name);
    if (name === "Anguished Unmaking") S.life -= 3;
    const tok = name === "Generous Gift" ? T_("elephant") : name === "Beast Within" ? T_("beast") : null;
    if (tok && t && t !== "opp") makeTokens([[tok, 1]], name);
    log(short(name), { hit: t === "opp" ? "an opponent's permanent" + (tok ? "; they get a 3/3" : "") : t ? permLabel(t) : "nothing", life: name === "Anguished Unmaking" ? -3 : undefined });
  } else if (["Deadly Rollick", "Swords to Plowshares", "Path to Exile", "Dismember"].includes(name)) {
    if (!tgt) { log(short(name), { note: name === "Swords to Plowshares" ? "exiled an opponent's creature; they gain life equal to its power" : name === "Path to Exile" ? "exiled an opponent's creature; they may fetch a basic land tapped" : name === "Dismember" ? "an opponent's creature gets −5/−5" : "exiled an opponent's creature" }); return; }
    if (name === "Dismember") { pump(tgt, -5); checkDeaths(); log("Dismember", { c: permLabel(tgt), note: "−5/−5" }); return; }
    const pw = power(tgt); leaveBf(tgt, "exile", name);
    if (name === "Swords to Plowshares") gainLife(Math.max(0, pw), "Swords to Plowshares");
    if (name === "Path to Exile") { const b = await libPick("Path to Exile: a basic land onto the battlefield tapped?", isBasic, name); if (b) enterLand(b, { tapped: true }); }
  } else if (name === "Flawless Maneuver" || name === "Heroic Intervention") log(short(name), { note: name === "Flawless Maneuver" ? "your creatures are indestructible this turn" : "your permanents have hexproof and indestructible this turn" });
  else if (name === "Akroma's Will") {
    const v = await openSheet("Akroma's Will: choose one (both if you control a commander)", null, [["Flying, vigilance, double strike", "a", "primary"], ["Lifelink, indestructible, protection", "b"], ...(commanderOut() ? [["Both", "ab"]] : [])]) || "a";
    if (v.includes("a")) S.dsTurn = S.turn;
    if (v.includes("b")) S.lifelinkTurn = S.turn;
    log("Akroma's Will", { modes: v });
  } else if (name === "Teferi's Protection") {
    S.phased = [...(S.phased || []), ...S.bf]; S.bf = []; S.protectedUntil = S.turn + 1;
    log("Teferi's Protection", { note: "your life can't change, protection from everything, your permanents phased out until your next turn" });
  } else if (name === "Exsanguinate") {
    const x = it.x || 0, opps = aliveOpps(); let lost = 0;
    for (const i of opps) { const before = S.opp[i].life; oppLoses(i, x, name); lost += before - S.opp[i].life; }
    gainLife(lost, "Exsanguinate");
  } else if (name === "Farewell") {
    const box = document.createElement("div"); box.className = "form";
    box.innerHTML = [["fwA", "Exile all artifacts"], ["fwC", "Exile all creatures"], ["fwE", "Exile all enchantments"], ["fwG", "Exile all graveyards"]].map(([id, l]) => `<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="${id}" ${id === "fwC" ? "checked" : ""}> ${l}</label>`).join("");
    pendingArt = name; await openSheet("Farewell: choose one or more", box, [["Exile them", "go", "primary"]]);
    const ck = id => !!($(id) && $(id).checked);
    for (const q of [...S.bf]) if ((ck("fwA") && isArtifactP(q)) || (ck("fwC") && isCreatureP(q)) || (ck("fwE") && cardTypes(ident(q)).includes("enchantment"))) leaveBf(q, "exile", "Farewell");
    if (ck("fwG")) { S.ex.push(...S.gy.map(n => ({ n }))); S.gy = []; }
    log("Farewell", { note: "opponents' matching permanents exiled too" });
  } else if (name === "Risky Shortcut") { S.life -= 2; for (const i of aliveOpps()) oppLoses(i, 2, name); }
  else if (name === "Ephemerate") { if (tgt) await flicker(tgt, name); else log("Ephemerate", { note: "no creature of yours" }); }
  else if (name === "Blasphemous Act") { for (const q of S.bf.filter(isCreatureP)) if (S.bf.includes(q)) damagePerm(q, 13, name); log("Blasphemous Act", { note: "13 damage to each creature (opponents' too)" }); }
  else if (name === "Cultivate" || name === "Kodama's Reach") {
    const got = await landsTo(name, isBasic, true, true, 2);
    if (got[0]) enterLand(got[0], { tapped: true });
    if (got[1]) S.hand.push(got[1]);
    log(short(name), { battlefield: got[0] ? short(got[0]) : "nothing", hand: got[1] ? short(got[1]) : "nothing" });
  } else if (name === "Farseek" || name === "Rampant Growth" || name === "Nature's Lore" || name === "Three Visits") {
    const ok = name === "Farseek" ? (n => [...landTypes(n)].some(t => "PISM".includes(t))) : name === "Rampant Growth" ? isBasic : (n => landTypes(n).includes("F"));
    const n = (await landsTo(name, ok, true, name !== "Nature's Lore" && name !== "Three Visits"))[0];
    if (n) enterLand(n, { tapped: name === "Farseek" || name === "Rampant Growth" });
    log(short(name), { found: n ? short(n) : "nothing" });
  } else if (name === "Finale of Devastation") {
    const x = it.x || 0;
    const pool = [...new Set([...S.lib, ...S.gy].filter(n => cardTypes(n).includes("creature") && ((C[n] || {}).mv || 0) <= x))].sort();
    const n = pool.length ? await pickName(`Finale of Devastation: a creature with mana value ${x} or less from your library or graveyard`, pool, pool[0], "Put it in", name, true) : null;
    if (n) { if (S.lib.includes(n)) { S.lib.splice(S.lib.indexOf(n), 1); shuffle(S.lib); } else S.gy.splice(S.gy.lastIndexOf(n), 1); await enterBf(n); }
    if (x >= 10) { for (const q of S.bf.filter(isCreatureP)) { pump(q, x); q.hasteTurn = S.turn; } log("Finale of Devastation", { note: `creatures get +${x}/+${x} and haste` }); }
  } else if (name === "Savage Order") {
    const n = await libPick("Savage Order: a Dinosaur creature card onto the battlefield", x => cardTypes(x).includes("creature") && cardTy(x, "Dinosaur"), name, false);
    if (n) { await enterBf(n); log("Savage Order", { found: short(n), note: "indestructible until your next turn" }); }
  }
}
/* after the simulated opponents' turns: their extra draws and the spells they cast */
function casualAfterSim(sim) {
  if (!sim) return;
  for (const o of sim.opps) {
    const extra = Math.max(0, o.draws - 1) + sim.opps.filter(x => x.offTurn.includes(o.i)).length;
    if (extra) oppDrew2(o.i, extra, true);
    const nonc = o.spells.filter(k => k === "noncreature").length;
    for (const p of on("Kambal, Consul of Allocation")) for (let k = 0; k < nonc; k++) { oppLoses(o.i, 2, "Kambal"); gainLife(2, "Kambal"); }
    for (const p of on("Talion, the Kindly Lord")) for (const sp of o.spells) if (rnd() < 1 / 6) { oppLoses(o.i, 2, "Talion"); draw(1, "Talion"); }
  }
}
function jurassic() { return S.bf.some(q => ident(q) === WELCOME && backUp(q)); }
/* ------------------------------------------------------------------ modal helpers */
let sheetResolve = null;
function openSheet(title, body, buttons) {
  return new Promise(res => {
    sheetResolve = res;
    $("sheetTitle").textContent = title;
    const b = $("sheetBody"); b.innerHTML = "";
    const art = pendingArt; pendingArt = null;
    if (hasArt(art)) b.append(bigArt(art));
    if (body) b.append(body);
    const row = $("sheetButtons"); row.innerHTML = "";
    for (const [label, value, cls] of buttons) {
      const btn = document.createElement("button"); btn.textContent = label; btn.className = cls || "";
      btn.onclick = () => closeSheet(value); row.append(btn);
    }
    $("sheet").hidden = false;
  });
}
function bigArt(n) {
  const e = IMG[n], fig = document.createElement("figure"); fig.className = "bigart";
  const img = document.createElement("img"); img.src = e.f; img.alt = short(n); fig.append(img);
  const cap = document.createElement("figcaption");
  cap.textContent = `Illustrated by ${e.a || "unknown"}. Image via Scryfall.${e.b ? " Tap the card to see the other face." : ""}`;
  if (e.b) { let back = false; img.style.cursor = "pointer"; img.onclick = () => { back = !back; img.src = back ? e.b : e.f; }; }
  fig.append(cap); return fig;
}
function closeSheet(v) { $("sheet").hidden = true; const r = sheetResolve; sheetResolve = null; if (r) r(v); }
function cardList(names, onPick, labelFn) {
  const wrap = document.createElement("div"); wrap.className = "picklist";
  names.forEach((n, i) => {
    const b = document.createElement("button"); b.className = "pick " + kindClass(n);
    if (hasArt(n)) b.classList.add("pic");
    b.innerHTML = `${artTag(n)}<span>${esc(labelFn ? labelFn(n, i) : short(n))}</span><small>${esc(C[n] ? C[n].c || "" : "")}</small>`;
    b.onclick = () => onPick(n, i, b); wrap.append(b);
  });
  return wrap;
}
async function lookAt(k, source) {
  const top = S.lib.slice(0, k);
  if (!top.length) return;
  let picked = null;
  const list = cardList(top, (n, i, b) => { picked = n; [...list.children].forEach(x => x.classList.remove("sel")); b.classList.add("sel"); });
  const v = await openSheet(`${short(source)}: top ${top.length}. Pick the card to take.`, list,
    [["Take it", "take", "primary"], ...(source === "Ponder" ? [["Shuffle, draw 1", "shuffle"]] : []), ["Skip", null]]);
  if (v === "shuffle") { shuffle(S.lib); draw(1, "Ponder"); return; }
  if (v !== "take" || !picked) return;
  S.lib.splice(S.lib.indexOf(picked), 1); S.hand.push(picked); S.turnStats.draws++;
  if (source === "Impulse") { const rest = top.filter(x => x !== picked); S.lib = S.lib.filter(x => !rest.includes(x)).concat(rest); }
  log("look", { c: short(source), took: short(picked), saw: top.map(short) });
}
async function tutor(source) {
  const c = C[source] || {}, toTop = source === "Mystical Tutor" || c.to === "top";
  let ok = n => true, what = "";
  if (source === "Mystical Tutor") ok = isSpell;
  if (c.tutorType) ok = n => cardTypes(n).some(t => c.tutorType.includes(t));
  if (source === "Demonic Counsel" && !delirium()) { ok = n => ((C[n] || {}).ty || []).includes("Demon"); what = " for a Demon (no delirium)"; }
  if (c.life) S.life -= c.life;
  const pool = S.lib.filter(ok).sort((a, b) => short(a).localeCompare(short(b)));
  if (!pool.length) { log("tutor", { c: short(source), found: "nothing", note: what.trim() || undefined, life: c.life ? -c.life : undefined }); shuffle(S.lib); toast(`${short(source)} found nothing${what}.`, "warn"); return; }
  let picked = null, v = "take";
  if (onlyChoice([...new Set(pool)], `${short(source)}: find`, short(pool[0]))) picked = pool[0];
  else {
    const list = groupedPicker(pool, n => { picked = n; });
    pendingArt = source;
    v = await openSheet(`${short(source)}: search your library${what}${toTop ? " (goes on top)" : ""}`, list, [["Take it", "take", "primary"], ["Cancel", null]]);
  }
  if (v !== "take" || !picked) { if (c.life) log("tutor", { c: short(source), found: "nothing", life: -c.life }); return; }
  S.lib.splice(S.lib.indexOf(picked), 1); shuffle(S.lib);
  if (toTop) S.lib.unshift(picked); else S.hand.push(picked);
  const ev = { c: short(source), found: short(picked), to: toTop ? "top" : undefined, life: c.life ? -c.life : undefined };
  if (source === "Gamble" && S.hand.length) { const lost = S.hand[Math.floor(rnd() * S.hand.length)]; S.hand.splice(S.hand.indexOf(lost), 1); toGy(lost); ev.discarded = short(lost); toast(`Gamble found ${short(picked)} and discarded ${short(lost)} at random.`, lost === picked ? "bad" : ""); }
  log("tutor", ev);
}
async function chooseCloneTarget(source, n) {
  const ok = S.bf.filter(p => C[ident(p)] && (isCreatureP(p) || (source === "Molten Duplication" && isArtifactP(p))));
  const names = [...new Set(ok.map(ident))];
  if (!names.length) return null;
  // a choice made earlier in this chain (or this repeated-cast run) is reused while that card is still around
  const keep = S.cloneAuto && S.cloneAuto[source];
  if (keep && names.includes(keep)) return keep;
  if (onlyChoice(names, `${short(source)}: copy`, short(names[0]))) return names[0];
  let picked = sakaOut() && names.includes(KRARK) ? KRARK : names[0];
  const list = cardList(names, (nm, i, b) => { picked = nm; [...list.children].forEach(x => x.classList.remove("sel")); b.classList.add("sel"); });
  [...list.children].forEach((x, i) => { if (names[i] === picked) x.classList.add("sel"); });
  const wrap = document.createElement("div"); wrap.append(list);
  const more = S.stack.some(x => x.name === source) || quiet;
  if (more) { const lab = document.createElement("label"); lab.className = "info"; lab.style.cssText = "display:flex;gap:6px;align-items:center;margin-top:8px"; lab.innerHTML = `<input type="checkbox" id="cloneSame" checked> Same choice for the other copies of ${esc(short(source))}${quiet ? " in this run" : " until the stack is empty"}`; wrap.append(lab); }
  const v = await openSheet(`${short(source)} resolves ${n} time${n === 1 ? "" : "s"}: copy what?`, wrap, [["Make tokens", "go", "primary"], ["None", null]]);
  if (v === "go" && more && $("cloneSame") && $("cloneSame").checked) { S.cloneAuto = S.cloneAuto || {}; S.cloneAuto[source] = picked; }
  return v === "go" ? picked : null;
}
/* ------------------------------------------------------------------ card menus */
async function handMenu(name) {
  if (S.phase === "mull") {
    const need = bottomCount(); if (!need) return;
    const i = S.bottomSel.indexOf(name);
    if (i >= 0) S.bottomSel.splice(i, 1); else if (S.bottomSel.length < need) S.bottomSel.push(name);
    render(); return;
  }
  const c = C[name];
  const btns = [];
  if (c.k === "land") btns.push(["Play land", "land", "primary"]);
  else if (!c.noCast) btns.push(...payButtons(name));
  btns.push(...kodamaHandButtons(name), ...troiHandButtons(name), ...casualHandButtons(name));
  if (c.mdfc) btns.push(["Play as land", "mdfcland"]);
  if (isSpell(name)) btns.push(["Cast repeatedly…", "repeat"]);
  if (name === "Step Through") btns.push(["Wizardcycle {2}", "cycle"]);
  if (name === "Otawara, Soaring City") btns.push(["Channel (bounce)", "channel"]);
  if (name === "Simian Spirit Guide") btns.push(["Exile for R", "ssg"]);
  if (name === "Elvish Spirit Guide") btns.push(["Exile for G", "esg"]);
  if (name === "Boseiju, Who Endures") btns.push(["Channel (destroy an opponent's artifact, enchantment or nonbasic land)", "boseiju"]);
  btns.push(["Discard", "discard"], ["Exile", "exile"], ["To library top", "top"], ["Cancel", null]);
  const v = await openSheet(`${name}  ${c.c ? "· " + c.c : ""}`, null, btns);
  if (!v) return;
  if (v.startsWith("pay:")) return castWith(name, "hand", v.slice(4));
  if (v === "repeat") return castRepeatMenu(name);
  snapshotUndo();
  if (KODAMA_HAND.includes(v)) { if (!(await kodamaHandAct(name, v))) dropSnapshot(); render(); saveLocal(); return; }
  if (TROI_HAND.includes(v)) { if (!(await troiHandAct(name, v))) dropSnapshot(); render(); saveLocal(); return; }
  if (CASUAL_HAND.includes(v)) { if (!(await casualHandAct(name, v))) dropSnapshot(); render(); saveLocal(); return; }
  if (v === "land" || v === "mdfcland") {
    await playLand(name, "hand", v === "mdfcland");
  } else if (v === "channel") {
    const legends = S.bf.filter(p => (C[ident(p)] || {}).leg && isCreatureP(p)).length;
    const g = Math.max(0, 3 - legends);
    const pay = autoPay({ g, R: 0, U: 1 }, false);
    if (!pay.ok) { dropSnapshot(); toast(`Channel costs ${g ? g : ""}U right now.`, "bad"); return; }
    S.hand.splice(S.hand.indexOf(name), 1); toGy(name);
    log("channel Otawara", { cost: (g || "") + "U", tapped: pay.tapped });
    await pushAbility("abOtawara");
  } else if (v === "cycle") {
    const pay = autoPay({ g: 2, R: 0, U: 0 }, false); if (!pay.ok) { dropSnapshot(); toast("Need 2 mana to wizardcycle.", "bad"); return; }
    S.hand.splice(S.hand.indexOf(name), 1); toGy(name);
    await pushAbility("abCycle");
  } else if (v === "esg") {
    S.hand.splice(S.hand.indexOf(name), 1); S.ex.push({ n: name }); addMana("G", 1); log("Elvish Spirit Guide", { mana: "G" });
  } else if (v === "boseiju") {
    const legends = S.bf.filter(p => (C[ident(p)] || {}).leg && isCreatureP(p)).length;
    const g = Math.max(0, 1 - legends);
    const pay = autoPay({ g, G: 1 }, false);
    if (!pay.ok) { dropSnapshot(); toast(`Channel costs ${g ? g : ""}G right now.`, "bad"); return; }
    S.hand.splice(S.hand.indexOf(name), 1); toGy(name);
    log("channel Boseiju", { cost: (g || "") + "G", tapped: pay.tapped });
    await pushAbility("abBoseiju");
  } else if (v === "ssg") {
    S.hand.splice(S.hand.indexOf(name), 1); S.ex.push({ n: name }); addMana("R", 1); log("Simian Spirit Guide", { mana: "R" });
  } else {
    S.hand.splice(S.hand.indexOf(name), 1);
    if (v === "discard") toGy(name); else if (v === "exile") S.ex.push({ n: name }); else S.lib.unshift(name);
    log(v, { c: short(name) });
  }
  render(); saveLocal();
}
/* every way to pay for a spell, the same from your hand, exile, the graveyard or the command zone:
   mana, Phyrexian life, free alternative costs, spectacle, pitching blue cards, Snuff Out's life */
function payButtons(name, tail = "") {
  const c = C[name], verb = S.stack.length ? "Respond" : "Cast", out = [];
  const ph = parseCost(c.c);
  if (ph.phy) {
    const rest = c.c.replace(/\{[WUBRG]\/P\}/g, ""), k = ph.phyN || 1;
    out.push([`${verb}${tail}: ${rest ? rest + " + " : ""}${2 * k} life`, "pay:castlife", "primary"], [`${verb} paying ${rest}${ph.phy.repeat(k)}`, "pay:cast"]);
  } else out.push([(S.stack.length ? "Cast in response" : "Cast") + tail, "pay:cast", "primary"]);
  if (c.free_if || (c.free_cmdr && commanderOut())) out.push(["Cast free (alt cost)", "pay:free"]);
  if (name === "Light Up the Stage" && S.turnStats.damage > 0) out.push(["Spectacle {R}", "pay:spectacle"]);
  const pi = pitchInfo(name);
  if (pi && S.hand.filter(n => n !== name && cardColors(n).includes(pi.color || "U")).length >= pi.n) out.push([pi.label, "pay:pitch"]);
  if (name === "Snuff Out" && hasSwamp()) out.push(["Pay 4 life (you control a Swamp)", "pay:snuff"]);
  if (c.dash) out.push([`Dash {${c.dash}} (haste, back to hand at the end step)`, "pay:dash"]);
  if (name === BIRGI) out.push([`Cast ${HARNFEL} {4}{R}${tail}`, "pay:harnfel"]);   // the back face, from any zone you may cast from
  if (name === "Fireblast" && S.bf.filter(p => landTypesP(p).includes("M")).length >= 2) out.push(["Sacrifice two Mountains", "pay:fireblast"]);
  if (name === "Flare of Duplication" && S.bf.some(redSac)) out.push(["Sacrifice a nontoken red creature", "pay:flare"]);
  if (c.morph) out.push(["Cast face down for {3} (morph)", "pay:morph"]);
  if (c.overload) out.push([`Overload {${c.overload}}`, "pay:overload"]);
  if (S.bf.some(q => ident(q) === "Dracogenesis" && !q.frog) && cardTy(name, "Dragon")) out.push(["Cast free (Dracogenesis)", "pay:free"]);
  if (name === "Tidal Bore" && S.bf.some(q => landTypesP(q).includes("I"))) out.push(["Return an Island you control (alt cost)", "pay:bore"]);
  return out;
}
async function castWith(name, zone, mode) {
  if (mode === "cast") return cast(name, zone);
  if (mode === "castlife") return cast(name, zone, { phyLife: true });
  if (mode === "free") return cast(name, zone, { free: true, alt: "alt cost" });
  if (mode === "spectacle") return cast(name, zone, { cost: "R", alt: "spectacle" });
  if (mode === "dash") return cast(name, zone, { cost: C[name].dash, alt: "dash", dash: true });
  if (mode === "harnfel") return cast(name, zone, { cost: "4R", alt: "back face", back: true });
  if (mode === "morph") return cast(name, zone, { cost: "3", alt: "face down (morph)", morph: true });
  if (mode === "overload") return cast(name, zone, { cost: C[name].overload, alt: "overload", overload: true });
  snapshotUndo();   // the life or the pitched cards and the cast undo as one step
  if (mode === "pitch") {
    const pi = pitchInfo(name), blues = S.hand.filter(n => n !== name && cardColors(n).includes(pi.color || "U"));
    const idx = await multiPick(`${short(name)}: ${pi.label.toLowerCase()}`, blues, pi.n, blues.length === pi.n ? blues.map((b, i) => i) : [0], true, name, "Exile and cast");
    if (!idx) { dropSnapshot(); return; }
    const gone = idx.map(i => blues[i]);
    for (const x of gone) { S.hand.splice(S.hand.indexOf(x), 1); S.ex.push({ n: x }); }
    if (pi.life) S.life -= pi.life;
    log("pitch", { c: short(name), exiled: gone.map(short), life: pi.life ? -pi.life : undefined, evoke: pi.evoke || undefined });
    return cast(name, zone, { free: true, alt: (pi.evoke ? "evoked, " : "") + "pitched " + gone.map(short).join(" and "), noSnap: true, evoke: pi.evoke });
  }
  if (mode === "bore") {
    const isl = S.bf.filter(q => landTypesP(q).includes("I")).sort((a, b) => b.tapped - a.tapped);   // a tapped Island first
    const p = await pickPerm("Tidal Bore: return which Island to your hand?", isl, "Return it", null, name);
    if (!p || p === "opp") { dropSnapshot(); return; }
    leaveBf(p, "hand", "Tidal Bore");
    log("alt cost", { c: "Tidal Bore", returned: short(p.name) });
    return cast(name, zone, { free: true, alt: "returned " + short(p.name), noSnap: true });
  }
  if (mode === "snuff") { S.life -= 4; log("alt cost", { c: "Snuff Out", life: -4 }); return cast(name, zone, { free: true, alt: "4 life", noSnap: true }); }
  if (mode === "fireblast") {
    const mts = S.bf.filter(p => landTypesP(p).includes("M")).sort((a, b) => b.tapped - a.tapped);   // tapped Mountains first
    const idx = await multiPick("Fireblast: sacrifice two Mountains", mts.map(p => p.name), 2, [0, 1], true, name, "Sacrifice and cast");
    if (!idx) { dropSnapshot(); return; }
    const gone = idx.map(i => mts[i]);
    for (const p of gone) leaveBf(p, "die", "Fireblast");
    log("alt cost", { c: "Fireblast", sacrificed: gone.map(p => short(p.name)) });
    return cast(name, zone, { free: true, alt: "sacrificed two Mountains", noSnap: true });
  }
  if (mode === "flare") {
    const p = await pickPerm("Flare of Duplication: sacrifice which nontoken red creature?", S.bf.filter(redSac), "Sacrifice it", null, name);
    if (!p || p === "opp") { dropSnapshot(); return; }
    leaveBf(p, "die", "Flare of Duplication");
    log("alt cost", { c: "Flare of Duplication", sacrificed: short(p.name) });
    return cast(name, zone, { free: true, alt: "sacrificed " + short(p.name), noSnap: true });
  }
  dropSnapshot();
}
/* free-to-cast costs that exile blue cards from your hand */
function pitchInfo(name) {
  return { "Force of Will": { n: 1, life: 1, label: "Pitch a blue card (1 life)" }, "Force of Negation": { n: 1, label: "Exile a blue card (on an opponent's turn)" },
    "Commandeer": { n: 2, label: "Exile two blue cards" }, [SUBTLETY]: { n: 1, evoke: true, label: "Evoke: exile a blue card" },
    "Fury": { n: 1, evoke: true, color: "R", label: "Evoke: exile a red card" }, "Endurance": { n: 1, evoke: true, color: "G", label: "Evoke: exile a green card" } }[name] || null;
}
function redSac(p) { return isCreatureP(p) && !p.token && cardColors(ident(p)).includes("R"); }
async function playLand(name, from, asLand) {
  if (S.oppTurn != null) { dropSnapshot(); toast("Lands are played on your own turn.", "warn"); return; }
  if (S.stack.length) { dropSnapshot(); toast("Lands can only be played while the stack is empty.", "warn"); return; }
  const drops = landDrops();   // Aesi, Wayward Swordtooth: an additional land each turn
  if ((S.landsPlayed ?? (S.landDrop ? 1 : 0)) >= drops) toast(drops > 1 ? `You already played ${drops} lands this turn (logged anyway).` : "You already played a land this turn (logged anyway).", "warn");
  if (from === "hand") S.hand.splice(S.hand.indexOf(name), 1); else if (from === "gy") S.gy.splice(S.gy.lastIndexOf(name), 1); else takeExile(name);
  S.landDrop = true; S.landsPlayed = (S.landsPlayed ?? 0) + 1;
  const cot = S.bf.filter(p => p.name === "City of Traitors" && !mooned(p));
  if (cot.length && name !== "City of Traitors") { S.bf = S.bf.filter(p => !cot.includes(p)); cot.forEach(() => toGy("City of Traitors")); log("sacrifice", { c: "City of Traitors", note: "another land was played" }); }
  const ev = { c: short(name) };
  if (from !== "hand") ev.from = from;
  if (FETCH[name] && !moonOn()) { const p = enterLand(name); log("land", ev); render(); await crackMenu(p); await settle(); return; }
  let shock;
  if ((C[name] || {}).shock) shock = (await openSheet(`${short(name)}: pay 2 life to have it enter untapped?`, null, [["Pay 2 life", "pay", "primary"], ["Enter tapped", "tap"]])) !== "tap";
  const p = enterLand(name, { shock, asLand });
  await etb(p);
  if (asLand) {
    p.asLand = true; ev.asLand = true;
    const back = C[name].mdfcName || (C[name].mdfc === "R" ? "Mystic Peak" : "Soporific Springs");
    const pay = C[name].mdfcTapped ? "tap" : await openSheet(`${back}: pay 3 life to have it enter untapped?`, null, [["Pay 3 life", "pay", "primary"], ["Enter tapped", "tap"]]);
    if (pay === "tap") p.tapped = true; else { S.life -= 3; p.paidLife = 3; }
  }
  if (name === "Riverglide Pathway // Lavaglide Pathway") p.landColor = (await openSheet("Which side?", null, [["Riverglide (U)", "U"], ["Lavaglide (R)", "R", "primary"]])) || "R";
  if (p.paidLife) ev.life = -p.paidLife;
  if (p.tapped) ev.tapped = true;
  log("land", ev);
  if (name === "Thundering Falls") await surveil(name);
  await settle();   // Urza's Saga's chapter I
}
async function crackMenu(f) {
  const targets = fetchTargets(f.name);
  if (!targets.length) { toast(`${short(f.name)} has nothing left to find.`, "warn"); return; }
  const pf = pickFrom(targets, bestFetchTarget(f.name, "R") || targets[0]);
  pendingArt = f.name;
  const v = await openSheet(`Crack ${short(f.name)} (1 life)?`, pf.list, [["Fetch it", "go", "primary"], ["Keep it uncracked", null]]);
  if (v !== "go") return;
  const t = pf.get();
  let shock;
  if ((C[t] || {}).shock) shock = (await openSheet(`${short(t)}: pay 2 life to have it enter untapped?`, null, [["Pay 2 life", "pay", "primary"], ["Enter tapped", "tap"]])) !== "tap";
  crackFetch(f, t, { shock });
  if (t === "Thundering Falls") await surveil(t);
}
async function surveil(source) {
  const top = S.lib[0]; if (!top) return;
  pendingArt = top;
  const v = await openSheet(`${short(source)}: surveil 1. Top card is ${short(top)}.`, null, [["Keep on top", "top", "primary"], ["Put in graveyard", "gy"]]);
  if (v === "gy") { S.lib.shift(); toGy(top); }
  log("surveil", { c: short(source), card: short(top), to: v === "gy" ? "graveyard" : "top" });
}
function bounceCleanup(p) {
  if (ident(p) === ELECTRO) { S.stack.push(trig("electroX", { src: p.uid })); toast("Electro left the battlefield: his trigger is on the stack. Resolve it to pay X.", "win"); }
  if (p.name === SAKA) { const ks = S.bf.filter(q => ident(q) === KRARK); ks.slice(1).forEach(q => { S.bf = S.bf.filter(z => z !== q); }); }
  if (p.staff) p.staff = false;
  if (p.name === "Utopia Sprawl") for (const q of S.bf) if (q.uid === p.on) delete q.sprawl;
  if (p.name === "Wild Growth") { const l = S.bf.find(q => q.uid === p.on); if (l && l.wild) l.wild--; }
  if (p.wild) for (const a of S.bf.filter(q => q.name === "Wild Growth" && q.on === p.uid)) { S.bf = S.bf.filter(z => z !== a); toGy(a.name); log("Wild Growth", { note: "its land left, so it went to the graveyard" }); }
}
async function bfMenu(uid) {
  const p = S.bf.find(x => x.uid === uid); if (!p) return;
  const c = C[ident(p)] || {};
  const btns = [];
  const group = (bfGroups[uid] || []).map(u => S.bf.find(x => x.uid === u)).filter(Boolean);
  if (group.length > 1) {
    if (!p.tapped && onBf(RELIC) && c.leg && isCreatureP(p)) btns.push([`Tap all ${group.length} for Relic (${group.length} mana)`, "gRelic", "primary"]);
    btns.push([p.tapped ? `Untap all ${group.length}` : `Tap all ${group.length}`, "gTap"], [`Remove all ${group.length}`, "gDie"]);
  }
  if (FETCH[p.name] && !p.tapped && !mooned(p)) btns.push(["Crack (1 life)", "crack", "primary"]);
  if (!p.tapped && isManaSource(p)) btns.push(["Tap for mana", "mana", "primary"]);
  if (ident(p) === VIVI && p.viviTurn !== S.turn) btns.push([`Add ${Math.max(0, power(p))} mana (Vivi)`, "vivi", "primary"]);
  const untapCost = ident(p) === "Mana Vault" ? 4 : c.untapCost;
  if (untapCost && p.tapped) btns.push([`Pay {${untapCost}}: untap`, "vault"]);
  if (p.name === KEFKA && !p.flipped) btns.push(["{8}: each opponent sacrifices a permanent, transform", "kefka8"]);
  if (ident(p) === LED) btns.unshift(["Discard your hand, sacrifice: add three mana of one colour", "led", "primary"]);
  if (ident(p) === WISHCLAW && !p.tapped && (p.wish || 0) > 0) btns.unshift([`{1}, tap, remove a wish counter (${p.wish} left): search for a card`, "wish", "primary"]);
  if (ident(p) === RHYSTIC) btns.unshift(["An opponent cast a spell and didn't pay {1}: draw", "rhystic", "primary"]);
  if (ident(p) === REMORA) btns.unshift(["An opponent cast a noncreature spell and didn't pay {4}: draw", "remora", "primary"]);
  if (ident(p) === "Deathrite Shaman" && !p.tapped && !sick(p)) btns.unshift(["Exile a land card from a graveyard: add one mana of any colour", "drsMana", "primary"], ["{B}, exile an instant or sorcery from a graveyard: each opponent loses 2", "drsB"], ["{G}, exile a creature card from a graveyard: gain 2 life", "drsG"]);
  if (ident(p) === KINNAN) btns.push(["{5}{G}{U}: look at the top five, put a non-Human creature onto the battlefield", "kinnan"]);
  if (ident(p) === "Esper Sentinel") btns.unshift([`An opponent's first noncreature spell this turn, they didn't pay {${Math.max(0, power(p))}}: draw`, "sentinel", "primary"]);
  if (["Smothering Tithe", "Gleaming Splendor", "Tataru Taru"].includes(ident(p))) btns.unshift([`Opponent ${S.target + 1} drew a card`, "oppdrew", "primary"]);
  if (ident(p) === "Gleaming Splendor") btns.push(["{2}{W}: you and an opponent each draw", "gleam"]);
  if (ident(p) === "The Cabbage Merchant") {
    btns.unshift(["An opponent cast a noncreature spell: create a Food", "food", "primary"]);
    if (S.bf.filter(q => ident(q) === FOOD && !q.tapped).length >= 2) btns.push(["Tap two Foods: add one mana of any colour", "foodmana"]);
  }
  if (ident(p) === FOOD && !p.tapped) btns.unshift(["{2}, tap, sacrifice: gain 3 life", "eat", "primary"]);
  if (ident(p) === "The Queen of Dale") btns.unshift(["An opponent cast their first noncreature spell this turn: recruit", "recruit", "primary"]);
  if (ident(p) === LOTHO) btns.unshift(["An opponent cast their second spell this turn: lose 1, Treasure", "lotho", "primary"]);
  if (p.name === "Fiery Islet" && !p.tapped) btns.push(["{1}, sacrifice: draw", "islet"]);
  if (p.name === "Emergence Zone" && !p.tapped) btns.push(["{1}, sacrifice: cast spells as though they had flash this turn", "ezone"]);
  if (p.name === "Minamo, School at Water's Edge" && !p.tapped) btns.push(["{U}, tap: untap target legendary permanent", "minamo"]);
  if (ident(p) === SCOUNDREL && !p.tapped) btns.push(["{1}, tap, sacrifice another permanent: flip a coin", "scoundrel"]);
  if (p.name === RAL && !p.flipped) btns.push(["Transform (won flip)", "ral"]);
  if (p.name === BIRGI && p.flipped && S.hand.length) btns.unshift(["Discard a card: exile the top two, play them this turn", "harnfel", "primary"]);
  btns.push([p.tapped ? "Untap" : "Tap", "tap"]);
  if (ident(p) === OGRE) btns.push(["Pay 3 life: add R", "ogre"]);
  if (isCreatureP(p) && onBf(RELIC) && c.leg && !p.tapped) btns.push(["Tap for Relic of Legends", "relic"]);
  if (onBf(STAFF) && isCreatureP(p)) btns.push([p.staff ? "Unequip Wizard's Staff" : `Equip Wizard's Staff {${typesOf(p).includes("Wizard") ? 1 : 3}}`, "staff", p.name === KRARK || ident(p) === KRARK ? "primary" : ""]);
  if (p.name === STAFF) { const on = S.bf.find(q => q.staff); btns.unshift([on ? `Move it (now on ${short(on.name)})` : "Equip a creature", "equipFrom", "primary"]); }
  if (p.name === RAL && p.flipped) {
    const used = p.pwTurn === S.turn;
    if (!used) btns.unshift(["+1: spells cost {1} less", "ral+1", "primary"], ["−2: 2 damage, maybe draw", "ral-2"], ["−8: exile top eight, cast them free", "ral-8"]);
    btns.push(["Loyalty +1", "loy+"], ["Loyalty −1", "loy-"]);
  }
  // Zada deck
  if (ident(p) === KRENKO && !p.tapped && !sick(p)) btns.unshift([`{T}: a Goblin for each Goblin you control (${S.bf.filter(q => isCreatureP(q) && typesOf(q).includes("Goblin")).length})`, "krenko", "primary"]);
  if (ident(p) === "Siege-Gang Lieutenant") btns.push(["{2}, sacrifice a Goblin: 1 damage to any target", "siegegang"]);
  if (c.equip) { const on = S.bf.find(q => q.uid === p.on); btns.unshift([`Equip {${c.equip}}${on ? ` (now on ${permLabel(on)})` : ""}`, "equip", "primary"]); }
  // Q deck
  if (ident(p) === KIKI && !backUp(p) && !p.tapped && !sick(p)) btns.unshift(["{T}: a hasty token copy of a nonlegendary creature you control", "kiki", "primary"]);
  if (ident(p) === FABLE && backUp(p) && !p.tapped && !sick(p)) btns.unshift(["{1}, {T}: a hasty token copy of another nonlegendary creature you control", "kiki", "primary"]);
  if (ident(p) === "Magus of the Wheel" && !p.tapped && !sick(p)) btns.push(["{1}{R}, tap, sacrifice: each player discards their hand, then draws seven", "mwheel"]);
  if (ident(p) === AETHER) btns.push([`Pay 50 life: 50 damage to any target${S.life < 50 ? ` (you have ${S.life})` : ""}`, "flux"]);
  if (ident(p) === BALLISTA) {
    if (p.counters) btns.unshift(["Remove a counter: 1 damage to any target", "ping", "primary"], [`Remove all ${p.counters}: ${p.counters} damage to one target`, "pingall"]);
    btns.push(["{4}: put a +1/+1 counter on it", "ballista+"]);
  }
  if (ident(p) === STEAMKIN && (p.counters || 0) >= 3) btns.unshift(["Remove three +1/+1 counters: add RRR", "steamkin", "primary"]);
  if (ident(p) === TOP) { btns.push(["{1}: look at the top three, put them back in any order", "top3"]); if (!p.tapped) btns.push(["{T}: draw a card, then put Top on top of your library", "topdraw"]); }
  if (ident(p) === "Mind Stone" && !p.tapped) btns.push(["{1}, tap, sacrifice: draw a card", "mindstone"]);
  if (ident(p) === "War Room" && !p.tapped && !mooned(p)) btns.push([`{3}, tap, pay ${IDENT.length} life: draw a card`, "warroom"]);
  if ((ident(p) === "Chromatic Sphere" || ident(p) === STAR) && !p.tapped) btns.unshift([`{1}, tap, sacrifice: one mana of any colour, ${ident(p) === STAR ? "draw as it goes to the graveyard" : "draw a card"}`, "chroma", "primary"]);
  if ((ident(p) === "Mishra's Bauble" || ident(p) === "Urza's Bauble") && !p.tapped) btns.unshift([`Tap, sacrifice: look at ${ident(p) === "Mishra's Bauble" ? "the top card of a library" : "a random card in a hand"}, draw at the next upkeep`, "bauble", "primary"]);
  if (ident(p) === "Tormod's Crypt" && !p.tapped) btns.unshift(["Tap, sacrifice: exile a player's graveyard", "crypt", "primary"]);
  if (ident(p) === URZA_SAGA && p.sagaConstruct && !p.tapped && !mooned(p)) btns.push(["{2}, tap: create a Construct", "construct"]);
  kodamaButtons(p, btns);
  troiButtons(p, btns);
  casualButtons(p, btns);
  btns.push(["Make a token copy", "token"], ["Return to hand", "hand"], ["Sacrifice / dies", "die"], ["Exile", "exile"], ["Cancel", null]);
  const v = await openSheet(`${isRalPW(p) ? "Ral, Leyline Prodigy · loyalty " + (p.loyalty ?? 0) : p.flipped && p.name === BIRGI ? HARNFEL : short(p.name)}${p.copyOf && p.copyOf !== p.name ? " as " + short(p.copyOf) : ""}${p.token ? (group.length > 1 ? ` (${group.length} tokens; single actions use one)` : " (token)") : ""}`, null, btns);
  if (!v) return;
  if (NEEDLE_ACTS.includes(v) && needled(ident(p))) { toast(`Pithing Needle names ${short(ident(p))}: its abilities that aren't mana abilities can't be activated.`, "bad"); return; }
  if (v === "gRelic" || v === "gTap" || v === "gDie") {
    snapshotUndo();
    const n = group.length;
    if (v === "gRelic") { group.forEach(q => q.tapped = true); addMana("A", n); log("Relic of Legends", { tapped: `${n} × ${short(ident(p))}`, mana: n }); }
    else if (v === "gTap") { const t = !p.tapped; group.forEach(q => q.tapped = t); log(t ? "tap" : "untap", { c: `${n} × ${short(ident(p))}` }); }
    else { group.forEach(q => leaveBf(q, "die")); }
    render(); saveLocal(); return;
  }
  if (v.startsWith("ral") && v !== "ral" && S.stack.length) { toast("Loyalty abilities are sorcery speed: resolve the stack first.", "warn"); return; }
  snapshotUndo();
  if (v === "equipFrom") {
    const cands = S.bf.filter(isCreatureP);
    if (!cands.length) { dropSnapshot(); toast("No creature to equip.", "warn"); return; }
    const wrap = document.createElement("div"); wrap.className = "picklist";
    let tgt = cands.find(q => ident(q) === KRARK && !q.staff) || cands[0];
    cands.forEach(q => { const b = document.createElement("button"); b.className = "pick" + (q === tgt ? " sel" : ""); b.textContent = `${short(q.name)}${q.copyOf && q.copyOf !== q.name ? " as " + short(q.copyOf) : ""}${q.token ? " (token)" : ""} · {${typesOf(q).includes("Wizard") ? 1 : 3}}`; b.onclick = () => { tgt = q; [...wrap.children].forEach(x => x.classList.remove("sel")); b.classList.add("sel"); }; wrap.append(b); });
    const r = onlyChoice(cands, "Wizard's Staff: equip", permLabel(cands[0])) ? "go" : await openSheet("Wizard's Staff: equip which creature? Equip Wizard {1}, others {3}", wrap, [["Equip", "go", "primary"], ["Cancel", null]]);
    if (r !== "go") { dropSnapshot(); return; }
    const g = typesOf(tgt).includes("Wizard") ? 1 : 3, tuid = tgt.uid;
    const pay = autoPay({ g, R: 0, U: 0 }, false);
    if (!pay.ok) { dropSnapshot(); toast(`Equipping that creature costs ${g}.`, "bad"); return; }
    S.bf.forEach(x => x.staff = false); const q = S.bf.find(x => x.uid === tuid); q.staff = true;
    log("equip Staff", { c: short(ident(q)), cost: g, tapped: pay.tapped });
    render(); saveLocal(); return;
  }
  if (v === "harnfel") {
    const pf = pickFrom(S.hand, S.hand[S.hand.length - 1]);
    pendingArt = BIRGI;
    const r = onlyChoice(S.hand, "Harnfel: discard", short(S.hand[0])) ? "go" : await openSheet(`${HARNFEL}: discard which card?`, pf.list, [["Discard and exile two", "go", "primary"], ["Cancel", null]]);
    if (r !== "go") { dropSnapshot(); return; }
    const d = pf.get(); S.hand.splice(S.hand.indexOf(d), 1); toGy(d);
    log("Harnfel", { discarded: short(d) });
    await pushAbility("abHarnfel", { src: p.uid });
    render(); saveLocal(); return;
  }
  if (v === "ral+1" || v === "ral-2" || v === "ral-8") {
    const cost = v === "ral+1" ? 1 : v === "ral-2" ? -2 : -8;
    if ((p.loyalty || 0) + cost < 0) { dropSnapshot(); toast(`Ral needs ${-cost} loyalty for that.`, "bad"); return; }
    p.loyalty = (p.loyalty || 0) + cost; p.pwTurn = S.turn;
    log("Ral ability", { ability: v.slice(3), loyalty: p.loyalty });
    const empty = !S.stack.length, item = trig(v.replace("+", "p").replace("-", "m"), { src: p.uid });
    if (v === "ral-2") {
      const t1 = await chooseTarget("Ral −2: first target (2 damage, or 1 if you add a second)", 2);
      const second = await openSheet("Split the damage with a second target?", null, [["No, 2 to the first", null, "primary"], ["Yes, 1 each", "yes"]]);
      item.targets = second === "yes" ? [t1, await chooseTarget("Ral −2: second target (1 damage)", 1)] : [t1];
    }
    S.stack.push(item); if (empty) item.auto = true;
    if (p.loyalty <= 0) { S.bf = S.bf.filter(q => q !== p); toGy(p.name); log("Ral", { note: "no loyalty left, to graveyard" }); }
    render(); await settle(); render(); saveLocal(); return;
  }
  if (v === "crack") { await crackMenu(p); await settle(); }
  else if (v === "vivi") { const x = Math.max(0, power(p)); p.viviTurn = S.turn; addMana("A", x); log("Vivi mana", { mana: x + " U/R" }); }
  else if (v === "vault") { p.tapped = true; const pay = autoPay({ g: untapCost }, false); if (!pay.ok) { dropSnapshot(); toast(`Untapping ${short(p.name)} costs ${untapCost}.`, "bad"); return; } log("activate " + short(p.name), { cost: untapCost, tapped: pay.tapped }); await pushAbility("abUntap", { src: uid, name: p.name }); }
  else if (v === "kefka8") {
    if (S.stack.length) { dropSnapshot(); toast("Kefka's ability is sorcery speed: resolve the stack first.", "warn"); return; }
    if (onBf(TOTEM)) { dropSnapshot(); toast("Cursed Totem: activated abilities of creatures can't be activated.", "bad"); return; }
    const pay = autoPay({ g: 8 }, false);
    if (!pay.ok) { dropSnapshot(); toast("Kefka's ability costs {8}.", "bad"); return; }
    log("Kefka", { ability: "{8} paid", tapped: pay.tapped });
    await pushAbility("abKefka8", { src: uid });
  } else if (v === "led") {
    const col = await chooseColor("Lion's Eye Diamond: three mana of which colour?", IDENT || COLORS, LED);
    if (!col) { dropSnapshot(); return; }
    const hand = [...S.hand]; S.hand = []; toGy(...hand);
    S.bf = S.bf.filter(q => q !== p); if (!p.token) toGy(p.name);
    addMana(col, 3); log("Lion's Eye Diamond", { discarded: hand.map(short), mana: col + "3" });
  } else if (v === "wish") {
    const pay = autoPay({ g: 1 }, false);
    if (!pay.ok) { dropSnapshot(); toast("Wishclaw Talisman needs {1}.", "bad"); return; }
    p.tapped = true; p.wish--;
    log("Wishclaw Talisman", { wish: p.wish, tapped: pay.tapped });
    await pushAbility("abWish", { src: uid });
  } else if (v === "rhystic" || v === "remora" || v === "sentinel") draw(1, short(p.name));
  else if (v === "drsMana" || v === "drsB" || v === "drsG") {
    const kind = v === "drsMana" ? "land" : v === "drsB" ? "instsorc" : "creature";
    const fits = n => kind === "instsorc" ? isSpell(n) : (C[n] || {}).k === kind;
    if (v !== "drsMana") { p.tapped = true; const pay = autoPay(v === "drsB" ? { B: 1 } : { G: 1 }, false); if (!pay.ok) { dropSnapshot(); const q = S.bf.find(x => x.uid === uid); if (q) q.tapped = false; toast(`That costs {${v === "drsB" ? "B" : "G"}}.`, "bad"); return; } }
    const mine = [...new Set(S.gy.filter(fits))];
    const what = { land: "land", instsorc: "instant or sorcery", creature: "creature" }[kind];
    const n = mine.length ? await pickName(`Deathrite Shaman: exile which ${what} card from your graveyard?`, mine, mine[0], "Exile it", "Deathrite Shaman", true) : null;
    if (!n) { const ok = await openSheet(`No ${what} card in your graveyard. Exile one from an opponent's graveyard?`, null, [["Yes", "yes", "primary"], ["Cancel", null]]); if (ok !== "yes") { dropSnapshot(); return; } }
    const q = S.bf.find(x => x.uid === uid); if (q) q.tapped = true;
    if (v === "drsMana") {   // a mana ability: no stack
      if (n) { S.gy.splice(S.gy.lastIndexOf(n), 1); S.ex.push({ n }); }
      const col = await chooseColor("Deathrite Shaman: which colour?", IDENT || COLORS, "Deathrite Shaman") || (IDENT || "G")[0];
      addMana(col, 1); log("Deathrite Shaman", { exiled: n ? short(n) : "an opponent's land", mana: col });
    } else await pushAbility(v === "drsB" ? "abDrsB" : "abDrsG", { src: uid, card: n || null });   // the card is exiled on resolution
  } else if (v === "kinnan") {
    const pay = autoPay({ g: 5, G: 1, U: 1 }, false);
    if (!pay.ok) { dropSnapshot(); toast("Kinnan's ability costs {5}{G}{U}.", "bad"); return; }
    log("Kinnan", { ability: "{5}{G}{U} paid", tapped: pay.tapped });
    await pushAbility("abKinnan", { src: uid });
  } else if (v === "oppdrew") await oppDrew(S.target, short(p.name));
  else if (v === "gleam") { if (!(await gleamingSplendor())) { dropSnapshot(); return; } } else if (v === "food") { S.bf.push({ uid: S.nextId++, name: FOOD, token: true, tapped: false, etbTurn: S.turn }); log("token", { of: "Food", by: "The Cabbage Merchant" }); }
  else if (v === "foodmana") {
    const col = await chooseColor("Tap two Foods: which colour?", IDENT || COLORS, "The Cabbage Merchant");
    if (!col) { dropSnapshot(); return; }
    S.bf.filter(q => ident(q) === FOOD && !q.tapped).slice(0, 2).forEach(q => { q.tapped = true; });
    addMana(col, 1); log("The Cabbage Merchant", { tapped: "two Foods", mana: col });
  } else if (v === "eat") {
    p.tapped = true; const pay = autoPay({ g: 2 }, false);
    if (!pay.ok) { dropSnapshot(); const q = S.bf.find(x => x.uid === uid); if (q) q.tapped = false; toast("A Food costs {2} to eat.", "bad"); return; }
    S.bf = S.bf.filter(q => q.uid !== uid); log("Food", { sacrificed: true, tapped: pay.tapped });
    await pushAbility("abFood");
  } else if (v === "recruit") await recruit(p.name);
  else if (v === "lotho") { S.life -= 1; addTreasure(1); log("Lotho", { note: "an opponent's second spell", life: -1, treasures: 1 }); }
  else if (v === "islet") { p.tapped = true; const pay = autoPay({ g: 1, R: 0, U: 0 }, false); if (!pay.ok) { dropSnapshot(); const q = S.bf.find(x => x.uid === uid); if (q) q.tapped = false; toast("Needs 1 more mana.", "bad"); return; } S.bf = S.bf.filter(q => q.uid !== uid); toGy(p.name); log("Fiery Islet", { sacrificed: true, tapped: pay.tapped }); await pushAbility("abIslet"); }
  else if (v === "ezone") {
    p.tapped = true; const pay = autoPay({ g: 1 }, false);
    if (!pay.ok) { dropSnapshot(); const q = S.bf.find(x => x.uid === uid); if (q) q.tapped = false; toast("Emergence Zone needs {1}.", "bad"); return; }
    S.bf = S.bf.filter(q => q.uid !== uid); toGy(p.name);
    log("Emergence Zone", { sacrificed: true, tapped: pay.tapped });
    await pushAbility("abZone");
  } else if (v === "minamo") {
    const legs = S.bf.filter(q => q.uid !== uid && q.tapped && (C[ident(q)] || {}).leg);
    if (!legs.length) { dropSnapshot(); toast("No tapped legendary permanent to untap.", "warn"); return; }
    p.tapped = true; const pay = autoPay({ U: 1 }, false);
    if (!pay.ok) { dropSnapshot(); const q = S.bf.find(x => x.uid === uid); if (q) q.tapped = false; toast("Minamo needs {U}.", "bad"); return; }
    const t = await pickPerm("Minamo: untap which legendary permanent?", legs, "Untap it", null, p.name);
    if (t && t !== "opp") await pushAbility("abMinamo", { src: uid, target: t.uid, label: permLabel(t) });
  } else if (v === "scoundrel") {
    const fodder = S.bf.filter(q => q.uid !== uid);
    if (!fodder.length) { dropSnapshot(); toast("Tavern Scoundrel needs another permanent to sacrifice.", "warn"); return; }
    p.tapped = true; const pay = autoPay({ g: 1 }, false);
    if (!pay.ok) { dropSnapshot(); const q = S.bf.find(x => x.uid === uid); if (q) q.tapped = false; toast("Tavern Scoundrel needs {1}.", "bad"); return; }
    const t = await pickPerm("Tavern Scoundrel: sacrifice which permanent?", S.bf.filter(q => q.uid !== uid), "Sacrifice it", null, SCOUNDREL);
    if (!t || t === "opp") { dropSnapshot(); return; }
    leaveBf(t, "die", "Tavern Scoundrel");
    log("Tavern Scoundrel", { sacrificed: permLabel(t), tapped: pay.tapped });
    await pushAbility("abFlip", { src: uid });
  }
  else if (CASUAL_ACTS.includes(v)) { if (!(await casualPermAct(p, v))) { dropSnapshot(); render(); return; } }
  else if (TROI_ACTS.includes(v.split(":")[0])) { if (!(await troiPermAct(p, v))) { dropSnapshot(); render(); return; } }
  else if (KODAMA_ACTS.includes(v)) { if (!(await kodamaPermAct(p, v))) { dropSnapshot(); render(); return; } }
  else if (ZADA_ACTS.includes(v)) { if (!(await zadaPermAct(p, v))) { dropSnapshot(); render(); return; } }
  else if (Q_ACTS.includes(v)) { if (!(await qPermAct(p, v))) { dropSnapshot(); render(); return; } }
  else if (v === "ral") transformRal(p);
  else if (v === "loy+" || v === "loy-") { p.loyalty = Math.max(0, (p.loyalty || 0) + (v === "loy+" ? 1 : -1)); log("loyalty", { c: "Ral", loyalty: p.loyalty }); }
  else if (v === "mana" && restriction(p)) {
    const r = restriction(p), cols = IDENT || COLORS;
    pendingArt = ident(p);
    const col = await openSheet(`${short(p.name)}: colourless, or a colour only for ${r.label}?`, null, [["Colourless", "C", "primary"], ...[...cols].map(x => [`${COLOR_NAME[x]} (only for ${r.label})`, x])]);
    if (!col) { dropSnapshot(); return; }
    if (col === "C") { const made = tapFor(p, "C"); log("tap", { c: short(p.name), mana: made.make }); }
    else {
      p.tapped = true; S.rpool = [...(S.rpool || []), { c: col, ...r }];
      if ((C[ident(p)] || {}).k !== "land" && kinnans()) addMana(col, kinnans());   // Kinnan's extra mana isn't restricted
      log("tap", { c: short(p.name), mana: col, only: r.label });
      toast(`${COLOR_NAME[col]} mana for ${r.label} only. It pays for the next one you cast.`, "win");
    }
  } else if (v === "mana") {
    let cols = sourceColors(p).replace("C", "") || "C";
    if (cols === COLORS && IDENT) cols = IDENT;   // any colour: offer the deck's colours
    const first = cols.includes("R") ? "R" : cols[0];
    let col = cols.length > 1 ? await openSheet("Which colour?", null, [...cols].map(x => [COLOR_NAME[x], x, x === first ? "primary" : ""])) : cols;
    if (!col) col = cols[0];
    const made = tapFor(p, col);
    log("tap", { c: short(p.name), mana: made.make, life: made.pain ? -made.pain : undefined, drum: made.drum });
  } else if (v === "tap") { p.tapped = !p.tapped; log(p.tapped ? "tap" : "untap", { c: short(p.name) }); }
  else if (v === "ogre") { S.life -= 3; addMana("R", 1); log("Treasonous Ogre", { life: -3, mana: "R" }); }
  else if (v === "relic") { p.tapped = true; addMana("A", 1); log("Relic of Legends", { tapped: short(ident(p)) }); }
  else if (v === "staff") {
    if (p.staff) { p.staff = false; log("unequip Staff", { c: short(ident(p)) }); }
    else {
      const g = typesOf(p).includes("Wizard") ? 1 : 3;
      const pay = autoPay({ g, R: 0, U: 0 }, false);
      if (!pay.ok) { dropSnapshot(); toast(`Equipping costs ${g}.`, "bad"); return; }
      const q = S.bf.find(x => x.uid === uid); S.bf.forEach(x => x.staff = false); q.staff = true;
      log("equip Staff", { c: short(ident(q)), cost: g, tapped: pay.tapped });
    }
  }
  else if (v === "token") { const tok = { uid: S.nextId++, name: ident(p), copyOf: ident(p), token: true, temp: false, tapped: false }; S.bf.push(tok); log("token", { of: short(ident(p)) }); await tokenEtb([tok], ident(p)); }
  else {
    leaveBf(p, v);
  }
  render(); saveLocal();
}
async function zoneMenu(zone, name) {
  const c = C[name]; const btns = [];
  if (zone === "gy") {
    if ((onBf(BREACH) || (jurassic() && cardTy(name, "Dinosaur"))) && c.k !== "land") { if (parseCost(c.c).phy) btns.push(["Escape for 2 life", "escapelife", "primary"]); btns.push(["Escape (Breach)" + (parseCost(c.c).phy ? " paying mana" : ""), "escape", parseCost(c.c).phy ? "" : "primary"]); }
    if (hasFlashback(name)) btns.push([`Flashback {${fbCost(name)}}`, "flashback", "primary"]);
    if (name === "Nature's Rhythm") btns.push(["Harmonize {X}{G}{G}{G}{G}", "harmonize", "primary"]);
    if (S.ywill === S.turn) btns.unshift(...(c.k === "land" ? [["Play land (Yawgmoth's Will)", "ywland", "primary"]] : payButtons(name, " (Yawgmoth's Will)").map(b => [b[0], "yw" + b[1], b[2]])));
    btns.push(["Return to hand", "hand"], ["Exile", "exile"], ["Cancel", null]);
  } else if (zone === "ex") {
    const e = S.ex.find(x => x.n === name && (x.q || x.play || x.given)) || S.ex.find(x => x.n === name);
    if (e && e.given) btns.push(["Take control of it again", "takeback", "primary"]);
    if (e && e.q) btns.push(["Q: exile a card from your hand, cast a copy", "qcopy", "primary"], ["Q: do that for several cards…", "qrepeat"]);
    if (e && e.play) { if (c.k === "land" || e.free) btns.push([c.k === "land" ? "Play land" : "Cast free (Ral −8)", "play", "primary"]); else btns.push(...payButtons(name)); }
    btns.push(["To hand", "hand"], ["Cancel", null]);
  } else if (zone === "cmd") {
    btns.push([`Cast (tax ${2 * S.cmd[name]})`, "cast", "primary"], ["Cancel", null]);
  }
  const v = await openSheet(`${name} · ${zone === "gy" ? "graveyard" : zone === "ex" ? "exile" : "command zone"}`, null, btns);
  if (!v) return;
  return zoneAct(zone, name, v);
}
/* what a zone action does; the zone menus and the exile and graveyard viewers share it */
async function zoneAct(zone, name, v) {
  const c = C[name];
  if (v.startsWith("ywpay:")) return castWith(name, "gycast", v.slice(6));
  if (v.startsWith("pay:")) return castWith(name, zone === "gy" ? "gycast" : "exile", v.slice(4));
  if (v === "escape" || v === "escapelife") { if (S.gy.length - 1 < 3) { toast("Escape needs three other cards in the graveyard.", "bad"); return; } return cast(name, "escape", v === "escapelife" ? { phyLife: true } : {}); }
  if (v === "flashback") return cast(name, "flashback");
  if (v === "harmonize") return cast(name, "harmonize");
  if (v === "ywland") { snapshotUndo(); await playLand(name, "gy"); render(); saveLocal(); return; }
  if (v === "takeback") {
    snapshotUndo();
    const e = S.ex.find(x => x.n === name && x.given); S.ex = S.ex.filter(x => x !== e);
    S.bf.push({ uid: S.nextId++, name, tapped: false, wish: e.wish, etbTurn: S.turn });
    log("control", { c: short(name), to: "you again" }); render(); saveLocal(); return;
  }
  if (v === "cast") return cast(name, "cmd");
  if (v === "qcopy") return qActivate(name);
  if (v === "qrepeat") return qRepeat(name);
  if (v === "play") {
    if (c.k === "land") { snapshotUndo(); await playLand(name, "exile"); render(); saveLocal(); return; }
    const e = S.ex.find(x => x.n === name);
    return cast(name, "exile", e && e.free ? { free: true, alt: "Ral −8" } : {});
  }
  snapshotUndo();
  if (zone === "gy") { S.gy.splice(S.gy.indexOf(name), 1); if (v === "hand") S.hand.push(name); else S.ex.push({ n: name }); }
  else { takeExile(name); S.hand.push(name); }
  log("move", { c: short(name), from: zone, to: v }); render(); saveLocal();
}
/* one card leaves exile: the one you may play first when several share a name (Q exiles a lot of Mountains) */
function takeExile(name) {
  let i = S.ex.findIndex(e => e.n === name && (e.play || e.given));
  if (i < 0) i = S.ex.findIndex(e => e.n === name && !e.q);
  if (i < 0) i = S.ex.findIndex(e => e.n === name);
  return i >= 0 ? S.ex.splice(i, 1)[0] : null;
}
function castPermanentFrom(name, zone) { return cast(name, zone); }

/* group card names by their main type, for long lists */
const TYPE_ORDER = [["creature", "Creatures"], ["instant", "Instants"], ["sorcery", "Sorceries"], ["artifact", "Artifacts"], ["enchantment", "Enchantments"], ["planeswalker", "Planeswalkers"], ["land", "Lands"]];
function groupedPicker(names, onPick) {
  const wrap = document.createElement("div"); wrap.className = "zview";
  const search = document.createElement("input"); search.className = "zsearch"; search.placeholder = `Search ${names.length} card${names.length === 1 ? "" : "s"}`; search.setAttribute("aria-label", "Search these cards");
  wrap.append(search);
  const uniq = [...new Set(names)].sort((a, b) => short(a).localeCompare(short(b)));
  const kindOf = n => { const k = (C[n] || {}).k; return TYPE_ORDER.some(t => t[0] === k) ? k : "other"; };
  for (const [k, title] of [...TYPE_ORDER, ["other", "Other"]]) {
    const list = uniq.filter(n => kindOf(n) === k); if (!list.length) continue;
    const sec = document.createElement("section"); sec.className = "zsec";
    sec.innerHTML = `<h4>${title} <small>${list.reduce((a, n) => a + names.filter(x => x === n).length, 0)}</small></h4>`;
    const pl = cardList(list, (n, i, b) => { wrap.querySelectorAll(".pick").forEach(x => x.classList.remove("sel")); b.classList.add("sel"); onPick(n); });
    [...pl.children].forEach((b, i) => { b.dataset.q = list[i].toLowerCase(); });
    sec.append(pl); wrap.append(sec);
  }
  search.oninput = () => {
    const q = search.value.trim().toLowerCase();
    wrap.querySelectorAll(".pick").forEach(b => { b.hidden = !!q && !b.dataset.q.includes(q); });
    wrap.querySelectorAll(".zsec").forEach(sc => { sc.hidden = ![...sc.querySelectorAll(".pick")].some(b => !b.hidden); });
    const vis = [...wrap.querySelectorAll(".pick:not([hidden])")], exact = vis.find(b => b.dataset.q === q);
    if (q && (exact || vis.length === 1)) (exact || vis[0]).click();   // an exact name or a single match is picked
  };
  search.onkeydown = ev => { if (ev.key === "Enter") { const b = wrap.querySelector(".pick:not([hidden])"); if (b) b.click(); } };
  setTimeout(() => search.focus(), 0);
  return wrap;
}
async function librarySearch() {
  let picked = null;
  const box = groupedPicker(S.lib, n => { picked = n; });
  const v = await openSheet(`Search your library (${S.lib.length} cards)`, box, [["To hand", "hand", "primary"], ["To top", "top"], ["To bottom", "bottom"], ["Onto the battlefield", "bf"], ["To graveyard", "gy"], ["To exile", "ex"], ["Cancel", null]]);
  if (!v) return;
  if (!picked) { toast("Pick a card first.", "warn"); return; }
  snapshotUndo();
  S.lib.splice(S.lib.indexOf(picked), 1); shuffle(S.lib);
  if (v === "hand") S.hand.push(picked); else if (v === "top") S.lib.unshift(picked); else if (v === "bottom") S.lib.push(picked);
  else if (v === "gy") toGy(picked); else if (v === "ex") S.ex.push({ n: picked });
  log("search", { found: short(picked), to: v });
  if (v === "bf") { if ((C[picked] || {}).k === "land") enterLand(picked); else await enterBf(picked); }
  render(); saveLocal();
}
/* ------------------------------------------------------------------ automatic win checks
   Deterministic wins the page recognises by itself, next to the Krark 100+ cap. Each one asks once per game. */
const CLONE_SPELLS = ["Twinflame", "Molten Duplication"];
let winChecking = false;
function guaranteedCastMana() { return sumMult(BIRGI) + sumMult(ELECTRO) + sumMult(KILN); }   // mana every instant or sorcery cast returns, whatever the coins do
function noteDualcasterLoop() {
  const clone = S.stack.find(x => x.kind !== "trigger" && CLONE_SPELLS.includes(x.name));
  if (!clone) return;
  S.pendingWin = { key: "dualcaster", method: "Dualcaster loop",
    why: `Dualcaster Mage entered with ${short(clone.name)} on the stack: it copies the spell onto itself again and again, so you get infinite hasty Dualcasters`,
    note: `Dualcaster Mage + ${short(clone.name)} on turn ${S.turn}.` };
}
function noteMonkLoop(clone) {
  const c = parseCost(C[clone].c), cost = c.g + c.R + c.U, back = guaranteedCastMana();
  if (back < cost) return;
  S.pendingWin = { key: "monk", method: "Pinnacle Monk loop",
    why: `A Pinnacle Monk token returns ${short(clone)} every time, and Birgi, Electro and Storm-Kiln give back ${back} per cast against a cost of ${cost}: infinite hasty Monks, storm and mana`,
    note: `Pinnacle Monk + ${short(clone)} with ${back} mana back per cast on turn ${S.turn}.` };
}
function deadOppsMethod() {
  if (S.opp.some(o => o.lib <= 0)) return onBf("Gleaming Splendor") ? "Deck-out (Gleaming Splendor)" : "Brain Freeze mill";
  const last = [...S.turnLog].reverse().find(e => e.a === "damage" && e.from);
  if (last && /Electro/.test(last.from)) return "Electro";
  if (last && /Grapeshot/.test(last.from)) return "Grapeshot storm";
  if (last && /Aetherflux/.test(last.from)) return "Aetherflux Reservoir";
  if (last && /Ballista/.test(last.from)) return "Walking Ballista";
  if (last && last.from === "combat") return "Combat";
  if (onBf(VIVI)) return "Vivi pings";
  return last ? "Burn copies" : "Other";
}
async function checkWins() {
  if (winChecking || !S || S.phase !== "play" || quiet || drill || !$("sheet").hidden) return;
  S.winAsked = S.winAsked || {};
  let w = null;
  if (S.opp.every(o => o.life <= 0 || o.lib <= 0) && !S.winAsked.opps)
    w = { key: "opps", why: "Every opponent is out", method: deadOppsMethod(), note: `All opponents dead or milled on turn ${S.turn}.` };
  else if (S.pendingWin && !S.winAsked[S.pendingWin.key]) w = S.pendingWin;
  if (!w) { S.pendingWin = null; return; }
  S.winAsked[w.key] = true; S.pendingWin = null;
  log("win check", { found: w.key, method: w.method });
  winChecking = true;
  pendingArt = w.key === "dualcaster" ? "Dualcaster Mage" : w.key === "monk" ? "Pinnacle Monk // Mystic Peak" : null;
  const v = await openSheet(`${w.why}. End the game as a win?`, null, [["End as a win", "win", "primary"], ["Keep playing", null]]);
  winChecking = false;
  if (v === "win") await endGame({ result: "win", method: w.method, note: w.note });
  else log("win check", { declined: w.key });
}
async function unfailablePrompt() {
  pendingArt = KRARK;
  const v = await openSheet(`${KRARK_CAP}+ Krark triggers: this position can't fail. End the game as a win?`, null, [["End as a win", "win", "primary"], ["Keep playing", null]]);
  if (v === "win") await endGame({ result: "win", method: "Krark 100+ (unfailable)", note: `Reached ${krarkRaw()} Krark triggers on turn ${S.turn}.` });
}
async function endGame(preset) {
  const methods = DECK.id === "krark" ? ["Krark 100+ (unfailable)", "Vivi pings", "Brain Freeze mill", "Twinflame / Molten Krark army", "Dualcaster loop", "Pinnacle Monk loop", "Electro", "Burn copies", "Combat", "Other"]
    : [ZADA, KRENKO, KINGPIN].some(n => COMMANDERS.includes(n) || DECK.cards.includes(n)) ? ["Combat", "Burn copies", "Siege-Gang pings", "Other"]
    : COMMANDERS.includes(QSTACK) ? ["Grapeshot storm", "Aetherflux Reservoir", "Kiki-Jiki + Zealous Conscripts", "Dualcaster loop", "Walking Ballista", "Burn copies", "Combat", "Other"]
    : DECK.id === "nephilim" ? ["Deck-out (Gleaming Splendor)", "Ink-Treader draws", "Combat", "Other"]
    : ["Thassa's Oracle", "Kefka, Ruler of Ruin draws", "Brain Freeze mill", "Combat", "Other"];
  const sel = document.createElement("div"); sel.className = "form";
  sel.innerHTML = `<label for="egRes">Result</label><select id="egRes"><option value="win">I won</option><option value="stopped">Stopped (no win)</option><option value="loss">I lost</option></select>
    <label for="egMethod">How</label><select id="egMethod">${methods.map(m => `<option>${m}</option>`).join("")}</select>
    <label for="egNote">What decided this game?</label><textarea id="egNote" rows="3" placeholder="e.g. kept a turn-1 Krark hand, held Jeska's Will for Sakashima"></textarea>`;
  const q = id => sel.querySelector("#" + id);
  q("egMethod").value = preset && methods.includes(preset.method) ? preset.method : methods[0];
  if (preset) { q("egRes").value = preset.result; q("egNote").value = preset.note || ""; }
  const v = await openSheet("End the game", sel, [["Save result", "save", "primary"], ["Cancel", null]]);
  if (v !== "save") return;
  S.stack = [];
  endTurn();
  S.result = { result: $("egRes").value, method: $("egMethod").value, note: $("egNote").value, turn: S.turn, at: new Date().toISOString() };
  S.phase = "over";
  await saveGameMeta();
  saveLocal(); render();
  toast(`Game saved: ${S.result.result} on turn ${S.turn}.`);
  const words = { win: "a win", loss: "a loss", stopped: "stopped" };
  const next = await openSheet(`Game saved as ${words[S.result.result] || S.result.result} on turn ${S.turn}.`, null, [["Download the game log", "dl", "primary"], ["Close", null]]);
  if (next === "dl") await exportGame();
}
function addNote() {
  const t = $("note").value.trim(); if (!t) return;
  log("note", { text: t }); $("note").value = ""; saveLocal();
  toast("Note added to this turn's log.");
}
/* Undo and redo move whole game states. The log is part of the state, so an undone step leaves the log too;
   the game only keeps a count of undos so Claude can see how much was cleaned up. */
function stepLabel(a, b) { // what a has that b lacks
  if (a.phase !== b.phase && (a.phase === "mull" || b.phase === "mull")) return "the keep";
  if (a.phase === "over" && b.phase !== "over") return "ending the game";
  if (a.turn !== b.turn) return `moving to turn ${Math.max(a.turn, b.turn)}`;
  const ev = a.turnLog.slice(b.turnLog.length);
  if (!ev.length) return "a counter change";
  const names = ev.filter(e => e.a !== "effect" && e.a !== "draw step").map(e => e.a + (e.c ? " " + e.c : e.found ? " " + e.found : ""));
  return (names.length ? names : ev.map(e => e.a)).slice(0, 2).join(", ") + (ev.length > 2 ? " and its effects" : "");
}
function travelBlocked() { if ($("sheet").hidden) return false; toast("Finish or close the open choice first.", "warn"); return true; }
function undo() {
  if (travelBlocked()) return;
  if (!undoStack.length) { toast("Nothing to undo."); return; }
  const was = S; redoStack.push(JSON.stringify(S));
  S = JSON.parse(undoStack.pop()); S.undos = (was.undos || 0) + 1;
  const RANDOM = ["Krark flip", "Ral flip", "draw step", "look", "tutor", "surveil", "fetch"];
  const sawRandom = was.turn !== S.turn || was.turnLog.slice(S.turnLog.length).some(e => RANDOM.includes(e.a) || e.cards);
  S.peeks = (was.peeks || 0) + (sawRandom ? 1 : 0);   // undos that took back a random result you had already seen
  afterTravel(was); toast(`Undid ${stepLabel(was, S)}.`);
}
function redo() {
  if (travelBlocked()) return;
  if (!redoStack.length) { toast("Nothing to redo."); return; }
  const was = S; undoStack.push(JSON.stringify(S));
  S = JSON.parse(redoStack.pop()); S.undos = was.undos || 0; S.peeks = was.peeks || 0;
  afterTravel(was); toast(`Redid ${stepLabel(S, was)}.`);
}
function afterTravel(was) {
  render(); saveLocal();
  if (!db || S.phase === "mull") return;
  // turn documents that no longer exist are removed, the rest are rewritten from the restored state
  for (let t = S.turn + 1; t <= was.turn; t++) { const path = `games/${S.id}/turns/t${t}`; chainWrite(path, () => db.doc(path).delete().catch(() => {})); }
  for (const T of S.allTurns) if (T.turn >= Math.min(S.turn, was.turn)) saveTurn(T.turn, T.events, T.stats);
  if (S.phase === "play") saveTurn(S.turn, S.turnLog, { ...S.turnStats, open: true });
  saveGameMeta();
}
function updateUndoButtons() {
  document.querySelectorAll("[data-act=undo]").forEach(b => { b.disabled = !undoStack.length; });
  document.querySelectorAll("[data-act=redo]").forEach(b => { b.disabled = !redoStack.length; });
}

/* ------------------------------------------------------------------ mulligan drill
   Quick keep-or-ship decisions on random hands, saved one document each to drills/<id>.
   The simulator's opinion is not shown, so the answers stay your own. */
const DRILL_STEPS = [[0, 50], [1, 20], [2, 15], [3, 10], [4, 5]];   // mulligan step and how often it comes up
let drill = null, drillCount = 0, drillTotal = null;
function drillSize(step) { return 7 - Math.max(0, step - 1); }
function newDrillHand() {
  let r = Math.random() * 100, step = 0;
  for (const [st, w] of DRILL_STEPS) { if (r < w) { step = st; break; } r -= w; }
  const deck = DECK.cards.filter(n => !COMMANDERS.includes(n));
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }   // drill hands don't touch the game's seed
  drill = { hand: deck.slice(0, 7), step, size: drillSize(step), seat: Math.random() < 0.25 ? "play" : "draw", phase: "decide", bottom: [], shown: Date.now() };
  $("drillReason").value = "";
  renderDrill();
}
function renderDrill() {
  if (!drill) return;
  const need = 7 - drill.size;
  $("drillCtx").innerHTML = `<b>${drill.seat === "play" ? "On the play" : "On the draw"}</b> · ${drill.step === 0 ? "opening seven" : drill.step === 1 ? "after your free mulligan" : `mulligan ${drill.step}`} · you keep <b>${drill.size}</b>${need ? ` (bottom ${need})` : ""}`;
  $("drillHand").innerHTML = drill.hand.map(n => chip(n, "", drill.bottom.includes(n) ? "bottom" : "")).join("");
  const picking = drill.phase === "bottom";
  $("drillPrompt").textContent = picking ? `Tap ${need} card${need === 1 ? "" : "s"} to put on the bottom (${drill.bottom.length}/${need}), then Save keep.` : "Keep or mulligan? K and M work too.";
  $("drillKeep").textContent = picking ? "Save keep" : "Keep";
  $("drillKeep").disabled = picking && drill.bottom.length !== need;
  $("drillMull").hidden = picking;
  $("drillBack").hidden = !picking;
  $("drillStats").textContent = `${drillCount} this session${drillTotal != null ? ` · ${drillTotal} saved in total` : ""}`;
}
function drillPick(n) {
  if (!drill || drill.phase !== "bottom") return;
  const need = 7 - drill.size, i = drill.bottom.indexOf(n);
  if (i >= 0) drill.bottom.splice(i, 1); else if (drill.bottom.length < need) drill.bottom.push(n);
  renderDrill();
}
async function drillAnswer(decision) {
  if (!drill) return;
  if (decision === "keep" && drill.size < 7 && drill.phase === "decide") { drill.phase = "bottom"; renderDrill(); return; }
  const doc = { at: new Date().toISOString(), seat: drill.seat, step: drill.step, size: drill.size, hand: drill.hand.map(short),
    decision, bottom: decision === "keep" ? drill.bottom.map(short) : [], reason: $("drillReason").value.trim() || undefined, ms: Date.now() - drill.shown, version: 1 };
  if (!doc.reason) delete doc.reason;
  drillCount++;
  if (db) {
    const id = "d" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    chainWrite("drills/" + id, () => db.doc("drills/" + id).set(doc).then(() => setSaveState("Saved to Claude", "ok")));
  } else {
    try { const a = JSON.parse(localStorage.getItem("krark-drills") || "[]"); a.push(doc); localStorage.setItem("krark-drills", JSON.stringify(a)); } catch (e) { /* storage blocked */ }
  }
  newDrillHand();
}
function drillToggle(on) {
  document.body.classList.toggle("drilling", on);
  $("drillPanel").hidden = !on;
  if (on) {
    newDrillHand();
    if (db && drillTotal == null) { try { db.collection("drills").limit(1000).onSnapshot(sn => { drillTotal = sn.docs.length; renderDrill(); }, () => {}); } catch (e) { /* count is optional */ } }
  } else { drill = null; render(); }
}

/* ------------------------------------------------------------------ storage */
function saveLocal() { try { localStorage.setItem("krark-playtest-current", JSON.stringify(S)); } catch (e) { /* storage blocked: the db copy is the record */ } }
function loadLocal() { try { const s = localStorage.getItem("krark-playtest-current"); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function chainWrite(path, fn) {
  const prev = writeChains[path] || Promise.resolve();
  const next = prev.then(fn).catch(err => { setSaveState(`Not saved (${err && err.code || "error"}). Use Export to keep a copy.`, "bad"); });
  writeChains[path] = next; return next;
}
function metaDoc() {
  return {
    started: S.started, updated: new Date().toISOString(), deck: DECK.name, deckId: DECK.id, phase: S.phase,
    turns: S.turn, mulligans: S.mulls, openingHands: S.opening.map(h => h.map(short)), kept: S.kept ? S.kept.map(short) : null,
    result: S.result, lifeEnd: S.life, opponents: S.opp, undos: S.undos || 0, undosAfterRandom: S.peeks || 0, version: 3,
  };
}
function saveGameMeta() {
  if (!db) return Promise.resolve();
  const path = "games/" + S.id, body = metaDoc();
  setSaveState("Saving…");
  return chainWrite(path, () => db.doc(path).set(body).then(() => setSaveState("Saved to Claude", "ok")));
}
function saveTurn(turn, events, stats) {
  if (!db) return;
  const path = `games/${S.id}/turns/t${turn}`;
  // very long turns keep their start (where the decisions are) and their end
  const ev = events.length > 1500 ? [...events.slice(0, 1100), { a: "…", skipped: events.length - 1500 }, ...events.slice(-400)] : events;
  const body = { turn, stats, events: ev };
  chainWrite(path, () => db.doc(path).set(body).then(() => setSaveState("Saved to Claude", "ok")));
}
function setSaveState(t, kind = "") { const el = $("saveState"); el.textContent = t; el.className = "savestate " + kind; }
function fullExport() { return { meta: metaDoc(), id: S.id, turns: [...S.allTurns, ...(S.turnLog.length ? [{ turn: S.turn, events: S.turnLog, stats: S.turnStats, open: true }] : [])] }; }
/* the whole game as a JSON file: through Claude's download prompt inside Claude, a plain browser
   download elsewhere, and the clipboard when neither works */
async function exportGame() {
  const json = JSON.stringify(fullExport(), null, 1);
  const filename = `${DECK.id}-playtest-${S.started.slice(0, 10)}-${S.id}.json`;
  if (downloads) {
    try { await downloads.save({ filename, data: json }); toast("Game log saved."); return; }
    catch (e) { if (e && e.code === "declined") return; }
  } else {
    try {
      const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      const a = document.createElement("a"); a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast(`Game log downloaded as ${filename}.`); return;
    } catch (e) { /* fall back to the clipboard */ }
  }
  try { await navigator.clipboard.writeText(json); toast("Game JSON copied to the clipboard."); }
  catch (e) { const ta = $("exportBox"); ta.hidden = false; ta.value = json; ta.select(); toast("Select-all and copy the JSON below.", "warn"); }
}

/* ------------------------------------------------------------------ rendering */
function esc(s) { return String(s).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch])); }
function kindClass(n) { const c = C[n]; if (!c) return ""; return "k-" + (c.k === "instant" || c.k === "sorcery" ? "spell" : c.k); }
const hasArt = n => showImg && IMG[n] && IMG[n].f;
const artTag = (n, back) => hasArt(n) ? `<img class="art" src="${back && IMG[n].b ? IMG[n].b : IMG[n].f}" alt="" loading="lazy" decoding="async">` : "";
function chip(n, extra = "", cls = "") {
  const pic = hasArt(n);
  return `<button class="card ${kindClass(n)} ${cls} ${pic ? "pic" : ""}" data-n="${esc(n)}" aria-label="${esc(short(n))}">${artTag(n)}<span class="cn">${esc(short(n))}</span><span class="cc">${pic ? "" : esc((C[n] && C[n].c) || "")}</span>${extra}</button>`;
}
function render() {
  if (!S) return;
  for (const [n, c] of Object.entries(S.extraCards || {})) if (!C[n]) C[n] = c;
  $("turnNo").textContent = S.phase === "mull" ? "Opening hand" : S.oppTurn != null ? `Opponent ${S.oppTurn + 1}'s turn` : `Turn ${S.turn}`;
  document.querySelectorAll("[data-act=next]").forEach(b => { b.textContent = S.oppTurn == null ? "⟳ Next turn" : S.oppPlan && S.oppPlan.length ? `⟳ Opponent ${S.oppTurn + 1} casts a spell (${S.oppPlan.length} left)` : `⟳ End opponent ${S.oppTurn + 1}'s turn`; });
  const inf = S.inf || {}, show = (k, v) => inf[k] ? "∞" : v;
  $("storm").textContent = show("storm", S.storm);
  // Ral counts instants and sorceries you cast this turn (his loyalty when he flips), which differs from storm
  const ralLive = S.hand.includes(RAL) || S.stack.some(x => x.name === RAL) || S.bf.some(p => p.name === RAL && !p.flipped);
  $("ralIS").hidden = !ralLive; $("ralN").textContent = S.turnStats.instsorc || 0;
  const auto = krarkAuto();
  $("krark").textContent = krarkRaw() >= KRARK_CAP ? KRARK_CAP + "+" : krarkTriggers();
  $("krarkHint").textContent = S.kDelta ? `auto ${auto} ${S.kDelta > 0 ? "+" : "−"} ${Math.abs(S.kDelta)}` : "auto";
  // pool pips: the deck's colours, any other colour that holds mana, colourless and any-colour
  // decks of four or five colours show only the colours that hold mana, with + to add any of them
  const many = IDENT.length > 3;
  const pips = [...[...COLORS].filter(k => (!many && IDENT.includes(k)) || S.pool[k] || inf[k]), "C", "A"];
  if ($("poolPips").dataset.keys !== pips.join("") + many) {
    $("poolPips").dataset.keys = pips.join("") + many;
    $("poolPips").innerHTML = pips.map(k => `<button class="pip" data-act="pool:${k},1" data-alt="pool:${k},-1" title="${k === "A" ? "Any colour" : COLOR_NAME[k]}: click +1, right-click −1"><span class="sym ${k}">${k === "A" ? "★" : k}</span><b id="p${k}">0</b></button>`).join("") +
      (many ? `<button class="mini" data-act="addmana" title="Add one mana of a colour" aria-label="Add mana of a colour">+</button>` : "");
  }
  for (const k of pips) $("p" + k).textContent = show(k, S.pool[k]);
  const rp = S.rpool || [];
  $("rpool").hidden = !rp.length;
  $("rpool").textContent = rp.length ? [...new Set(rp.map(r => r.label))].map(l => `${rp.filter(r => r.label === l).map(r => r.c).join("")} for ${l}`).join(", ") : "";
  document.querySelector(".sgrp.krark").hidden = !COMMANDERS.includes(KRARK) && !DECK.cards.includes(KRARK);
  $("treas").textContent = show("T", S.treasures) + (S.tTreasures ? ` +${S.tTreasures}⤵` : ""); $("life").textContent = S.life;
  $("libCount").textContent = S.lib.length;
  $("avail").textContent = anyInf(inf) ? "∞" : availableMana();
  document.querySelectorAll("[data-act=loop]").forEach(b => { b.textContent = S.loop ? "End loop" : "Start loop"; b.classList.toggle("rec", !!S.loop); });
  // the status bar shows Combat for decks with combat triggers; every deck has it in the Game menu
  const fights = [...COMMANDERS, ...DECK.cards].some(n => [KEFKA, GOGO, IRMA, INK, EPOCHAL, RAGAVAN, KIKI, FABLE, CONSCRIPTS, KINGPIN, "Loyal Apprentice", "Siege-Gang Lieutenant", RIGGING, TEZ_CAP, "Brudiclad, Telchor Engineer", "Sting, the Glinting Dagger"].includes(n));
  document.querySelectorAll(".status [data-act=combat]").forEach(b => { b.textContent = combatLabel(); b.hidden = !fights; });
  $("opps").innerHTML = S.opp.map((o, i) => `<button class="opp ${S.target === i ? "tgt" : ""} ${o.life <= 0 || o.lib <= 0 ? "dead" : ""}" data-opp="${i}" aria-label="Opponent ${i + 1}"><b>${o.life}</b><small>lib ${o.lib} · h ${o.hand}</small></button>`).join("");
  $("ohand").textContent = S.opp[S.target].hand;
  // mulligan bar
  const mull = S.phase === "mull";
  $("mullBar").hidden = !mull;
  $("playBar").hidden = mull || S.phase === "over";
  if (mull) {
    const need = bottomCount();
    $("mullInfo").textContent = need ? `Mulligan ${S.mulls}: choose ${need} to bottom (${S.bottomSel.length}/${need})` : (S.mulls ? "Free mulligan used. Keep 7 or mulligan to 6." : "Seven cards. Keep or take the free mulligan.");
  }
  $("hand").innerHTML = S.hand.map(n => chip(n, "", S.bottomSel.includes(n) ? "bottom" : "")).join("") || `<p class="empty">No cards in hand.</p>`;
  $("handCount").textContent = S.hand.length;
  const lands = S.bf.filter(p => (C[ident(p)] || {}).k === "land" || p.asLand), others = S.bf.filter(p => !lands.includes(p));
  const bfChip = p => {
    const id = ident(p), pic = hasArt(id), copy = p.copyOf && p.copyOf !== p.name;
    const tags = [isPW(p) ? "loyalty " + (p.loyalty ?? 0) : "", p.faceDown ? "face down 2/2" : "", isCreatureP(p) && isLandP(p) && !p.faceDown ? `${power(p)}/${toughness(p)}` : "", p.wild ? "Wild Growth" : "", p.hidden ? "hideaway" : "", dmgOf(p) ? `${dmgOf(p)} dmg` : "", pumpOf(p) && isCreatureP(p) ? `${power(p)}/${toughness(p)}` : "", p.token ? "token" : "", p.staff ? "✦staff" : "", p.counters ? "+" + p.counters : "", pic && copy ? (p.name === SAKA ? "Sakashima" : "copy") : "",
      p.lore && !backUp(p) ? "lore " + p.lore : "", p.keyType ? "−1 " + p.keyType : "", p.named ? "names " + short(p.named) : "", p.dash ? "dashed" : "", mooned(p) ? "Mountain" : "",
      (C[id] || {}).equip && S.bf.some(q => q.uid === p.on) ? "on " + short(ident(S.bf.find(q => q.uid === p.on))) : "", id === THRONE && p.ctype ? p.ctype : "", p.echoDue ? "echo" : "", p.borrowed ? "theirs" : ""].filter(Boolean).join(" ");
    return `<button class="card ${kindClass(id)} ${p.tapped ? "tapped" : ""} ${p.token ? "token" : ""} ${pic ? "pic" : ""}" data-uid="${p.uid}" aria-label="${esc(short(p.name) + (copy ? " as " + short(p.copyOf) : "") + (p.tapped ? ", tapped" : ""))}">${artTag(id, p.flipped)}<span class="cn">${esc(short(p.name))}${copy ? " → " + esc(short(p.copyOf)) : ""}</span><span class="cc">${esc(tags)}</span></button>`;
  };
  $("lands").innerHTML = lands.map(bfChip).join("") || `<p class="empty">No lands.</p>`;
  bfGroups = {};
  const tilesOf = list => {
    const tiles = [], byKey = {};
    for (const p of list) {
      if (!p.token) { tiles.push([p]); continue; }
      const key = [p.name, ident(p), p.tapped, p.temp, p.staff, p.counters || 0, dmgOf(p), pumpOf(p)].join("|");
      if (byKey[key]) byKey[key].push(p); else { byKey[key] = [p]; tiles.push(byKey[key]); }
    }
    for (const g of tiles) if (g.length > 1) bfGroups[g[0].uid] = g.map(q => q.uid);
    return tiles.map(g => g.length > 1 ? bfChip(g[0]).replace("</button>", `<span class="count">×${g.length}</span></button>`) : bfChip(g[0])).join("");
  };
  const creatures = others.filter(p => isCreatureP(p) || isPW(p));
  $("perms").innerHTML = tilesOf(creatures) || `<p class="empty">No creatures yet.</p>`;
  $("arts").innerHTML = tilesOf(others.filter(p => !creatures.includes(p))) || `<p class="empty">No artifacts or enchantments yet.</p>`;
  $("cmdZone").innerHTML = S.cmdZone.map(n => chip(n, S.cmd[n] ? `<span class="tax">tax ${2 * S.cmd[n]}</span>` : "")).join("") || `<p class="empty">${COMMANDERS.length > 1 ? "Both out" : "Out"}</p>`;
  const pileTop = (n, extra) => n ? (hasArt(n) ? `<img src="${IMG[n].f}" alt="${esc(short(n))}">` : `<span class="ptxt">${esc(short(n))}</span>`) + (extra || "") : `<span class="ptxt">No cards</span>`;
  $("gy").innerHTML = pileTop(S.gy[S.gy.length - 1]);
  $("gyCount").textContent = S.gy.length;
  const exTop = S.ex[S.ex.length - 1], playable = S.ex.filter(e => e.play || e.q).length;
  $("ex").innerHTML = pileTop(exTop && exTop.n, playable ? `<span class="count">${playable} ▶</span>` : "");
  $("exCount").textContent = S.ex.length;
  $("engines").textContent = engineSummary();
  $("stackPanel").hidden = !S.stack.length;
  const tr = document.querySelector(".tray"), st = document.querySelector(".status");
  if (tr && st) document.documentElement.style.setProperty("--trayH", (tr.offsetHeight + st.offsetHeight) + "px");
  $("stackCount").textContent = S.stack.length;
  $("reorderBtn").hidden = S.stack.length < 2;
  // remembered copy / clone choices, each one removable so a loop can be ended by hand
  const autos = [];
  for (const [src, t] of Object.entries(S.copyAuto || {})) autos.push(["copy", src, `${short(src)} → ${t.kind === "trigger" ? (TRIG[t.eff] ? TRIG[t.eff].nm + " trigger" : "trigger") : short(t.name)}`]);
  for (const [src, t] of Object.entries(S.cloneAuto || {})) autos.push(["clone", src, `${short(src)} → ${short(t)}`]);
  $("autoBox").hidden = !autos.length;
  $("autoBox").innerHTML = autos.length ? `<span>Auto choices:</span>` + autos.map(([kind, src, label]) => `<button class="autochip" data-act="autoclear:${kind}|${esc(src)}" title="Forget this choice; the next copy asks again">${esc(label)} ✕</button>`).join("") : "";
  const shown = [...S.stack].reverse().slice(0, 40);
  $("stackMore").hidden = S.stack.length <= 40; $("stackMore").textContent = `and ${S.stack.length - 40} more below`;
  $("stack").innerHTML = shown.map((it, i) => { const art = stackArt(it); return `<li><button class="si si-${it.kind} ${i === 0 ? "top" : ""} ${it.stop ? "stop" : ""}" data-sid="${it.id}">${hasArt(art) ? `<img class="sthumb" src="${IMG[art].f}" alt="">` : `<span class="sthumb blank"></span>`}<span class="sl">${esc(stackLabel(it))}</span><span class="sk">${it.stop ? "⏸ stop" : i === 0 ? "next" : it.kind}</span></button></li>`; }).join("");
  document.querySelectorAll(".hist [data-act=resolve]").forEach(b => { b.hidden = !S.stack.length; b.textContent = `Resolve (${S.stack.length})`; });
  $("optAsk").checked = askOrder;
  document.querySelectorAll("[data-act=imgs]").forEach(b => { b.textContent = showImg ? "Text view" : "Card images"; });
  renderLog(); updateUndoButtons();
  if (S.phase === "play" && !winChecking) setTimeout(checkWins, 0);
}
function engineSummary() {
  const bits = [];
  const b = sumMult(BIRGI), e = sumMult(ELECTRO), k = sumMult(KILN), v = sumMult(VIVI), sc = countBf(SCOUNDREL);
  if (b) bits.push(`Birgi +${b}R/spell`); if (e) bits.push(`Electro +${e}R`); if (k) bits.push(`Kiln +${k} treasure/cast & copy`);
  if (sc) bits.push(`Scoundrel +${2 * sc} per won flip`); if (v) bits.push(`Vivi ${v} dmg/spell`);
  const qc = S.ex.filter(e => e.q).map(e => short(e.n));
  if (qc.length) bits.push(`Q copies: ${qc.join(", ")}`);
  if (onBf(AETHER)) bits.push(`Aetherflux +${S.turnStats.casts + 1} life next spell`);
  if (moonOn()) bits.push("Blood Moon: nonbasic lands make R");
  if (onBf(ZADA)) bits.push(`Zada: ${S.bf.filter(isCreatureP).length - 1} copies of a spell aimed at it`);
  const ks = countBf(KODAMA);
  if (ks) bits.push(`Kodama ×${ks}: each permanent entering puts one in`);
  if (ashayaOn()) bits.push(`Ashaya: creatures are Forests (${S.bf.filter(isLandP).length} lands)`);
  if (greenPerCreature()) bits.push(`+${greenPerCreature()}G per creature tapped for mana`);
  if (landDrops() > 1) bits.push(`${landDrops()} land drops (${S.landsPlayed || 0} used)`);
  if ((S.phased || []).length) bits.push(`phased out: ${S.phased.map(permLabel).join(", ")}`);
  if (S.tezEmblem) bits.push(`Tezzeret emblem ×${S.tezEmblem}`);
  if (troiOut()) bits.push(S.oppTurn != null ? `Troi: opponent ${S.oppTurn + 1}'s turn, ${S.opp[S.oppTurn].hand} cards in hand` : "Troi: passing the turn plays each opponent's turn");
  if (twinning()) bits.push(`Twinning Staff: +${twinning()} per copy`);
  if (S.bf.some(q => ident(q) === INTRUDER)) bits.push("Intruder Alarm: creatures don't untap; a creature entering untaps them all");
  if (S.theoDup === turnKey()) bits.push("Theoretical Duplication this turn");
  return bits.length ? bits.join(" · ") : "No cast triggers on the battlefield.";
}
function renderLog() {
  if (!S) return;
  const items = S.turnLog.slice(-60).reverse().map(e => {
    const bits = Object.entries(e).filter(([k]) => !["t", "a", "pool", "tr", "hand", "storm", "full", "stats"].includes(k)).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : typeof v === "object" ? JSON.stringify(v) : v}`).join(" · ");
    return `<li><b>${esc(e.a)}</b> ${esc(bits)} <span class="meta">storm ${e.storm ?? ""} · pool ${esc(e.pool ?? "")}</span></li>`;
  });
  $("log").innerHTML = items.join("") || `<li class="empty">Actions this turn appear here.</li>`;
}
function renderGames(snap) {
  const rows = snap.docs.map(d => { const m = d.data(); const r = m.result; return `<li><b>${esc(new Date(m.started).toLocaleString())}</b> · ${r ? esc(r.result + " T" + r.turn + " · " + r.method) : esc(m.phase === "over" ? "ended" : "turn " + m.turns + " (in progress)")} · ${m.mulligans} mull</li>`; });
  $("games").innerHTML = rows.join("") || `<li class="empty">No saved games yet. Finished games land here and Claude can read them.</li>`;
}

/* ------------------------------------------------------------------ wiring */
/* ------------------------------------------------------------------ table chrome */
async function actionsMenu() {
  const g = document.createElement("div"); g.className = "menu-grid";
  const items = S.phase === "mull"
    ? [["keep", "Keep this hand"], ["mull", "Mulligan"], ["newgame", "Reshuffle new game"], ["drill", "Mulligan drill"], ["imgs", showImg ? "Text view" : "Card images"], ["log", "Log and settings"], ["deck", "Switch deck"], ["importdeck", "Import a deck"]]
    : [["draw", "Draw a card"], ["search", "Search library"], ["combat", combatLabel()], ["mill", "Mill 1 (self)"], ["loop", S.loop ? "End loop" : "Start loop"], ["poolclear", "Empty mana pool"],
       ...(S.theoDup === turnKey() ? [["theodup", "An opponent's creature entered (Theoretical Duplication)"]] : []),
       ["notefocus", "Add a note"], ["end", "End game"], ["drill", "Mulligan drill"], ["imgs", showImg ? "Text view" : "Card images"], ["export", "Download the game log"], ["newgame", "New game"], ["log", "Log and settings"], ["deck", "Switch deck"], ["importdeck", "Import a deck"]];
  g.innerHTML = items.map(([a, l]) => `<button class="btn" data-act="${a}">${esc(l)}</button>`).join("");
  await openSheet(S.phase === "mull" ? "Opening hand" : `Turn ${S.turn} · playtester actions`, g, [["Close", null]]);
}
async function keysSheet() {
  const d = document.createElement("div"); d.className = "keycols";
  const sec = (title, rows) => `<section><h4>${title}</h4><dl class="keys">${rows.map(([k, v]) => `<dt><kbd>${k}</kbd></dt><dd>${v}</dd>`).join("")}</dl></section>`;
  d.innerHTML = sec("Page", [["?", "Show or hide keybinds"], ["N", "Next turn (stack empty)"], ["U", "Untap all"], ["D", "Draw a card"], ["R", "Resolve the top of the stack"], ["L", "Open or close the log"],
      ["Ctrl+G", "New game"], ["Ctrl+S", "Shuffle library"], ["Ctrl+F", "Search library"], ["Ctrl+Y", "Search graveyard"], ["Ctrl+H", "View full hand"], ["Ctrl+M", "Game metrics"],
      ["Ctrl+L", "Card images or text labels"], ["Ctrl+Z", "Undo"], ["Ctrl+Shift+Z", "Redo"]])
    + sec("Quick play", [["1 … 9", "Play card 1 … 9 from hand"], ["Alt+1 … 9", "Peek at the top 1 … 9 cards"], ["Right-click", "Remove one mana or Treasure"], ["K / M", "Keep or mulligan in the drill"]])
    + sec("Card under the mouse", [["B", "Move to battlefield"], ["H", "Move to hand"], ["G", "Move to graveyard"], ["E", "Move to exile"], ["Z", "Move to command zone"], ["Y", "Move to top of library"], ["L", "Move to bottom of library"],
      ["T", "Tap or untap"], ["O", "Open its options"], ["F", "Transform (Ral, Kefka)"], ["C", "Create a token copy"], ["+ / −", "Add or remove a +1/+1 counter"], ["Delete", "Remove from the game"]]);
  await openSheet("Keybinds", d, [["Close", null]]);
}
async function pileMenu(z) {
  if (z === "lib") {
    const v = await openSheet(`Library · ${S.lib.length} cards`, null, [["Draw", "draw", "primary"], ["Search", "search"], ["Mill 1", "mill"], ["Cancel", null]]);
    if (v) runAct(v);
    return;
  }
  return zoneViewer(z);
}
/* exile and graveyard: what you can play right now on top with its buttons, then the rest, and a search box */
async function zoneViewer(z) {
  const names = z === "gy" ? [...S.gy].reverse() : S.ex.map(e => e.n).reverse();
  if (!names.length) { toast(z === "gy" ? "Your graveyard is empty." : "Nothing in exile."); return; }
  const actions = n => {   // [label, action] buttons for a card you can play from here now
    const c = C[n] || {};
    if (z === "ex") {
      const e = S.ex.find(x => x.n === n && (x.q || x.play || x.given)) || {};
      if (e.given) return [["Take it back", "takeback"]];
      if (e.q) return [["Q: exile a card from hand, cast a copy", "qcopy"], ["Q: several…", "qrepeat"]];
      if (!e.play) return [];
      return c.k === "land" ? [["Play", "play"]] : e.free ? [["Cast free", "play"]] : payButtons(n).map(b => [b[0], b[1]]);
    }
    const out = [];
    if (S.ywill === S.turn) out.push(...(c.k === "land" ? [["Play (Yawgmoth's Will)", "ywland"]] : payButtons(n, " (Yawgmoth's Will)").map(b => [b[0], "yw" + b[1]])));
    if ((onBf(BREACH) || (jurassic() && cardTy(n, "Dinosaur"))) && c.k !== "land" && S.gy.length > 3) out.push(["Escape", "escape"]);
    if (hasFlashback(n)) out.push([`Flashback {${fbCost(n)}}`, "flashback"]);
    if (n === "Nature's Rhythm") out.push(["Harmonize", "harmonize"]);
    return out;
  };
  const rows = [...new Set(names)].map(n => ({ n, acts: actions(n), count: names.filter(x => x === n).length, given: z === "ex" && S.ex.some(x => x.n === n && x.given) }));
  const groups = z === "ex"
    ? [["You can play these now", rows.filter(r => r.acts.length && !r.given)], ["An opponent controls these", rows.filter(r => r.given)], ["Exiled", rows.filter(r => !r.acts.length)]]
    : [["You can cast these now", rows.filter(r => r.acts.length)], ["In the graveyard", rows.filter(r => !r.acts.length)]];
  const wrap = document.createElement("div"); wrap.className = "zview";
  const search = document.createElement("input"); search.placeholder = `Search ${names.length} card${names.length === 1 ? "" : "s"}`; search.setAttribute("aria-label", "Search these cards"); search.className = "zsearch";
  wrap.append(search);
  for (const [title, list] of groups) {
    if (!list.length) continue;
    const sec = document.createElement("section"); sec.className = "zsec";
    sec.innerHTML = `<h4>${esc(title)} <small>${list.length}</small></h4>`;
    for (const r of list) {
      const row = document.createElement("div"); row.className = "zrow"; row.dataset.n = r.n.toLowerCase();
      row.innerHTML = `<button class="pick ${kindClass(r.n)} ${hasArt(r.n) ? "pic" : ""}" data-zopen="${esc(r.n)}">${artTag(r.n)}<span>${esc(short(r.n))}${r.count > 1 ? ` ×${r.count}` : ""}</span><small>${esc((C[r.n] || {}).c || "")}</small></button>` +
        r.acts.map(([label, act]) => `<button class="mini zact" data-zn="${esc(r.n)}" data-zact="${esc(act)}">${esc(label)}</button>`).join("");
      sec.append(row);
    }
    wrap.append(sec);
  }
  search.oninput = () => {
    const q = search.value.trim().toLowerCase();
    wrap.querySelectorAll(".zrow").forEach(r => { r.hidden = !!q && !r.dataset.n.includes(q); });
    wrap.querySelectorAll(".zsec").forEach(sc => { sc.hidden = ![...sc.querySelectorAll(".zrow")].some(r => !r.hidden); });
  };
  search.onkeydown = ev => { if (ev.key === "Enter") { const b = wrap.querySelector(".zrow:not([hidden]) [data-zopen]"); if (b) b.click(); } };
  let chosen = null;
  wrap.onclick = ev => {
    const b = ev.target.closest("button"); if (!b) return;
    if (b.dataset.zopen) chosen = { n: b.dataset.zopen, act: null };
    else if (b.dataset.zact) chosen = { n: b.dataset.zn, act: b.dataset.zact };
    else return;
    closeSheet("go");
  };
  setTimeout(() => search.focus(), 0);
  const v = await openSheet(`${z === "gy" ? "Graveyard" : "Exile"} · ${names.length} card${names.length === 1 ? "" : "s"}`, wrap, [["Close", null]]);
  if (v !== "go" || !chosen) return;
  pendingArt = chosen.n;
  if (chosen.act) return zoneAct(z, chosen.n, chosen.act);
  return zoneMenu(z, chosen.n);
}
function drawerToggle(open) {
  const d = $("drawer"); d.hidden = open === undefined ? !d.hidden : !open;
  if (!d.hidden) renderLog();
}
$("hand").addEventListener("wheel", ev => {   // the mouse wheel scrolls the hand sideways
  const h = ev.currentTarget;
  if (h.scrollWidth <= h.clientWidth || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
  ev.preventDefault();
  h.scrollBy({ left: ev.deltaY * (ev.deltaMode === 1 ? 40 : 1), behavior: "auto" });
}, { passive: false });
document.addEventListener("contextmenu", ev => {   // right-click removes one mana or Treasure
  const t = ev.target.closest("[data-alt]"); if (!t) return;
  ev.preventDefault(); runAct(t.dataset.alt);
});
/* ------------------------------------------------------------------ keybinds
   Moxfield-style keys where they fit this playtester. Letter keys on a card act on the card under the mouse. */
let hovered = null, mouseX = -1, mouseY = -1;
document.addEventListener("mouseover", ev => { hovered = ev.target.closest(".card, #gy, #ex"); });
document.addEventListener("mousemove", ev => { mouseX = ev.clientX; mouseY = ev.clientY; }, { passive: true });
function hoveredCard() {
  // after a redraw the old element is gone, so look again at whatever is under the pointer
  if (hovered && !document.body.contains(hovered) && mouseX >= 0) { const el = document.elementFromPoint(mouseX, mouseY); hovered = el && el.closest(".card, #gy, #ex"); }
  const h = hovered;
  if (!S || !h || !document.body.contains(h) || h.closest("#sheet, #drillPanel")) return null;
  if (h.id === "gy") return S.gy.length ? { zone: "gy", name: S.gy[S.gy.length - 1] } : null;
  if (h.id === "ex") return S.ex.length ? { zone: "ex", name: S.ex[S.ex.length - 1].n } : null;
  if (h.dataset.uid) { const p = S.bf.find(x => x.uid === +h.dataset.uid); return p ? { zone: "bf", p, name: p.name } : null; }
  if (h.dataset.n) { const z = h.closest("[data-zone]"); return { zone: z ? z.dataset.zone : "hand", name: h.dataset.n }; }
  return null;
}
/* take the card out of its zone; a token just stops existing */
function takeFrom(card) {
  const n = card.name;
  if (card.zone === "hand") S.hand.splice(S.hand.indexOf(n), 1);
  else if (card.zone === "gy") S.gy.splice(S.gy.lastIndexOf(n), 1);
  else if (card.zone === "ex") S.ex.splice(S.ex.map(e => e.n).lastIndexOf(n), 1);
  else if (card.zone === "cmd") S.cmdZone = S.cmdZone.filter(x => x !== n);
  else if (card.zone === "bf") { S.bf = S.bf.filter(x => x !== card.p); bounceCleanup(card.p); if (card.p.token) return false; }
  return true;
}
const ZONE_WORD = { bf: "battlefield", hand: "hand", gy: "graveyard", ex: "exile", cmd: "command zone", top: "top of library", bottom: "bottom of library", gone: "removed from the game" };
function moveHovered(to) {
  const card = hoveredCard(); if (!card) return false;
  if (to === card.zone) return true;
  if (to === "cmd" && !COMMANDERS.includes(card.name)) { toast(`Only ${COMMANDERS.map(short).join(" and ")} go${COMMANDERS.length === 1 ? "es" : ""} to the command zone.`, "warn"); return true; }
  snapshotUndo();
  const real = takeFrom(card), n = card.name;
  if (real) {
    if (to === "hand") S.hand.push(n);
    else if (to === "gy") toGy(n);
    else if (to === "ex") S.ex.push({ n });
    else if (to === "cmd") S.cmdZone.push(n);
    else if (to === "top") S.lib.unshift(n);
    else if (to === "bottom") S.lib.push(n);
    else if (to === "bf") S.bf.push({ uid: S.nextId++, name: n, tapped: false });
  }
  log("move", { c: short(n), from: card.zone, to: ZONE_WORD[to] || to, token: (!real) || undefined });
  toast(`${short(n)} → ${ZONE_WORD[to] || to}${real ? "" : " (a token stops existing)"}.`);
  render(); saveLocal(); return true;
}
async function hoveredAction(k) {
  const card = hoveredCard(); if (!card) return false;
  const p = card.p;
  if (k === "o") {
    pendingArt = p ? ident(p) : card.name;
    if (card.zone === "bf") bfMenu(p.uid); else if (card.zone === "hand") handMenu(card.name); else zoneMenu(card.zone, card.name);
    return true;
  }
  if (card.zone !== "bf") return false;
  if (k === "t") { snapshotUndo(); p.tapped = !p.tapped; log(p.tapped ? "tap" : "untap", { c: short(p.name) }); }
  else if (k === "f") {
    if (p.name === RAL && !p.flipped) { snapshotUndo(); transformRal(p); }
    else if (p.name === KEFKA) { snapshotUndo(); p.flipped = !p.flipped; log("transform", { c: "Kefka", to: p.flipped ? "Ruler of Ruin" : "Court Mage" }); }
    else if (p.name === FABLE) { snapshotUndo(); p.flipped = !p.flipped; log("transform", { c: "Fable", to: p.flipped ? "Reflection of Kiki-Jiki" : "Fable of the Mirror-Breaker" }); }
    else { toast(`${short(p.name)} has nothing to transform into here.`, "warn"); return true; }
  } else if (k === "c") {
    snapshotUndo();
    const tok = { uid: S.nextId++, name: ident(p), copyOf: ident(p), token: true, temp: false, tapped: false };
    S.bf.push(tok); log("token", { of: short(ident(p)) }); render(); await tokenEtb([tok], ident(p));
  } else if (k === "+" || k === "-") {
    snapshotUndo(); p.counters = Math.max(0, (p.counters || 0) + (k === "+" ? 1 : -1)); log("counter", { c: short(ident(p)), counters: p.counters });
  } else return false;
  render(); saveLocal(); return true;
}
async function playFromHand(i) {
  const n = S.hand[i]; if (!n) { toast(`You have no card ${i + 1} in hand.`, "warn"); return; }
  const c = C[n];
  pendingArt = n;
  if (c.k === "land") { snapshotUndo(); await playLand(n, "hand", false); render(); saveLocal(); return; }
  return cast(n, "hand", parseCost(c.c).phy ? { phyLife: true } : {});
}
async function peekTop(k) {
  const top = S.lib.slice(0, k); if (!top.length) return;
  log("peek", { cards: top.length });
  const list = cardList(top, () => {}, (n, i) => `${i + 1}. ${short(n)}`);
  await openSheet(`Top ${top.length} of your library (top first)`, list, [["Close", null]]);
}
async function viewHand() {
  if (!S.hand.length) { toast("Your hand is empty."); return; }
  let picked = null;
  const list = cardList(S.hand, n => { picked = n; closeSheet("go"); }, (n, i) => `${i + 1}. ${short(n)}`);
  const v = await openSheet(`Hand · ${S.hand.length} cards · tap one for options`, list, [["Close", null]]);
  if (v === "go" && picked) { pendingArt = picked; handMenu(picked); }
}
async function metricsSheet() {
  const rows = [...S.allTurns.map(t => ({ ...t.stats, turn: t.turn })), { ...S.turnStats, turn: S.turn, now: true }];
  const cols = [["casts", "casts"], ["krarkTriggers", "Krark trig."], ["flipsWon", "flips won"], ["copies", "copies"], ["draws", "draws"], ["manaMade", "mana"], ["treasuresMade", "Treasures"], ["damage", "damage"]];
  const t = document.createElement("div"); t.style.overflowX = "auto";
  t.innerHTML = `<table class="metrics"><thead><tr><th>turn</th>${cols.map(c => `<th>${c[1]}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr${r.now ? ' class="now"' : ""}><td>${r.turn}${r.now ? " (now)" : ""}</td>${cols.map(c => `<td>${r[c[0]] || 0}</td>`).join("")}</tr>`).join("")}</tbody></table>
    <p class="info">Life ${S.life} · storm ${S.storm} · library ${S.lib.length} · mulligans ${S.mulls} · undos ${S.undos || 0} · opponents ${S.opp.map(o => o.life + "/" + o.lib).join(", ")} (life/library)</p>`;
  await openSheet("Game metrics", t, [["Close", null]]);
}
async function deckMenu() {
  const decks = allDecks();
  let picked = DECK.id;
  const wrap = document.createElement("div"); wrap.className = "picklist";
  decks.forEach(d => {
    const b = document.createElement("button"); b.className = "pick" + (d.id === picked ? " sel" : "");
    b.innerHTML = `${esc(d.name)} <small>${esc(d.commanders.map(short).join(" + "))} · ${d.cards.length + d.commanders.length} cards${d.imported ? " · imported" : ""}</small>`;
    b.onclick = () => { picked = d.id; [...wrap.children].forEach(x => x.classList.remove("sel")); b.classList.add("sel"); };
    wrap.append(b);
  });
  const v = await openSheet("Switch deck: a new game starts with it (the current one stays saved)", wrap, [["Play this deck", "go", "primary"], ["Cancel", null]]);
  if (v === "go") newGame(picked);
}
async function confirmNewGame() {
  const v = await openSheet("Start a new game? The current one stays saved.", null, [["New game", "go", "primary"], ["Cancel", null]]);
  if (v === "go") newGame();
}
document.addEventListener("keydown", ev => {
  if (!S || ev.target.closest("input, textarea, select")) return;
  const k = ev.key.toLowerCase(), ctrl = ev.ctrlKey || ev.metaKey, open = !$("sheet").hidden;
  if (ev.key === "?" && !ctrl) { ev.preventDefault(); if (open && $("sheetTitle").textContent === "Keybinds") closeSheet(null); else if (!open) keysSheet(); return; }
  if (open || drill) return;
  // Ctrl shortcuts
  if (ctrl && !ev.altKey) {
    if (k === "z" && !ev.shiftKey) { ev.preventDefault(); undo(); }
    else if (k === "z" && ev.shiftKey) { ev.preventDefault(); redo(); }
    else if (k === "g") { ev.preventDefault(); confirmNewGame(); }
    else if (k === "s" && S.phase === "play") { ev.preventDefault(); snapshotUndo(); shuffle(S.lib); log("shuffle library"); toast("Library shuffled."); render(); }
    else if (k === "f" && S.phase === "play") { ev.preventDefault(); librarySearch(); }
    else if (k === "y") { ev.preventDefault(); pileMenu("gy"); }
    else if (k === "h") { ev.preventDefault(); viewHand(); }
    else if (k === "m") { ev.preventDefault(); metricsSheet(); }
    else if (k === "l") { ev.preventDefault(); runAct("imgs"); }
    return;
  }
  // Alt + number: peek at the top of the library
  if (ev.altKey && /^Digit[1-9]$/.test(ev.code) && S.phase === "play") { ev.preventDefault(); peekTop(+ev.code.slice(5)); return; }
  if (ev.altKey) return;
  if (S.phase !== "play") return;
  // number: play that card from hand
  if (/^Digit[1-9]$/.test(ev.code) || /^Numpad[1-9]$/.test(ev.code)) { ev.preventDefault(); playFromHand(+ev.code.slice(-1) - 1); return; }
  // card under the mouse
  const MOVE = { b: "bf", h: "hand", g: "gy", e: "ex", z: "cmd", y: "top", l: "bottom" };
  if (MOVE[k] && moveHovered(MOVE[k])) { ev.preventDefault(); return; }
  if (ev.key === "Delete" && hoveredCard()) { ev.preventDefault(); moveHovered("gone"); return; }
  if (["t", "o", "f", "c", "+", "-"].includes(k) || ev.key === "=") {
    const key = ev.key === "=" ? "+" : k;
    if (hoveredCard()) { ev.preventDefault(); hoveredAction(key); return; }
  }
  // page keys
  if (k === "l") { ev.preventDefault(); drawerToggle(); }
  else if (k === "d") { ev.preventDefault(); runAct("draw"); }
  else if (k === "n" && !S.stack.length) { ev.preventDefault(); runAct("next"); }
  else if (k === "u") { ev.preventDefault(); snapshotUndo(); S.bf.forEach(p => { p.tapped = false; }); log("untap all"); render(); saveLocal(); }
});
document.addEventListener("click", ev => {
  const t = ev.target.closest("button"); if (!t) return;
  if (t.closest("#sheet")) {   // menu buttons inside a sheet close it and run their action
    if (t.dataset.act && t.closest("#sheetBody")) { closeSheet(null); runAct(t.dataset.act); }
    return;
  }
  const n = t.dataset.n, uid = t.dataset.uid, opp = t.dataset.opp, act = t.dataset.act;
  if (t.dataset.sid) return stackMenu(+t.dataset.sid);
  if (uid) { const p = S.bf.find(x => x.uid === +uid); pendingArt = p ? ident(p) : null; return bfMenu(+uid); }
  if (opp !== undefined) { S.target = +opp; render(); return; }
  if (n && t.closest("#drillHand")) return drillPick(n);
  if (n) {
    const zone = t.closest("[data-zone]"); const z = zone ? zone.dataset.zone : "hand";
    pendingArt = n;
    if (z === "hand") return handMenu(n);
    return zoneMenu(z, n);
  }
  if (act) runAct(act);
});
function runAct(act) {
  const [kind, arg] = act.split(":");
  if (kind === "pile") return pileMenu(arg);
  if (kind === "autoclear") {
    const [which, src] = arg.split("|"), store = which === "copy" ? S.copyAuto : S.cloneAuto;
    if (store) delete store[src];
    log("auto choice cleared", { c: short(src) });
    toast(`${short(src)} will ask for its target again. Choose "Nothing" to end the loop.`);
    render(); saveLocal(); return;
  }
  if (act === "menu") return actionsMenu();
  if (act === "keys") return keysSheet();
  if (act === "importdeck") { location.href = "./import/"; return; }
  if (act === "deck") return deckMenu();
  if (act === "addmana") {
    return openSheet("Add one mana of which colour?", null, [...COLORS, "C"].map(k => [COLOR_NAME[k], k])).then(k => { if (k) runAct(`pool:${k},1`); });
  }
  if (act === "log") return drawerToggle();
  if (act === "notefocus") { drawerToggle(true); $("note").focus(); return; }
  if (act === "poolclear") { snapshotUndo(); S.pool = emptyPool(); S.rpool = []; if (S.inf) for (const k of POOL_KEYS) S.inf[k] = false; log("pool emptied"); render(); return; }
  if (act === "handL" || act === "handR") { const h = $("hand"); h.scrollBy({ left: (act === "handL" ? -1 : 1) * h.clientWidth * 0.8 }); return; }
  if (kind === "pool") { snapshotUndo(); const [col, d] = arg.split(","); if (S.inf && S.inf[col] && +d < 0) { S.inf[col] = false; log("infinite " + col + " cleared"); render(); return; } S.pool[col] = Math.max(0, S.pool[col] + +d); if (+d > 0) S.turnStats.manaMade += +d; log("pool " + (+d > 0 ? "+" : "−") + col); render(); return; }
  if (kind === "treas") { snapshotUndo(); if (arg === "-" && S.inf && S.inf.T) { S.inf.T = false; log("infinite Treasures cleared"); render(); return; } if (arg === "+") addTreasure(1); else if (arg === "-") S.treasures = Math.max(0, S.treasures - 1); else if (S.treasures) { S.treasures--; addMana("A", treasureAmt()); } log("treasure " + arg); render(); return; }
  if (kind === "life") { snapshotUndo(); S.life += +arg; render(); return; }
  if (kind === "opp") { snapshotUndo(); const [what, d] = arg.split(","); const o = S.opp[S.target]; if (what === "life" && +d < 0) { oppLoses(S.target, -d); o.life = Math.max(0, o.life); } else o[what] = Math.max(0, o[what] + +d); log(`opponent ${S.target + 1} ${what} ${d}`); render(); return; }
  if (kind === "k") { S.kDelta += +arg; render(); return; }
  if (kind === "ohand") { const o = S.opp[S.target]; o.hand = Math.max(0, o.hand + +arg); render(); saveLocal(); return; }
  if (act === "imgs") { showImg = !showImg; try { localStorage.setItem("krark-playtest-images", showImg ? "on" : "off"); } catch (e) { /* per-browser only */ } render(); return; }
  const fns = { drill: () => drillToggle(true), drillExit: () => drillToggle(false), drillKeep: () => drillAnswer("keep"), drillMull: () => drillAnswer("mull"),
    drillBack: () => { if (drill) { drill.phase = "decide"; drill.bottom = []; renderDrill(); } }, clearStack, reorderStack, theodup: theoDupManual, newgame: newGame, combat, mull: mulligan, keep, next: nextTurn, redo, resolve: resolveTop, resolveAll, loop: loopToggle, draw: () => { snapshotUndo(); draw(1, "draw (extra)"); render(); }, undo, search: librarySearch, end: endGame, note: addNote, export: exportGame, mill: () => { snapshotUndo(); const x = S.lib.shift(); if (x) { toGy(x); log("mill self", { c: short(x) }); } render(); } };
  if (fns[act]) fns[act]();
}
$("sheetClose").onclick = () => closeSheet(null);
document.addEventListener("keydown", ev => {   // K / M answer the drill
  if (!drill || ev.ctrlKey || ev.metaKey || ev.altKey || ev.target.closest("input, textarea, select") || !$("sheet").hidden) return;
  const k = ev.key.toLowerCase();
  if (k === "k" || (k === "enter" && drill.phase === "bottom")) { ev.preventDefault(); if (!$("drillKeep").disabled) drillAnswer("keep"); }
  else if (k === "m" && drill.phase === "decide") { ev.preventDefault(); drillAnswer("mull"); }
});
document.addEventListener("keydown", ev => {   // R resolves the top of the stack
  if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.key.toLowerCase() !== "r" || ev.target.closest("input, textarea, select") || !$("sheet").hidden) return;
  if (S && S.stack.length && !drill) { ev.preventDefault(); resolveTop(); }
});
$("optHold").checked = holdPriority; $("optAsk").checked = askOrder;
$("optSim").checked = simOpps;
$("optSim").onchange = e => { simOpps = e.target.checked; setPref("cge-sim-opps", simOpps ? "on" : "off"); };
$("optSteps").checked = stepOpps;
$("optSteps").onchange = e => { stepOpps = e.target.checked; setPref("cge-opp-steps", stepOpps ? "on" : "off"); };
$("optOne").checked = autoOne;
$("optOne").onchange = e => { autoOne = e.target.checked; setPref("cge-auto-one", autoOne ? "on" : "off"); };
$("optHold").onchange = e => { holdPriority = e.target.checked; setPref("krark-playtest-hold", holdPriority ? "on" : "off"); };
$("optAsk").onchange = e => { askOrder = e.target.checked; setPref("krark-playtest-ask-order", askOrder ? "on" : "off"); };
// a card image that fails to load falls back to the text tile
document.addEventListener("error", ev => {
  const t = ev.target; if (!(t instanceof HTMLImageElement) || !t.classList.contains("art")) return;
  const tile = t.closest(".pic"); t.remove(); if (tile) tile.classList.remove("pic");
}, true);
// hover preview on desktop
const peek = $("peek");
if (peek && matchMedia("(hover: hover) and (pointer: fine)").matches) {
  document.addEventListener("mouseover", ev => {
    const t = ev.target.closest(".card.pic, .pick.pic"); if (!t || t.closest("#sheet")) { peek.hidden = true; return; }
    let n = t.dataset.n; if (t.dataset.uid) { const p = S.bf.find(x => x.uid === +t.dataset.uid); n = p && ident(p); }
    if (!hasArt(n)) { peek.hidden = true; return; }
    peek.src = IMG[n].f; peek.hidden = false;
    const r = t.getBoundingClientRect(), w = 260, h = Math.round(w * 680 / 488);
    let x = r.right + 12; if (x + w > innerWidth - 8) x = Math.max(8, r.left - w - 12);
    const y = Math.min(Math.max(8, r.top + r.height / 2 - h / 2), innerHeight - h - 8);
    peek.style.left = x + "px"; peek.style.top = y + "px";
  });
  document.addEventListener("scroll", () => { peek.hidden = true; }, { passive: true });
}
$("sheet").addEventListener("click", ev => { if (ev.target.id === "sheet") closeSheet(null); });

async function boot() {
  const prev = loadLocal();
  let want = null;
  try { want = new URLSearchParams(location.search).get("deck"); } catch (e) { /* no query */ }
  let saved = null; try { saved = localStorage.getItem("cge-deck"); } catch (e) { /* per-browser only */ }
  if (want) { history.replaceState(null, "", location.pathname); newGame(want); }   // the importer handed a deck over: a fresh game, even if a game of the same deck was going
  else if (prev && prev.phase !== "over" && prev.lib) {
    useDeck(prev.deck || "krark");
    S = prev; for (const o of S.opp) if (o.hand == null) o.hand = S.oppHand ?? 7; delete S.oppHand; S.pool = { ...emptyPool(), ...S.pool }; if (!S.stack) S.stack = []; if (S.rng == null) S.rng = Math.floor(Math.random() * 4294967296);
    const krarks = S.bf.filter(p => ident(p) === KRARK && p.token);
    if (krarks.length > KRARK_CAP) { const drop = new Set(krarks.slice(KRARK_CAP).map(p => p.uid)); S.bf = S.bf.filter(p => !drop.has(p.uid)); }
    if (S.turnLog.length > 3000) S.turnLog = S.turnLog.slice(-3000); render(); toast("Picked up your game in progress."); }
  else newGame(want || saved || "krark");
  if (window.claude && window.claude.use) {
    db = await window.claude.use("db");
    downloads = await window.claude.use("downloads");
  }
  if (db) {
    setSaveState("Connected: games save to Claude", "ok");
    try { db.collection("games").orderBy("started", "desc").limit(12).onSnapshot(renderGames, () => {}); } catch (e) { /* listing is optional */ }
    if (S.phase !== "mull") saveGameMeta();
  } else {
    setSaveState("Not connected: games stay in this browser. Use Export to share a game.", "warn");
    $("games").innerHTML = `<li class="empty">Saved games show here when the page runs inside Claude.</li>`;
  }
}
boot();
