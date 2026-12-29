// Pure game logic — no DOM. Load with <script> or require() in tests.
const Rules = (() => {
  const BEATS = { rock: 'scissors', scissors: 'paper', paper: 'rock' };

  // Returns 'p1', 'p2', or 'draw'.
  function evaluateRound(move1, move2) {
    if (move1 === move2) return 'draw';
    return BEATS[move1] === move2 ? 'p1' : 'p2';
  }

  // Call after each round completes.
  //   wins1, wins2    — cumulative wins in this match after the round
  //   roundsPlayed    — rounds completed including this one
  //   roundLimit      — current limit (3, 5, 7, …)
  // Returns { over, winner, extended, newLimit }
  function checkMatchStatus(wins1, wins2, roundsPlayed, roundLimit) {
    const remaining = roundLimit - roundsPlayed;
    const lead = Math.abs(wins1 - wins2);

    if (lead > remaining) {
      return { over: true, winner: wins1 > wins2 ? 'p1' : 'p2', extended: false, newLimit: roundLimit };
    }
    if (remaining === 0) {
      return { over: false, winner: null, extended: true, newLimit: roundLimit + 2 };
    }
    return { over: false, winner: null, extended: false, newLimit: roundLimit };
  }

  return { evaluateRound, checkMatchStatus };
})();

if (typeof module !== 'undefined') module.exports = Rules;
