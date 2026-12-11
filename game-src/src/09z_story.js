// =====================================================================
//  the floor 1 story without classes (beta phase 4)
//  The castaway starts with a driftwood club (sword and shield family) and learns Cleave from Brannoch.
//  The four masters each teach their weapons: a quest gives a starter weapon and the first two books
//  (main attack and opener) for each weapon they teach, in any order. The first one you finish also
//  teaches you to carry a second weapon. Then Odile in Kettle Cross teaches the combo: set up, swap, pay off.
// =====================================================================
for (const id in QUESTS) if (/^(vanguard|arcanist|ranger|shade)_\d$/.test(id)) QUESTS[id].locked = true;
QUESTS.m2.reward.items = (QUESTS.m2.reward.items || []).concat([['book_sw_cleave', 1]]);
QUESTS.m2.done += ' And take this: an old book on fighting with a club. Cleave, it says. Read it.';
NPCS.odile.shop = (NPCS.odile.shop || []).filter(x => !x.startsWith('book_'));
NPCS.nell.role = 'Master of daggers and stars';
NPCS.ysolde.role = 'Master of sword, shield and greatsword';

const MASTER_WEAPONS = { ysolde: ['sword', 'greatsword'], sorrel: ['staff'], rue: ['bow'], nell: ['daggers', 'stars'] };
const FIRST_BOOKS = { sword: ['sw_cleave', 'sw_bash'], greatsword: ['gs_swing', 'gs_quake'], staff: ['st_orb', 'st_ember'], bow: ['bw_twin', 'bw_pierce'], daggers: ['dg_fang', 'dg_mark'], stars: ['sr_volley', 'sr_trick'] };
const MASTER_QUESTS = {
  ysolde: ['Steel and Shield', 'beetle', 'Two ways to fight up close: behind a shield, or behind something very heavy. Show me you can take a hit first. The rustbeetles on the scree will do.', 'You stood your ground. Here: a sword and shield, a greatsword, and the first two lessons for each. Practise both.'],
  sorrel: ['The Staff and the Spark', 'wisp', 'A staff is a lantern you can throw. The wisplings by the lake are made of the same light. Put a few of them out, gently.', 'Good. Your light holds. Take this staff and these two books. Light, then fire.'],
  rue: ['The Long Draw', 'cap', 'A bow keeps the fight far away from you. The cap shrooms in the hollow hop, so they are good practice. Ten of them.', 'Not bad for a castaway. The bow is yours, and two lessons with it. Mark your target, then let fly.'],
  nell: ['Quick Hands', 'rat', 'Daggers up close, stars from afar, and never stand still. The dock rats are quick. Be quicker.', 'Ha. You\'ll do. A pair of daggers, a pouch of stars, and two lessons each.']
};
for (const n in MASTER_QUESTS) {
  const [name, mon, text, done] = MASTER_QUESTS[n];
  const items = []; for (const w of MASTER_WEAPONS[n]) { items.push([w + '_1', 1]); for (const b of FIRST_BOOKS[w]) items.push(['book_' + b, 1]); }
  Q('w_' + n, { giver: n, name, lvl: 5, text, done, goal: [{ kill: mon, n: 10 }], reward: { xpf: 0.5, glim: 150, items }, master: true });
}
// the combo lesson, from Odile once you've finished any master's quest
Q('w_combo', { giver: 'odile', name: 'Set Up, Pay Off', lvl: 6, preAny: Object.keys(MASTER_QUESTS).map(n => 'w_' + n),
  text: 'Two weapons are only twice as good if you use them together. Open with one: stun it, mark it, burn it, knock it up. Swap while it reels, and the first swing of the second weapon lands for free. Then finish it with that weapon. Go and do it, then tell me how it felt.',
  done: 'There. That is the whole trick, and it never stops being useful. Take this: it pays you a little extra every time you do it.',
  goal: [{ flag: 'tut_setup', label: 'Put an effect on an enemy with an opener' }, { flag: 'tut_draw', label: 'Swap weapons next to an enemy (a draw strike)' }, { flag: 'tut_payoff', label: 'Hit the affected enemy with your other weapon' }],
  reward: { xpf: 0.6, glim: 200, items: [['book_opportunist', 1], ['loose_page', 5]] } });
// these are floor 1 quests, though they are defined after floor 2's (18_beta.js locks everything else)
for (const id of Object.keys(MASTER_QUESTS).map(n => 'w_' + n).concat(['w_combo'])) F1_QUESTS.add(id);
QUEST_BOOKS.s_brakka = 'dg_mast';
{ const r = QUESTS.s_brakka.reward; r.items = r.items.filter(([i]) => i !== 'book_opportunist').concat([['book_dg_mast', 1]]); }
// the second weapon slot comes with the first master's quest
const _turnIn = turnIn;
turnIn = function (id) { _turnIn(id); if (QUESTS[id] && QUESTS[id].master && (S.wslots || 1) < 2) after(1.2, () => grantSlot2(id.slice(2))); };
// tutorial flags, set only while the lesson is active
function tutFlag(k) { if (!S.flags[k] && questActive('w_combo')) { S.flags[k] = true; toast('LESSON: ' + { tut_setup: 'SET UP', tut_draw: 'DRAW STRIKE', tut_payoff: 'PAY OFF' }[k], '#a7f070'); } }
