# Intent: Rock Paper Scissors

## Problem
Friends want a quick, fair game of rock, paper, scissors on a phone.
When playing by hand, people can change their move late, and it is
easy to lose track of the score.

## Users
- Anyone, with no technical knowledge needed
- Playing on a phone or laptop
- Any number of people can use the game, with two sides per match

## Goal
A fun, simple web game that keeps moves fair, decides the winner
and tracks the score automatically.

## In scope
- Choose a mode: play against a friend or a bot
- Friend mode: both players share one device and take turns.
  The first choice stays hidden until the second player has chosen
- Bot mode: the bot picks at random and never uses the player's choice
- Optional custom player names; blank names default to "Player 1", "Player 2", or "You"
- Three large buttons: rock, paper, scissors
- Show both choices, then the round result
- Show the current score, round number and match winner
- Count matches won during the session; session score restored after a page refresh
- Play again and restart buttons; separate reset button for the session score

## Out of scope
- Online multiplayer
- Login or user accounts
- Database or permanent score history

## Rules
- Rock beats scissors, scissors beats paper, paper beats rock
- A draw counts as a round but nobody scores
- A match is 3 rounds by default; after round 3, whoever has more round wins is the match winner
- If the score is level after round 3, extend to 5 rounds; if still level, extend to 7, then 9, and so on
- End the match early if one side's lead is greater than the number of rounds left in the current limit
  (example: 2–0 after round 2 in a 3-round match ends the match immediately)

## Look and feel
- Bright, playful and fun
- Large emoji buttons that are easy to tap

## Constraints
- Frontend only
- Scores stay on the device and only last for the session

## Success criteria
- Every combination of moves gives the correct result
- In friend mode, the first choice is never shown early
- The score and match winner are always correct
- It works well on phones and laptops
- A new player understands it within seconds