# Diamond Deal v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build v1 of the baseball roguelike deckbuilder: a mobile-first PWA where you draft and manage a club through a 5-game season and three playoff series, playing both halves of every 9-inning game one card per at-bat.

**Architecture:** A pure TypeScript engine (`game/src/engine`) with a seeded RNG resolves at-bats, base-running and game flow and never touches the DOM. A run layer (`game/src/run`) handles draft, season, playoffs, front office, growth, luck and saving. Content is plain data (`game/src/content`). UI is DOM/CSS screens plus one pixel-art canvas (`game/src/ui`, `game/src/art`).

**Tech Stack:** TypeScript 5, Vite 5, Vitest, vite-plugin-pwa, vite-plugin-singlefile (artifact build), Playwright (smoke test, preinstalled).

**Spec:** `docs/superpowers/specs/2026-12-09-diamond-deal-baseball-roguelike-design.md`

## Global Constraints

- Always 9 innings; extra innings on a tie; home team skips bottom 9th when leading; walk-off ends the game immediately.
- Basic moves cost no card: `swing` (offense) and `fastball` (defense) are always playable.
- Hand of 4 cards refilled at the start of each half-inning.
- Roster: 9 lineup hitters, bench 1–2, 2 starters in rotation, 3 relievers.
- Season 5 games, 3 wins to make playoffs; DS best-of-3, LCS best-of-3, WS best-of-5. Skipping only after clinching.
- Opening draft: 2 rounds pick-1-of-3 players, 1 round pick-1-of-3 power-ups; seeded differently each run.
- Two money pools: payroll cap (salaries) and cash.
- Scouting reads never lie: `exact`, `vague`, or `none`; odds bar shows honest blended odds.
- Hitter stats Contact, Power, Speed, Eye, Glove; pitcher stats Stuff, Control, Stamina. Scale 1–10, 5 = average.
- Original names/art only; arcade stat-hinting names; text ≥ 13px; portrait 360px wide must not scroll horizontally.
- Engine is deterministic given `Rng` seed; engine modules import nothing from `ui/`.

## Review Focus

1. Game tied after 9 → extra innings continue until a half-inning ends with a leader; walk-off stops mid-inning. (Task 5 tests.)
2. An injured lineup player with no healthy bench player → game still starts; the injured player plays with a stat penalty. (Task 8 test.)
3. Starter and all relievers exhausted → current pitcher stays in with a fatigue penalty; nothing crashes. (Task 5 test.)
4. Corrupt or older-version save in storage, or storage throwing → title screen offers a new run, no crash. (Task 10 test.)
5. Signing would exceed payroll cap or roster size → action refused with a reason string, state unchanged. (Task 9 test.)

---

## File Structure

```
game/
  package.json, tsconfig.json, vite.config.ts, index.html
  src/
    engine/rng.ts          seeded RNG (mulberry32), pick, shuffle, weighted
    engine/types.ts        shared types (Player, Card, Outcome, GameState …)
    engine/odds.ts         odds bar computation, blending over pitch mix
    engine/bases.ts        apply an outcome to bases/outs/score
    engine/game.ts         game state machine (half-innings, decisions, subs)
    engine/ai.ts           opponent choices + scouting reads
    content/players.ts     player pool (≥40) with backstories
    content/cards.ts       card definitions (basic, generic, signature, upgraded)
    content/powerups.ts    power-ups
    content/teams.ts       balanced start team, archetypes, opponent clubs
    run/run.ts             run state, draft, season, playoffs, skip rules
    run/frontoffice.ts     shop, sign/cut/trade, coaching, cap & cash
    run/growth.ts          XP, level-ups, streaks, injuries
    run/save.ts            versioned save/load
    art/sprites.ts         pixel grids + palette
    art/field.ts           canvas renderer for diamond, players, runners
    ui/*.ts                screens: title, draft, game, office, results
    ui/style.css
  tests/*.test.ts
  scripts/sim.ts           balance harness
```

---

### Task 1: Scaffold + seeded RNG

**Files:** Create `game/package.json`, `game/tsconfig.json`, `game/vite.config.ts`, `game/index.html`, `game/src/main.ts`, `game/src/engine/rng.ts`; Test `game/tests/rng.test.ts`

**Interfaces — Produces:** `class Rng { constructor(seed:number); next():number /*[0,1)*/; int(n:number):number; pick<T>(a:T[]):T; shuffle<T>(a:T[]):T[] /*copy*/; weighted<K extends string>(w:Record<K,number>):K; state():number; static from(state:number):Rng }`

- [ ] Step 1: tests: same seed → identical 100-number sequence; different seeds differ; `int(6)` always in 0..5; `weighted({a:0,b:1})` always `'b'`; `Rng.from(r.state())` continues the same sequence.
- [ ] Step 2: `npm test` → FAIL (module missing).
- [ ] Step 3: implement with mulberry32; npm scripts `dev`, `build`, `test` (vitest run), `sim`.
- [ ] Step 4: `npm test` → PASS. `npm run build` → succeeds.
- [ ] Step 5: commit.

### Task 2: Types + content

**Files:** Create `engine/types.ts`, `content/cards.ts`, `content/players.ts`, `content/powerups.ts`, `content/teams.ts`; Test `tests/content.test.ts`

**Interfaces — Produces:**
- `type Outcome = 'K'|'GB'|'FB'|'BB'|'1B'|'2B'|'3B'|'HR'`; `type Pitch = 'fastball'|'breaking'|'offspeed'`; `type Pos = 'C'|'1B'|'2B'|'3B'|'SS'|'LF'|'CF'|'RF'|'DH'|'SP'|'RP'`
- `interface HitterStats {contact;power;speed;eye;glove}`; `interface PitcherStats {stuff;control;stamina}`
- `interface PlayerDef {id;name;pos:Pos;bats?:HitterStats;pitches?:PitcherStats;mix?:Record<Pitch,number>;salary:number;rarity:0|1|2;injuryRisk:number/*0..1*/;streaky:number/*0..1*/;backstory:string;cards:string[]}`
- `interface CardDef {id;name;side:'off'|'def';risk:'safe'|'normal'|'risky';owner?:string;mult:Partial<Record<Outcome,number>>;vs?:Partial<Record<Pitch,number>>;stamina?:number;text:string;upgradeTo?:string;tactic?:'steal'|'bunt'|'ibb'}`
- `interface PowerUpDef {id;name;text;cost:number;mods:Mods}`; `interface Mods {readBonus?:number;oddsMult?:Partial<Record<Outcome,number>>;relieverFatigue?:number;homerCash?:number;rally?:boolean}`
- `interface TeamDef {id;name;lineup:string[];bench:string[];rotation:string[];bullpen:string[];style?:'power'|'speed'|'ace'|'balanced'|'contact';tier:number}`
- `CARDS: Record<string,CardDef>`, `PLAYERS: Record<string,PlayerDef>`, `POWERUPS`, `START_TEAMS` (balanced + 5 archetypes: smallball, bash, pitching, moneyball, farm), `OPPONENTS` (≥10, tier 1–4).
- Basic cards ids: `swing` (off, normal, mult {}), `fastball` (def, normal).

- [ ] Step 1: tests: every card id referenced by a player exists; every team references existing players; each start team has 9 lineup with a unique C,1B,2B,3B,SS,LF,CF,RF + DH, 2 rotation SP, 3 bullpen RP, 1–2 bench; ≥40 players; every pitcher's `mix` sums to 1; names unique; every `upgradeTo` exists.
- [ ] Step 2: run → FAIL.
- [ ] Step 3: write content. Names stat-hinting (Sammy Slapper, Brandon Brawnfield, Danny Dash, Walker Patience, Gus Gasser, Carl Curveman, Ollie Ironarm, …). Backstory wording hints at `injuryRisk`/`streaky`.
- [ ] Step 4: PASS. Step 5: commit.

### Task 3: Odds engine

**Files:** Create `engine/odds.ts`; Test `tests/odds.test.ts`

**Interfaces:**
- Consumes: types, `CARDS`.
- Produces: `oddsFor(b:HitterStats, p:PitcherStats, fatigue:number /*0..1*/, swing:CardDef, pitchCard:CardDef, pitch:Pitch, ctx:{defGlove:number; mods:Mods; ownerBonus:boolean}): Record<Outcome,number>` (sums to 1); `blend(list:{w:number;odds:Record<Outcome,number>}[]):Record<Outcome,number>`.

Model (algorithm, tuned later by Task 7): start from league weights `K 22, GB 22, FB 21, BB 8, 1B 16, 2B 5, 3B 0.8, HR 3.2`. For stat `s` (1–10) use factor `f(s)=1.12^(s-5)`. Multiply: K by `f(stuff)/f(contact)/f(eye)^0.5`; BB by `f(eye)/f(control)`; 1B by `f(contact)`; 2B,3B by `f(power)^0.6`, 3B also `f(speed)`; HR by `f(power)^1.4/f(stuff)^0.5`; GB,FB by `f(stuff)^0.3`. Fatigue multiplies hits/BB by `1+0.5*fatigue`, K by `1-0.3*fatigue`. Apply swing card `mult` (×1.25 more of its deviation from 1 when `ownerBonus`), then `vs[pitch]` as a multiplier on its hit outcomes, then pitch card `mult` (defense card's view), then `mods.oddsMult`. Glove: move `0.03*(defGlove-5)` of 1B mass into GB (clamp ≥0). Normalize.

- [ ] Step 1: tests: sums to 1 ±1e-9; Power Swing card gives higher HR and higher K than Contact card for an average matchup; contact 9 batter has lower K than contact 2; eye 9 higher BB; blend of two equal weights equals average; ownerBonus increases the swing card's HR deviation; fatigue 1 raises 1B vs fatigue 0.
- [ ] Step 2: FAIL. Step 3: implement. Step 4: PASS. Step 5: commit.

### Task 4: Base-running

**Files:** Create `engine/bases.ts`; Test `tests/bases.test.ts`

**Interfaces — Produces:** `type Bases = [string|null,string|null,string|null]` (runner player ids); `applyOutcome(bases:Bases, outs:number, batter:string, o:Outcome, speedOf:(id:string)=>number, rng:Rng): {bases:Bases; outs:number; runs:string[] /*scorers*/; rbi:number; note?: 'DP'|'SF'|'FC'}`; `steal(bases,outs,runner:1|2,speed:number,catcherGlove:number,rng):{bases,outs,success:boolean}`.

Rules: K/out +1 out. GB with runner on 1st and <2 outs → DP (2 outs) with chance `0.6 - 0.05*(speed-5)` else force at 2nd (FC). GB: runners on 2nd/3rd advance one with <2 outs. FB with runner on 3rd and <2 outs → sac fly (runner scores, RBI 1). BB forces only. 1B: everyone +1, runner from 2nd scores with chance `0.55+0.06*(speed-5)`. 2B: +2, runner on 1st scores with chance `0.4+0.06*(speed-5)`. 3B clears bases. HR all score. Runs scoring when the 3rd out is made on the play don't count (except none for these rules since outs come first). RBI excludes DP runs.

- [ ] Step 1: tests: HR with bases loaded → 4 runs, rbi 4; BB with runner on 1st → runners 1st,2nd, no run; BB bases loaded → 1 run; FB, runner 3rd, 1 out → SF run; FB, runner 3rd, 2 outs → no run, outs 3; GB runner 1st 0 outs with rng forced DP → outs 2, bases empty; 3B clears bases; K never moves runners.
- [ ] Step 2–5: FAIL, implement, PASS, commit.

### Task 5: Game state machine

**Files:** Create `engine/game.ts`; Test `tests/game.test.ts`

**Interfaces:**
- Produces: `interface Side {teamId;lineup:string[];bench:string[];pitcher:string;bullpen:string[];used:Set<string>;order:number;fatigue:Record<string,number>}`; `interface GameState {inning:number;half:'top'|'bottom';outs:number;bases:Bases;score:{away:number;home:number};away:Side;home:Side;userSide:'away'|'home';deck:string[];hand:string[];discard:string[];log:PlayLog[];over:boolean;winner?:'away'|'home';read:Read|null}`; `type Read={level:'exact'|'vague'|'none';pitch?:Pitch;family?:'hard'|'soft';mix:Record<Pitch,number>}`.
- `newGame(args:{away:Side;home:Side;userSide;deck:string[];mods:Mods;roster:(id)=>PlayerDef;rng:Rng}):GameState`
- `currentMatchup(g):{batter:string;pitcher:string;userBatting:boolean}`
- `previewOdds(g, cardId:string):Record<Outcome,number>` (blended by read)
- `playCard(g, cardId:string):PlayLog` (resolves AI side's choice, rolls, applies, advances outs/half/inning, refills hand at half start, sets `over`)
- `pitchingChange(g, relieverId)`, `pinchHit(g, benchId)`, `attemptSteal(g, base:1|2)`
- `isLowStakes(g):boolean` (bases empty, ≥2-run lead either way, inning<7) for auto-resolve; `autoPlay(g):PlayLog`.
- Fatigue: each batter faced adds `(1/ (stamina*3))`; risky pitch cards add card `stamina` extra; fatigue capped at 1.5 and applied as `min(1,f)` plus `+0.3` penalty when >1 (Review Focus 3).

- [ ] Step 1: tests: a full game with scripted `swing`/`fastball` always ends with `over` and inning ≥9; tie after 9 → inning 10 occurs (force via stub roll) (RF1); home leading after top 9 → game over without bottom 9; walk-off ends at the scoring play; hand refills to 4 at each user half start and basic cards are always playable even with empty hand; pitching change sets fatigue of new pitcher 0 and removes him from bullpen; pinch-hit replaces lineup spot and the old player cannot return; with no relievers left the pitcher keeps pitching at fatigue >1 without throwing (RF3).
- [ ] Step 2–5: FAIL, implement, PASS, commit.

### Task 6: AI + scouting reads

**Files:** Create `engine/ai.ts`; Test `tests/ai.test.ts`

**Interfaces — Produces:** `aiPitch(g, pitcher:PlayerDef, rng):{pitch:Pitch;card:CardDef}`; `aiApproach(g, batter:PlayerDef, rng):{card:CardDef}`; `makeRead(actualPitch:Pitch, mix, readSkill:number, rng):Read` where `readSkill = 0.1*eye + mods.readBonus` (exact if roll < readSkill*0.6, vague if < readSkill, else none); batter approaches shown to user on defense: `approachRead(card, skill, rng)`.

AI rules: pitch drawn from pitcher `mix`; with 2 outs and runners in scoring position picks a risky pitch card 50%; batter AI picks risky with a power stat ≥7 and ≤1 out, safe with runner on 3rd and <2 outs, else normal. Opponent `style` shifts these weights.

- [ ] Step 1: tests: over 2000 reads, `exact` reads always name the actual pitch; `vague` family always matches (fastball→hard, breaking/offspeed→soft); higher readSkill gives more exact reads; aiPitch frequency over 5000 draws within ±3% of mix.
- [ ] Step 2–5.

### Task 7: Balance harness

**Files:** Create `scripts/sim.ts`; Test `tests/sim.test.ts`

**Interfaces — Produces:** `simulate(n:number, policy:'safe'|'risky'|'mixed', seed:number):{winRate:number;avgDecisions:number;avgRuns:number;runsStdev:number}` exported from `scripts/sim.ts`; CLI prints a table for all policies.

- [ ] Step 1: tests (n=300): balanced team vs tier-1 opponent with `mixed` winRate in 0.4–0.65; avgRuns per team per game 3–6; `risky` runsStdev > `safe` runsStdev; avgDecisions per user in 40–65 with auto-resolve on.
- [ ] Step 2: run; tune Task 3 constants until PASS. Step 3: commit.

### Task 8: Run layer + growth/luck

**Files:** Create `run/run.ts`, `run/growth.ts`; Test `tests/run.test.ts`

**Interfaces — Produces:**
- `interface RunState {seed;rngState;teamId;roster:{lineup;bench;rotation;bullpen};players:Record<string,PlayerInst>;deckExtra:string[];deckRemoved:string[];powerups:string[];cash:number;cap:number;phase:'draft'|'pregame'|'game'|'office'|'over'|'champion';season:{w:number;l:number;played:number};playoffs:{round:0|1|2|3;w:number;l:number};nextStarter:0|1;draft:DraftState|null;game:GameState|null;unlocked?:string[]}`
- `interface PlayerInst {id;xp;level;hot:number /*games left, + hot, - cold*/;injured:number;cardUpgrades:Record<string,string>;statBoost:Partial<HitterStats&PitcherStats>}`
- `newRun(teamId, seed):RunState` (phase 'draft', 3 rounds), `draftPick(r, idx)`, `buildDeck(r):string[]` (all owned players' cards (upgraded ids) + deckExtra − deckRemoved), `startGame(r)`, `finishGame(r)` (record result, rewards, growth, luck, advance phase/series), `canSkip(r)`, `skipGame(r, reward:'pick'|'cap'|'cash')`, `opponentFor(r):TeamDef`, `effectiveStats(r,id)`.
- Growth: XP +1 per hit, +2 XP extra-base, +3 HR, +1 per RBI, +2 per K for pitchers' outs… level every 6 XP; level-up queues a choice `{type:'stat'|'card'}` resolved in office.
- Luck after each game: injury chance `injuryRisk*0.08` per player who played → out `1+int(3)` games; streak chance `streaky*0.25` → hot/cold 2–3 games; hot = +1 to all stats, cold = −1.
- Lineup auto-sub: injured lineup player swapped with a healthy bench player of any position (out-of-position −2 glove); none healthy → plays with −2 all stats (RF2).

- [ ] Step 1: tests: new run has phase 'draft' with 3 rounds (2 players, 1 power-up), and two seeds produce different first offers; after 3 season wins with 0 losses `canSkip` true, before false; 2 wins after 5 games → phase 'over'; DS lost 1–2 → 'over'; winning WS 3 games → 'champion' and archetypes unlocked; injured lineup with no healthy bench still yields a valid 9-man lineup (RF2); `buildDeck` drops a cut player's cards.
- [ ] Step 2–5.

### Task 9: Front office

**Files:** Create `run/frontoffice.ts`; Test `tests/office.test.ts`

**Interfaces — Produces:** `openOffice(r, rng):Office` (`{freeAgents:string[];powerups:string[];coaching:CoachOffer[];trade:TradeOffer|null}`); `payroll(r):number`; `sign(r, office, id, cutId?:string):{ok:boolean;reason?:string}`; `cut(r,id)`; `buyPowerUp`, `buyCoaching(r, offer, target?)` with offers `remove-card` (cash 4), `teach-card` (cash 6), `scouting` (cash 5, +0.1 readBonus); `acceptTrade`; `resolveLevelUp(r, playerId, choice)`. Starting cap 100, cash 5. Win +$4 cash, loss +$2, HR +$1, playoff win +$6.

- [ ] Step 1: tests: signing above cap → `{ok:false,reason:'Over the payroll cap'}` and roster unchanged (RF5); signing with full roster and no `cutId` → refused; with `cutId` → old player gone and his cards leave `buildDeck`; remove-card cannot remove basic cards; teach-card adds card id to deckExtra.
- [ ] Step 2–5.

### Task 10: Save/load

**Files:** Create `run/save.ts`; Test `tests/save.test.ts`

**Interfaces — Produces:** `SAVE_VERSION=1`; `saveRun(r, store:Storage|null)`; `loadRun(store):RunState|null`; `loadMeta/saveMeta` for unlocked archetypes. Sets serialised as arrays.

- [ ] Step 1: tests: round-trip equals; corrupt JSON → null; version 0 → null; store whose `getItem` throws → null (RF4); store null → no throw.
- [ ] Step 2–5.

### Task 11: Pixel art + field renderer

**Files:** Create `art/sprites.ts`, `art/field.ts`

**Interfaces — Produces:** `drawField(ctx, state:{bases:Bases;batterColor:string;pitcherColor:string;anim?:{kind:Outcome;t:number}})`, `playerSprite(id:string):HTMLCanvasElement` (cached, deterministic colors from id hash). 160×144 logical canvas scaled by integer factor with `image-rendering:pixelated`.

- [ ] Step 1: Playwright check in Task 13 covers rendering; here: build passes and a dev-page screenshot shows diamond, batter, pitcher, runners.
- [ ] Step 2: commit.

### Task 12: UI screens

**Files:** Create `ui/app.ts`, `ui/title.ts`, `ui/draft.ts`, `ui/gamescreen.ts`, `ui/office.ts`, `ui/results.ts`, `ui/style.css`; Modify `src/main.ts`

Screens: Title (continue / new run / team pick showing locked archetypes), Draft (3 cards, backstory visible), Pregame (lineup order drag/tap-swap, opponent scouting), Game (scoreboard + bases + outs, canvas, scouting report line, odds bar with labeled segments, hand of up to 4 + basic move, action row: Steal / Pinch hit / Bullpen / Fast-forward), Office (tabs: Free agents, Power-ups, Coaching, Trade, Roster with level-up choices), Results (series/season status, rewards, injuries/streaks), Run end. Save after each game and each half-inning.

- [ ] Step 1: manual + Task 13 smoke. Step 2: commit.

### Task 13: PWA, builds, smoke test, publish

**Files:** Modify `vite.config.ts`; Create `game/public/icon.svg`, `game/tests-e2e/smoke.mjs`

- [ ] Step 1: add vite-plugin-pwa (manifest name "Diamond Deal", portrait, theme color) and `build:single` via vite-plugin-singlefile.
- [ ] Step 2: smoke script (Playwright, 390×844 and 1280×800): new run → draft 3 picks → play a full game with first card each at-bat → reaches results screen; no page errors; no horizontal scroll at 360px.
- [ ] Step 3: run → PASS; commit; push; publish single-file build as the Claude artifact.
