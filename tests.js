'use strict';
const assert = require('assert');
const fs     = require('fs');
const path   = require('path');
const { JSDOM } = require('jsdom');
const Rules  = require('./rules.js');

// ── runner ───────────────────────────────────────────────────────────────────
let passed = 0, failed = 0;
const failLog = [], manualLog = [];

function t(name, fn) {
  try { fn(); console.log('  ✓', name); passed++; }
  catch (e) { console.error('  ✗', name, '\n    ', e.message); failed++; failLog.push({ name, error: e.message }); }
}
function manual(label) { manualLog.push(label); console.log('  ○', label); }
function eq(a, b, msg)  { assert.strictEqual(a, b, (msg || '') + ` — got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); }
function ok(v, msg)     { if (!v) throw new Error(msg || `expected truthy, got ${JSON.stringify(v)}`); }
function notOk(v, msg)  { if (v)  throw new Error(msg || `expected falsy, got ${JSON.stringify(v)}`); }

// ── jsdom harness ─────────────────────────────────────────────────────────────
const HTML_RAW    = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const RULES_CODE  = fs.readFileSync(path.join(__dirname, 'rules.js'),   'utf8');
const APP_CODE    = fs.readFileSync(path.join(__dirname, 'app.js'),     'utf8');

const HTML = HTML_RAW
  .replace(/<script src="rules\.js"><\/script>/g, '')
  .replace(/<script src="app\.js"><\/script>/g,   '');

function makeGame(sessionData) {
  const dom = new JSDOM(HTML, { runScripts: 'dangerously', url: 'http://localhost/' });
  const { window } = dom;
  const doc = window.document;

  if (sessionData) window.sessionStorage.setItem('rps_state', JSON.stringify(sessionData));

  // `const Rules` in eval is block-scoped — pin it to window so app.js can see it
  window.eval(RULES_CODE + '\nwindow.Rules = Rules;');
  window.eval(APP_CODE);
  // Fire DOMContentLoaded to call init() (original fired before our listener was registered)
  doc.dispatchEvent(new window.Event('DOMContentLoaded', { bubbles: true }));

  const el     = id => doc.getElementById(id);
  const hidden = id => el(id).classList.contains('hidden');
  const text   = id => el(id).textContent.trim();

  function click(id) { el(id).dispatchEvent(new window.MouseEvent('click', { bubbles: true })); }
  function setInput(id, val) {
    el(id).value = val;
    el(id).dispatchEvent(new window.Event('input', { bubbles: true }));
  }
  function clickMove(move) {
    doc.querySelector(`.move-btn[data-move="${move}"]`)
       .dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  }
  function activeScreen() {
    return ['screen-home','screen-names','screen-choice','screen-pass','screen-result','screen-winner']
      .find(id => !el(id).classList.contains('hidden')) || 'unknown';
  }
  function startFriendMatch(n1, n2) {
    click('btn-friend');
    if (n1 !== undefined) setInput('input-name1', n1);
    if (n2 !== undefined) setInput('input-name2', n2);
    click('btn-start');
  }
  function startBotMatch(n1) {
    click('btn-bot');
    if (n1 !== undefined) setInput('input-name1', n1);
    click('btn-start');
  }
  function friendRound(m1, m2) {
    clickMove(m1); click('btn-ready'); clickMove(m2);
  }
  function botRound(playerMove, botMove) {
    const idx = ['rock','paper','scissors'].indexOf(botMove);
    window.Math.random = () => [0, 0.4, 0.8][idx];
    clickMove(playerMove);
  }
  function next() { click('btn-next-or-winner'); }

  return { window, doc, el, hidden, text, click, setInput, clickMove,
           activeScreen, startFriendMatch, startBotMatch, friendRound, botRound, next };
}

function blankState(ov) {
  return Object.assign({
    screen:'home', mode:null, name1:'Player 1', name2:'Player 2',
    pendingMode:null, namePrefill1:'', namePrefill2:'',
    match:{ wins1:0, wins2:0, roundsPlayed:0, roundLimit:3, rounds:[], p1move:null, lastResult:null },
    sessionWins1:0, sessionWins2:0,
  }, ov);
}

// ══════════════════════════════════════════════════════════════════════════════
// GROUP 1 — evaluateRound: all 9 combinations (AC 30)
// ══════════════════════════════════════════════════════════════════════════════
console.log('\n── Group 1: evaluateRound – all 9 combinations (AC 30) ──');

t('rock beats scissors → p1',   () => eq(Rules.evaluateRound('rock','scissors'), 'p1'));
t('scissors beats paper → p1',  () => eq(Rules.evaluateRound('scissors','paper'), 'p1'));
t('paper beats rock → p1',      () => eq(Rules.evaluateRound('paper','rock'), 'p1'));
t('rock loses to paper → p2',   () => eq(Rules.evaluateRound('rock','paper'), 'p2'));
t('scissors loses to rock → p2',() => eq(Rules.evaluateRound('scissors','rock'), 'p2'));
t('paper loses to scissors → p2',()=> eq(Rules.evaluateRound('paper','scissors'), 'p2'));
t('rock vs rock → draw',        () => eq(Rules.evaluateRound('rock','rock'), 'draw'));
t('paper vs paper → draw',      () => eq(Rules.evaluateRound('paper','paper'), 'draw'));
t('scissors vs scissors → draw',() => eq(Rules.evaluateRound('scissors','scissors'), 'draw'));

// ══════════════════════════════════════════════════════════════════════════════
// GROUP 2 — checkMatchStatus: all scenarios (ACs 31-37)
// ══════════════════════════════════════════════════════════════════════════════
console.log('\n── Group 2: checkMatchStatus (ACs 31-37) ──');

t('AC33: 2-1 after r3 → over, p1 wins', () => {
  const s = Rules.checkMatchStatus(2,1,3,3);
  eq(s.over, true); eq(s.winner, 'p1'); eq(s.extended, false);
});
t('AC33: 1-2 after r3 → over, p2 wins', () => {
  const s = Rules.checkMatchStatus(1,2,3,3);
  eq(s.over, true); eq(s.winner, 'p2');
});
t('AC33: 1-0 after r3 (two draws) → over, p1 wins', () => {
  const s = Rules.checkMatchStatus(1,0,3,3);
  eq(s.over, true); eq(s.winner, 'p1');
});
t('AC33: 0-1 after r3 → over, p2 wins', () => {
  const s = Rules.checkMatchStatus(0,1,3,3);
  eq(s.over, true); eq(s.winner, 'p2');
});
t('AC34: 1-1 after r3 → not over, extend to 5', () => {
  const s = Rules.checkMatchStatus(1,1,3,3);
  eq(s.over, false); eq(s.extended, true); eq(s.newLimit, 5);
});
t('AC34: 0-0 after r3 (all draws) → not over, extend to 5', () => {
  const s = Rules.checkMatchStatus(0,0,3,3);
  eq(s.over, false); eq(s.extended, true); eq(s.newLimit, 5);
});
t('AC35: 2-2 after r5 → not over, extend to 7', () => {
  const s = Rules.checkMatchStatus(2,2,5,5);
  eq(s.over, false); eq(s.extended, true); eq(s.newLimit, 7);
});
t('AC35: 3-3 after r7 → not over, extend to 9', () => {
  const s = Rules.checkMatchStatus(3,3,7,7);
  eq(s.over, false); eq(s.extended, true); eq(s.newLimit, 9);
});
t('AC36: 2-0 after r2 of 3-limit → early end (lead 2 > remaining 1)', () => {
  const s = Rules.checkMatchStatus(2,0,2,3);
  eq(s.over, true); eq(s.winner, 'p1');
});
t('AC36: 0-2 after r2 → early end, p2 wins', () => {
  const s = Rules.checkMatchStatus(0,2,2,3);
  eq(s.over, true); eq(s.winner, 'p2');
});
t('AC37: 1-0 after r2 → not over (lead 1 = remaining 1)', () => {
  const s = Rules.checkMatchStatus(1,0,2,3);
  eq(s.over, false); eq(s.extended, false);
});
t('mid-match: 1-1 after r2 → continues', () => {
  const s = Rules.checkMatchStatus(1,1,2,3);
  eq(s.over, false); eq(s.extended, false);
});
t('AC35: 3-2 after r5 → over, p1 wins (extended match)', () => {
  const s = Rules.checkMatchStatus(3,2,5,5);
  eq(s.over, true); eq(s.winner, 'p1');
});

// ══════════════════════════════════════════════════════════════════════════════
// GROUP 3 — Home screen (ACs 1-5)
// ══════════════════════════════════════════════════════════════════════════════
console.log('\n── Group 3: Home screen (ACs 1-5) ──');

t('AC1: Home shows two mode buttons', () => {
  const g = makeGame();
  eq(g.activeScreen(), 'screen-home');
  ok(!g.hidden('btn-friend')); ok(!g.hidden('btn-bot'));
});
t('AC2: Session strip hidden on first load', () => {
  ok(makeGame().hidden('session-strip'));
});
t('AC3: Session strip appears and shows score after match finishes', () => {
  const g = makeGame();
  g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','scissors'); g.next(); // see winner (2-0)
  g.click('btn-change-mode');
  ok(!g.hidden('session-strip'), 'strip not shown after match');
  ok(g.text('session-text').includes('Alice'), 'Alice not in session text');
});
t('AC4: Reset session score clears and hides strip', () => {
  const g = makeGame();
  g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','scissors'); g.next();
  g.click('btn-change-mode');
  g.click('btn-reset-session');
  ok(g.hidden('session-strip'), 'strip still visible after reset');
});
t('AC5: Friend button navigates to names screen', () => {
  const g = makeGame(); g.click('btn-friend');
  eq(g.activeScreen(), 'screen-names');
});
t('AC5: Bot button navigates to names screen', () => {
  const g = makeGame(); g.click('btn-bot');
  eq(g.activeScreen(), 'screen-names');
});

// ══════════════════════════════════════════════════════════════════════════════
// GROUP 4 — Name entry (ACs 6-14)
// ══════════════════════════════════════════════════════════════════════════════
console.log('\n── Group 4: Name entry (ACs 6-14) ──');

t('AC6: Friend mode shows two name fields', () => {
  const g = makeGame(); g.click('btn-friend');
  ok(!g.hidden('name2-row'));
});
t('AC6: Bot mode hides player-2 field', () => {
  const g = makeGame(); g.click('btn-bot');
  ok(g.hidden('name2-row'));
});
t('AC7: Friend mode: placeholder "Player 1" / "Player 2"', () => {
  const g = makeGame(); g.click('btn-friend');
  eq(g.el('input-name1').placeholder, 'Player 1');
  eq(g.el('input-name2').placeholder, 'Player 2');
});
t('AC7: Bot mode: placeholder "You"', () => {
  const g = makeGame(); g.click('btn-bot');
  eq(g.el('input-name1').placeholder, 'You');
});
t('AC8: maxlength=12 on both name inputs', () => {
  const g = makeGame();
  eq(g.el('input-name1').maxLength, 12);
  eq(g.el('input-name2').maxLength, 12);
});
t('AC11: Duplicate names show error and disable Start', () => {
  const g = makeGame(); g.click('btn-friend');
  g.setInput('input-name1','Alice'); g.setInput('input-name2','Alice');
  ok(!g.hidden('name-error'), 'error not shown');
  ok(g.el('btn-start').disabled, 'Start not disabled');
});
t('AC11: Different names hide error and enable Start', () => {
  const g = makeGame(); g.click('btn-friend');
  g.setInput('input-name1','Alice'); g.setInput('input-name2','Bob');
  ok(g.hidden('name-error'), 'error shown for different names');
  ok(!g.el('btn-start').disabled, 'Start disabled');
});
t('AC12: Blank P1 field + "Player 1" in P2 triggers duplicate', () => {
  const g = makeGame(); g.click('btn-friend');
  g.setInput('input-name2','Player 1'); // P1 blank → defaults to Player 1
  ok(!g.hidden('name-error'), 'dupe not detected with resolved default');
  ok(g.el('btn-start').disabled);
});
t('AC9: Names are trimmed of surrounding whitespace', () => {
  const g = makeGame();
  g.startFriendMatch('  Alice  ','  Bob  ');
  const instr = g.text('choice-instruction');
  ok(instr.includes('Alice') && !instr.includes('  Alice'), `whitespace not trimmed: "${instr}"`);
});
t('AC10: Blank name defaults to "Player 1" (friend mode)', () => {
  const g = makeGame(); g.click('btn-friend'); g.click('btn-start');
  ok(g.text('choice-instruction').includes('Player 1'));
});
t('AC10: Blank bot-mode name defaults to "You"', () => {
  const g = makeGame(); g.click('btn-bot'); g.click('btn-start');
  ok(g.text('choice-instruction').includes('You') ||
     g.text('choice-instruction').includes('Make your choice'));
});
t('AC13: Start begins match, navigates to choice screen', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  eq(g.activeScreen(), 'screen-choice');
});
t('AC14: Back button returns to home', () => {
  const g = makeGame(); g.click('btn-friend');
  eq(g.activeScreen(), 'screen-names');
  g.click('btn-back');
  eq(g.activeScreen(), 'screen-home');
});

// ══════════════════════════════════════════════════════════════════════════════
// GROUP 5 — Friend mode fairness (ACs 15-18)
// ══════════════════════════════════════════════════════════════════════════════
console.log('\n── Group 5: Friend mode fairness (ACs 15-18) ──');

t('AC16: After P1 picks, pass screen shown', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.clickMove('rock');
  eq(g.activeScreen(), 'screen-pass');
});
t('AC17: Pass screen heading does not contain P1 move', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.clickMove('rock');
  const heading = g.text('pass-heading');
  ok(!heading.toLowerCase().includes('rock'), `heading reveals move: "${heading}"`);
});
t('AC17: Pass screen subtext does not reveal P1 move', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.clickMove('scissors');
  const sub = g.text('pass-subtext');
  ok(!sub.includes('scissors') && !sub.includes('✂️'), `subtext reveals move: "${sub}"`);
});
t('AC17: Pass screen contains no move emoji for P1 choice', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.clickMove('paper');
  const passText = g.doc.getElementById('screen-pass').textContent;
  ok(!passText.includes('📄'), 'pass screen contains paper emoji');
});
t('AC18: P2 choice instruction does not reveal P1 move', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.clickMove('scissors'); g.click('btn-ready');
  eq(g.activeScreen(), 'screen-choice');
  const instr = g.text('choice-instruction');
  ok(!instr.includes('scissors') && !instr.includes('✂️'), `P2 instruction reveals P1: "${instr}"`);
});
t('AC15: P2 instruction mentions P2 name, not P1 move', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.clickMove('rock'); g.click('btn-ready');
  const instr = g.text('choice-instruction');
  ok(instr.includes('Bob'), `instruction missing P2 name: "${instr}"`);
  ok(!instr.includes('rock') && !instr.includes('🪨'), `instruction reveals P1 move: "${instr}"`);
});
manual('AC19: Browser Back button does not reveal P1 move (requires real browser)');

// ══════════════════════════════════════════════════════════════════════════════
// GROUP 6 — Pass-the-phone screen (ACs 20-23)
// ══════════════════════════════════════════════════════════════════════════════
console.log('\n── Group 6: Pass-the-phone (ACs 20-23) ──');

t('AC20: Pass screen shows current match score', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.clickMove('rock');
  const score = g.text('pass-score');
  ok(score.includes('Alice') && score.includes('Bob'), `score missing names: "${score}"`);
});
t('AC21: Pass screen shows tracker', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.clickMove('rock');
  ok(g.doc.getElementById('pass-tracker').querySelectorAll('.dot').length > 0);
});
t('AC22: Ready button uses P2 name', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.clickMove('rock');
  ok(g.text('btn-ready').includes('Bob'), `ready button doesn't use P2 name: "${g.text('btn-ready')}"`);
});
t('AC23: Ready button navigates to P2 choice turn', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.clickMove('rock'); g.click('btn-ready');
  eq(g.activeScreen(), 'screen-choice');
  ok(g.text('choice-instruction').includes('Bob'), 'not P2 turn after ready');
});

// ══════════════════════════════════════════════════════════════════════════════
// GROUP 7 — Bot mode (ACs 24-25)
// ══════════════════════════════════════════════════════════════════════════════
console.log('\n── Group 7: Bot mode (ACs 24-25) ──');

t('AC24: Bot choice determined after player taps (no pass screen)', () => {
  const g = makeGame(); g.startBotMatch();
  g.botRound('rock','scissors');
  eq(g.activeScreen(), 'screen-result');
  ok(g.doc.getElementById('result-choices').textContent.includes('🪨'), 'player rock not shown');
  ok(g.doc.getElementById('result-choices').textContent.includes('✂️'), 'bot scissors not shown');
});
t('AC25: Bot can produce rock (Math.random → 0)', () => {
  const g = makeGame(); g.startBotMatch();
  g.window.Math.random = () => 0;
  g.clickMove('scissors');
  ok(g.doc.getElementById('result-choices').textContent.includes('🪨'), 'bot rock not shown');
});
t('AC25: Bot can produce paper (Math.random → 0.4)', () => {
  const g = makeGame(); g.startBotMatch();
  g.window.Math.random = () => 0.4;
  g.clickMove('rock');
  ok(g.doc.getElementById('result-choices').textContent.includes('📄'), 'bot paper not shown');
});
t('AC25: Bot can produce scissors (Math.random → 0.8)', () => {
  const g = makeGame(); g.startBotMatch();
  g.window.Math.random = () => 0.8;
  g.clickMove('rock');
  ok(g.doc.getElementById('result-choices').textContent.includes('✂️'), 'bot scissors not shown');
});

// ══════════════════════════════════════════════════════════════════════════════
// GROUP 8 — Round tracker (ACs 26-29)
// ══════════════════════════════════════════════════════════════════════════════
console.log('\n── Group 8: Round tracker (ACs 26-29) ──');

t('AC26: Tracker starts with 3 dots on fresh match', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  eq(g.doc.getElementById('choice-tracker').querySelectorAll('.dot').length, 3);
});
t('AC27: P1-win dot has dot-p1 class (blue)', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors');
  const dot = g.doc.getElementById('result-tracker').querySelectorAll('.dot')[0];
  ok(dot.classList.contains('dot-p1'), `dot class: ${dot.className}`);
});
t('AC27: P2-win dot has dot-p2 class (orange)', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('scissors','rock');
  const dot = g.doc.getElementById('result-tracker').querySelectorAll('.dot')[0];
  ok(dot.classList.contains('dot-p2'), `dot class: ${dot.className}`);
});
t('AC27: Draw dot has dot-draw class and shows "="', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','rock');
  const dot = g.doc.getElementById('result-tracker').querySelectorAll('.dot')[0];
  ok(dot.classList.contains('dot-draw'), `dot class: ${dot.className}`);
  eq(dot.textContent, '=');
});
t('Assumption: Default names use "1" and "2" symbols', () => {
  const g = makeGame(); g.startFriendMatch(); // blank → Player 1, Player 2
  g.friendRound('rock','scissors');
  const dots = g.doc.getElementById('result-tracker').querySelectorAll('.dot');
  eq(dots[0].textContent, '1');
});
t('Assumption: Custom name uses first char uppercased', () => {
  const g = makeGame(); g.startFriendMatch('alice','bob');
  g.friendRound('rock','scissors');
  const dots = g.doc.getElementById('result-tracker').querySelectorAll('.dot');
  eq(dots[0].textContent, 'A');
});
t('AC28: Unplayed rounds show empty outline dots', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next(); // → r2
  const dots = g.doc.getElementById('choice-tracker').querySelectorAll('.dot');
  eq(dots.length, 3);
  eq(dots[1].className, 'dot', `r2 not empty: "${dots[1].className}"`);
  eq(dots[2].className, 'dot', `r3 not empty: "${dots[2].className}"`);
});
t('AC29: Extension appends 2 dots to tracker (3→5)', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('scissors','rock'); g.next();
  g.friendRound('rock','rock'); // draw r3: 1-1 → extend to 5
  const tracker = g.doc.getElementById('result-tracker');
  eq(tracker.querySelectorAll('.dot').length, 5, 'tracker should have 5 dots after extension to 5');
});

// ══════════════════════════════════════════════════════════════════════════════
// GROUP 9 — Match scenarios (ACs 32-38)
// ══════════════════════════════════════════════════════════════════════════════
console.log('\n── Group 9: Match scenarios (ACs 32-38) ──');

t('AC33: 2-1 after r3 → "See winner ✨" button', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('scissors','rock'); g.next();
  g.friendRound('rock','scissors'); // 2-1 after r3
  eq(g.text('btn-next-or-winner'), 'See winner ✨');
});
t('AC33: 1-0 after r3 (two draws) → "See winner ✨"', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next(); // p1 r1
  g.friendRound('rock','rock');     g.next(); // draw r2
  g.friendRound('paper','paper');             // draw r3: 1-0 → over
  eq(g.text('btn-next-or-winner'), 'See winner ✨');
});
t('AC36: 2-0 after r2 → early end, "See winner ✨"', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','scissors');           // 2-0 → early end
  eq(g.text('btn-next-or-winner'), 'See winner ✨');
});
t('AC37: 1-0 after r2 → "Next Round" (match continues)', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','rock');               // draw: 1-0 after r2, 1 remaining
  eq(g.text('btn-next-or-winner'), 'Next Round');
});
t('AC34: 1-1 after r3 → extension msg shows "5"', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('scissors','rock'); g.next();
  g.friendRound('rock','rock');               // 1-1 → extend to 5
  ok(!g.hidden('extension-msg'), 'extension msg not shown');
  ok(g.text('extension-msg').includes('5'), `msg: "${g.text('extension-msg')}"`);
  eq(g.text('btn-next-or-winner'), 'Next Round');
});
t('AC34: 0-0 after r3 (all draws) → extension to 5', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','rock');     g.next();
  g.friendRound('paper','paper');   g.next();
  g.friendRound('scissors','scissors');       // 0-0 → extend
  ok(!g.hidden('extension-msg'));
  ok(g.text('extension-msg').includes('5'));
});
t('AC35: Level after r5 → extend to 7', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();  // p1 r1
  g.friendRound('scissors','rock'); g.next();  // p2 r2
  g.friendRound('rock','rock');     g.next();  // draw r3 → extend to 5
  g.friendRound('rock','scissors'); g.next();  // p1 r4: 2-1
  g.friendRound('scissors','rock');            // p2 r5: 2-2 → extend to 7
  ok(!g.hidden('extension-msg'));
  ok(g.text('extension-msg').includes('7'), `msg: "${g.text('extension-msg')}"`);
  eq(g.doc.getElementById('result-tracker').querySelectorAll('.dot').length, 7);
});
t('AC32: Score on result screen increments after each round', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors');
  const score = g.text('result-score');
  ok(score.match(/1/) && score.match(/0/), `score wrong: "${score}"`);
});
t('AC38: Score format shows both players', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors');
  ok(g.text('result-score').includes('Alice') || g.text('result-score').includes('Bob'),
     `score missing names: "${g.text('result-score')}"`);
});

// ══════════════════════════════════════════════════════════════════════════════
// GROUP 10 — Result display (ACs 39-42)
// ══════════════════════════════════════════════════════════════════════════════
console.log('\n── Group 10: Result display (ACs 39-42) ──');

t('AC39: Both choices shown as emojis', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','paper');
  const html = g.doc.getElementById('result-choices').innerHTML;
  ok(html.includes('🪨'), 'P1 rock not shown'); ok(html.includes('📄'), 'P2 paper not shown');
});
t('AC40: P1-wins banner has banner-p1 class', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors');
  ok(g.el('result-banner').classList.contains('banner-p1'), 'banner not p1 class');
});
t('AC40: P2-wins banner has banner-p2 class', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('scissors','rock');
  ok(g.el('result-banner').classList.contains('banner-p2'), 'banner not p2 class');
});
t('AC40: Draw banner has banner-draw class', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('paper','paper');
  ok(g.el('result-banner').classList.contains('banner-draw'), 'banner not draw class');
});
t('AC31: Draw banner text contains "draw"', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','rock');
  ok(g.text('result-banner').toLowerCase().includes('draw'), `banner: "${g.text('result-banner')}"`);
});
t('AC41: Score updated after round', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('scissors','rock'); // p2 wins
  const score = g.text('result-score');
  ok(score.match(/0/) && score.match(/1/), `score after p2 win wrong: "${score}"`);
});
t('AC42: extension-msg is a separate visible element when triggered', () => {
  const g = makeGame(); g.startFriendMatch();
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('scissors','rock'); g.next();
  g.friendRound('rock','rock'); // 1-1 → extend
  const el = g.el('extension-msg');
  ok(el && !el.classList.contains('hidden'), 'extension-msg hidden or missing');
  ok(el.className.includes('extension-msg'), 'extension-msg class missing');
});
t('AC42: extension-msg hidden when no extension', () => {
  const g = makeGame(); g.startFriendMatch();
  g.friendRound('rock','scissors');
  ok(g.hidden('extension-msg'), 'extension-msg shown when no extension');
});

// ══════════════════════════════════════════════════════════════════════════════
// GROUP 11 — Navigation (ACs 43-45)
// ══════════════════════════════════════════════════════════════════════════════
console.log('\n── Group 11: Navigation (ACs 43-45) ──');

t('AC43: "Next Round" shown when match continues', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); // 1-0 after r1
  eq(g.text('btn-next-or-winner'), 'Next Round');
});
t('AC44: "See winner ✨" shown when match is over', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','scissors'); // 2-0 early end
  eq(g.text('btn-next-or-winner'), 'See winner ✨');
});
t('AC45: Winner screen shown only after "See winner" tap', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','scissors'); // match over
  eq(g.activeScreen(), 'screen-result', 'should stay on result until tapped');
  g.next(); // tap See winner
  eq(g.activeScreen(), 'screen-winner');
});

// ══════════════════════════════════════════════════════════════════════════════
// GROUP 12 — Match over / winner screen (ACs 46-53)
// ══════════════════════════════════════════════════════════════════════════════
console.log('\n── Group 12: Winner screen (ACs 46-53) ──');

t('AC46: Winner heading shows winner name', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','scissors'); g.next(); // see winner
  ok(g.text('winner-heading').includes('Alice'), `heading: "${g.text('winner-heading')}"`);
});
t('AC46: P2-wins heading shows P2 name', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('scissors','rock'); g.next();
  g.friendRound('scissors','rock'); g.next();
  ok(g.text('winner-heading').includes('Bob'), `heading: "${g.text('winner-heading')}"`);
});
t('AC47: Final score and round count shown', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','scissors'); g.next();
  const score = g.text('winner-score');
  ok(score.includes('2') && score.includes('0'), `score: "${score}"`);
  ok(score.toLowerCase().includes('round'), `rounds not mentioned: "${score}"`);
});
t('AC48: Extension note shown after extended match', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('scissors','rock'); g.next();
  g.friendRound('rock','rock');     g.next(); // extend to 5
  g.friendRound('rock','scissors'); g.next(); // 2-1 at r4
  g.friendRound('rock','scissors'); g.next(); // 3-1 → see winner
  ok(!g.hidden('winner-ext-note'), 'extension note not shown');
  ok(g.text('winner-ext-note').includes('5'), `note: "${g.text('winner-ext-note')}"`);
});
t('AC48: Extension note hidden when no extension', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','scissors'); g.next();
  ok(g.hidden('winner-ext-note'), 'extension note shown without extension');
});
t('AC49: Session wins increment when "See winner" is tapped', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','scissors'); g.next(); // see winner
  const raw = g.window.sessionStorage.getItem('rps_state');
  eq(JSON.parse(raw).sessionWins1, 1, 'sessionWins1 not incremented in storage');
  ok(g.text('winner-session').includes('1 match'), `session text: "${g.text('winner-session')}"`);
});
t('AC50: Play Again starts new match without names screen', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','scissors'); g.next();
  g.click('btn-play-again');
  eq(g.activeScreen(), 'screen-choice');
});
t('AC50: Session wins preserved after Play Again', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','scissors'); g.next();  // match 1: Alice=1
  g.click('btn-play-again');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','scissors'); g.next();  // match 2: Alice=2
  ok(g.text('winner-session').includes('2 match'), `session after 2 wins: "${g.text('winner-session')}"`);
});
t('AC51: Change names link visible in friend mode', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','scissors'); g.next();
  ok(!g.hidden('btn-change-names'), 'Change names hidden in friend mode');
});
t('AC51: Change names link hidden in bot mode', () => {
  const g = makeGame(); g.startBotMatch();
  g.botRound('rock','scissors'); g.next();
  g.botRound('rock','scissors'); g.next(); // see winner
  ok(g.hidden('btn-change-names'), 'Change names visible in bot mode');
});
t('AC52: Change names pre-fills current names', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','scissors'); g.next();
  g.click('btn-change-names');
  eq(g.el('input-name1').value, 'Alice');
  eq(g.el('input-name2').value, 'Bob');
});
t('AC53: Change Mode returns to home', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','scissors'); g.next();
  g.click('btn-change-mode');
  eq(g.activeScreen(), 'screen-home');
});
t('AC53: Session wins preserved after Change Mode', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','scissors'); g.next(); // see winner
  g.click('btn-change-mode');
  ok(!g.hidden('session-strip'), 'session strip hidden after Change Mode');
  ok(g.text('session-text').includes('Alice') && g.text('session-text').includes('1 match'),
     `session text: "${g.text('session-text')}"`);
});

// ══════════════════════════════════════════════════════════════════════════════
// GROUP 13 — Restart (ACs 54-57)
// ══════════════════════════════════════════════════════════════════════════════
console.log('\n── Group 13: Restart (ACs 54-57) ──');

t('AC54: Restart button present on choice screen', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  ok(!g.hidden('btn-restart-c'));
});
t('AC54: Restart button present on result screen', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors');
  ok(!g.hidden('btn-restart-r'));
});
t('AC55: Restart click shows inline confirm, hides button', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.click('btn-restart-c');
  ok(g.hidden('btn-restart-c'), 'button still visible');
  ok(!g.hidden('restart-confirm-c'), 'confirm not shown');
});
t('AC56: Cancel restores button, hides confirm', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.click('btn-restart-c'); g.click('btn-cancel-c');
  ok(!g.hidden('btn-restart-c'), 'button not restored');
  ok(g.hidden('restart-confirm-c'), 'confirm still visible');
});
t('AC57: Yes resets match — back to p1 turn with 0-0 score', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next(); // r2 starts
  g.click('btn-restart-c'); g.click('btn-yes-c');
  eq(g.activeScreen(), 'screen-choice');
  const score = g.text('choice-score');
  ok(score.includes('0'), `score not reset: "${score}"`);
  eq(g.doc.getElementById('choice-tracker').querySelectorAll('.dot').length, 3, 'tracker not reset');
});
t('AC57: Session wins preserved after restart', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','scissors'); g.next(); // see winner: Alice=1
  g.click('btn-play-again');
  g.click('btn-restart-c'); g.click('btn-yes-c'); // restart mid-match
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','scissors'); g.next(); // see winner: Alice=2
  ok(g.text('winner-session').includes('2 match'), `session after restart+win: "${g.text('winner-session')}"`);
});
t('AC57: Restart from result screen also works', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); // on result screen
  g.click('btn-restart-r'); g.click('btn-yes-r');
  eq(g.activeScreen(), 'screen-choice');
  const score = g.text('choice-score');
  ok(score.includes('0'), `score after result-restart: "${score}"`);
});

// ══════════════════════════════════════════════════════════════════════════════
// GROUP 14 — Session persistence (ACs 58-62)
// ══════════════════════════════════════════════════════════════════════════════
console.log('\n── Group 14: Session persistence (ACs 58-62) ──');

t('AC58: State saved to sessionStorage after navigation', () => {
  const g = makeGame(); g.click('btn-friend');
  const raw = g.window.sessionStorage.getItem('rps_state');
  ok(raw, 'nothing in sessionStorage');
  eq(JSON.parse(raw).screen, 'names');
});
t('AC58: Session wins saved to sessionStorage after See winner', () => {
  const g = makeGame(); g.startFriendMatch('Alice','Bob');
  g.friendRound('rock','scissors'); g.next();
  g.friendRound('rock','scissors'); g.next(); // see winner
  eq(JSON.parse(g.window.sessionStorage.getItem('rps_state')).sessionWins1, 1);
});
t('AC59: Refresh at home → home screen', () => {
  eq(makeGame(blankState({ screen:'home' })).activeScreen(), 'screen-home');
});
t('AC59: Refresh at p1turn → choice screen, correct instruction', () => {
  const data = blankState({
    screen:'p1turn', mode:'friend', name1:'Alice', name2:'Bob', pendingMode:'friend',
    match:{ wins1:1, wins2:0, roundsPlayed:1, roundLimit:3,
            rounds:[{outcome:'p1'}], p1move:null, lastResult:null },
  });
  const g = makeGame(data);
  eq(g.activeScreen(), 'screen-choice');
  ok(g.text('choice-instruction').includes('Alice'));
});
t('AC59: Refresh at result → result screen (round not undone)', () => {
  const lr = { move1:'rock', move2:'scissors', outcome:'p1',
               wins1after:1, wins2after:0, over:false, winner:null, extended:false, newLimit:3 };
  const data = blankState({
    screen:'result', mode:'friend', name1:'Alice', name2:'Bob', pendingMode:'friend',
    match:{ wins1:1, wins2:0, roundsPlayed:1, roundLimit:3,
            rounds:[{outcome:'p1'}], p1move:null, lastResult:lr },
  });
  const g = makeGame(data);
  eq(g.activeScreen(), 'screen-result');
  ok(g.text('result-score').includes('1'), `score wrong on restore: "${g.text('result-score')}"`);
});
t('AC59: Refresh at winner → winner screen', () => {
  const lr = { move1:'rock', move2:'scissors', outcome:'p1',
               wins1after:2, wins2after:0, over:true, winner:'p1', extended:false, newLimit:3 };
  const data = blankState({
    screen:'winner', mode:'friend', name1:'Alice', name2:'Bob', pendingMode:'friend',
    sessionWins1:1,
    match:{ wins1:2, wins2:0, roundsPlayed:2, roundLimit:3,
            rounds:[{outcome:'p1'},{outcome:'p1'}], p1move:null, lastResult:lr },
  });
  const g = makeGame(data);
  eq(g.activeScreen(), 'screen-winner');
  ok(g.text('winner-heading').includes('Alice'));
});
t('AC60: Refresh at pass → p1turn (p1move cleared, p2 never sees it)', () => {
  const data = blankState({
    screen:'pass', mode:'friend', name1:'Alice', name2:'Bob', pendingMode:'friend',
    match:{ wins1:0, wins2:0, roundsPlayed:0, roundLimit:3, rounds:[], p1move:'rock', lastResult:null },
  });
  const g = makeGame(data);
  eq(g.activeScreen(), 'screen-choice');
  ok(g.text('choice-instruction').includes('Alice'), 'not showing P1 turn');
});
t('AC60: Refresh at p2turn → p1turn (p1move cleared)', () => {
  const data = blankState({
    screen:'p2turn', mode:'friend', name1:'Alice', name2:'Bob', pendingMode:'friend',
    match:{ wins1:0, wins2:0, roundsPlayed:0, roundLimit:3, rounds:[], p1move:'scissors', lastResult:null },
  });
  const g = makeGame(data);
  eq(g.activeScreen(), 'screen-choice');
  ok(g.text('choice-instruction').includes('Alice'), 'not showing P1 turn after p2turn repair');
});
t('AC49+59: Session wins NOT double-incremented on winner-screen refresh', () => {
  const lr = { move1:'rock', move2:'scissors', outcome:'p1',
               wins1after:2, wins2after:0, over:true, winner:'p1', extended:false, newLimit:3 };
  const data = blankState({
    screen:'winner', mode:'friend', name1:'Alice', name2:'Bob',
    sessionWins1:1, sessionWins2:0, // already incremented before refresh
    match:{ wins1:2, wins2:0, roundsPlayed:2, roundLimit:3,
            rounds:[{outcome:'p1'},{outcome:'p1'}], p1move:null, lastResult:lr },
  });
  const g = makeGame(data);
  const session = g.text('winner-session');
  ok(session.includes('1 match') && !session.includes('2 match'),
     `session wins doubled on refresh: "${session}"`);
});
t('AC59: Session wins count preserved across refresh', () => {
  const data = blankState({ screen:'home', sessionWins1:3, sessionWins2:1 });
  const g = makeGame(data);
  ok(!g.hidden('session-strip'), 'strip hidden when session wins exist');
  ok(g.text('session-text').includes('3 match'), `session text: "${g.text('session-text')}"`);
});
manual('AC62: Tab close clears sessionStorage (browser default — no code required)');

// ══════════════════════════════════════════════════════════════════════════════
// GROUP 15 — General UX (ACs 63-67)
// ══════════════════════════════════════════════════════════════════════════════
console.log('\n── Group 15: General UX (ACs 63-67) ──');

t('AC66: HTML has no external network requests', () => {
  ok(!/https?:\/\//.test(HTML_RAW), 'HTML contains external URLs');
});
t('AC63: Move buttons min-height ≥ 90px (CSS check)', () => {
  ok(fs.readFileSync(path.join(__dirname,'style.css'),'utf8').includes('min-height: 90px'),
     'move-btn min-height not 90px');
});
t('AC63: Primary buttons min-height ≥ 52px', () => {
  ok(fs.readFileSync(path.join(__dirname,'style.css'),'utf8').includes('min-height: 52px'));
});
t('AC67: extension-msg has yellow background (CSS check)', () => {
  ok(fs.readFileSync(path.join(__dirname,'style.css'),'utf8').includes('#FEF3C7'),
     'extension-msg missing yellow background');
});
manual('AC63: Tap target ≥ 44 px for all interactive elements (verify in browser on mobile)');
manual('AC64: Instructions clear to a first-time user (qualitative — open game and read it)');
manual('AC65: Mobile layout and desktop layout both usable (resize browser window)');

// ══════════════════════════════════════════════════════════════════════════════
// SUMMARY
// ══════════════════════════════════════════════════════════════════════════════
console.log('\n' + '═'.repeat(60));
console.log(`Total: ${passed + failed} automated   ${passed} passed   ${failed} failed   ${manualLog.length} manual`);
if (failLog.length) {
  console.log('\nFailed tests:');
  failLog.forEach(f => console.log(`  • ${f.name}\n    ${f.error}`));
}
if (manualLog.length) {
  console.log('\nManual checks required:');
  manualLog.forEach(m => console.log(`  ○ ${m}`));
}
process.exit(failed > 0 ? 1 : 0);
