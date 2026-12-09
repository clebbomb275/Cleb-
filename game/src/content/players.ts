import type { PlayerDef, Pos, Pitch } from '../engine/types';

type R = 0 | 1 | 2;
const H = (id: string, name: string, pos: Pos, s: [number, number, number, number, number], salary: number, rarity: R, injuryRisk: number, streaky: number, backstory: string, cards: string[]): PlayerDef =>
  ({ id, name, pos, bats: { contact: s[0], power: s[1], speed: s[2], eye: s[3], glove: s[4] }, salary, rarity, injuryRisk, streaky, backstory, cards });
const P = (id: string, name: string, pos: 'SP' | 'RP', s: [number, number, number], mix: [number, number, number], salary: number, rarity: R, injuryRisk: number, streaky: number, backstory: string, cards: string[]): PlayerDef =>
  ({ id, name, pos, pitches: { stuff: s[0], control: s[1], stamina: s[2] }, mix: { fastball: mix[0], breaking: mix[1], offspeed: mix[2] } as Record<Pitch, number>, salary, rarity, injuryRisk, streaky, backstory, cards });

const list: PlayerDef[] = [
  // ---- the scrappy balanced club (starting team)
  H('mack_mitts', 'Mack Mitts', 'C', [5, 4, 3, 5, 6], 5, 0, .2, .2, 'Caught every inning last year with a mitt older than he is.', ['contact']),
  H('hank_hefty', 'Hank Hefty', '1B', [4, 6, 3, 4, 4], 5, 0, .2, .4, 'Big fella, big swing, big appetite at the postgame spread.', ['power']),
  H('tommy_tidy', 'Tommy Tidy', '2B', [6, 3, 5, 5, 6], 5, 0, .1, .2, 'Never makes an error. Irons his uniform.', ['contact']),
  H('rudy_reliable', 'Rudy Reliable', '3B', [5, 5, 4, 5, 5], 5, 0, .1, .1, 'Shows up, plays hard, goes home. Every single day.', ['line_drive']),
  H('sal_scoop', 'Sal Scoop', 'SS', [5, 3, 6, 4, 7], 5, 0, .2, .2, 'Scoops anything in the dirt. Can not hit a curveball to save his life.', ['bunt']),
  H('larry_lefty', 'Larry Leftfield', 'LF', [5, 5, 5, 5, 4], 5, 0, .2, .3, 'Plays left field and only left field. Has opinions about right.', ['take']),
  H('chet_chaser', 'Chet Chaser', 'CF', [5, 4, 7, 5, 6], 5, 0, .3, .3, 'Runs down everything in the gap. Runs into the wall sometimes too.', ['steal']),
  H('ray_rifle', 'Ray Rifle', 'RF', [4, 6, 4, 4, 6], 5, 0, .2, .4, 'Strong arm, strong swing, occasionally strong language.', ['power']),
  H('doug_dinger', 'Doug Dinger', 'DH', [5, 6, 3, 5, 2], 5, 0, .2, .5, 'Was a catcher once. Nobody wants to talk about it.', ['gap_shot']),
  H('benny_backup', 'Benny Backup', '2B', [4, 3, 5, 4, 5], 3, 0, .1, .2, 'Can play anywhere. Mostly plays cards in the dugout.', ['contact']),
  P('eddie_even', 'Eddie Evenkeel', 'SP', [5, 5, 6], [.55, .25, .2], 6, 0, .1, .2, 'Never too high, never too low. Six innings, three runs, every time.', ['contact_pitch', 'curve']),
  P('lou_lobber', 'Lou Lobber', 'SP', [4, 6, 6], [.45, .2, .35], 5, 0, .1, .3, 'His fastball is a rumor. His changeup is real.', ['change']),
  P('rick_relief', 'Rick Relief', 'RP', [5, 4, 3], [.6, .3, .1], 4, 0, .2, .3, 'Warms up fast. Cools off faster.', ['paint']),
  P('biff_bullpen', 'Biff Bullpen', 'RP', [6, 3, 3], [.7, .2, .1], 4, 0, .3, .4, 'Throws hard, aims second.', ['climb']),
  P('moe_mopup', 'Moe Mopup', 'RP', [4, 5, 4], [.5, .2, .3], 3, 0, .1, .2, 'Happiest when the game is already decided.', ['sinker']),
  // ---- free-agent pool: hitters
  H('sammy_slapper', 'Sammy Slapper', '2B', [8, 2, 7, 6, 6], 14, 1, .05, .1, "Hasn't missed a game since Little League. Never hot, never cold.", ['slap']),
  H('brandon_brawnfield', 'Brandon Brawnfield', '1B', [4, 9, 2, 4, 3], 22, 2, .5, .6, "Swings so hard he's pulled three obliques. Massive power, fragile body.", ['moonshot']),
  H('danny_dash', 'Danny Dash', 'CF', [6, 2, 10, 5, 7], 16, 1, .35, .3, 'Fastest kid on every block he ever lived on. His hamstrings file weekly complaints.', ['steal_plus', 'drag_bunt']),
  H('walker_patience', 'Walker Patience', 'LF', [6, 4, 4, 10, 4], 15, 1, .1, .1, 'Once took a full-count pitch with the bases loaded on purpose. It was ball four.', ['patient_eye']),
  H('gabe_gapper', 'Gabe Gapper', 'RF', [6, 6, 5, 5, 5], 13, 1, .2, .3, "Hits ropes into the alleys like he's paid by the double. He is.", ['gap_shot']),
  H('vinnie_vacuum', 'Vinnie Vacuum', 'SS', [5, 3, 5, 4, 10], 14, 1, .2, .2, 'Hoovers grounders. Opposing coaches have checked his glove for magnets.', ['diving_stop']),
  H('tony_tater', 'Tony Tater', 'DH', [5, 8, 2, 5, 1], 17, 1, .3, .8, 'Hits taters in bunches, then vanishes for a week. Bring snacks either way.', ['sit_fastball']),
  H('cal_clutch', 'Cal Clutch', '3B', [6, 6, 4, 6, 6], 20, 2, .2, .4, 'Hits .220 in April and .400 with runners in scoring position. Every year.', ['clutch_knock']),
  H('mo_mashburn', 'Mo Mashburn', 'C', [4, 7, 2, 4, 6], 16, 1, .45, .4, 'Catches 140 games a year on the knees of a 70-year-old. Still mashes.', ['pull_shot']),
  H('pete_peskins', 'Pete Peskins', '2B', [7, 2, 6, 8, 5], 12, 0, .1, .2, 'Fouls off pitches until the pitcher cries. Leads the league in annoying.', ['foul_war']),
  H('lenny_lasers', 'Lenny Lasers', 'LF', [7, 5, 5, 5, 4], 15, 1, .2, .3, 'Line drives only. He considers fly balls a moral failure.', ['line_drive']),
  H('bertie_boomer', 'Bertie Boomer', '1B', [3, 10, 1, 3, 2], 24, 2, .4, .8, 'Most homers and most strikeouts in league history, sometimes in the same at-bat.', ['moonshot', 'swing_fences']),
  H('ricky_rocketarm', 'Ricky Rocketarm', 'RF', [5, 5, 5, 4, 8], 13, 1, .2, .2, 'Throws runners out from the warning track. Has never once hit the cutoff man.', ['cannon_arm']),
  H('scotty_scamper', 'Scotty Scamper', 'SS', [6, 2, 8, 5, 7], 12, 0, .25, .2, 'Steals bases, steals hearts, occasionally steals the team bus.', ['steal']),
  H('hugo_hitsmith', 'Hugo Hitsmith', '3B', [8, 5, 4, 6, 5], 19, 2, .1, .2, 'A professional hitter. His swing is basically a spreadsheet.', ['opposite_field', 'contact']),
  H('jake_jolt', 'Jake Jolt', 'CF', [5, 7, 7, 4, 6], 21, 2, .45, .5, 'Five tools, two working hamstrings on a good day.', ['gap_shot', 'steal']),
  H('oscar_oppo', 'Oscar Oppo', '2B', [7, 3, 5, 6, 6], 11, 0, .1, .2, 'Goes the other way so often the shift gave up on him.', ['opposite_field']),
  H('nate_ninehole', 'Nate Ninehole', 'C', [3, 3, 3, 5, 8], 7, 0, .1, .1, 'Bats ninth. Frames pitches like fine art. Pitchers adore him.', ['framing']),
  H('dusty_dinger', 'Dusty Dinger', 'LF', [4, 8, 3, 3, 3], 14, 1, .3, .7, 'Dirt on his jersey before the anthem. Homers in streaks, whiffs in bunches.', ['moonshot']),
  H('kit_contacto', 'Kit Contacto', 'SS', [8, 3, 5, 5, 6], 14, 1, .2, .2, 'Strikes out about as often as it snows in July.', ['slap', 'contact']),
  H('bo_bunterly', 'Bo Bunterly', 'CF', [5, 1, 8, 5, 6], 8, 0, .15, .2, 'Has bunted for a hit off three different aces. Proud of all three.', ['drag_bunt']),
  H('eli_eagleeye', 'Eli Eagle-Eye', '1B', [6, 6, 3, 9, 4], 18, 2, .1, .2, 'Reads spin like a book. A very boring book he loves.', ['patient_eye', 'gap_shot']),
  H('rex_ribbie', 'Rex Ribbie', '3B', [5, 7, 3, 5, 5], 17, 1, .3, .4, 'Drives in runs. Ask him about anything else and he just shrugs.', ['clutch_knock']),
  H('felix_flash', 'Felix Flash', '2B', [6, 3, 9, 4, 7], 15, 1, .4, .3, 'Steals second before the pitcher finishes his windup. Pulls a hammy every June.', ['steal_plus']),
  H('wes_wallbanger', 'Wes Wallbanger', 'RF', [5, 8, 4, 4, 5], 18, 1, .3, .5, 'Dents the outfield wall. Sometimes with the ball, sometimes with his face.', ['moonshot']),
  H('manny_mitts', 'Manny Mittsworth', 'C', [5, 4, 3, 6, 9], 13, 1, .2, .2, "Mack Mitts's cousin. Better at everything. Family dinners are tense.", ['framing', 'contact']),
  H('gil_grinder', 'Gil Grinder', '3B', [6, 4, 4, 7, 7], 11, 0, .1, .1, 'Grinds out every at-bat like it owes him money.', ['foul_war']),
  // ---- free-agent pool: pitchers
  P('gus_gasser', 'Gus Gasser', 'RP', [9, 4, 3], [.75, .2, .05], 16, 1, .5, .3, 'Throws 103. His elbow has opinions about it.', ['gas']),
  P('carl_curveman', 'Carl Curveman', 'SP', [7, 6, 6], [.35, .5, .15], 20, 2, .2, .3, 'His curveball has its own zip code.', ['twelve_six', 'backdoor']),
  P('ollie_ironarm', 'Ollie Ironarm', 'SP', [6, 6, 10], [.5, .25, .25], 18, 1, .05, .1, 'Threw 120 pitches twice this week. Feels great, thanks for asking.', ['iron_grind']),
  P('sid_sinkerman', 'Sid Sinkerman', 'SP', [6, 7, 7], [.6, .15, .25], 15, 1, .1, .2, 'Ground ball, ground ball, double play. Repeat until summer.', ['sinker']),
  P('chuck_changeup', 'Chuck Changeup', 'RP', [6, 7, 4], [.4, .1, .5], 12, 1, .1, .2, 'Throws 82 and makes sluggers look silly. Has no idea how.', ['circle_change']),
  P('knuckles_mcflutter', 'Knuckles McFlutter', 'SP', [5, 4, 9], [.1, .1, .8], 10, 1, .05, .7, 'Nobody knows where the knuckleball is going. Including Knuckles.', ['knuckler']),
  P('vic_velocity', 'Vic Velocity', 'SP', [9, 4, 6], [.7, .2, .1], 24, 2, .4, .4, 'Radar guns break around him. So do his fingernails.', ['gas', 'climb']),
  P('paulie_painter', 'Paulie Painter', 'SP', [6, 9, 6], [.45, .3, .25], 19, 2, .1, .2, 'Hits the black so often the umpires send him thank-you cards.', ['pinpoint', 'paint']),
  P('sam_slydell', 'Sam Slydell', 'RP', [7, 5, 3], [.4, .5, .1], 13, 1, .2, .3, 'One pitch, thrown sideways, forever.', ['backdoor']),
  P('cole_coldwater', 'Cole Coldwater', 'RP', [8, 7, 3], [.6, .3, .1], 22, 2, .2, .2, 'Ninth inning, one-run lead, and he is eating sunflower seeds. Relax.', ['shutdown']),
  P('lou_loogy', 'Lou Loogy', 'RP', [6, 6, 2], [.4, .5, .1], 9, 0, .1, .2, 'Faces exactly one batter a night. Gets him out. Goes home.', ['backdoor']),
  P('hank_heatley', 'Hank Heatley', 'RP', [8, 3, 3], [.8, .15, .05], 12, 1, .35, .5, 'All gas, no brakes, occasional fender bender.', ['gas']),
  P('marty_mopwell', 'Marty Mopwell', 'RP', [4, 6, 8], [.5, .2, .3], 6, 0, .05, .1, 'Mops up every blowout. Loves it. Asks for more.', ['contact_pitch']),
  P('jerry_junkins', 'Jerry Junkins', 'SP', [4, 7, 7], [.25, .35, .4], 9, 0, .1, .3, 'Throws nothing over 80. Wins anyway. Hitters hate it.', ['circle_change', 'curve']),
  P('tim_tallsworth', 'Tim Tallsworth', 'SP', [7, 5, 7], [.55, .3, .15], 16, 1, .2, .3, 'Six-foot-ten. The ball arrives before his windup finishes.', ['climb']),
  P('doc_dirtball', 'Doc Dirtball', 'RP', [6, 5, 4], [.5, .3, .2], 10, 1, .2, .4, 'Swears the ball just sinks on its own. The umpires have questions.', ['sinker']),
];

/** Minor-league call-ups: free, replacement-level, one per position. They fill in only while a regular is hurt. */
const CU = (id: string, name: string, pos: Pos, s: [number, number, number, number, number], story: string): PlayerDef => ({ ...H(id, name, pos, s, 0, 0, 0, 0, story, []), callup: true });
export const CALLUPS: Record<string, PlayerDef> = Object.fromEntries([
  CU('cu_c', 'Bucky Backstop', 'C', [3, 3, 2, 3, 5], 'Triple-A catcher. Knows every bus driver in the league by name.'),
  CU('cu_1b', 'Moose Minors', '1B', [3, 5, 2, 3, 4], 'Hits bombs in Toledo. Still adjusting to the big-league fastball.'),
  CU('cu_2b', 'Pip Pivot', '2B', [4, 2, 4, 3, 5], 'Turns two in his sleep. Hits like he is still asleep.'),
  CU('cu_3b', 'Hot Corner Hal', '3B', [3, 4, 3, 3, 4], 'Got the call at a gas station. Drove straight here.'),
  CU('cu_ss', 'Scooter Shortstop', 'SS', [4, 2, 5, 3, 5], 'Fast, smooth, nineteen. Asks a lot of questions.'),
  CU('cu_lf', 'Lefty Leftfield', 'LF', [3, 4, 3, 3, 3], 'Career minor leaguer. Thrilled to be anywhere.'),
  CU('cu_cf', 'Dash Depth', 'CF', [3, 2, 5, 3, 4], 'Covers ground. Covering the strike zone is a work in progress.'),
  CU('cu_rf', 'Rocky Rookie', 'RF', [3, 4, 3, 3, 4], 'First week as a pro. Has not stopped smiling.'),
  CU('cu_dh', 'Dutch Depth', 'DH', [4, 4, 2, 3, 2], 'Professional hitter. Professional is generous.'),
].map(p => [p.id, p]));
CALLUPS.cu_sp = { id: 'cu_sp', name: 'Spot Starter Stu', pos: 'SP', pitches: { stuff: 3, control: 4, stamina: 6 }, mix: { fastball: .5, breaking: .3, offspeed: .2 }, salary: 0, rarity: 0, injuryRisk: 0, streaky: 0, backstory: 'Eats innings. Some of them are even good innings.', cards: [], callup: true };
export const callupFor = (pos: Pos): string => (pos === 'SP' || pos === 'RP') ? 'cu_sp' : 'cu_' + pos.toLowerCase();
export const PLAYERS: Record<string, PlayerDef> = { ...Object.fromEntries(list.map(p => [p.id, p])), ...CALLUPS };
export const STARTERS_ONLY = new Set(list.slice(0, 15).map(p => p.id));
export const FREE_AGENT_POOL = list.slice(15).map(p => p.id);
