# Diamond Deal: Baseball Roguelike Deckbuilder — Design

Status: awaiting owner approval · 2026-12-09

## 1. Intent

A roguelike deckbuilder where you manage a baseball club through a short season and playoffs. It replaces the earlier Diamond Deal prototype (`diamond-deal/index.html`, a poker-hand Balatro reskin) entirely; nothing of its poker engine survives. Visual ideas, the store/draft flow, and the "players as collectible cards" feel may be reused.

**Why:** the owner wants a real baseball strategy game, not renamed poker. The focus is managing a game well (5 innings since v1.1, owner request): choosing risk on every at-bat and pitch, handling the pitching staff, pinch-hitting late, and building a roster across a run. Big moments (a 3-run homer, a clutch RBI) must feel great, but they are the payoff of good managing, not random luck.

**Success looks like:** a game that is fun on a phone in short sessions, where a run (start → championship or elimination) takes 1–2 hours, each game takes ~6 minutes, and players feel their roster and in-game decisions decided the outcome.

## 2. Goals, non-goals, anti-goals

Goals
- Both halves of every inning are played: the player bats and pitches.
- The team is the deck: players bring their own signature cards.
- Every at-bat offers a visible safe-versus-risky choice, on offense and defense.
- Mobile-first (portrait phone), also playable in a desktop browser.
- Charming arcade tone: alliterative, stat-hinting player names; simple, crisp pixel art.

Non-goals (for v1)
- Pitch-by-pitch simulation or ball/strike counts.
- Multiplayer, accounts, leaderboards, monetization.
- Real MLB players, teams, logos, or licensed content.
- Sound is optional polish, not required for v1.

Anti-goals (a failure even if it works)
- A game that feels like it's decided by dice: odds must always be visible before committing, and good choices must measurably improve outcomes.
- Games that drag past ~10 minutes, or runs over 2 hours.
- Copying any existing game's characters, art, names, or look (Balatro, Backyard Baseball, etc.). Inspiration in mood only.
- Blurry or tiny text on phones.

## 3. Constraints

- Free to build and host. Static site; no server.
- Must run offline once loaded and be installable to a phone home screen (PWA).
- Runs auto-save between games (and ideally between half-innings) so a run can span several sessions.
- All art is original, drawn in code from small pixel grids.

## 4. Approaches considered

1. **Single HTML file** (like the prototype). Simplest to host; becomes fragile at this game's size (~10× the prototype), and balance can't be unit-tested.
2. **Phaser canvas game.** Great for sprites and scaling, but this game is mostly menus and card text, which are clumsy and blur on phone canvases.
3. **Modular web app (chosen).** Game rules in their own tested modules; menus and cards as regular HTML/CSS (crisp at any size); one small pixel-art canvas for the field and the batter-vs-pitcher moment; PWA for install/offline; free static hosting.

Owner picked **#3**: the game is mostly menus and cards plus one animated field, and a separate tested rules engine is the only practical way to tune ~70 decisions per game for fairness.

## 5. Decided by the owner

### 5.1 Run structure
- **Team choice:** start with a scrappy, average, balanced club. **Archetype teams** unlock after winning a championship (proposals accepted: Small Ball, Bash Brothers, Pitching & Defense, Moneyball, Farm System). Each has its own starting roster and card mix.
- **Opening draft**, different every run: 2 rounds of "pick 1 of 3 players," then 1 round of "pick 1 of 3 power-up cards."
- **Regular season: 5 games.** Win 3 to make the playoffs; missing them ends the run.
- **Skipping:** after clinching (3 wins), each remaining regular-season game may be played for rewards or skipped in exchange for an extra draft pick or a payroll-cap/reward boost. (Skip only allowed after clinching: proposed and not objected to.)
- **Playoffs:** Division Series best-of-3, League Championship Series best-of-3, World Series best-of-5. Lose a series and the run ends. Max 16 games; typical run ~1–1.5 h.
- **Between games:** the **Front Office**: sign free agents, make trades, cut players, buy power-ups and **coaching** (remove a weak generic card from the deck, teach a player a new card, or improve scouting reads). Occasional trade offers appear.
- **Two money pools:** player salaries count against the **payroll cap**; **cash** earned from wins and big moments buys power-ups, coaching and trade sweeteners. Skip rewards may raise either.
- Opponents get tougher through the run and have personalities (power club, speed club, dominant ace, …).

### 5.2 Roster
- 9 starting hitters in a batting order; a **bench of up to 4** (pinch hitters, and where injured players sit to heal); pitching staff of **2 starters in rotation + up to 4 relievers**. Starting payroll cap $130M; each level-up is a $1M raise (v1.2, owner: room to add a couple of players during a run, salary decisions later).
- Every player has a position; playing out of position hurts defense.
- The draft fills open spots; later signings force cuts.
- **Cuts need cover (v1.1, owner):** a player can be cut only if someone else on the team plays his position (anyone can DH). A cut starter is replaced by that teammate.

### 5.3 Cards
- **Players bring their own signature cards** into one shared deck; cutting a player removes them. E.g. a slugger brings *Moonshot*, a speedster *Steal Second*, a crafty lefty *Backdoor Slider*.
- A card is strongest when played by its owner; some cards are generic.
- **Basic moves are always available and cost no card:** a plain *Swing* when batting, a plain *Fastball* when pitching. Cards are stronger or riskier options on top of those, so you are never stuck.
- **Hand:** you hold ~4 cards, refilled at the start of each half-inning. The shared deck holds both offense cards (swings, tactics) and defense cards (pitches, defensive calls); only cards that fit the current half can be played. (Hand size and draw details: builder tunes.)
- **Power-ups:** team-wide passive effects not tied to a player that last all run (e.g. *Juiced Baseballs*, *Analytics Dept.*, *Rally Monkey*, *Ironclad Bullpen*). Offered in the draft and sold in the Front Office.

### 5.4 The at-bat (hybrid engine)
- 5 innings (v1.1). **Key moments only (v1.2, owner):** the user decides when a runner is on 2nd or 3rd, when the batting team's best hitter is up, and in the final inning and extras; routine at-bats play themselves (a toggle lets the user manage every at-bat). About 20 decisions a game. Played cards are amplified (×1.3, owner bonus ×1.4) so each decision matters more.
- **Scouting report.** Every pitcher has a known pitch mix (e.g. "Fastball 50% · Slider 30% · Changeup 20%") and every batter a known approach mix. Before each at-bat the scouting report shows one of: an **exact read** ("Heater, up in the zone"), a **vague read** ("something hard"), or **no read** (just the pitch mix). Better reads come from player stats (e.g. a hitter's Eye), power-ups (*Analytics Dept.*), and coaching. **Reads never lie.** When the read is vague or missing, the odds bar shows the honest blended odds across the possible pitches.
- **Offense:** you see the scouting report on the pitch. You answer with a swing card. Batter stats, pitcher stats, card, and hint build a visible **odds bar** (K / Out / BB / 1B / 2B / 3B / HR), then it rolls.
- **Defense mirrors it:** the batter shows an approach ("sitting on fastballs", "choking up"); you choose a pitch.
- **Risk posture on both sides:** safe cards (Contact, Bunt, Take; pitch-to-contact) shrink K and HR and grow singles/walks/productive outs; risky cards (Power Swing, Moonshot; paint the corner, climb the ladder) grow HR/XBH *and* K (on defense: more Ks but more walks and homers allowed). Risky pitches drain stamina faster.
- Real baseball outcomes: double plays with a runner on 1st, sacrifice flies with a runner on 3rd and <2 outs, proper runner advancement, RBIs. A multi-run homer gets a special moment.
- Extra decisions you can choose to take: pitching changes, steals, pinch hitting (the replaced starter leaves the game).
- Low-stakes moments may auto-resolve; a fast-forward button exists.

### 5.5 Players, stats, luck
- Hitters: **Contact, Power, Speed, Eye, Glove.** Pitchers: **Stuff, Control, Stamina.** Speed drives steals and extra bases; Glove turns some hits into outs on defense.
- **Luck elements:** Hot/Cold streaks lasting a few games; injuries sidelining a player 1–3 games.
- **Injuries always have a fill-in (v1.1, owner):** a hurt starter swaps with a healthy bench player (preferring one at his position); if none, a free minor-league call-up at that position plays until he heals. Same for a hurt starting pitcher.
- **Player growth:** players earn XP from big moments and level up; each level-up offers a choice of a stat boost or upgrading one of that player's cards (*Moonshot → Moonshot+*).
- Each player has a hidden injury risk and streakiness rating, and a **short backstory that hints at both**, e.g. *Brandon Brawnfield: "Swings so hard he's pulled three obliques."*; *Sammy Slapper: "Hasn't missed a game since Little League."*; *Gus Gasser: "Throws 103. His elbow has opinions about it."*

### 5.6 Tone and look
- Arcade names that hint at stats, not too cheesy: *Sammy Slapper*, *Brandon Brawnfield*, *Danny Dash*, *Walker Patience*, *Gus Gasser*, *Carl Curveman*, *Ollie Ironarm*.
- Sunny backyard-arcade mood; Game Boy–style pixel art (limited palette, chunky readable sprites) rendered crisp at modern resolution with smooth animation.
- Portrait phone layout first; the game screen shows scoreboard (score, inning, outs, bases), the pixel diamond with batter vs pitcher and runners, the odds bar, and the hand:

```
┌──────────────────────┐
│ AWAY 3  ◆◇◇  HOME 4  │
│ ▲7  1 OUT            │
│   ░pixel diamond░     │
│  [Gus]  vs  [Brandon] │
│ K 38│Out 22│1B│2B│HR │
│ [Contact][Power][★]  │
└──────────────────────┘
```

## 6. Builder's calls (made here, open to the owner to change)

- **Stack:** TypeScript + Vite; plain DOM/CSS for screens; one `<canvas>` for the field, rendered at integer scale with `image-rendering: pixelated`; `vite-plugin-pwa` for install/offline; Vitest for engine tests. No UI framework needed, though a light one (Preact) is acceptable if screens get complex.
- **Code layout:** `game/engine/` (pure, deterministic given a seeded RNG: at-bat odds, base-running, game state, AI), `game/content/` (players, cards, power-ups, teams, opponents as data), `game/run/` (run, draft, front office, save), `game/ui/` (screens), `game/art/` (pixel sprite grids and renderer). The engine never touches the DOM.
- **Seeded RNG** per run so runs are reproducible for debugging and balance testing.
- **Balance harness:** an automated simulator that plays thousands of games with simple AI policies to check that safe vs risky choices have different variance with comparable expectation, that the balanced starter team wins ~50% vs early opponents, and that games average ~45–60 decisions.
- **Opponent AI** chooses pitches/approaches by simple weighted rules from game situation and its personality; its hint is shown to the player (accuracy improved by power-ups like *Analytics Dept.*).
- **Save:** localStorage, versioned schema, saved after every game and every half-inning.
- **Content size for v1:** ~40 players across positions/rarities, ~40 cards (signature + generic), ~15 power-ups, 5 archetype teams + balanced team, ~10 opponent clubs. Numbers are a starting point.
- **Repo location:** new `game/` folder in this repo; the old `diamond-deal/` prototype stays untouched until v1 replaces it.
- **Hosting:** GitHub Pages or itch.io. The installable, offline PWA is the real target; a Claude-artifact copy is a quick share link with saving where the browser allows it (storage wrapped in try/catch).

## 7. Left to the builder

- Exact odds formulas and stat scales (to be tuned with the balance harness).
- Exact card list, player list, names and backstories within the tone above.
- Money amounts, payroll cap size, prices, trade-offer logic.
- Animation details, palette, sprite designs.
- Fast-forward / auto-resolve thresholds.
