# Independent Review — Rock Paper Scissors

**Reviewer note:** I read intent.md, spec.md, test-report.md, and all four game files (index.html, app.js, rules.js, style.css) independently. I ran the full test suite myself. I did not write, modify, or run the game during this review.

**Test run result (independent):** 117 / 117 passed. 0 failed. Output matched the test report exactly.

---

## What matches

The game closely follows both intent.md and spec.md. Everything in this section was verified either by running the tests or by reading the code.

**Core game logic**
- All 9 move combinations produce the correct winner or draw (verified in tests).
- The 3-round default, the extension-by-2 rule, and the early-end condition are all implemented correctly and match the intent and spec rules exactly.
- The bot's choice is computed inside the click handler using `Math.random()` after the player taps. It has no access to the player's move. That satisfies the independence requirement.

**Friend mode fairness**
- After Player 1 picks, the move is stored in memory only (`S.match.p1move`). It is never rendered on the pass screen or on Player 2's choice screen. I verified this by reading the render functions: `renderPass()` and `renderChoice()` for `p2turn` don't reference `p1move` at all.
- The pass screen is shown on every round without exception (every p1turn move handler calls `goPass()`).
- If the page is refreshed while `screen` is `'pass'` or `'p2turn'`, the repair logic in `loadSaved()` clears `p1move` and resets to `p1turn`. The round is replayed.

**Session persistence**
- State is serialised to sessionStorage before every screen transition (`save()` is called at the top of every `go*()` function, before rendering). Round results are saved before Screen 4 is shown. A refresh at that point restores the result without redoing the round.
- Session wins are incremented once, in the click handler, then saved. A refresh to the winner screen reads the already-incremented value and does not double-count.

**Name entry**
- Trimming, default substitution, and duplicate checking on resolved names all work correctly. Entering "Player 1" into the second field when the first field is blank triggers the duplicate error — this was confirmed by a dedicated test.
- The 12-character limit is enforced by the HTML `maxlength` attribute.

**Restart and Play Again**
- Restart resets `S.match` to a fresh state but does not touch `S.sessionWins1` or `S.sessionWins2`. Session wins survive a restart.
- Play Again has the same behaviour. It does not go to the names screen.
- The inline confirmation (no modal) works correctly. Cancel restores the button exactly.

**Security**
- User-supplied names are inserted into innerHTML only once, in `renderResult()`, using the `esc()` helper that escapes `& < > " '`. All other name insertions use `.textContent`, which is inherently safe.
- The game contains no external URLs. No network request is possible during play.

**General structure**
- The game is a single HTML file with two plain JavaScript files and one CSS file. No frameworks, no build step, no dependencies at runtime. This matches the frontend-only constraint.
- `rules.js` is separated from the DOM logic and exports correctly for Node.js testing via the UMD-lite pattern.

---

## What is missing or different

### 1. Game source files are not committed to git

This is the most significant finding. The git repository contains only the test files and reports (`tests.js`, `test-report.md`, `package.json`, `package-lock.json`, `.gitignore`). The game itself — `index.html`, `app.js`, `rules.js`, `style.css`, `intent.md`, and `spec.md` — appears as untracked in `git status` and is not version-controlled. If the repository were cloned, there would be tests but no game to test.

### 2. Round number is not shown as explicit text

intent.md says "Show the current score, round number and match winner." The game shows the score and conveys the round position through the tracker (count the filled dots to know what round you are on), but there is no explicit text like "Round 2 of 3" anywhere on the choice or result screens. The spec screen descriptions never defined a round-number text element, so this is a gap between intent and spec rather than a gap between spec and code. No acceptance criterion requires explicit round number text. Users who understand the tracker will know the round; users who don't may not.

### 3. Test for AC 38 tested the wrong thing

AC 38 states: "The round number displayed always equals the number of rounds completed plus 1." The test labeled "AC38" checked that the score text includes both player names — a valid check, but not what AC 38 says. The round number accuracy is implicitly covered by the tracker tests in Group 8, but it was never directly asserted under the AC 38 label. Since the tracker logic has been verified elsewhere, this is not a functional gap, but it is a coverage labelling error.

### 4. Bot-mode tracker end-labels not implemented

The spec Screen 2c description says the tracker is "labelled '[Name]' and 'Bot' at each end." No such labels appear in the game. The tracker is just a row of dots. After rounds complete the dot symbols identify which side won each round, but on the opening move all dots are empty outlines with no indication of which end belongs to which player. No acceptance criterion requires these labels, so it was not enforced during testing.

### 5. Winner heading format differs for bot mode

Spec Screen 5 gives "'[Name] wins!' or 'Bot wins!'" as the bot-mode heading (shorter, without "the match"). The game always uses "[Name] wins the match! 🎉" regardless of mode. No acceptance criterion specifies the exact wording. This is consistent, just not the format described in the screen spec.

### 6. "See winner" button has an emoji not in the spec

The spec says "a 'See winner' button." The game shows "See winner ✨". This is a minor embellishment. No acceptance criterion specifies the exact label.

### 7. Extension note during an extended-then-early-ended match

If a match extends to 5 rounds but ends early at round 4 (e.g., 3–1 when only 1 round remained), the winner screen shows "Match went to 5 rounds." The score line correctly says "3 – 1 after 4 rounds." These two lines are both technically accurate, but they appear contradictory at a glance. This scenario was not tested. The spec says the note should state "the final round limit used", which is 5 — but most users will read "went to 5 rounds" as "5 rounds were played."

---

## Risks

### Risk 1 — Game source is unversioned (high)

If the game files are lost or changed, there is no git history to recover from. The tests cannot be run without the source files they are testing against. This should be fixed before anything else.

### Risk 2 — Five manual checks are not done (medium)

The test report lists five items that require a real browser. None has been carried out. Two are particularly important:

- **AC 65 (mobile layout):** The stated purpose of the game, per intent.md, is "a quick, fair game of rock, paper, scissors on a phone." The game has never been opened on a phone or in a mobile browser emulator. The CSS looks appropriate (max-width, large min-heights, `dvh` units) but it has not been confirmed.
- **AC 19 (browser Back button):** Because the game uses CSS show/hide instead of the browser History API, pressing Back should exit the page rather than navigating within the game. This means P1's move cannot be revealed by the Back button — but this reasoning has not been confirmed in an actual browser.

The other three manual checks (tab close, tap target size, understandability) are lower risk: tab close is browser-default behaviour that requires no code, tap target sizes are set to 90px for move buttons and 52px for primary buttons in the CSS, and the screen text is straightforward.

### Risk 3 — Corrupted session storage (low)

If `sessionStorage` contains syntactically valid JSON that does not match the expected schema (for example, `lastResult: null` with `screen: 'result'`), `renderResult()` will throw when it tries to read `lr.move1`. There is no schema validation after parsing. The `loadSaved()` function catches parse errors but not structural ones. This is a low-probability edge case (a user would have to manually edit storage) but worth noting.

### Risk 4 — Extension note text may confuse users (low)

Described in finding 7 above. No code change required; it is a wording issue.

---

## Summary table

| Area | Status |
|---|---|
| All 9 move combinations | Correct — verified by test |
| Match ending (normal, early, extension) | Correct — verified by test |
| Friend mode fairness | Correct — verified by test and code reading |
| Session persistence across refresh | Correct — verified by test |
| Name entry, trimming, duplicate check | Correct — verified by test |
| Restart and Play Again | Correct — verified by test |
| Round tracker | Correct — verified by test |
| XSS prevention | Correct — verified by code reading |
| No network requests | Correct — verified by test |
| Game source files in git | **Missing** |
| Explicit round number text | Minor gap from intent (not from spec) |
| Bot-mode tracker end-labels | Minor gap from spec screen description (no AC) |
| Bot-mode winner heading wording | Minor gap from spec screen description (no AC) |
| Mobile layout tested | **Not done** |
| Browser Back button tested | **Not done** |

---

## Recommendation: Do not release yet

The automated test results are solid and the game logic is correct across every scenario the tests cover. However, two things must happen before release:

**1. Commit the game source files.** `index.html`, `app.js`, `rules.js`, `style.css`, `intent.md`, and `spec.md` are untracked. They should be committed to the same repository as the tests so the full project is in version control.

**2. Run the five manual checks in a real browser.** At minimum, open the game on a phone or in mobile emulation (AC 65) and confirm the Back button behaviour (AC 19). The game was built for phone use; it should be tested on a phone before it is handed to anyone.

Once those two items are done and the manual checks pass, the game is ready to release. The minor spec discrepancies (tracker labels, heading wording, round number text) are low enough risk that they do not need to be fixed before a first release.
