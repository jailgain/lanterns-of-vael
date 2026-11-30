// =====================================================================
//  NPCs and quests for floor 1
// =====================================================================
const NPCS = {
  marlo: { name: 'Marlo', look: 'marlo', role: 'Beachcomber', lines: ['The tide brings all sorts. Mostly crabs. Today it brought you.', 'Low Wick is east along the shore. Mind the slimes, they bounce.'] },
  brannoch: { name: 'Old Brannoch', look: 'brannoch', role: 'Lamp-keeper', lines: ['Forty years I\'ve kept these lanterns. Never seen one go dark on its own.', 'That spark in your hand. My grandmother told stories about sparks like that.'] },
  pell: { name: 'Pell', look: 'merchant', role: 'General goods', shop: ['red_potion', 'blue_potion', 'return_wick', 'ash_cudgel', 'hat_1', 'top_1', 'bottom_1', 'shoes_1', 'gloves_1'], lines: ['Potions, wicks, a cudgel or two. Everything a castaway needs.'] },
  netter: { name: 'Netter Hal', look: 'sailor', role: 'Fisher', lines: ['The crabs get into the nets and chew straight through.'] },
  odile: { name: 'Guildmistress Odile', look: 'odile', role: 'Lamplighters\' Guild', lines: ['The Guild has kept the lanterns of Thornmere for three hundred years. Ask me why, and I find I can\'t remember.', 'Every week there is a little less I remember. I write it down now.'] },
  tamsin: { name: 'Tamsin', look: 'baker', role: 'Baker and potions', shop: ['red_potion', 'orange_potion', 'blue_potion', 'mana_draught', 'return_wick'], lines: ['Pies and potions, love. Same oven, different jars.'] },
  garran: { name: 'Garran', look: 'smith', role: 'Smith', shop: ['vanguard_w0', 'arcanist_w0', 'ranger_w0', 'shade_w0', 'vanguard_w1', 'arcanist_w1', 'ranger_w1', 'shade_w1', 'hat_2', 'top_2', 'bottom_2', 'shoes_2', 'gloves_2', 'hat_3', 'top_3', 'bottom_3', 'shoes_3', 'gloves_3', 'scroll_steady'], lines: ['Steel for every hand. Bring me cores from the golems and I\'ll make it worth your while.'] },
  vex: { name: 'Vex', look: 'rogue', role: 'Lantern Bazaar', bazaar: true, lines: ['Rare things, fair prices. Stock changes every hour. Come back often.'] },
  holt: { name: 'Captain Holt', look: 'guard', role: 'Road warden', lines: ['The east road used to be safe. Now the thornlings spit at carts.'] },
  rue: { name: 'Rue', look: 'tracker', role: 'Ranger master', master: 'ranger', lines: ['Patience, a steady hand, and a long way between you and the thing that wants to eat you.'] },
  fennick: { name: 'Old Fennick', look: 'hermit', role: 'Seed-keeper', lines: ['The elder sproutlings carry the old oak\'s seeds. The oak is dying.'] },
  hollow_shop: { name: 'Bramble', look: 'farmer', role: 'Hollowbough supplies', shop: ['red_potion', 'orange_potion', 'blue_potion', 'return_wick', 'ranger_w0', 'ranger_w1', 'hat_2', 'top_2', 'bottom_2', 'shoes_2', 'gloves_2'], lines: ['Arrows are free, love. It\'s the bows that cost.'] },
  ysolde: { name: 'Commander Ysolde', look: 'guard', role: 'Vanguard master', master: 'vanguard', lines: ['A Vanguard stands where others fall back. Shield up, chin down.'] },
  brakka: { name: 'Foreman Brakka', look: 'smith', role: 'Quarry foreman', lines: ['The beetles chew the cliff, the golems wander off with the rubble. Never a dull day.'] },
  crag_shop: { name: 'Kettle-Iron Shop', look: 'merchant', role: 'Cindercrag supplies', shop: ['red_potion', 'orange_potion', 'blue_potion', 'return_wick', 'vanguard_w0', 'vanguard_w1', 'hat_2', 'top_2', 'bottom_2', 'shoes_2', 'gloves_2'], lines: ['Swords, shields, and something for the burns.'] },
  sorrel: { name: 'Archmage Sorrel', look: 'sage', role: 'Arcanist master', master: 'arcanist', lines: ['Magic is only light, remembered. The Hush is forgetting. You see why we are worried.'] },
  quill: { name: 'Archivist Quill', look: 'scholar', role: 'Archivist', lines: ['The lower stacks flooded. The pages swim away. They have opinions now.'] },
  spire_shop: { name: 'Spire Stores', look: 'scholar', role: 'Lumen Spire supplies', shop: ['red_potion', 'orange_potion', 'blue_potion', 'mana_draught', 'return_wick', 'arcanist_w0', 'arcanist_w1', 'hat_2', 'top_2', 'bottom_2', 'shoes_2', 'gloves_2'], lines: ['Staves, robes, and blue potions by the crate.'] },
  nell: { name: 'Nell', look: 'rogue', role: 'Shade master', master: 'shade', lines: ['Quick hands, quiet feet. And always know where the exits are.'] },
  bry: { name: 'Quartermaster Bry', look: 'sailor', role: 'Harbour quartermaster', lines: ['Half my stores are chewed and the other half are crawling.'] },
  salt_shop: { name: 'The Salt Stall', look: 'merchant', role: 'Saltmarrow supplies', shop: ['red_potion', 'orange_potion', 'blue_potion', 'return_wick', 'shade_w0', 'shade_w1', 'hat_2', 'top_2', 'bottom_2', 'shoes_2', 'gloves_2'], lines: ['Knives by the dozen. Don\'t ask where from.'] },
  fen: { name: 'Fen', look: 'hermit', role: 'Pond hermit', lines: ['The pond used to glow green. Now it glows sick.'] },
  grove_spirit: { name: 'The Grove', look: 'hermit', role: 'Something old', lines: ['You found us. Few do.'] },
  root_keeper: { name: 'Ashwin', look: 'sage', role: 'Last lamplighter of the roots', shop: ['orange_potion', 'white_potion', 'mana_draught', 'return_wick'], lines: ['I tend the root lanterns. Alone, these days.'] },
  stair_odile: { name: 'Guildmistress Odile', look: 'odile', role: 'At the foot of the stair', lines: ['You did it. Look up.'] }
};
MAPS.p1.npcs = [['fen', 160]];
NPCS.garran.craft = 'forge'; NPCS.tamsin.craft = 'kitchen'; NPCS.quill.craft = 'scribe';

const QUESTS = {};
function Q(id, o) { QUESTS[id] = Object.assign({ id, lvl: 1, pre: [], to: o.giver }, o); }
// main story
Q('m1', { main: true, giver: 'marlo', to: 'brannoch', name: 'Washed Ashore', lvl: 1,
  text: 'You\'re awake! You came in with the tide, holding on to a plank and glowing like a lamp. Old Brannoch in Low Wick keeps the island\'s lanterns. He\'ll want to see that spark in your hand. Low Wick is east, along the shore.',
  done: 'Let me see your hand. A spark. A real one. Sit down, castaway, we have a lot to talk about.',
  goal: [{ talk: 'brannoch' }], reward: { xpf: 1.2, items: [['red_potion', 5]] } });
Q('m2', { main: true, giver: 'brannoch', name: 'Oil for the Lamps', lvl: 2, pre: ['m1'],
  text: 'Lamp oil is boiled from slime gel, believe it or not. The slimes on the shore are fat with it. Bring me 6 Slime Gel, and I\'ll find you some proper clothes.',
  done: 'Lovely and wobbly. Here: a coat and trousers. You can\'t climb cliffs in a sail.',
  goal: [{ item: 'slime_gel', n: 6 }], reward: { xpf: 0.8, glim: 60, items: [['top_0', 1], ['bottom_0', 1], ['shoes_0', 1]] } });
Q('m3', { main: true, giver: 'brannoch', name: 'The Dead Lantern', lvl: 5, pre: ['m2'],
  text: 'Three nights ago the lantern on Lantern Bluff went dark, and grey fog came down over the top of the isle. Lanterns don\'t go out on their own. Climb to the top of the bluff and wake it with that spark of yours.',
  done: 'I saw it from my window: the bluff burning bright again, and the fog running from it. Here, this will serve you better than a stick.',
  goal: [{ flag: 'bluffLit', label: 'Light Lantern Bluff' }], reward: { xpf: 0.6, glim: 150, items: [['ash_cudgel', 1], ['return_wick', 2]] } });
Q('m4', { main: true, giver: 'brannoch', to: 'odile', name: 'Across the Bridge', lvl: 7, pre: ['m3'], gives: [['q_letter', 1]],
  text: 'You need the Lamplighters\' Guild, not an old man on a rock. Take this letter across the rope bridge to Kettle Cross and give it to Guildmistress Odile. The bridge is past Lantern Bluff. Don\'t look down.',
  done: 'A letter from Brannoch? He hasn\'t written in years. "This one carries a spark." Show me. Oh. Oh, my.',
  goal: [{ item: 'q_letter', n: 1, label: 'Give the letter to Odile' }], reward: { xpf: 0.5, glim: 200 } });
Q('m5', { main: true, giver: 'odile', name: 'The Forgetful Guild', lvl: 7, pre: ['m4'],
  text: 'The Guild should know what your spark means. We don\'t. Each of the four class masters remembers a piece of the old story: Ysolde in Cindercrag, Sorrel in Lumen Spire, Rue in Hollowbough, Nell in Saltmarrow. The roads leave from this square. Visit them all, and when you reach level 10, train with one of them.',
  done: 'Four pieces. "The lanterns were lit by the first climbers." "Every floor has a warden." "The Hush is not weather." "Something below is listening." And now you wear a master\'s colours. Good.',
  goal: [{ talk: 'ysolde' }, { talk: 'sorrel' }, { talk: 'rue' }, { talk: 'nell' }, { cls: true, label: 'Choose a class at level 10' }], reward: { xpf: 0.5, glim: 300, items: [['scroll_steady', 2]] } });
Q('m7', { main: true, giver: 'odile', name: 'Spores on the Wind', lvl: 14, pre: ['m5'],
  text: 'Hollowbough\'s hunters report spores drifting out of Hollow Pond, past Mossy Deep. Grey spores. Go into the pond caves and bring me 8 Spore Sacs so we can see what they carry.',
  done: 'Grey inside. Hush, grown into the spores like mould. Something in that pond is sick, and it\'s spreading.',
  goal: [{ item: 'spore_sac', n: 8 }], reward: { xpf: 0.35, glim: 400 } });
Q('m8', { main: true, giver: 'odile', name: 'Old Mossback', lvl: 15, pre: ['m7'],
  text: 'Fen the hermit says the great tortoise of the pond hasn\'t surfaced in a month. Old Mossback is older than the Guild. If the Hush has reached him, he\'ll be the source. Find him in the deepest hollow. Be careful. Be kind, if you can.',
  done: 'A crystal of Hush, grown into his shell. And look at the edge: it\'s been cut. Someone put this there.',
  goal: [{ boss: 'mossback' }, { item: 'q_mossback_shard', n: 1, label: 'Bring back the Hush crystal' }], reward: { xpf: 0.5, glim: 600, items: [['orange_potion', 10]] } });
Q('m9', { main: true, giver: 'odile', name: 'Snuffed', lvl: 17, pre: ['m8'],
  text: 'Four lanterns went dark last night, one in the deep fields of each region: Mossy Deep, Golem Shelf, Drowned Stacks and Sewer Run. Someone is snuffing them on purpose. Relight all four before the Hush settles.',
  done: 'All four burning. But whoever did this was careful. They knew which lanterns hold the roads together.',
  goal: [{ flag: 'snuff_h4', label: 'Relight: Mossy Deep' }, { flag: 'snuff_c4', label: 'Relight: Golem Shelf' }, { flag: 'snuff_l4', label: 'Relight: Drowned Stacks' }, { flag: 'snuff_s4', label: 'Relight: Sewer Run' }],
  reward: { xpf: 0.5, glim: 800, items: [['scroll_bold', 1]] } });
Q('m10', { main: true, giver: 'odile', to: 'root_keeper', name: 'The Root Gate', lvl: 19, pre: ['m9'],
  text: 'Every snuffed lantern points the same way: east, to the Labyrinth of Roots at the end of Lantern Road. The roots feed light to every lantern on this floor. I\'ve unsealed the gate. Find the lamp-heart chamber, light it, and find Ashwin, the last lamplighter who lives down there.',
  done: 'You lit the lamp-heart. I felt it from here: warm, like a hearth after a long winter. Sit. You\'ll need your strength.',
  goal: [{ flag: 'lampHeart', label: 'Light the lamp-heart' }, { talk: 'root_keeper' }], reward: { xpf: 0.45, glim: 900 } });
Q('m11', { main: true, giver: 'root_keeper', name: 'The Gatewarden', lvl: 20, pre: ['m10'],
  text: 'Past this door stands the Gatewarden. The first lamplighters built it to guard the stair. It isn\'t cruel. It was built to stop anyone climbing. Ask yourself, while you fight it: why would the people who lit this tower not want it climbed?',
  done: 'It\'s quiet. Three hundred years, and it\'s quiet. Take this, the Guild set it aside for whoever finally made it through.',
  goal: [{ boss: 'gatewarden' }], reward: { xpf: 0.6, glim: 1500, classWeapon: 3 } });
Q('m12', { main: true, giver: 'root_keeper', to: 'stair_odile', name: 'The Stair', lvl: 21, pre: ['m11'],
  text: 'The stair is open. Odile came down the long way to see it. Go on. Don\'t keep her waiting.',
  done: 'Floor two. The Gloaming. Nobody has seen it in my lifetime. Whoever is snuffing our lanterns went up before you. We\'ll follow. Not today. Today, we look up.',
  goal: [{ talk: 'stair_odile' }], reward: { xpf: 0.3, glim: 500 } });
// class questlines
const CLASS_QUESTS = {
  vanguard: { master: 'ysolde', q: [['Stand Your Ground', 10, 'kill', 'beetle', 15], ['Cliffsteel', 13, 'item', 'beetle_shell', 10, 'vanguard_w1'], ['Hold the Shelf', 17, 'kill', 'golem', 12]] },
  arcanist: { master: 'sorrel', q: [['Lights on the Lake', 10, 'kill', 'wisp', 15], ['Lakeglass', 13, 'item', 'wisp_essence', 10, 'arcanist_w1'], ['Moon over the Mere', 17, 'kill', 'moonmoth', 12]] },
  ranger: { master: 'rue', q: [['Caps and Hops', 10, 'kill', 'cap', 15], ['A Better Bow', 13, 'item', 'boar_tusk', 8, 'ranger_w1'], ['The Mossback Boars', 16, 'kill', 'mossboar', 12]] },
  shade: { master: 'nell', q: [['Rats in the Ropes', 10, 'kill', 'rat', 15], ['Saltsteel', 13, 'item', 'bilge_claw', 10, 'shade_w1'], ['Break the Brutes', 17, 'kill', 'brute', 10]] }
};
const CQ_TEXT = [
  'First lesson: practice on something that fights back. The ones nearby will do. Come back when you\'ve beaten a few.',
  'Your starter weapon won\'t last. Bring me materials and I\'ll have a proper one made.',
  'You\'re ready for something harder. Clear the worst of them out, and I\'ll tell you what I remember about the tower.'
];
for (const cls in CLASS_QUESTS) {
  const C = CLASS_QUESTS[cls];
  C.q.forEach(([name, lvl, kind, what, n, weapon], i) => {
    Q(cls + '_' + (i + 1), { giver: C.master, cls, name, lvl, pre: i ? [cls + '_' + i] : [], text: CQ_TEXT[i],
      done: i === 2 ? 'Good. Here is what my master told me: every floor has a warden, and every warden was built by the same hands that lit the lanterns.' : 'Well done. Keep at it.',
      goal: [kind === 'kill' ? { kill: what, n } : { item: what, n }],
      reward: { xpf: i === 2 ? 0.45 : 0.3, glim: 100 * (i + 1), items: weapon ? [[weapon, 1]] : i === 2 ? [['scroll_bold', 1], ['scroll_steady', 2]] : [['scroll_steady', 1]] } });
  });
}
// side quests
const SQ = (id, giver, name, lvl, goal, text, done, reward, pre) => Q(id, { giver, name, lvl, goal, text, done, reward, pre: pre || [] });
SQ('s_marlo', 'marlo', 'Shiny Things', 2, [{ item: 'seed_husk', n: 5 }], 'The sproutlings swallow anything shiny. Their husks rattle with my lost buttons. Bring me 5 Seed Husks?', 'Two buttons and a ring! You\'re a treasure.', { xpf: 0.5, glim: 40, items: [['red_potion', 5]] });
SQ('s_netter', 'netter', 'Crabs in the Nets', 5, [{ item: 'crab_claw', n: 8 }], 'The driftcrabs cut my nets to ribbons. Bring me 8 Crab Claws and I\'ll sleep better.', 'That\'ll teach them. Here, for your trouble.', { xpf: 0.4, glim: 120, items: [['red_potion', 8], ['blue_potion', 4]] });
SQ('s_tamsin', 'tamsin', 'Mushroom Pie', 9, [{ item: 'shroom_cap', n: 10 }], 'My famous mushroom pie needs caps from the hopping shrooms of Mushroom Hollow. Ten, please. They don\'t mind. Much.', 'Smell that? That\'s ten caps\' worth of famous.', { xpf: 0.35, glim: 250, items: [['orange_potion', 6]] });
SQ('s_tamsin2', 'tamsin', 'Tusks for the Larder', 13, [{ item: 'boar_tusk', n: 6 }], 'Bristleboar tusks make the best rolling pins. Don\'t ask. Six, please.', 'Lovely. Have some potions, they\'re still warm.', { xpf: 0.3, glim: 300, items: [['orange_potion', 8]] }, ['s_tamsin']);
SQ('s_garran', 'garran', 'Ore for the Forge', 15, [{ item: 'golem_core', n: 6 }], 'Pebble golem cores burn hotter than coal. Bring me six from Cindercrag and I\'ll pay you in inscriptions.', 'These\'ll keep the forge going for a week.', { xpf: 0.3, glim: 400, items: [['scroll_steady', 3]] });
SQ('s_vex', 'vex', 'A Collector\'s Eye', 15, [{ item: 'torn_page', n: 6 }, { item: 'rat_tail', n: 6 }], 'I have a buyer for living pages and a different buyer for rat tails. Different buyers. Six of each.', 'Pleasure doing business. Come and see what\'s on the tables.', { xpf: 0.3, glim: 700 });
SQ('s_holt', 'holt', 'Thorns on the Road', 19, [{ kill: 'thornling', n: 15 }], 'Thornlings have taken root all along the east road. Clear fifteen of them before they spread.', 'The carts are moving again. Thank you.', { xpf: 0.3, glim: 600, items: [['white_potion', 5]] });
SQ('s_holt2', 'holt', 'Moths at the Lanterns', 19, [{ item: 'moth_wing', n: 10 }], 'Lantern moths crowd the road lamps and choke the light. Bring me ten wings as proof you\'ve thinned them.', 'The lamps are brighter already.', { xpf: 0.3, glim: 600, items: [['scroll_steady', 3]] }, ['s_holt']);
SQ('s_fennick', 'fennick', 'Elder Seeds', 14, [{ item: 'seed_husk', n: 15 }], 'The elder sproutlings in Mossy Deep and the Oak Crown carry the old oak\'s seeds. Bring me fifteen husks. I\'ll try to grow a new oak.', 'They\'re alive. Barely. It\'s a start.', { xpf: 0.3, glim: 300, items: [['orange_potion', 5]] });
SQ('s_brakka', 'brakka', 'Ember Shells', 18, [{ item: 'ember_shell', n: 8 }], 'The ember beetles up on the ledge carry shells hot enough to forge with. Eight of them.', 'Still warm! Good work.', { xpf: 0.3, glim: 500, items: [['scroll_steady', 2]] });
SQ('s_quill', 'quill', 'Lost Pages', 15, [{ item: 'torn_page', n: 10 }], 'The ink pages in the Drowned Stacks used to be our best atlas. Bring back ten pages, gently.', 'This one\'s a map of the tower. Most of it is blank.', { xpf: 0.3, glim: 400, items: [['mana_draught', 5]] });
SQ('s_quill2', 'quill', 'Moon Dust', 18, [{ item: 'moon_dust', n: 8 }], 'Moonmoths shed dust that glows when it\'s near the Hush. Eight pinches, for my instruments.', 'It glows. Faintly. Everywhere.', { xpf: 0.3, glim: 500, items: [['scroll_steady', 2]] }, ['s_quill']);
SQ('s_bry', 'bry', 'Bilge Duty', 12, [{ kill: 'bilgecrab', n: 12 }], 'The crabs under the pier are getting bold. Twelve of them, and the stores are safe for a while.', 'Quiet below decks. Lovely.', { xpf: 0.3, glim: 300, items: [['orange_potion', 5]] });
SQ('s_bry2', 'bry', 'Barnacles', 17, [{ item: 'barnacle', n: 8 }], 'Barnacle plates from the brutes on the reef make the best hull patches. Eight of them.', 'The ship will float another year.', { xpf: 0.3, glim: 500, items: [['white_potion', 3]] }, ['s_bry']);
SQ('s_fen', 'fen', 'Sick Water', 15, [{ item: 'pond_gel', n: 10 }], 'I\'m trying to work out what\'s making the pond sick. Bring me ten blobs of pond gel.', 'Grey threads in every one. The Hush is in the water.', { xpf: 0.3, glim: 400, items: [['orange_potion', 5]] });
SQ('s_grove', 'grove_spirit', 'The Grove Remembers', 14, [{ kill: 'kingcap', n: 1 }], 'The great cap that rules the oak\'s crown is old and proud. Humble it, and we will give you something we have kept for a long time.', 'Good. Take this. It cleans away mistakes.', { xpf: 0.4, items: [['clean_slate', 1], ['scroll_bold', 1]] });
SQ('s_ashwin', 'root_keeper', 'Ash and Bark', 20, [{ item: 'hush_ash', n: 8 }, { item: 'bark_plate', n: 6 }], 'The Hush wisps leave ash, and the root knights wear bark plate. With both, I can patch the root lanterns. Eight ash, six plates.', 'The roots will hold a while longer.', { xpf: 0.3, glim: 800, items: [['scroll_bold', 1]] });

// lanterns relit for "Snuffed", and where they stand
const SNUFF_LANTERNS = { h4: 'snuff_h4', c4: 'snuff_c4', l4: 'snuff_l4', s4: 'snuff_s4' };
