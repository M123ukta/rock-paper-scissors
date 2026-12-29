# Test Report — Rock Paper Scissors

**Date:** 2026-12-29  
**Test file:** `tests.js`  
**Run command:** `node tests.js` (or `npm test`)

---

## Summary

| | Count |
|---|---|
| Automated tests run | **117** |
| Passed | **117** |
| Failed | **0** |
| Manual checks required | **5** |
| Bugs found and fixed | **0** |

No bugs were found in the game. All 117 automated tests passed on the first run after fixing a test harness issue (see note at the bottom).

---

## What was tested

### Group 1 — All 9 move combinations (AC 30)
Every pairing of rock, paper, scissors was run through `evaluateRound`. Verified that rock beats scissors, scissors beats paper, paper beats rock, and all three same-move pairs return a draw.

**Result: 9/9 passed**

---

### Group 2 — Match ending logic (ACs 31-37)
The `checkMatchStatus` function was tested for every scenario described in the spec:

- 2-1 after round 3 → match over, correct winner named
- 1-0 after round 3 (two draws) → match over
- 1-1 after round 3 → match extends to 5 rounds
- 0-0 after round 3 (all draws) → match extends to 5 rounds
- 2-2 after round 5 → extends to 7 rounds
- 3-3 after round 7 → extends to 9 rounds
- 2-0 after round 2 (lead > remaining) → early end
- 0-2 after round 2 → early end for player 2
- 1-0 after round 2 (lead = remaining) → match continues
- 1-1 after round 2 → match continues
- 3-2 after round 5 → match over in extended play

**Result: 13/13 passed**

---

### Group 3 — Home screen (ACs 1-5)
Verified: both mode buttons present and visible; session strip hidden on first load; session strip appears with correct text after a match completes; Reset session score clears the strip; both buttons navigate to the names screen.

**Result: 6/6 passed**

---

### Group 4 — Name entry (ACs 6-14)
Verified: friend mode shows two name fields; bot mode hides the second field; correct placeholder text for each mode; maxlength=12 on both inputs; entering duplicate names shows the error message and disables Start; entering different names hides the error; blank player-1 field + "Player 1" in player-2 field triggers the duplicate check on resolved names; whitespace is trimmed; blank fields default to Player 1 / Player 2 / You; Start navigates to the choice screen; Back returns to home.

**Result: 13/13 passed**

---

### Group 5 — Friend mode fairness (ACs 15-18)
After player 1 picks a move, the game was checked to ensure that move never appears anywhere on the pass screen (heading, subtext, emojis) or in the player-2 instruction text on the choice screen. Tested with rock, scissors, and paper as the hidden move.

**Result: 6/6 passed**  
*(AC 19 — browser Back button — is a manual check; see below.)*

---

### Group 6 — Pass-the-phone screen (ACs 20-23)
Verified: pass screen shows the current match score with both names; tracker dots are present; Ready button text includes player 2's name; clicking Ready navigates to player 2's choice turn.

**Result: 4/4 passed**

---

### Group 7 — Bot mode (ACs 24-25)
Verified that after the player taps a move, the game goes straight to the result screen (no pass screen). Confirmed all three bot moves are possible by pinning `Math.random` to values that produce rock (0), paper (0.4), and scissors (0.8).

**Result: 4/4 passed**

---

### Group 8 — Round tracker (ACs 26-29)
Verified: tracker starts with exactly 3 dots; a player-1 win fills the dot blue (`dot-p1`); a player-2 win fills it orange (`dot-p2`); a draw fills it grey (`dot-draw`) and shows "="; default names produce "1" and "2" symbols; custom names produce the first character uppercased; unplayed rounds show empty outline dots; after extending to 5 rounds, the tracker gains 2 more dots.

**Result: 8/8 passed**

---

### Group 9 — Match scenarios end-to-end (ACs 32-38)
Full match flows were simulated through the DOM:

- 2-1 after round 3 → "See winner ✨" button shown
- 1-0 after round 3 (two draws) → "See winner ✨" shown
- 2-0 after round 2 (early end) → "See winner ✨" shown
- 1-0 after round 2 → "Next Round" shown (match continues)
- 1-1 after round 3 → extension message shown with "5"; "Next Round" shown
- 0-0 after round 3 (all draws) → extension to round 5
- Level after round 5 → extends to 7, tracker shows 7 dots, message says "7"
- Score increments correctly after each round
- Score format shows both player names

**Result: 9/9 passed**

---

### Group 10 — Result display (ACs 31, 39-42)
Verified: both choices shown as correct emoji; player-1-wins banner has `banner-p1` (blue); player-2-wins banner has `banner-p2` (orange); draw banner has `banner-draw` (grey) and text says "draw"; score is updated; extension message is a separate visible element when triggered and hidden otherwise.

**Result: 8/8 passed**

---

### Group 11 — Navigation (ACs 43-45)
Verified: "Next Round" label when match continues; "See winner ✨" label when match is over; winner screen is not shown until the button is tapped.

**Result: 3/3 passed**

---

### Group 12 — Winner screen (ACs 46-53)
Verified: heading names the correct winner; heading shows player-2 when player 2 wins; final score and round count shown; extension note appears when match was extended and is hidden when it was not; session wins increment by 1 when "See winner" is tapped and the incremented value is saved to storage; Play Again starts a new match without going to the names screen; session wins are preserved after Play Again (tested across two matches, confirmed count reached 2); Change names link is visible in friend mode and hidden in bot mode; Change names pre-fills the input fields with the current names; Change Mode returns to home and session wins remain visible on the strip.

**Result: 13/13 passed**

---

### Group 13 — Restart (ACs 54-57)
Verified: Restart button is present on both the choice screen and result screen; clicking it replaces itself with an inline confirmation ("Restart this match? Yes / Cancel"); Cancel restores the button and hides the confirmation; Yes resets the match to 0-0 with 3 tracker dots and returns to player 1's turn; session wins are not lost after a restart (tested by winning a match, restarting a second match mid-way, winning again, and checking the session total); Restart also works from the result screen.

**Result: 7/7 passed**

---

### Group 14 — Session persistence (ACs 58-62)
State was injected directly into sessionStorage before each test to simulate a page refresh. Verified:

- After any navigation action, state is saved to sessionStorage
- Session wins are saved after "See winner" is tapped
- Restoring from home → home screen shown
- Restoring from p1turn → choice screen shown with correct instruction
- Restoring from result → result screen shown with correct score (round not undone)
- Restoring from winner → winner screen shown with correct heading
- Restoring from pass screen → repaired to p1turn (p1's move cleared so player 2 never sees it)
- Restoring from p2turn screen → repaired to p1turn (same reason)
- Session wins are **not** double-incremented when the winner screen is restored from storage (they were already incremented before the original save)
- Session wins count is preserved across refreshes (tested with 3 wins in storage)

**Result: 11/11 passed**  
*(AC 62 — tab close clears sessionStorage — is browser default behaviour; no test code needed.)*

---

### Group 15 — General UX (ACs 63-67)
Automated checks:

- HTML contains no external URLs — no network requests possible (AC 66) ✓
- CSS declares `min-height: 90px` for move buttons (AC 63) ✓
- CSS declares `min-height: 52px` for primary buttons (AC 63) ✓
- CSS includes the yellow `#FEF3C7` background for the extension message, confirming it is visually distinct from the rest of the screen (AC 67) ✓

**Result: 4/4 automated passed**

---

## Bugs found and fixed

**None.** The game matched every acceptance criterion in spec.md. No changes were made to any game file (`index.html`, `app.js`, `rules.js`, `style.css`).

---

## Things you must check by hand

These five items cannot be verified by an automated script and require opening the game in a real browser.

| # | What to check | Why it needs a browser |
|---|---|---|
| AC 19 | After player 1 picks a move in friend mode, press the browser **Back** button. The move must not be revealed — either the page exits entirely or returns to home. | History API behaviour and browser Back are outside jsdom. |
| AC 62 | Close the browser tab, then reopen the page. The game should start fresh at the home screen with no previous state. | sessionStorage is cleared on tab close by the browser itself — no code path to test. |
| AC 63 | On a phone (or with browser dev tools in mobile mode), tap every button and link. Each should be comfortable to tap — nothing should feel too small. The spec requires tap targets of at least 44 × 44 px. | Rendered pixel sizes depend on the actual browser and viewport. |
| AC 64 | Ask someone who has never seen the game to open it and play a round without any explanation. The instructions on screen should be enough. | Qualitative judgement. |
| AC 65 | Open the game on a narrow phone screen and on a wide desktop window. It should look and work correctly at both sizes. | Requires visual inspection in a real browser. |

---

## Note on test harness

The only issue encountered during setup was not a game bug. `const Rules = …` inside a jsdom `eval()` call creates a block-scoped local variable that is not visible to `app.js` when it is eval'd separately. The fix — appending `window.Rules = Rules;` to the same eval string to pin it to the window object — is a test harness workaround. The game itself works correctly in a real browser where both scripts share the same global scope.
