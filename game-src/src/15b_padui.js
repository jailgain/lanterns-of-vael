// the Controller panel: remap every controller action (see 11b_pad.js)
// ---------------------------------------------------------------- the Controller panel
PANELS.pad = () => {
  let body = h('p', 'class="note"', esc(padOn ? 'Controller found: ' + (gpadName || 'unnamed') + '.' : 'No controller found yet. Connect one and press any button.') + ' ' +
    esc('Choose an action, then press the button you want for it. If that button was already in use, the two swap.'));
  if (padListen) body += h('p', 'class="say"', esc('Press a button for: ' + PAD_ACTIONS.find(a => a[0] === padListen)[1] + '…'));
  body += h('div', 'class="list"', PAD_ACTIONS.map(([act, label]) => {
    const what = act.startsWith('sk') || act.startsWith('it') ? (bindLabel(S.binds[act]) || 'empty') : act === 'atk' ? (bindLabel(S.binds.atk) || 'Basic attack') : '';
    return h('div', 'class="it"', h('div', 'class="nm"', h('b', '', esc(label) + ' <em>' + esc(padName(padCfg.map[act])) + '</em>') + (what ? h('small', '', esc('Now holds: ' + what)) : '')) +
      btn(padListen === act ? 'Press a button…' : 'Change', 'padset|' + act, padListen === act ? 'go' : '') + (act === 'it3' || act === 'interact' ? btn('None', 'padnone|' + act) : ''));
  }).join(''));
  body += h('div', 'class="row"', btn('Button names: ' + PAD_STYLE_NAME[padCfg.style], 'padstyle') + btn('Reset to defaults', 'padreset', 'danger'));
  body += h('p', 'class="note"', esc('Always the same: stick or D-pad moves, up climbs ropes, down + jump drops through a platform. In menus the attack button presses and the jump button goes back.'));
  return { title: 'Controller', body };
};
ACTIONS.padset = act => { padListen = padListen === act ? null : act; rerender(); };
ACTIONS.padnone = act => { padCfg.map[act] = -1; padSave(); rerender(); };
ACTIONS.padstyle = () => { const o = Object.keys(PAD_STYLE_NAME); padCfg.style = o[(o.indexOf(padCfg.style) + 1) % o.length]; padSave(); rerender(); };
ACTIONS.padreset = () => { padCfg.map = Object.assign({}, PAD_DEFAULT); padListen = null; padSave(); rerender(); };
