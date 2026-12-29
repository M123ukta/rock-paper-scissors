(function () {
  'use strict';

  const EMOJI = { rock: '🪨', paper: '📄', scissors: '✂️' };
  const MOVES = ['rock', 'paper', 'scissors'];
  const KEY   = 'rps_state';

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // ── State ────────────────────────────────────────────────────────────────

  function freshMatch() {
    return { wins1: 0, wins2: 0, roundsPlayed: 0, roundLimit: 3,
             rounds: [], p1move: null, lastResult: null };
  }

  let S = {
    screen:       'home',
    mode:         null,        // 'friend' | 'bot'
    name1:        'Player 1',
    name2:        'Player 2',
    pendingMode:  null,
    namePrefill1: '',
    namePrefill2: '',
    match:        freshMatch(),
    sessionWins1: 0,
    sessionWins2: 0,
  };

  // ── Persistence ───────────────────────────────────────────────────────────

  function save() {
    try { sessionStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {}
  }

  function loadSaved() {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (!raw) return false;
      S = JSON.parse(raw);
      // Rule 8: p1 had chosen, p2 hadn't → replay from p1's turn
      if (S.screen === 'pass' || S.screen === 'p2turn') {
        S.match.p1move = null;
        S.screen = 'p1turn';
        save();
      }
      return true;
    } catch (_) { return false; }
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  // Returns the dot symbol for a resolved name on a given side.
  // Defaults ('Player 1', 'You') use '1'; ('Player 2', 'Bot') use '2'.
  // Custom names use their first character uppercased.
  function symbol(name, side) {
    if (side === 'p1' && (name === 'Player 1' || name === 'You')) return '1';
    if (side === 'p2' && (name === 'Player 2' || name === 'Bot'))  return '2';
    return name.charAt(0).toUpperCase();
  }

  function matchScoreText() {
    return `${S.name1}: ${S.match.wins1} · ${S.name2}: ${S.match.wins2}`;
  }

  function sessionScoreText() {
    const w = (n) => n === 1 ? 'match' : 'matches';
    return `${S.name1}: ${S.sessionWins1} ${w(S.sessionWins1)} · ` +
           `${S.name2}: ${S.sessionWins2} ${w(S.sessionWins2)}`;
  }

  function renderTracker(container, rounds, roundLimit) {
    container.innerHTML = '';
    for (let i = 0; i < roundLimit; i++) {
      const dot = document.createElement('div');
      dot.className = 'dot';
      if (i < rounds.length) {
        const o = rounds[i].outcome;
        if (o === 'p1') {
          dot.classList.add('dot-p1');
          dot.textContent = symbol(S.name1, 'p1');
        } else if (o === 'p2') {
          dot.classList.add('dot-p2');
          dot.textContent = symbol(S.name2, 'p2');
        } else {
          dot.classList.add('dot-draw');
          dot.textContent = '=';
        }
      }
      container.appendChild(dot);
    }
  }

  // ── Show / hide screens ───────────────────────────────────────────────────

  const SCREEN_EL = {
    home:    'screen-home',
    names:   'screen-names',
    p1turn:  'screen-choice',
    p2turn:  'screen-choice',
    botturn: 'screen-choice',
    pass:    'screen-pass',
    result:  'screen-result',
    winner:  'screen-winner',
  };

  function showScreen(name) {
    document.querySelectorAll('.screen').forEach(el => el.classList.add('hidden'));
    document.getElementById(SCREEN_EL[name]).classList.remove('hidden');
  }

  // ── Restart UI helpers ────────────────────────────────────────────────────

  function resetRestart(id) {
    document.getElementById('btn-restart-' + id).classList.remove('hidden');
    document.getElementById('restart-confirm-' + id).classList.add('hidden');
  }

  function showRestart(id) {
    document.getElementById('btn-restart-' + id).classList.add('hidden');
    document.getElementById('restart-confirm-' + id).classList.remove('hidden');
  }

  // ── Render functions ──────────────────────────────────────────────────────

  function renderHome() {
    const hasSession = S.sessionWins1 > 0 || S.sessionWins2 > 0;
    const strip = document.getElementById('session-strip');
    strip.classList.toggle('hidden', !hasSession);
    if (hasSession) {
      document.getElementById('session-text').textContent = sessionScoreText();
    }
  }

  function renderNames() {
    const isFriend = S.pendingMode === 'friend';
    const inp1 = document.getElementById('input-name1');
    const inp2 = document.getElementById('input-name2');

    document.getElementById('name1-label').textContent = isFriend ? 'Player 1 name' : 'Your name';
    inp1.placeholder = isFriend ? 'Player 1' : 'You';
    inp2.placeholder = 'Player 2';
    inp1.value = S.namePrefill1;
    inp2.value = S.namePrefill2;

    document.getElementById('name2-row').classList.toggle('hidden', !isFriend);
    document.getElementById('name-error').classList.add('hidden');
    document.getElementById('btn-start').disabled = false;
  }

  function renderChoice() {
    const m = S.match;
    renderTracker(document.getElementById('choice-tracker'), m.rounds, m.roundLimit);
    document.getElementById('choice-score').textContent = matchScoreText();

    let instr;
    if (S.screen === 'p1turn')  instr = `${S.name1} — make your choice. Don't let ${S.name2} see!`;
    else if (S.screen === 'p2turn')  instr = `${S.name2} — make your choice.`;
    else instr = 'Make your choice.';
    document.getElementById('choice-instruction').textContent = instr;

    resetRestart('c');
  }

  function renderPass() {
    const m = S.match;
    document.getElementById('pass-heading').textContent  = `Hand the phone to ${S.name2}`;
    document.getElementById('pass-subtext').textContent  = `${S.name1}'s choice is locked in and hidden.`;
    document.getElementById('pass-score').textContent    = matchScoreText();
    document.getElementById('btn-ready').textContent     = `I'm ${S.name2}, ready!`;
    renderTracker(document.getElementById('pass-tracker'), m.rounds, m.roundLimit);
  }

  function renderResult() {
    const lr = S.match.lastResult;
    const m  = S.match;

    renderTracker(document.getElementById('result-tracker'), m.rounds, m.roundLimit);

    document.getElementById('result-choices').innerHTML =
      `<div class="result-side">
         <div class="result-emoji">${EMOJI[lr.move1]}</div>
         <div class="result-name">${esc(S.name1)}</div>
       </div>
       <div class="vs-label">vs</div>
       <div class="result-side">
         <div class="result-emoji">${EMOJI[lr.move2]}</div>
         <div class="result-name">${esc(S.name2)}</div>
       </div>`;

    const banner = document.getElementById('result-banner');
    if (lr.outcome === 'p1') {
      banner.className = 'result-banner banner-p1';
      banner.textContent = `${S.name1} wins this round!`;
    } else if (lr.outcome === 'p2') {
      banner.className = 'result-banner banner-p2';
      banner.textContent = `${S.name2} wins this round!`;
    } else {
      banner.className = 'result-banner banner-draw';
      banner.textContent = "It's a draw!";
    }

    document.getElementById('result-score').textContent =
      `${S.name1}: ${lr.wins1after} · ${S.name2}: ${lr.wins2after}`;

    const extMsg = document.getElementById('extension-msg');
    if (lr.extended) {
      extMsg.textContent = `It's level! Playing up to round ${lr.newLimit}.`;
      extMsg.classList.remove('hidden');
    } else {
      extMsg.classList.add('hidden');
    }

    const btn = document.getElementById('btn-next-or-winner');
    btn.textContent = lr.over ? 'See winner ✨' : 'Next Round';

    resetRestart('r');
  }

  function renderWinner() {
    const lr = S.match.lastResult;
    const m  = S.match;

    const winnerName = lr.winner === 'p1' ? S.name1 : S.name2;
    document.getElementById('winner-heading').textContent = `${winnerName} wins the match! 🎉`;

    const rWord = m.roundsPlayed === 1 ? 'round' : 'rounds';
    document.getElementById('winner-score').textContent =
      `${lr.wins1after} – ${lr.wins2after} after ${m.roundsPlayed} ${rWord}`;

    const extNote = document.getElementById('winner-ext-note');
    if (m.roundLimit > 3) {
      extNote.textContent = `Match went to ${m.roundLimit} rounds.`;
      extNote.classList.remove('hidden');
    } else {
      extNote.classList.add('hidden');
    }

    renderTracker(document.getElementById('winner-tracker'), m.rounds, m.roundLimit);
    document.getElementById('winner-session').textContent = sessionScoreText();

    document.getElementById('btn-change-names').classList.toggle('hidden', S.mode !== 'friend');
  }

  // ── Navigation ────────────────────────────────────────────────────────────

  function goHome() {
    S.screen = 'home'; save();
    renderHome(); showScreen('home');
  }

  function goNames(mode, prefill1, prefill2) {
    S.pendingMode  = mode;
    S.namePrefill1 = prefill1 !== undefined ? prefill1 : '';
    S.namePrefill2 = prefill2 !== undefined ? prefill2 : '';
    S.screen = 'names'; save();
    renderNames(); showScreen('names');
  }

  function goChoice(turn) {
    S.screen = turn; save();
    renderChoice(); showScreen(turn);
  }

  function goPass() {
    S.screen = 'pass'; save();
    renderPass(); showScreen('pass');
  }

  function goResult() {
    S.screen = 'result'; save();
    renderResult(); showScreen('result');
  }

  function goWinner() {
    S.screen = 'winner'; save();
    renderWinner(); showScreen('winner');
  }

  // ── Game logic ────────────────────────────────────────────────────────────

  function startMatch() {
    const inp1 = document.getElementById('input-name1');
    const inp2 = document.getElementById('input-name2');
    S.mode  = S.pendingMode;
    S.name1 = inp1.value.trim() || (S.mode === 'friend' ? 'Player 1' : 'You');
    S.name2 = S.mode === 'friend' ? (inp2.value.trim() || 'Player 2') : 'Bot';
    S.match = freshMatch();
    goChoice(S.mode === 'friend' ? 'p1turn' : 'botturn');
  }

  function handleMove(move) {
    if (S.screen === 'p1turn') {
      S.match.p1move = move;
      goPass();
    } else if (S.screen === 'p2turn') {
      processRound(S.match.p1move, move);
    } else if (S.screen === 'botturn') {
      processRound(move, MOVES[Math.floor(Math.random() * 3)]);
    }
  }

  function processRound(move1, move2) {
    const m = S.match;
    const outcome = Rules.evaluateRound(move1, move2);

    if (outcome === 'p1') m.wins1++;
    else if (outcome === 'p2') m.wins2++;
    m.roundsPlayed++;

    const status = Rules.checkMatchStatus(m.wins1, m.wins2, m.roundsPlayed, m.roundLimit);

    m.rounds.push({ outcome });
    m.p1move = null;

    m.lastResult = {
      move1, move2, outcome,
      wins1after: m.wins1,
      wins2after: m.wins2,
      over:       status.over,
      winner:     status.winner,
      extended:   status.extended,
      newLimit:   status.newLimit,
    };

    if (status.extended) m.roundLimit = status.newLimit;

    // Save before showing result so a refresh cannot undo the round (spec rule 9)
    goResult();
  }

  function nextRound() {
    goChoice(S.mode === 'friend' ? 'p1turn' : 'botturn');
  }

  function restartMatch() {
    S.match = freshMatch();
    goChoice(S.mode === 'friend' ? 'p1turn' : 'botturn');
  }

  // ── Name validation ───────────────────────────────────────────────────────

  function validateNames() {
    if (S.pendingMode !== 'friend') return true;
    const v1 = document.getElementById('input-name1').value.trim() || 'Player 1';
    const v2 = document.getElementById('input-name2').value.trim() || 'Player 2';
    const dupe = v1 === v2;
    document.getElementById('name-error').classList.toggle('hidden', !dupe);
    document.getElementById('btn-start').disabled = dupe;
    return !dupe;
  }

  // ── Restore from session storage ──────────────────────────────────────────

  function restoreScreen() {
    switch (S.screen) {
      case 'home':    renderHome();    showScreen('home');    break;
      case 'names':   renderNames();   showScreen('names');   break;
      case 'p1turn':
      case 'p2turn':
      case 'botturn': renderChoice();  showScreen(S.screen);  break;
      case 'pass':    renderPass();    showScreen('pass');    break;
      case 'result':  renderResult();  showScreen('result');  break;
      case 'winner':  renderWinner();  showScreen('winner');  break;
      default:        goHome();
    }
  }

  // ── Wire up events ────────────────────────────────────────────────────────

  function init() {
    // Home
    document.getElementById('btn-friend').addEventListener('click', () => goNames('friend'));
    document.getElementById('btn-bot').addEventListener('click',    () => goNames('bot'));
    document.getElementById('btn-reset-session').addEventListener('click', () => {
      S.sessionWins1 = 0; S.sessionWins2 = 0; save(); renderHome();
    });

    // Names
    document.getElementById('input-name1').addEventListener('input', validateNames);
    document.getElementById('input-name2').addEventListener('input', validateNames);
    document.getElementById('btn-start').addEventListener('click', () => {
      if (validateNames()) startMatch();
    });
    document.getElementById('btn-back').addEventListener('click', () => goHome());

    // Choice — move buttons
    document.querySelectorAll('.move-btn').forEach(btn => {
      btn.addEventListener('click', () => handleMove(btn.dataset.move));
    });

    // Choice — restart
    document.getElementById('btn-restart-c').addEventListener('click', () => showRestart('c'));
    document.getElementById('btn-yes-c').addEventListener('click',     () => restartMatch());
    document.getElementById('btn-cancel-c').addEventListener('click',  () => resetRestart('c'));

    // Pass
    document.getElementById('btn-ready').addEventListener('click', () => {
      goChoice('p2turn');
    });

    // Result — next / winner
    document.getElementById('btn-next-or-winner').addEventListener('click', () => {
      const lr = S.match.lastResult;
      if (lr.over) {
        if (lr.winner === 'p1') S.sessionWins1++; else S.sessionWins2++;
        goWinner();
      } else {
        nextRound();
      }
    });

    // Result — restart
    document.getElementById('btn-restart-r').addEventListener('click', () => showRestart('r'));
    document.getElementById('btn-yes-r').addEventListener('click',     () => restartMatch());
    document.getElementById('btn-cancel-r').addEventListener('click',  () => resetRestart('r'));

    // Winner
    document.getElementById('btn-play-again').addEventListener('click', () => {
      S.match = freshMatch();
      goChoice(S.mode === 'friend' ? 'p1turn' : 'botturn');
    });
    document.getElementById('btn-change-names').addEventListener('click', (e) => {
      e.preventDefault();
      goNames('friend', S.name1, S.name2);
    });
    document.getElementById('btn-change-mode').addEventListener('click', () => goHome());

    // Restore or start fresh
    if (loadSaved()) {
      restoreScreen();
    } else {
      goHome();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
