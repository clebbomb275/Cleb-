# Diamond Deal

A baseball-themed poker roguelike deckbuilder. It runs in any browser as one HTML file and needs no build step or server: open `index.html`.

## How it plays
- Each game you get **at-bats** (hands) and **fouls** (discards). Swing with up to 5 cards; the best hand sets base **Hits** and **Power**, scored cards add Hits, players add more. **Runs = Hits × Power.**
- A series is three games: Exhibition, Rivalry, then an **Ace Pitcher** who changes the rules. Win 8 series to take the pennant, then keep going in bonus series.
- Between games, the **Clubhouse Store** sells Players (roster of 5, scored left to right), Training Camps (level up a hand), Coaching Tips (change your cards), Packs and one permanent Stadium Upgrade per series.

| Hand | Poker name | Hits × Power |
|---|---|---|
| Bunt | High card | 5 × 1 |
| Single | Pair | 10 × 2 |
| Double | Two pair | 20 × 2 |
| Triple | Three of a kind | 30 × 3 |
| Rally | Straight | 30 × 4 |
| Team Effort | Flush | 35 × 4 |
| Bases Loaded | Full house | 40 × 4 |
| Home Run | Four of a kind | 60 × 7 |
| Grand Slam | Straight flush | 100 × 8 |
| Perfect Game | Five of a kind | 120 × 12 |

Suits: Balls, Bats, Plates, Caps. Content: 37 players, 14 coaching tips, 10 training camps, 12 ace pitchers, 8 stadium upgrades, 3 pack types.

## Free hosting
Any static host works: GitHub Pages (Settings → Pages → deploy from branch, folder `/diamond-deal` via a root link), Netlify Drop, or itch.io (upload a zip of `index.html` as an HTML5 game).
