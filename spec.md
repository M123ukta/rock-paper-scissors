# Spec: Rock Paper Scissors

## Overview

A single-device, two-sided Rock Paper Scissors web game. Two modes: play against a friend on the same device (pass-the-phone), or play against a bot. A match is 3 rounds by default; after round 3 whoever has more wins takes the match. If scores are level, the match extends by 2 rounds at a time. The match ends early if one side's lead cannot be overcome by the remaining rounds. Session match-win counts are restored after a page refresh using session storage.

---

## Screens

### Screen 1 — Home / Mode Selection

**What the user sees:**

A centred card with the game title ("Rock Paper Scissors") and two large buttons:
- **Play vs Friend**
- **Play vs Bot**

Below the buttons, if any matches have been completed in this session, a small session score strip is visible (e.g. "Alice: 2 matches · Bob: 1 match"). On first load this strip is hidden.

A **"Reset session score"** button appears below the strip whenever the strip is visible. It is hidden on first load.

**What each click does:**

| Element | Action |
|---|---|
| Play vs Friend | Goes to Screen 1b (Name Entry) in Friend mode. |
| Play vs Bot | Goes to Screen 1b (Name Entry) in Bot mode. |
| Reset session score | Clears all session match-win counts. The strip and this button hide immediately. |

---

### Screen 1b — Name Entry

**What the user sees:**

- In Friend mode: two text input fields labelled "Player 1 name" and "Player 2 name", each with placeholder text "Player 1" and "Player 2".
- In Bot mode: one text input field labelled "Your name" with placeholder text "You". The bot's label is always "Bot" and cannot be changed.
- A large **"Start"** button.
- A **"Back"** link or button to return to Screen 1.

Name entry is optional. Each field accepts up to 12 characters; the field stops accepting input at the limit. If a field is left blank, the placeholder name is used for the whole match.

When "Start" is tapped:
1. Leading and trailing spaces are stripped from each field.
2. Any field that is empty after trimming is replaced with its default name.
3. In Friend mode, if the two resolved names are identical, an inline error message appears below the second name field ("Both players need a different name") and the "Start" button is disabled until the names differ.

**What each click does:**

| Element | Action |
|---|---|
| Start | Validates names (see above). If valid: saves names, starts a fresh match (round 1, score 0–0), and goes to Screen 2a (Friend) or Screen 2c (Bot). |
| Back | Returns to Screen 1. No match is started. |

---

### Screen 2a — Friend Mode: [Name1]'s Turn

**What the user sees:**

- Round tracker: a row of dots representing the current round limit (starts as 3 dots). Each dot shows the outcome of its round using a colour and a symbol (see Round Tracker section). The current round's dot is an empty outline.
- Match score: "[Name1]: 1 · [Name2]: 0" (reflects all completed rounds).
- Instruction text: "[Name1] — make your choice. Don't let [Name2] see!"
- Three large emoji buttons: 🪨 Rock · 📄 Paper · ✂️ Scissors, each with a text label beneath.
- A **"Restart match"** button (visible but unobtrusive).

**What each click does:**

| Element | Action |
|---|---|
| Rock / Paper / Scissors | Records [Name1]'s choice (never shown until Screen 4). Transitions immediately to Screen 3 (Pass the Phone). The chosen button does not highlight or change appearance before the transition. |
| Restart match | Replaces itself inline with "Restart this match?" and two small buttons: **"Yes"** and **"Cancel"**. No modal or pop-up is shown. |
| Yes (inline) | Resets to round 1, score 0–0. Session match-win counts preserved. Returns to Screen 2a. |
| Cancel (inline) | Restores the "Restart match" button with no other change. |

---

### Screen 3 — Pass the Phone

**What the user sees:**

A full-screen cover hiding all previous content. It shows:
- A large hand-and-phone illustration.
- Heading: "Hand the phone to [Name2]"
- Sub-text: "[Name1]'s choice is locked in and hidden."
- Current match score strip: same round-win counts as shown on Screen 2a (no hint of either player's move).
- Round tracker showing completed rounds; the current round's dot is an empty outline.
- A single large button: **"I'm [Name2], ready!"**

[Name1]'s move is not shown or hinted at anywhere on this screen.

**What each click does:**

| Element | Action |
|---|---|
| "I'm [Name2], ready!" | Transitions to Screen 2b ([Name2]'s Turn). |

---

### Screen 2b — Friend Mode: [Name2]'s Turn

**What the user sees:**

- Round tracker (same state as Screen 3).
- Match score: "[Name1]: 1 · [Name2]: 0".
- Instruction text: "[Name2] — make your choice."
- Three large emoji buttons: 🪨 Rock · 📄 Paper · ✂️ Scissors with labels.
- No indication of [Name1]'s choice is visible anywhere on this screen.
- A **"Restart match"** button with the same inline confirmation behaviour as Screen 2a.

**What each click does:**

| Element | Action |
|---|---|
| Rock / Paper / Scissors | Records [Name2]'s choice. Evaluates the round (see Game Rules). Transitions to Screen 4 (Round Result). |
| Restart match / Yes / Cancel | Same inline confirmation and behaviour as Screen 2a. |

---

### Screen 2c — Bot Mode: [Name]'s Turn

**What the user sees:**

- Round tracker: 3 dots initially; labelled "[Name]" and "Bot" at each end.
- Match score: "[Name]: 1 · Bot: 0".
- Instruction text: "Make your choice."
- Three large emoji buttons: 🪨 Rock · 📄 Paper · ✂️ Scissors with labels.
- A **"Restart match"** button with the same inline confirmation behaviour.

**What each click does:**

| Element | Action |
|---|---|
| Rock / Paper / Scissors | Records the player's choice. The bot simultaneously generates a random choice independently. Evaluates the round. Transitions to Screen 4 (Round Result). |
| Restart match / Yes / Cancel | Same inline confirmation and behaviour as Screen 2a. |

---

### Screen 4 — Round Result

**What the user sees:**

- Both choices displayed side by side with large emoji and player labels:
  - "[Name1] 🪨" vs "[Name2] ✂️" (or "[Name] 🪨" vs "Bot ✂️" in Bot mode).
- A round result banner:
  - **[Name1] wins this round!** — blue background.
  - **[Name2] wins this round!** — orange background.
  - **It's a draw!** — grey background; both emojis shown with neutral styling.
- Updated match score (reflects the just-completed round).
- Updated round tracker: the dot for this round is now filled with the appropriate colour and symbol.
- If the match is not yet over and the round limit was just met with a level score: a fun extension message, e.g. **"It's level! Playing up to round 5."** shown in a distinct banner above the action button.
- If the match is not yet over: a **"Next Round"** button.
- If the match is now over (normal end or early end): a **"See winner"** button instead of "Next Round".
- A **"Restart match"** button with the same inline confirmation behaviour.

**What each click does:**

| Element | Action |
|---|---|
| Next Round | Increments round number. Goes to Screen 2a (Friend) or Screen 2c (Bot). |
| See winner | Transitions to Screen 5 (Match Over). |
| Restart match / Yes / Cancel | Same inline confirmation and behaviour as Screen 2a. |

---

### Screen 5 — Match Over

**What the user sees:**

- Large heading: "[Name1] wins the match!" or "[Name2] wins the match!" (or "[Name] wins!" or "Bot wins!" in Bot mode).
- Final match score, e.g. "2 – 1 after 3 rounds".
- If the match was extended: a brief note such as "Match went to 5 rounds."
- Round tracker showing all completed rounds with their colours and symbols.
- Updated session score strip, e.g. "[Name1]: 2 matches · [Name2]: 1 match".
- Two buttons:
  - **"Play Again"** — starts a new match immediately in the same mode with the same names.
  - **"Change Mode"** — returns to Screen 1 (Home).
- In Friend mode only: a small **"Change names"** link below the "Play Again" button.

**What each click does:**

| Element | Action |
|---|---|
| Play Again | Starts a new match (round 1, score 0–0) in the same mode with the same names. Session match-win counts preserved. Goes to Screen 2a (Friend) or Screen 2c (Bot). |
| Change names (Friend only) | Goes to Screen 1b with the current names pre-filled. Session match-win counts preserved. |
| Change Mode | Returns to Screen 1. Session match-win counts preserved. |

---

## Round Tracker

Each dot in the tracker conveys its result through both colour and a symbol, so it does not rely on colour alone.

| Outcome | Colour | Symbol |
|---|---|---|
| [Name1] / You wins | Blue | First character of [Name1]'s resolved name, uppercased |
| [Name2] / Bot wins | Orange | First character of [Name2]'s resolved name, uppercased |
| Draw | Grey | = |
| Not yet played | None (empty outline) | None |

The tracker starts with 3 dots. Two empty dots are appended each time the match extends. The current round's dot is always an empty outline until Screen 4 fills it.

---

## Game Rules

1. **Winning combinations:** Rock beats Scissors. Scissors beats Paper. Paper beats Rock.
2. **Draw:** Both sides choose the same move. The round counts; neither side scores a point. The draw is marked on the round tracker in grey with "=".
3. **Match structure:** A match is 3 rounds by default. After the final round of the current limit, whoever has more round wins is the match winner.
4. **Extension:** If scores are level after round 3, the match extends to 5 rounds and an extension message is shown on Screen 4. If still level after 5, it extends to 7, then 9, and so on. An extension message is shown each time the limit increases.
5. **Early end:** After any round, if one side's lead is strictly greater than the rounds remaining in the current limit, the match ends immediately and "See winner" is shown. For example, in a 3-round match a score of 2–0 after round 2 ends the match (lead of 2 is greater than 1 round remaining). A score of 1–0 after round 2 does not end early (lead of 1 equals, not exceeds, 1 round remaining).
6. **Bot independence:** In Bot mode the bot's choice is generated randomly after the player taps. It is never influenced by the player's choice.
7. **Fairness in Friend mode:** [Name1]'s choice is recorded before [Name2] sees the choice screen. It is never shown anywhere until Screen 4.
8. **Session persistence — one player has chosen:** If the page is refreshed after [Name1] has chosen but before [Name2] has chosen, both choices are cleared. The round is replayed from [Name1]'s turn. The round number is not advanced.
9. **Session persistence — both players have chosen:** The round result is computed and written to session storage before Screen 4 is displayed. If the page is refreshed at this point, the game resumes at Screen 4 showing the saved result. The round cannot be undone by refreshing.
10. **Session scope:** Session storage is cleared when the browser tab is closed. State does not persist across separate browser sessions or different tabs.

---

## Acceptance Criteria

### Home Screen
1. The home screen shows exactly two mode buttons on first load: "Play vs Friend" and "Play vs Bot".
2. The session score strip and "Reset session score" button are hidden on first load.
3. The session score strip and reset button appear as soon as one match has been completed and the session match-win count is non-zero.
4. Tapping "Reset session score" immediately clears all session match-win counts and hides the strip and button.
5. Tapping either mode button navigates to Screen 1b; it does not start a match directly.

### Name Entry
6. Screen 1b shows two name input fields in Friend mode and one in Bot mode.
7. Each field displays its default name as placeholder text: "Player 1", "Player 2", or "You".
8. Each name field stops accepting input at 12 characters; no error message is shown while typing at the limit.
9. Leading and trailing spaces are stripped from each field when "Start" is tapped.
10. If a field is empty after trimming, the corresponding default name ("Player 1", "Player 2", or "You") is used for the whole match.
11. In Friend mode, after trimming and applying defaults: if the two resolved names are identical, an inline error appears below the second name field and the "Start" button is disabled until the names differ.
12. The duplicate-name check applies to the fully resolved names (after trimming and default substitution), so entering "Player 1" in the second field when the first is blank also triggers the error.
13. Tapping "Start" with valid, non-duplicate names begins a fresh match (round 1, score 0–0) and navigates to Screen 2a (Friend) or Screen 2c (Bot).
14. Tapping "Back" returns to Screen 1 without starting a match.

### Friend Mode — Fairness
15. After [Name1] taps a move, the chosen move is never displayed anywhere before Screen 4.
16. Screen 3 (Pass the Phone) is shown between [Name1]'s choice and [Name2]'s choice screen on every round without exception.
17. Screen 3 contains no indication — visual or textual — of what [Name1] chose.
18. Screen 2b contains no indication of what [Name1] chose.
19. The browser Back button on Screen 2b or Screen 3 does not reveal [Name1]'s choice.

### Pass-the-Phone Screen
20. Screen 3 displays the current match score strip (round wins only, no move information).
21. Screen 3 displays the round tracker in its current state (current round dot is an empty outline).
22. The ready button on Screen 3 reads "I'm [Name2], ready!" using the actual resolved name.
23. Tapping the ready button navigates immediately to Screen 2b.

### Bot Mode — Fairness
24. The bot's choice is generated after the player taps, not before.
25. All three bot choices (Rock, Paper, Scissors) are possible on every round.

### Round Tracker
26. The round tracker starts with 3 dots at the beginning of every match.
27. Each dot uses both colour and a symbol: blue + first character of [Name1]'s name for a [Name1] win; orange + first character of [Name2]'s name for a [Name2] win; grey + "=" for a draw; empty outline for not yet played.
28. The current round's dot remains an empty outline until the round result is shown on Screen 4.
29. Each time the match extends, 2 additional empty outline dots are appended to the tracker.

### Scoring and Round Logic
30. Rock beats Scissors, Scissors beats Paper, Paper beats Rock — all 9 move combinations produce the correct result.
31. When both sides choose the same move, the result shown is "It's a draw!" in grey; neither side gains a point; the round number increments.
32. The match score increments by exactly 1 for the winning side after each non-draw round.
33. After round 3, if one side has more wins, the match ends and "See winner" is shown on Screen 4.
34. After round 3, if the score is level (including 0–0 from three draws), the match extends to 5 rounds and an extension message is shown on Screen 4.
35. The same level-score extension logic applies after round 5 (extends to 7), after round 7 (extends to 9), and so on.
36. After any round, if one side's lead is strictly greater than the rounds remaining in the current limit, the match ends immediately and "See winner" is shown; no further rounds are playable.
37. A score of 1–0 with 1 round remaining does not trigger early end (lead equals, not exceeds, remaining rounds).
38. The round number displayed always equals the number of rounds completed plus 1.

### Result Display
39. Screen 4 shows both sides' choices simultaneously using emoji and player labels.
40. The round result banner is blue when [Name1] wins, orange when [Name2] wins, and grey for a draw.
41. The match score on Screen 4 reflects the updated score after the just-completed round.
42. When an extension occurs, Screen 4 displays a fun message naming the new round limit, visually distinct from the round result banner, before the action button.

### End-of-Round Navigation
43. "Next Round" appears on Screen 4 when the match is not yet over after this round.
44. "See winner" appears on Screen 4 (instead of "Next Round") when the match is over — whether by normal end, early end, or after an extension.
45. Screen 5 is shown only when the player taps "See winner"; the game never navigates there automatically.

### Match Over
46. Screen 5 names the correct match winner using the player's resolved name.
47. Screen 5 shows the correct final match score (round wins for each side) and states the total rounds played.
48. If the match was extended, Screen 5 notes the final round limit used.
49. The session match-win count for the winning side increments by 1 when Screen 5 is shown.
50. "Play Again" starts a new match (round 1, score 0–0) in the same mode with the same names and navigates directly to Screen 2a or 2c; it does not go to Screen 1b. Session match-win counts are preserved.
51. In Friend mode, a "Change names" link is visible on Screen 5 below the "Play Again" button; it is not shown in Bot mode.
52. Tapping "Change names" (Friend mode) navigates to Screen 1b with the current names pre-filled. Session match-win counts are preserved.
53. "Change Mode" navigates to Screen 1 and preserves session match-win counts.

### Restart
54. The "Restart match" button is accessible on Screens 2a, 2b, 2c, and 4.
55. Tapping "Restart match" replaces the button inline with the text "Restart this match?" and two small buttons: "Yes" and "Cancel". No modal dialog or browser prompt is shown.
56. Tapping "Cancel" restores the "Restart match" button with no other change to the game state.
57. Tapping "Yes" resets round count to 1 and match score to 0–0, preserves session match-win counts, and returns to Screen 2a or 2c.

### Session Persistence
58. After every state change the game saves to session storage: round number, match score, current round limit, whose turn it is (including whether both players have chosen), and session match-win counts.
59. On page refresh the game reads from session storage and resumes at the saved state; Screen 1 is not shown.
60. If only [Name1] had chosen at refresh time (and [Name2] had not): both choices are cleared and the round is replayed from [Name1]'s turn; the round number is not advanced.
61. If both players had chosen at refresh time but Screen 4 had not been shown: the computed result is loaded from session storage and Screen 4 is shown with that result; the round cannot be undone by refreshing.
62. When the browser tab is closed, all session storage is cleared; a fresh load starts at Screen 1 with no saved data.

### General UX
63. All tap targets have a minimum touch area of 44×44 px.
64. A new player can understand what to do on each screen without reading external instructions.
65. The game functions correctly on a modern mobile browser and a desktop browser.
66. No network request is made during gameplay; the game works fully offline after the initial page load.
67. The extension message on Screen 4 is visually distinct from the round result banner and clearly states the new round limit.

---

## Assumptions

Small details decided without asking, for simplicity. Flag any that need changing before build.

- **Round tracker symbol for defaults.** "Player 1" and "Player 2" both start with "P", which would be ambiguous. For the default names specifically, "1" is used for Player 1 / You and "2" is used for Player 2 / Bot. For custom names the first character of the name (uppercased) is used. If a custom name's first character happens to be "1" or "2", that is fine.
- **Duplicate-name check is case-sensitive.** "alice" and "Alice" are treated as different names and do not trigger the error.
- **"Change names" on Screen 5 pre-fills the current names.** Tapping Start from Screen 1b after changing names begins a new match in the same mode; it does not return to Screen 5.
- **The inline restart confirmation appears in place of the "Restart match" button.** It stays visible until "Yes" or "Cancel" is tapped. There is no timeout.
- **Bot mode has no duplicate-name check.** There is only one player name field; "Bot" is fixed and not editable.
- **Session storage, not localStorage.** Closing the tab clears all state, satisfying the intent requirement that scores "only last for the session."
- **In Bot mode on Screen 5, "Play Again" uses the same custom player name and "Bot" as names.** No name changes are possible in Bot mode between matches without going to "Change Mode" and back.
