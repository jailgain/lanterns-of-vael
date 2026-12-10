// =====================================================================
//  the floor 1 beta: no classes, floor 2 sealed, fresh saves
//  Floor 2's maps and quests stay in the code for later builds, but
//  nothing in the beta can reach them.
// =====================================================================
const BETA = true;
for (const id in QUESTS) if (!F1_QUESTS.has(id)) QUESTS[id].locked = true;
GATES['stair>e1'] = () => 'The stair climbs on to floor 2. It opens in a later build.';

PANELS.ending = () => ({ title: 'End of the beta',
  body: h('p', 'class="say"', esc('The Gatewarden is quiet and the stair is open. Above you: the Gloaming, a floor half-lost to the dark, and somewhere on it, whoever has been snuffing the lanterns.')) +
    h('p', 'class="note"', esc('That is the end of the floor 1 beta. Thank you for playing. You can keep hunting and training on floor 1; floor 2 opens in a later build.')) +
    btn('Keep playing', 'close', 'go') });

PANELS.fresh = () => ({ title: 'A fresh start',
  body: h('p', 'class="say"', esc('This build rebuilds floor 1 without classes, so older saves can\'t carry over. Your old save has been cleared, and you start again on the shore.')) +
    btn('Begin', 'freshgo', 'go') });
ACTIONS.freshgo = () => { closePanel(); if (!S.look.chosen) { S.look.chosen = true; openPanel('look'); } };
