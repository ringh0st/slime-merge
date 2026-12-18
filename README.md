# Slime Merge

A squishy physics merge puzzle built with React and Matter.js.

**Drop. Match. Merge. Don't overflow.**

- Two matching slimes merge into the next, bigger slime. There are 10 tiers, from Drip to King 👑.
- Merge again within about a second to chain a **combo**, worth ×1.5, ×2 and more.
- After a while **rocks** start dropping. They can't merge and only crack when a merge happens beside them.
- If anything stays above the dashed line for too long, the jar overflows and the game ends.

## What's in the game

- **Nicknames and Top players** (`Nickname`, `Records`): a player picks a nickname once (on the home page or on Top players); after that every game's score saves by itself under it. The home page shows the top three of all time, and Top players lists all time, the month and the week.
- **Sound** (`src/game/audio.js`): everything is made in the browser, no sound files. Soft, squishy effects with a little echo (merges sound deeper for bigger slimes and a chime climbs with each combo), and quiet, bouncy background music that is put together as it plays, so it never loops the same way twice, and picks up a little when the jar gets full. The speaker button opens two switches: Music and Sound effects.
- **Fight a friend** (`src/fight.js`, `useFight`, `Fight`, `GhostJar`): a live three-minute fight between two players who share a five-digit code. The screen shows two short jars, the friend's on top and yours under it (`FIGHT_SHAPE`: shorter, slimes at 62% size, and fierce faces with lowered brows and a grin). You watch the other jar live: each game sends where its pieces are five times a second and `GhostJar` draws them, gliding between positions. Both get the same pieces, and a combo drops rocks into the other jar. Whoever overflows first loses the round; if both last, the higher score takes it. A match is the first to two rounds. Players can send four quick reactions (emoji) that pop up on the other screen. Nothing is stored and there are no accounts: the two games talk through a Supabase Realtime channel named after the code (about 10 messages a second per fight). While developing, `?localfight` links two tabs of one browser without the server. Random matching with strangers is an idea for later, once enough people play.
- **Add to Home Screen** (`src/install.js`, `InstallHelp`): a small button at the bottom of the home page (hidden once the game runs from the home screen or as a store app) opens the steps for iPhone, Android or a computer, with an Install now button where the browser allows a one-tap install.
- **Continue a game** (`Game.serialize` / `restore`, `slime.run`): a game in progress is kept on the device every few seconds and when the game goes to the background, so a closed tab or locked phone doesn't lose it. The home page then offers Continue (and Start a new game). A daily jar can be continued only on its own day; fights can't be continued.
- **First game** (`COACH_TIPS`, `gentle`): a new player's first game shows one tip at a time in the jar (aim and drop, merge two of a kind, stay under the line, the helpers), each staying until the player has done it, and holds back special pieces and rocks a little longer.
- **Too high!** (`.overflow-warn`, `sfx.warn`): when slimes sit over the line, a ring empties and shows the seconds left, with a tick that rises, so an overflow never comes as a surprise.
- **Daily streak** (`dailyStreak`): days in a row of the daily jar. Three in a row unlock the Beanie and seven the Halo, hats nothing else gives.
- **Hiding a name** (`slime_hidden_names`): the owner can hide a name from every board by adding it to this table (the SQL file says how). There is no report button in the game.
- **Club extras**: last week's club winner wears a small crown on the club board (`slime_club_winner`), and the home page shows the club member to beat next.
- **How many people play** (`slime_days`, `countVisit`, `countGame`, `Stats`): each device is counted once a day (and once ever as new), and each finished game once; only the totals per day are stored, nothing personal. Only the owner sees them: the game's address with `?stats` at the end asks for a password, which the owner sets once in Supabase (`slime_owner`; the SQL file says how) and the server checks.
- **Home page** (`Home`): the game opens on its own page, not on a card over the jar: Play, today's daily jar with its week, and four doors (Jars, Jar club, Slime book, Records) that show where you stand. A Home button sits in the top bar on every other screen, also mid-game: leaving a game keeps what was scored (best score, goals and the boards).

- **Special pieces** (`src/game/tiers.js`, `engine.js`): now and then a **Rainbow** drops (it becomes whatever slime it touches and merges with it), a **Bomb** (pops everything close a moment after it lands) or a **Frozen** slime (can't merge until a merge happens beside it). Rocks are still there.
- **Jars** (`src/game/jars.js`, `JarPicker`): Classic, Honey (thick and sticky), Space (floaty) and the Fish bowl (round bottom, bubbles lift small slimes). A jar opens once you've scored enough points in total, over all games.
- **Helpers** (`HelperBar`): **Shake** makes everything jump, **Pop** removes the piece you tap, **Hold** puts the waiting piece aside. You start with one Shake and one Pop and earn more by scoring (the bar under the buttons fills).
- **Daily jar** (`src/daily.js`, `DailyCard`): one jar a day (UTC) with the same pieces for everyone and one try, its own board and a share button.
- **Jar club** (`src/club.js`, `Club`): a private board for family and friends, joined with a short code like `JELLY-4821`. No accounts. The menu tells you when someone in the club passes you.
- **Slime book and hats** (`src/game/goals.js`, `SlimeBook`): every slime you've made, the special pieces, and six goals that each unlock a hat. Tap an unlocked hat to put it on the bigger slimes in the jar (and on your slime on the boards).

Everything a player earns is kept on their device; only saved scores go to the server.

## Play on your phone

The game lives at **https://slime.lumipals.app** (GitHub Pages with a custom domain: a `CNAME` record `slime` → `ringh0st.github.io` at Cloudflare, DNS only, and the same name under the repository's Settings → Pages → Custom domain; `public/CNAME` holds it too). Open it on your phone, then:

- **iPhone (Safari):** Share → **Add to Home Screen**
- **Android (Chrome):** ⋮ menu → **Install app** / **Add to Home screen**

It installs with its own icon, runs full-screen and works offline.

## Native apps (iOS and Android)

The game is wrapped as a native app with [Capacitor](https://capacitorjs.com), in `ios/` and `android/`, with native haptics, a splash screen and offline play.

- **iOS / App Store:** GitHub Actions builds, signs and uploads it to TestFlight. See **[APP_STORE.md](APP_STORE.md)** for the one-time setup. The app's version shown in the store is taken from `package.json` at build time (Apple refuses a version it has already approved).
- **Android:** every push builds a test APK under *Actions → Android → Artifacts*.

After changing the web code locally, run `npm run build && npx cap sync` to copy it into the native projects.

## Controls

| Action | Touch / mouse | Keyboard |
| --- | --- | --- |
| Aim | drag / move | ← → or A D |
| Drop | release / click | Space or ↓ |
| Hold | Hold button | H |
| Pause | ⏸ button | Esc or P |

## Develop

```bash
npm install
npm run dev
```

`npm run build` outputs a static site to `dist/`. Every push to `main` deploys to GitHub Pages through `.github/workflows/deploy.yml`.

## Design

The look follows current UI trends: soft, toy-like 3D forms, frosted-glass panels, depth and light on a minimal base, and small interactive touches. The slimes are drawn on canvas with gradient shading, specular highlights, a spring-based squash and stretch, and faces that blink and follow your aim. The jar is a CSS 3D glass panel that tilts slightly toward the pointer.

## Records

After a game, players can save their score under a name and see the best of the week, the month and all time (`src/records.js`, `Records`, `SaveScore`). No accounts. The scores live in a Supabase table reached only through a few functions (world, club and daily boards); run `supabase/slime_records.sql` in the Supabase SQL Editor to set it up, and run it again whenever that file changes. Until it has been run again, the world records keep working and the club and daily boards say they aren't ready yet.

## Opening screen and version

`src/components/Splash.jsx` shows for a few seconds at every start: two slimes merge in a little jar, then the game's name, a loading bar, "A Rinimini Games production" and the version. A tap, Enter or Escape skips it. The version comes from `package.json` (`src/appInfo.js`); bump it for each release.

## Night mode

The moon/sun button at the top switches between night and light (`src/theme.js`, saved as `slime.theme`; until the player picks, the game follows the device). Styles for night go under `:root[data-theme='dark']`. The Honey, Space and Fish bowl jars have their own night looks.

## Jars

Nineteen jars (`src/game/jars.js`), each opened by total points and each with its own feel, day look and night look (`.jar-<id>` in styles.css):

- Classic, Honey, Space, Fish bowl: different pull, stickiness and bounce; the bowl is round and bubbles lift small slimes.
- **Balloon** (`isUpsideDown`): pieces are let go at the bottom, float up on strings and pile under the lid; the danger line is near the bottom ("Too low!").
- **Ship** (`rocking`): the pull leans left and right, and the jar leans on screen to match (`onTilt`, `--rz`); taps are mapped back through the lean (`toJar` in App.jsx).
- **Gumball** (`hasPegs`): three bouncy pegs. Their gaps are wider than the biggest piece that can be dropped, so nothing gets stuck on them.
- **Windy** (`hasWind`): a gust every few seconds, shown by arrows at the side a moment before, pushes everything and small pieces most.
- **Hourglass** (`hasWaist`): two bulges leave a narrow middle (wide enough for a King).

- **Magnet** (`hasMagnet`): two slimes of the same kind that are close pull toward each other (a dotted thread of light shows it).
- **Twin** (`hasDivider`): a wall down the middle makes two rooms; slimes only meet over its top.
- **Squeeze** (`squeezing`): the side walls slowly come in and go back out.

- **Arcade jars** (`isPixel`): five jars in the style of 1980s arcade games (original takes, no characters or art from any real game). They are drawn on a small hidden canvas and copied up without smoothing, so every pixel is a block (`resize(…, pixelWidth)`), under faint screen stripes, and look the same by day and night.
  - **Maze** (`hasDots`): a grid of glowing dots; every dot a slime touches is eaten for points (big corner dots are worth more) and comes back after a while.
  - **Brick** (`hasBricks`): a row of bricks; two knocks (a landing, a merge beside it, a bomb) break one for points, and missing bricks return every 8 drops where there is room.
  - **Paddle** (`hasPaddle`): a slippery bat slides from side to side and knocks landing pieces the way it is going.

  - **Line** (`hasRows`): a row filled from wall to wall for half a second clears (everything on it pops, +100 and +10 a piece); each row's line glows brighter the fuller it is.
  - **Alien** (`hasAliens`): a squad of five pixel critters marches under the line and steps down at each wall; a piece landing on one squashes it (+15), the last of a squad pays +150, and a new squad comes.

Every jar also has its own sound (`sound` in jars.js, `sfx.setVoice`): deeper in honey, echoing in space, squeaky for balloons, square arcade beeps (music too) in the pixel jars, plus a sound for each jar's own event (gust, wave, peg, bat, squeeze, zap, dot, row).

The boards show the jar each score was made in (`jar` on `slime_scores`, sent by `saveScore`).

`?alljars` on the game's address opens every jar for that visit, to try jars that aren't earned yet.

The daily jar and fights always use Classic.

## Updates reach open copies

`src/update.js` asks for `version.json` (written at build) at every start; an older copy loads the new one. Bump the version in `package.json` for each release.

## Nicknames

A new player gets a random nickname at once (`src/nickname.js`, like "HappyMochi42"), so scores reach the boards from the first game; the chip on the home page changes it. Scores saved under an earlier name stay on the boards under that name.

## When points count

Jars open by total points. A game's points are added when it ends, and also when the player goes home in the middle of it or replaces a left-open game with a new one (`bankPoints` in App.jsx; `banked` on the saved game keeps them from counting twice).

## Buttons

Jelly buttons (the block at the end of styles.css): glossy like the slimes, with a band of shine on top, a soft shade inside the bottom and a glow underneath, set by the `--jelly-*` variables per kind (`.btn`, `.btn.alt`, `.btn.ghost`). No hard edge underneath (the owner found it fake). Cards and helpers share the soft underside without the shine.

## Admin

"Admin" at the bottom of the home page (or `?stats` on the address) opens the owner's page: how many people play, behind the admin password that the server checks (`slime_owner` in supabase/slime_records.sql). The password is typed once per device.

## Rinimini Games

The studio name on the opening screen is Rinimini Games (`src/appInfo.js`). The four-squares link to all the owner's games (https://lumipals.app/) was taken off for now (1.19.1, owner's ask).

## Play-test fixes (1.5.5)

From a play-test on phone screens: Play again sits right under the result on the game-over card, above the unlocks, so it's never below the edge on a small phone, and a new hat says its name; after a daily jar it reads Play Classic. A tap during the short wait between drops is kept and dropped as soon as it's allowed (`pendingDrop` in engine.js), so no tap is lost. A brand-new player doesn't get the "What's new" card. The fight's round score reads 1 – 0 on one line. On narrow phones the name in the top bar steps aside during a game, the next slime shows as a picture only and the helpers show their word only. The nickname editor has a ✕ (and Escape) to cancel.

## Coming back for more (1.6.0)

From a play-test about whether players return (a careful player never overflowed in 400 drops, and after one look each jar was just Classic with a twist):

- **Heat** (`HEAT`, `heatAt` in engine.js): a game gets harder as it goes. The first 40 drops are as before; then every 30 drops the heat rises a step (up to 6): rocks come more often, bigger slimes drop, bombs get rarer and the helpers fill more slowly. A flame chip in the jar shows the heat and a line says what each step brings (`HEAT_NOTES`). Fights stay at heat 0. Measured with a bot that plays carefully: games now end after about 140–240 drops (was 290–1,200), a few tense minutes.
- **Jar stars** (`JAR_STARS`, `jarStarsOf` in goals.js): three stars in every jar (score 1,000, make a Mochi, score 3,000), shown on the jar tiles and celebrated on the game-over card; 6, 18 and 36 stars unlock three new hats (Star clip, Sprout, Wizard hat). Counted in normal games, not the daily jar or fights (`jarBest`, `jarTop` on the saved life).
- **What's next** (`NextUnlock`, `nextJarProgress` in jars.js): a bar to the next jar on the home page and the game-over card, where this game's part grows in; once every jar is open, the hat goal closest to done.
- **The daily jar pays** (`dailyBonus` in daily.js): jar points every day, 300 and 100 more for each day in a row up to 700; the daily card says today's and tomorrow's.
- Restart on the pause card asks once; outside a game the Next spot is empty; the "Score 5,000" hat goal is now 4,000 (games are shorter); "What's new" tells returning players (`NEWS_VERSION` 2).

## A reason to play every day, for months (1.7.0)

From a play-test of a month of play (round 1: the goals ran out after about 65 games):

- **Line jar fixed** (`ROWS` in engine.js): rows clear harder as the heat rises, at most once every 8 drops, and each clear drops 2 rocks; a careful player's game used to never end. Every jar now ends after about 135–220 careful drops.
- **Daily jar in a different jar every day** (`jarForDay` in daily.js, seeded by the day, never the same two days running, locked jars too as a taste).
- **Daily tasks and goo** (`src/game/tasks.js`, `TodayTasks`): three tasks a day (score, make a slime, crack rocks, combo, games, rainbows, play a jar), 30/30/40 goo and 50 more for all three; the daily jar pays goo too (`dailyGoo`).
- **Slime shop** (`src/game/shop.js`, `SlimeShop`, `src/looks.js`): palettes that repaint every slime (`paintTiers`) and face extras (`FACE_ART` in draw.js), bought with goo, worn at once; only for show.
- **Player level** (`src/game/level.js`, `LevelBar`): endless; 100 points = 1 XP, level n needs 50 + 10n XP; every level up pays 40 goo (150 every fifth).
- **Six stars per jar** (`JAR_STARS`: + score 4,500, make a King, score 6,000; 102 in all) and six new hats (Bunny ears, Cap, Tiara at 54/72/90 stars; Pirate hat and Golden crown for 14 and 30 days of the daily jar).
- **Golden slimes** (`GOLDEN_CHANCE` in engine.js): about one drop in 250; golden merges are worth double and pass the gold on; ten to collect in the Slime book, 30 goo for each first find.
- **Challenge a friend** (`src/challenge.js`): every game has a seed; the game-over card shares a link (`#c=seed~jar~score~name`); the friend plays the same slimes in the same jar with the score to beat in the jar, then can send it back. No server.
- **Best per jar** (`jarBest`): the HUD and "New best" judge each jar on its own.
- New hats are worn at once; a new jar on the game-over card is one tap from being played; old lines (heat, new slime) don't carry into the next game; the daily card doesn't ask for a streak hat already won.
- The server's hat list has the new hats: **run `supabase/slime_records.sql` again** so they show on the boards.

## Rinimini Games accounts (1.8.0)

One sign-in for all of Rinimini's games (owner's call; the same Supabase project and Google/Apple sign-in as Lumipals). Optional: guests play as before. `src/account.js` (`useAccount`, `signIn`, `syncSave`, `pushSave`), `Account.jsx`, a chip under the nickname on the home page. Signed in, the phone's progress (`SAVE_KEYS` in `src/game/saveMerge.js`: life, best, goo, shop looks, hats, stars, golden slimes, daily days, tasks, level, name) is combined with the account's copy (`combineSaves`: the higher of each count, sets joined, goo never summed) and saved after every game and purchase to `slime_saves` (`supabase/slime_accounts.sql`, one row per player, row-level security). A Lumipals nickname becomes the name here too. Not in the store apps yet (their sign-in needs the app's own return link).

Setup (once): run `supabase/slime_accounts.sql`; in Supabase, Authentication → URL Configuration → Redirect URLs, add `https://slime.lumipals.app/**`.

## The tab bar (1.9.0)

Owner's ask: the home page held everything. A floating bar at the bottom of the pages (`TabBar`): Play (home), Jars, Shop, Book, Top, in the slime style: frosted glass, the tab you're on sits on a glossy jelly blob that squishes into place and its picture hops; the Play tab is a real little slime. A dot says something waits: Shop when a look can be bought with the goo held, Book when a new hat or golden slime came, Jars when a new jar opened (`slime.seenTabs`). The bar hides in a game, a fight and on the game-over card. Pages reached from a tab have no Back (the bar is the way around); reached from a game-over card they keep it. Home is shorter: Play, level, next jar, today's tasks, Fight a friend, the daily jar. The Top tab switches between the world board and the jar club, with the Rinimini Games account under it (`TopSwitch`).

## The Jars page (1.9.1)

Owner's ask: make it nicer. A big card for the jar picked (`JarPicker`): its look with slimes bobbing, its best, its six stars written out (earned ones gold), and Play; a locked jar shows a bar and how many points open it. Tapping a jar picks it there (and for Play on the home page) and scrolls up to the card. Under it two shelves, Jelly jars and Arcade jars, three across, each with its star dots; locked jars a small bar; the next one to open glows with "Next!".

## Round 2 fixes (1.9.2)

From the second month-long play test: the 30-day streak hat can really be reached (daily scores are kept for 400 days, not 60), the big slimes in the Gumball jar no longer wedge on the pegs (pegs only touch slimes up to Grape size), the game-over "Best" for the daily jar compares with earlier daily games, Home shows this jar's best, golden slimes are rarer (1 in 250) and pass their gold on only sometimes, the game-over card shows three reward lines and a "+N more" button, and once every jar is open the daily jar pays goo instead of jar points.

## A reason to come back every week (1.10.0)

From the second month-long play test ("a month in, everything was bought, every jar was open, and nothing new came"):

- **Seasons** (`src/game/season.js`, `SeasonCard`, `SeasonTrack`): four weeks each, with a free track of 30 steps. Season stars come from every game (1 per 1,000 points), each task, the daily jar, the week's tasks and chest; 15 stars make a step. Steps pay goo, two streak freezes, and the season's own looks (a hat at 5, a face at 10, a hat at 15, colors at 20, the big crown at 30). Four themes take turns (Snow, Bloom, Sunny, Harvest), so each comes back after 16 weeks; a look already owned pays goo instead. Past step 30, every step pays goo. A child playing about 3 games a day reaches the crown in about 25 days.
- **Weekly twist** (`src/game/twist.js`, `TwistCard`): one jar a week with something different (Floaty, Bouncy, Rainbow week, Gold rush, Tiny drops, Boom week). Play it as often as you like; it keeps the week's best and gives twice the season stars. Twist scores aren't saved to the boards (the jar plays differently).
- **Week tasks** (`src/game/weekly.js`): seven a week next to today's three (Today / Week tabs), 40 goo each, and a chest for all seven (300 goo and a streak freeze). Today's tasks now grow with the player's level.
- **Streak freezes** (`spendFreezes` in `src/daily.js`): a missed daily jar no longer ends a streak when a freeze is held; it's used by itself and the home page says so. You get one every 7 days in a row, from the week's chest and from the season, or buy one for 300 goo. You can hold up to 3.
- **The shop changes every week** (`weeklyShelf` in `src/game/shop.js`): six looks from a pool of 42 (colors, faces and now hats, 150–1,500 goo), picked from what the player doesn't own yet. "My looks" holds everything owned, including hats, to wear.
- **Jar ranks** (`JAR_RANKS` in goals.js): Bronze, Silver, Gold and Crystal at a best of 7,000, 8,500, 10,000 and 12,000 in a jar. Each shows as a frame on the jar's tile and pays goo once.
- **How to play, in pictures** (`HowToPlay`, `DemoJar`, `src/howtoScenes.js`): six little jars that play themselves (slide and drop, same + same, combos, the line, rainbow and bomb, the King) with a few words each. It opens by itself the first time; afterwards the "?" at the top opens it again.
- Bigger text across the game, and nothing runs off a 320-pixel phone.
- The Admin link is gone from the home page (`?stats` still opens it).
- Run `supabase/slime_records.sql` again so the new hats show on the boards.

- 1.10.1: a palette's picture (three slimes) overlaps a little and stays inside its shop tile (owner's screenshot: the slimes poked out of the tiles).

## A calmer game-over card (1.10.2)

The owner: the card scrolled, was narrow, had too much text and too many round buttons.

- The card now sits over the whole screen, so it is wide and never scrolls, even on a short phone.
- It shows the score with the biggest slime beside it, one quiet "New best" line and Play again.
- What the game brought is a small grid of square tiles, each a picture and a number (words only in the labels, for screen readers and a long press). A new jar or a season prize can be tapped to go there.
- Home, Top players and Challenge are plain links along the bottom.
- The level bar, the next-jar bar and "Saved as" are no longer on the card; the level bar and next jar are still on the home page.
- The Today / Week tabs and the shop's tabs are underlined words instead of pills, and "How to play" on a new player's home page is a link.

Fixes from the third play test:
- "Play a game in the X jar" now counts a daily jar or twist game played in that jar.
- A twist game left open from an earlier week counts as a plain game, not as this week's twist.
- A freeze earned while already holding 3 pays 100 goo instead of vanishing.
- When a streak ends because more days were missed than there were freezes, the home page says so once.
- Signing in on two devices can't bring back a freeze already used.

## A slimy Play button (1.10.3)

The owner asked for "something slimy" on Play (`SlimyButton`): the button breathes and wobbles like jelly, three drips hang from its bottom edge and let drops fall, and bubbles rise inside it (the eyes it had first were taken off: the owner didn't like them). A press squishes it flat, and it boings back for a moment before the game starts. With reduced motion it stays still.

- 1.10.5: Play is a slimy soda (owner: "like the button is a soda with colorful bubbles"): colorful fizz in the slimes' colors rises inside it and small bubbles float up out of the top and pop.
- 1.10.6: on the home page the level is one slim bar from this level's number to the next (no badge or "84/120"), and the season card is a short path of the next five steps with their prizes, a ring round the next one filling with stars, and the days left (no big "STEP 0" box).
- 1.10.7: no colored band down the season card's side (owner).
- 1.10.8: goo is a gold coin with a slime drop stamped on it and a drip off its edge (`GooIcon`), instead of the green drop (owner); goo amounts are in the coin's gold.
- 1.10.9: buying something with too little goo no longer does nothing: the button looks paler and shakes, and a card says how many more coins are needed, shows a bar of how close you are, and has "Play to earn" (owner).
- 1.10.10: the owner's admin page (`?stats`, after the password) has a Testing button that adds 1,000 goo on that device (and the signed-in account).

## Goo for real money (1.11.0)

The owner asked for goo packs like Lumipals' diamonds: €0.99 for 1,000 goo, €4.99 for 6,000 and €9.99 for 13,000 (`src/purchases.js`, "More goo" in the shop). They go through the same checkout and payment webhooks as the Lumipals diamonds (the prism repository: `create-checkout`, `supabase/slime_goo.sql`, and the "Slime Merge goo" section of PAYMENTS.md for the setup). Goo is only for looks.

- **Who can buy:** a signed-in player on the website, and anyone in the iPhone app through Apple's in-app purchases (1.33.0, `src/applePurchases.js`, setup in APP_STORE.md): signed in, the shared `apple-purchase` function checks the purchase with Apple and adds it to the same goo bought; a guest's goo stays on the phone. Children (the age question) never see the packs. The Android app doesn't sell goo yet.
- **Where the goo is kept:** the server keeps each player's goo bought as a running total, and only the payment webhook can raise it. The game adds whatever it hasn't seen yet (`slime.gooBoughtSeen`), so a purchase arrives once on every device, and a refund is taken back.
- **After paying:** coming back from the checkout shows a thank-you card that waits for the goo to arrive.
- **Before buying:** a note asks children to ask a grown-up first.

## Nicknames belong to their first owner (1.12.0)

Owner's bug: anyone could change their nickname to "Rinny" and show up on the boards as her. Now a name belongs to whoever took it first (`slime_names` in `supabase/slime_records.sql`):

- **The key:** each device has a secret key (`nameKey` in `src/records.js`), and a signed-in account shares one key across all its devices (account.js moves a device's names to the account's key). The server stores only the key's SHA-256.
- **Claiming:** a name is claimed when it's picked, or with the first score saved under it.
- **A taken name:** picking a name someone else holds says "That name is taken. Pick another one." A score can't be saved under someone else's name, not even by an older copy of the game.
- **When the game opens:** it checks the player's own name, and the name chip turns pink and asks for a new name if someone else got it first.
- **Limits:** one owner holds up to 10 names (the oldest is let go), so nobody can hoard names. Names compare without capitals or extra spaces.
- **Setup:** run `supabase/slime_records.sql` again for this. Until then names work as before.
- 1.12.1: when a goo pack can't be bought, the shop shows the checkout's own reason (not signed in, a pack without a price yet, payments not set up) instead of a general line.

## Fitting every player (1.13.0)

From the third month-long play test (month 1: 6/10):

- **Tasks fit how the child really plays** (`src/game/habits.js`): the last week's games (games on a day they play, their median score, their usual biggest slime) size today's three tasks and the week's seven. A task never asks for more games than the child usually plays, plus one, and the first task of the day is always the easy one. A week started late is shorter, so the first chest can still be won.
- **Seasons:**
  - The track has 25 steps, with the crown at 25 and 15 stars a step.
  - A player behind the season's pace earns **double stars** until they catch up (`isBehind`).
  - In the month simulation, a child playing 2 games a day reaches the crown on about day 24, 3 games a day on about day 18, and a keen player on about day 11.
  - After the crown, every step pays goo and every fifth step pays four times as much.
- **Weekly twists:**
  - Twist specials thin out as the heat rises, so Boom week and Rainbow week games no longer run for 15 minutes.
  - Gold rush always passes the gold on.
  - Four new twists: Heavy week, Slippery week, Sticky week and Big drops (ten in all).
- **Jar ranks** are for games played in a jar: Bronze at 10, Silver at 25, Gold at 50 and Crystal at 100 (`life.jarGames`). Every child can reach them.
- **The shop:** looks from a theme whose season has been come to the weekly shelf too, at a goo price. The crowns stay track-only.
- **Home** puts the daily jar and the weekly twist right under Play.
- A new player who closes the how-to-play demo with ✕ goes straight into their first game.

## Winter look (1.13.1)

From 20 November to the end of February (`src/winter.js`; `?winter` or `?nowinter` forces it for a look):

- Snow falls softly over the background (`Snowfall`), under a cool icy tint.
- Play is frozen: icy blue, a lumpy cap of snow on top, icicles where the drips hang, frost with a glint that sweeps across, and snowflakes drifting past.
- With reduced motion the snow is hidden and the button stays still.

## Changing a nickname renames you on the boards (1.13.2)

Owner: after changing her nickname the boards showed her old name in second place and the new one in ninth, as two players. Now changing a nickname (`slime_rename` in `supabase/slime_records.sql`, `renameTo` in `src/records.js`) claims the new name, moves every score under the old name to it, and lets the old name go. Only the old name's owner can move its scores, and a new name someone else holds is refused as before. Run `supabase/slime_records.sql` again for this.

## Unique, friendly nicknames (1.13.3)

Owner: names must be unique and never rude or political ("like nazis or free palestine").

- **Unique:** every name belongs to one player (since 1.12.0, `slime_names`). A name the game picked for a new player is swapped for another if someone already has it.
- **Friendly:** the blocked lists in `src/nameRules.js` cover swearing and sexual words, slurs and hate, violence and terror, and politics, wars and causes on any side (Nazi, Free Palestine, Israel, Ukraine, Trump, ISIS…). They also block pretending to run the game ("Admin", "Official").
- **How it's checked:** word parts are matched anywhere in the name, after lowercasing and reading look-alike digits as letters ("N4zi"). Short words are matched only as whole words ("TrumpFan" is blocked, "Trumpet Star", "Peacock", "SkillMaster" and "Crisis Cat" are fine).
- **Where it's checked:** the server runs the same lists (`_slime_check_name` in `supabase/slime_records.sql`). `npm test` checks the examples and that the game's and the server's lists match. Run slime_records.sql again for this.

## Renaming can't take someone's place (1.13.4)

Owner's bug: renaming to a name already on the Top board took that name, and that player vanished from the list (their scores and hers merged under one name). Now:

- **A name on the boards is someone's** even before its owner has played since names got owners. Picking it or renaming to it is refused; only the game claiming the name its own device has been playing under takes it (`p_adopt` in `slime_claim_name`, `_slime_claim`).
- **Every score remembers who made it** (`slime_scores.owner_hash`), so a rename moves only the player's own scores. The old ones from before names had owners move too, when the old name is theirs.
- **Changing only capitals or spaces** moves the player's scores to the new spelling.
- **Offline,** a new name can't be checked, so it isn't changed.
- **Testing:** twelve cases (renaming onto a board name, picking it, saving under it with or without a key, the real owner adopting it, renaming a name that isn't yours) were checked on a test database.
- **Setup:** run slime_records.sql again.

## Ready for the App Store, and names made clear (1.14.0)

- **Checking a name while you type** (`Nickname`, `slime_names_free`): after a short pause the form says whether the name is free (green ✓, "Rini is free!") or someone else's (pink ✗, "Bob is someone else's name."; Save is off). A taken name brings up three free names like it ("Bob Star", "Bob 27"…), one tap each. A chip that turns pink because someone else got the name opens the same suggestions.
- **Reporting a name** (App Store rule for things players make): tapping another player's name on a board offers "Report ✕" (nothing shows until then, owner: the flags on every row looked odd). Each player can report a name once and not their own. Three different players' reports hide a name from every board at once. The owner sees reported names on the admin page (`?stats`) and hides or shows each (`slime_report_name`, `slime_reports`, `slime_moderate`).
- **Privacy policy** (`public/privacy.html`) rewritten to say what the game really keeps:
  - public nicknames and scores, the random device key, anonymous daily counts, live fights, reports;
  - the optional website account and goo purchases (Stripe);
  - children, deleting your data, and contact details.
- A "Privacy" link is at the bottom of the home page.
- **APP_STORE.md:** the App Privacy answers are corrected (gameplay content, a random user ID, anonymous usage counts, all not linked to identity and not used for tracking), and the age rating and category advice is updated (not the Kids category).
- **Tested end to end:** 22 checks in two browsers against the real SQL on a test database (renaming to a board name, capitals, a suggestion, back to the old name, playing after, another player trying the name, an unfriendly name, a direct call, a reload), plus reporting.
- **Setup:** run slime_records.sql again.

## The Snow jar (1.15.0)

The owner asked for a Snow jar ("be creative"). It opens at 45,000 points, between the Hourglass and the Magnet (`hasSnow`, `SNOW` and `snowfall` in engine.js):

- **Icy floor:** everything slides.
- **Snowflakes** drift down through the jar with a sway. A slime that touches one catches it: ❄ +15, and +5 more for each one caught within 3 seconds of the last, up to +45.
- **Snow globe:** every 26 seconds the jar gives a shake. Everything jiggles a little and a flurry of flakes swirls in.
- **Looks:** snow piles on the floor of the jar, and the jar is frosty blue with snow on its rim.
- It is not one of the daily jars (`DAILY_JARS` keeps the first seventeen, so days already picked don't change).

## Staging: trying changes before players see them

New work goes to the **`staging`** branch first. Every push there publishes a test copy at **slime.lumipals.app/staging/** (`staging.yml` asks `deploy.yml` on `main` to run, since only `main` may publish the site; each run builds the real game at the root and the staging branch under `/staging/`). When the owner says "ship it", staging is merged into `main`, which publishes it to players.

- **Its own area of the database:** the test copy uses the real game's Supabase project (the free plan allows two projects, owner's choice) but its own schema, `slime_dev`, with the same tables and functions (`supabase/dev/slime_dev.sql`, made from the files in `supabase/` by `npm run dev-sql`; run it after changing any of them). Every call asks for that schema (`Content-Profile`, `API_HEADERS` in records.js), and its Arena channels start with `dev-`, so test scores, names, reports, Insights and matches never mix with the real ones. The schema must be listed under Project Settings → Data API → Exposed schemas.
- **Its own memory on the phone:** storage keys start with `staging:` (`src/stage.js`, `storage.js`), so playing the test copy never changes the real game's save on the same phone.
- **Says so:** a TEST label on every screen, "TEST ·" in the tab title, kept out of search results, no offline worker, and no sign-in or goo for money (those are set up only for the real game).
- **Phone apps:** TestFlight (and Google Play's internal testing) is their test stage; the iOS and Android builds come from `main`.

## The Slime Arena: Slime Attack (1.22.0)

The owner didn't like the 10-second turns in one shared jar (1.16.0) and picked **Slime Attack** from three ideas (`src/arena.js`, `src/useArena.js`, `components/Arena.jsx`). Both players play at the same time, each in their own jar, with the same slimes in the same order (one seed).

- **Rocks:** every bigger merge throws rocks into the other player's jar (`rocksFor`: one for a Puff or a Butter, two for a Gloop or a Mallow, three for a Mochi, four for a King, one more in a combo of 3+). Rocks wait 3 s with a warning over the jar ("🪨🪨 coming!" and a bar), then fall in (`throwRocks` in engine.js). A merge of your own while they're on the way knocks them back first (`meetRocks`); a rock cracks when a merge happens beside it, as in Classic.
- **The end:** whoever's jar overflows first loses (no second chance in the arena). From 100 s every throw counts double ("Fever!", `FEVER_MS`), so a match ends in a few minutes.
- **Watching:** the other player's jar shows small and live beside their score (GhostJar, a picture of their jar 5 times a second with their score).
- **Finding a player:** **Quick match** pairs players waiting in the arena's lobby (Supabase Realtime presence), or **Play a friend** shares a five-digit code.
- **Rewards:** a win pays 30 goo. Every match's score counts toward the level. The weekly arena board gives 3 points a win and 1 a draw, and starts over every Monday. The next week, the top three get 150, 100 or 50 goo and the **Champion laurel** hat (`slime_arena_result`, `slime_arena_board` and `slime_arena_prize` in slime_records.sql: a match counts once per player, under a name they own, at most 40 a day).
- **Testing:** `?localfight` on the dev address links two tabs of one browser without the server (a match, rocks landing, an overflow ending it on both tabs, and a rematch were played this way).

Also from the fourth play test (month 1: 6.5/10):
- **Twists:** every block of ten weeks shows each twist once, in a shuffled order, never the same twist two weeks running.
- **Weekly tasks:**
  - The King task is now a big slime the child can really make (a King only for children who make them).
  - A week of two days or less leaves out the hard kinds.
  - "on a day" when the count is one.
- **Daily tasks:**
  - Rocks, rainbows and combos are sized from the child's own games (about one and a half games' worth).
  - There are new tasks to play today's daily jar and the weekly twist.
- **Jar ranks** count every game played in a jar (the daily jar and twists too), at 5, 15, 40 and 100 games.
- **Seasons:**
  - The season card shows ★×2 while catching up, and the right goo past the crown.
  - The game-over card names the new hats and looks.
- **Smaller fixes:**
  - Tiny drops lets Jellies drop from heat 3, so a game doesn't run twice as long.
  - A lost streak counts every missed day.
  - A new player's expected score is 1,500.
- Run slime_records.sql again.
- 1.16.1: the bottom bar is Play · Jars · Shop · Arena · Top (owner): the Arena has its own tab, and the Slime book moved into the Jars tab, with two tabs at the top (Jars | Book, `JarsSwitch`). The bar steps aside while an arena match is on.
- 1.16.2 (owner):
  - The bottom bar has Play in the middle: Arena · Jars · Play · Shop · Top.
  - A person button at the top opens the player's own page (`MePage`): their slime, the nickname, level, games and best, and the Rinimini Games sign-in. The nickname and sign-in chips left the home page; a taken name still shows a pink chip there that opens the page.
  - Music and sound effects are two buttons of their own in the top row, dimmed when off.
- 1.16.3 (owner: after turning the phone on its side and back, the bottom bar's buttons stopped working): the bar is centred with margins instead of a transform, it is drawn afresh each time the phone turns (`turns` in App.jsx), and the page no longer grows its text when turned (`text-size-adjust`). An iPhone could keep a fixed, transformed bar's old touch area after turning.
- 1.16.4 (owner saw the server's "schema cache" error on the Arena board): a board that can't load says so in plain words (`boardTrouble` in records.js), never the server's message. The Arena board itself needs slime_records.sql run again on the server.
- 1.17.0 (owner: "why is everything so small? it's a game app"; the jar picture was white on white; the Shop's red dot never went away):
  - Everything bigger: every small text grew about a sixth, the top buttons are 48px (46 / 42 / 38 on narrower phones), the bottom bar is taller with bigger icons, and cards and pages are up to 480px wide. Checked at 430 and 320px wide with nothing spilling sideways.
  - The picked jar stands on a little colored stage with a floor, drawn as real glass with a lid and a shine, with bigger slimes (they shrink to fit on narrow phones). The small jar pictures are tinted glass, so the plain jar is never white on white.
  - The Arena's three facts are bigger and shorter ("10s a turn"). In a game, the name in the top row steps aside up to 460px so all the buttons fit. The streak freeze offer is one short line with a compact price.
  - The Shop's red dot shows only for a new week's shelf with something affordable, until the Shop is opened (`seen.shelf`); before, it stayed whenever there was enough goo.
- 1.17.1 (owner):
  - Turning the phone on its side and back still left the bottom bar dead on her iPhone. Now the page is pinned to the screen (`body` fixed), so it can't be left scrolled; after a turn the game sets it straight four times as the turn settles (no scroll, no leftover zoom) and redraws the bar.
  - The report flags are gone from the boards: tapping another player's name offers "Report ✕".
  - The owner page (`?stats`) has "Open every jar" for testing on that device (`slime.allJars`); points and progress stay as they are.
- 1.17.2 (owner): the small notes under a card (`.hint.always`, like the Arena's "3 points a win…") are centered, and a board with nothing on it yet no longer keeps a tall empty space.
- 1.17.3 (owner: joining an Arena game stayed on "Joining…" and nothing happened):
  - A race: when the host heard the other player's hello a moment before its own channel said it was open, it never started the match, and both waited for ever. The host now starts once it is both open and has heard the other player, in either order (`hostStart`), and a player still waiting keeps saying hello, so a start that got lost is sent again with the time left.
  - Joining has time limits with a clear word instead of waiting for ever: no connection in 10 s ("Couldn't reach the arena"), a code nobody is waiting on in 12 s ("Nobody is waiting with that code"), and a quick-match player who never answers (a tab left in the background) is passed over and the search goes on (`skip` in `findMatch`).
  - The screen says what is happening: Connecting…, Joining… (a code) or Found a player!
- 1.20.0 (retention round 5 on 1.19.1: 8 / 7 / 6.5, 7.5 for day 2 from December 1):
  - **The week's "Make a …" task works** (`afterGame.js`): the biggest slime of the game was never passed to it, so it stayed 0/1 and the week's chest (300 goo, a freeze, season stars) could not be won in most weeks since 1.16.0. A test covers it.
  - **Second chance** (`rescuePrice` in shop.js): 200 goo, 100 more for each one already taken that day; "No thanks" is the button focused first, not "Clear the top"; the card shows the goo before and after; it covers the whole screen outside the jar (at 320×568 the jar cut it off) and drops its little picture on short screens.
  - **Starry Night**: the danger line is a light cream line on the painted sky (it couldn't be seen until it turned red).
  - **Boards**: the jar goes on a small line under the name (names shrank to one letter at 320 px), and Report asks first on a line of its own ("Is this name rude or unkind? Report it / No"), so a child can't report a friend by one tap.
  - **Arena**: after 15 s of quick match with nobody free, it offers to play a friend with a code ("Stop looking" otherwise); the result names the winner ("Anna wins") and the rounds table says which column is whose.
  - **Weekly twist** (`twist.js`): its jar now goes round all nine jars in a shuffled order, never the same two weeks running (Honey came three weeks in a row); the card says "Last day this week" on Sundays.
  - **Winter countdown**: a "Wear it now" button on the prize card for the five looks; the card says what's next (more doors waiting, tomorrow, or every door done) instead of always "tomorrow"; the last door opened in January wishes a happy 2027; the Hanukkah doors carry a menorah with the helper candle and flames; the Snowman nose is drawn bigger.
  - Season track fits at 320 px.
- 1.20.1 (owner: in the Gumball jar big slimes went through the pins, which looked like a bug): big slimes still pass the pins on purpose (so they can't wedge, 1.x play-test), but now a pin being passed ducks out of the way, fading to a faint dashed ring until the slime is clear (`pegFade` in engine.js).
- 1.21.0 (owner: Slime Merge is for all ages, on the App Store and Google Play): it follows the stores' rules for children (`age.js`, `AgeAsk.jsx`). Before a player types a nickname or signs in, a neutral "How old are you?" is asked once (3 to 17+, every age one plain button); only "child" (under 13) or "older" is kept, on the device. A child rolls a nickname from friendly words with 🎲 instead of typing one, and sees no sign-in and no goo for real money (a player already signed in keeps their account). Random names for new players stay as before. LISTING.md has the new review notes and the Google Play answers.
- 1.21.1 (owner: two phones on quick match didn't find each other): players paired by their place in the lobby's line without asking, so a phone asleep or a tab left open at the front held the line, and a player passed over once was passed over for good, so two real phones could miss each other for ever. Now each player asks the one who has waited longest "shall we play?" and they pair on a yes (`findMatch`: ask/yes/busy); one that doesn't answer in 3 s is passed over for 20 s, then tried again. A phone that comes back from sleep or another app joins the lobby (or its code match) again at once, and a friend who typed a code waits 30 s for the host instead of 12.
- 1.22.0 (owner: the Arena's 10-second turns weren't fun): the Arena is now **Slime Attack** (see The Slime Arena above): both play at once in their own jars, big merges throw rocks into the other jar, first to overflow loses. The old shared-jar code (turns, rounds, `growJar`) is gone.
- 1.22.1 (owner: "open all jars for my user"): testers get every jar open on any device, by the email of the account they're signed in with or a nickname they own (`slime_testers.sql`, `slime_is_tester`; checked when the game opens, then kept on the device). The list is filled by hand in the SQL editor and never committed.
- 1.22.2 (owner: some looks, like the silly tongue, were too small to see in the shop): tapping a look's picture in the shop (a small ⤢ marks it) opens it up close (`LookPreview`): a face or hat on one big slime and two small ones, a color set on every slime from Drip to King, with Buy (or Wear once owned) right there; short of goo it says how much more and offers a game.
- 1.23.0 (owner: "an admin tab for the reported names … change it or tell the user to change it … a short message … a random name … until they change it"): the admin page (?stats) has tabs (Numbers, Names, Testing). Each reported name can be marked **It's fine** (shown again), **Ask to change** (hidden, and the player is asked for a new name each time the game opens until they pick one, with "Give me a friendly name" as one tap) or **Change it** (to a random friendly name shown first, 🎲 for another; their scores move to it and they're told once). `supabase/slime_name_notices.sql` (run after slime_records.sql), `NameReports.jsx`.
- 1.24.0 (owner: "what other details can I collect … legal … will benefit me"): **Insights**, anonymous counts only (`src/insights.js`, `supabase/slime_insights.sql`, `Insights.jsx`, a tab on the admin page). The game counts what happens, never who: coming back (by first day: the next day, the first week, a month on), new players' first steps (first game, a Butter, a new jar, the daily jar, a look bought, an Arena match, a Mochi), games per jar, minutes, biggest slime, kind of game, looks viewed/bought/worn, second chance yes/no, goo packs opened, Arena (quick/code/nobody found, how matches end, minutes), daily tasks, weekly chest, streaks, calendar doors, platform and version, phone language and time zone (new players), age group, and errors. Stored only as totals per day (no device id, account, nickname or address); sent in batches of up to 50, only from the published game. The privacy policy and the App Store privacy answers say so.
- 1.24.1 (owner: "another env or a branch to test new developments before production"): the staging copy (see Staging above).
- 1.24.2 (owner: two free Supabase projects, so one for both): the staging copy uses the real project's `slime_dev` schema instead of a project of its own (see Staging above).
- 1.24.3 (owner: "the arena in prod 'coming soon…' with cute slimes jumping"): the real game's Arena tab shows a coming-soon screen (`ArenaSoon`: three slimes hop and squish in a little jar, the middle one in the player's hat, a rock flies over now and then; still for reduced motion), and the home card and news say Soon. The staging copy keeps the real Arena (`isArenaOpen` in stage.js).
- 1.25.0 (owner: "fix all" four weak spots from the security check; on staging first, tested against a real PostgreSQL with all the SQL run twice):
  - **Fake scores:** every game gets a ticket from the server when it starts (`slime_start_game`); a score is only taken with its game's ticket (and the same player's), and only if it's possible for how long that game really lasted: at most 3 drops a second, 150 points a drop and 40 a second (real games: about 10–25 a drop, 4–10 a second). A made-up 1,000,000 would need a game kept open about seven hours. The ticket goes with a saved game (`slime.run`) and with the Best (`slime.bestTicket`).
  - **Admin password:** stored scrambled (bcrypt; a plain one is scrambled when slime_records.sql runs); after 10 wrong tries in 15 minutes from anywhere the admin page stays shut for 15 minutes (`_slime_admin`, used by every admin function).
  - **Arena:** a match counts on the weekly board only when both players' reports are in and agree (a win and a loss, or two draws); a made-up win earns nothing. A phone also takes at most 10 rocks at once and 16 in 10 seconds, so a doctored game can't bury its jar.
  - **Insights:** at most 3,000 counts a minute in all, 20,000 of one kind a day and 300 different details of one kind a day, so a flood can't bury the real numbers.
- 1.26.0 (owner: "I want apple and google sign in" in the app, and "I tried to type 41, but it only let me put 4"):
  - **Sign-in in the store apps:** Sign in with Apple or Google opens in a secure Safari sheet and comes back through the app's own link (`com.ringh0st.slimemerge://auth`, Info.plist and AndroidManifest; `signIn` and `listenForSignIn` in account.js, as Lumipals does it; @capacitor/app and @capacitor/browser). Supabase must list `com.ringh0st.slimemerge://auth` under Authentication → URL Configuration → Redirect URLs. **Delete my account** on the account card (Apple's rule; the shared `delete_my_account`). Goo for money stays on the website only.
  - **The age question is a box:** type the age and OK (the buttons from 3 to 17+ took a tap on "4" as the answer). The Me page shows the age group as set ("Age: under 13" or "13 or older", never the age itself) with Change, once (`canFixAge`/`forgetAge` in age.js); a yes/no "13 or older?" switch was asked for but isn't a neutral age question, which the stores and COPPA ask for.
  - **Like a game, not a web page** (owner: "you add buttons for everything… this back button, it's like a webpage"; "the x button should be for a pop up window"; "no need for x or back in the main page of each tab, only if inside that tab we move to a different screen like the game"): a tab's main page (Arena, Jars, Play, Shop, Top) has no close or back button, the tab bar is the way around; a screen opened from it (Daily jar, Season, Calendar, Me, News, Add to Home Screen, admin: `SUB_SCREENS` in App.jsx) has a ‹ back arrow in the top bar, next to night mode, music and sound; a game has Home there; only pop-ups (a look up close, "New game in this jar?") close with a ✕ (`CloseButton`). The 17 "Back" buttons are gone. The pause pop-up is one big Resume with Restart and Home as round icons. The Me page is one card: the account is a line ("Save your progress") with two round logo buttons, Apple and Google; signed in, Sign out and Delete account are quiet links. A name message only shows for a real one (an empty answer from the server showed an empty message).
- 1.26.1 (owner: "a cute app logo… super cool, unique, tempting"; she picked it from three rounds of options): a new icon everywhere: one big glossy pink slime filling the square, winking with its tongue out, a gold star at its corner, sparkles, on a glowing turquoise spotlight. Source `assets/icon.svg` (also the website's favicon, `public/slime.svg`); `npx capacitor-assets generate` made the iPhone, Android (adaptive: `icon-foreground.png` on `icon-background.png`) icons; the web icons in `public/` were made from the same picture.
- 1.26.2 (owner: the opened December door "looks strange… not nice", and "a better gift opening effect"): an opened door swings open and fades away, leaving a glowing little window with the prize and its day in the corner (no door left standing ajar). Opening one is a present reveal (`GiftBurst` in WinterCalendar.jsx, drawn over the whole screen). Hanukkah's doors show one little slime glowing like a candle instead of the menorah (owner: "just one light slime"): the screen dims, a wrapped present in the day's colors (icy, Hanukkah blue and silver, Christmas red and green, New Year's gold) drops in and wiggles with a rattle, then bursts open, the lid flying off, light rays, confetti and a jingle (`sfx.giftWiggle`, `sfx.giftOpen`), and the prize card rises out of it; a tap opens it at once, reduced motion goes straight to the prize.
- 1.26.3 (owner: a game left open in one jar, then a jar picked on the jars page: the game's result showed the first jar's Best, the second was expected): a game stays in its own jar and a jar picked meanwhile is for the next game (`gameJarId` in App.jsx). Continue no longer undoes the pick; the jar, its Best on the HUD and the saved game all stay the game's own; its game-over card says which jar it was ("Overflow! · Classic") and its button becomes "Play Honey". The home page's big Play while a game is open asks first, like the jars page ("Your open game … will end. Its points are kept."; shared `NewGameAsk`, `JarArt`).
- 1.27.0 (owner: show a new player how to play the first time, and offer a nickname and sign-in; we agreed to ask after playing, not before, since every screen before the fun loses players): after the first game a card slides up, "You're on the board!", with the nickname the game gave, a 🎲 to roll another and "Type my own name" (the age is asked first; a child rolls instead) (`NameOffer`, once: `slime.nameOffered`); after the third game or the first new jar, "Keep your slimes safe" with the Apple and Google buttons and Not now, for 13 and older (`SaveOffer`, once: `slime.saveOffered`; not on staging, which has no sign-in). The calendar's present (owner: "like stuck images, not smooth"): it no longer jumps to a new place as it opens (it swells and melts away where it stands while the prize rises from the same spot), the blur behind the overlay and the shadow filter on the moving present are gone, and the calendar behind it rests while it's open; measured in a browser, about 58 frames a second instead of 37.
- 1.28.0 (owner's picture of a game's top bar: "make the top navigation look like that, but instead of diamond it will be goo"): on the tab pages the row of small buttons is now the player's bar (`PlayerBar`): their slime in a cream-ringed circle with their hat (tap: Me), the nickname and a "★ Lv. N" pill, then the stars won in the jars (`countJarStars`, tap: Jars), the goo held with a purple + (tap: the Shop, scrolled to the goo packs where they're sold), and one gear. The gear opens a small Settings pop-up (`SettingsMenu`): Night mode, Music and Sounds as switches, and How to play. The stars have no +, since they're won, not bought. Games and screens opened from a tab keep the small buttons (Home, Pause, back). On the narrowest phones (≤340px) the name steps aside and the level sits as a badge on the slime's circle.
- 1.29.0 (owner's Figma design "Slime Merge · Arcade Home", node 14:2): the home page is the design. It is always the violet night, whatever the theme (`.app.arcade` turns the page's colours dark there): a castle sky behind the top (`ArcadeSky` in `CastleHero.jsx`, the design's own layers in `src/assets/home/`, drifting a little), falling snow, the three slimes Berry, Dew and Honey bobbing on an aurora (Berry blinks), twinkling stars, and the wordmark ("Slime" cream, "Merge" pink) with its gold star. Under it is the big green Play (named after the jar picked, e.g. "Play Classic", with gold sparks either side) and the Daily Jar card with the design's jar picture and Open. Then comes the Events panel, which in December holds the Winter Countdown with the penguin picture. The rest follows as before: twist, season, tasks, Arena. The player's bar and the tab bar take the design's deep violet pills and tray. The tabs are now Home · Jars · Shop · Top · More, as in the design: More (`MorePage`) holds the Arena, Me, the slime book, How to play and Add to Home Screen. The design's goo-for-diamond swap is kept, and the stars still have no +. Animations follow the design's motion (12 s loop) and stop for reduced motion. The jar and penguin pictures are cut from the design's picture (`daily-jar.webp`, `winter-penguin.webp`).
- 1.30.0 (owner: "do it", make the other pages match): every page, not only home, is the violet night of the Figma design. That covers Jars, the Slime book, the Shop, Top, More, and what they open (Me, the daily jar, the winter countdown…). `.app.arcade` is on whenever a page is up. A game keeps the light or night look picked in Settings, so Night mode now changes only the game. Purple writing uses `--accent-ink`, which falls back to the accent colours; the violet pages set it light (#dcbcff) so it reads on the dark.
- 1.31.0 (owner: "show me the light mode, not only dark"): the pages follow Settings → Night mode again. Night is the violet design; light is a lavender morning of the same picture (`.app.arcade.day`): the castle sky brightened and faded in at the top, pale flakes, white cards and a white tab tray, dark writing. A game still keeps the look picked in Settings.
- 1.31.1 (owner: the home page "moves in the screen" sideways; no back button in the Arena or the Slime book from More): the drifting castle sky is clipped to the screen (`overflow: clip` on `.arcade-sky`, `overflow-x: clip` on `.arcade-home`), so the page no longer slides sideways. Pages opened from More's list get the back arrow in the top bar like other inner pages (`hasBack` in App.jsx), and the Slime book opened from More lights the More tab.
- 1.31.2 (owner's screen recording: the daily jar's back arrow landed on Jars instead of Home): the cards opened from Home (daily jar, season, winter countdown, Add to Home Screen) always go back Home, unless a game's card or More opened them (`HOME_CARDS` in App.jsx `closeCard`).
- 1.31.3 (owner's TestFlight video: the home page still slid around under her finger): on the tab pages `.page` only scrolls up and down (`overflow-x: hidden`, `touch-action: pan-y`) and doesn't bounce past its ends (`overscroll-behavior: none`).
- 1.32.0 (owner: "let user change his avatar and name in the same page"): the Me page shows the player's picture, their nickname, then **Your slime** (every slime found so far, golden ones once found, ? for the rest) and **Hat** (none, or any hat they own), each a tap (`AvatarPicker.jsx`). The choice is kept as `slime.avatar` { tier, golden } (synced with an account, `saveMerge.js`), falls back to Jelly if it isn't theirs, and shows in the top bar, on More, in the Arena and beside their name on the boards (sent as the score's `top`; a golden one shows plain there, the server has no golden column).
- 1.32.1 (owner's screenshot: "why so many are the same?"): golden slimes are no longer listed one by one in the Me page's slime picker (at that size they all looked like the same gold ball). Each slime is listed once, and one **Golden** switch turns the chosen slime gold once its golden one is found ("Find a golden Mochi" while it isn't).
- 1.35.0: new icons from the owner's packs (tab bar, top bar, medals, crown, lock, missions), the pink slime as Home; goo is now coins, a soft gold coin with stack, bag and chest packs under a plain "Fill your coin jar!" heading; after opening, today's gift waits as a treasure chest (a different one each day) that pops open, coins burst out and count up, and a tap sends them into the counter, then the Daily Jar invites you to play, with sound.
- 1.35.1: uses less battery (the game rests when nothing moves, the home page, calendar and pop-ups stop repainting glows every frame, music and stats wake less often); the Top list shows your own picture (golden too); the Daily Jar board no longer jumps while it loads; Settings and the top buttons wear candy icons (a honey moon, a pink note, an orange speaker, a red book, the candy ✕), with green switches that show a tick when on.
- 1.36.1: the age question is the birthday's month and year on two wheels (owner's pick), both starting blank; it's asked only on signing in, the first tap on a coin pack, or typing a nickname, and under 13 the coin packs go away.
- 1.36.2: under 13, the coin packs come back in the iPhone app with an "Ask a grown-up" step first (no sum to solve; Apple's Ask to Buy lets a parent approve on their phone), and the shop heading is a plain "Coin packs" (EU rules: no "buy now" calls aimed at children).
- 1.36.3: each golden slime is gold in the middle melting into its own color at the edge (owner's pick), so they no longer all look like the same gold ball.
- 1.36.4: the small pop-ups (Daily Jar, Settings, pause, rescue, game over) are 340px wide instead of 260px; the old 260px rule had been overriding their own widths.
- 1.36.5: Settings has the account too (sign in, sign out, delete account), the same block as the Me card (`AccountBlock`).
- 1.36.0: a welcome screen on the very first open (the nickname the game picked, a die to roll another, Play, and "Save your slimes" with a 500-coin gift for signing in, once per account: prism's supabase/slime_signin_gift.sql); the "Keep your slimes safe!" card now comes after the first game and shows the gift; the age question is a big bubble with candy number keys, and goes straight on to the sign-in that was tapped; the die from the icon pack rolls names everywhere.
- 1.35.5: a coin pack's button spins a coin while Apple's sheet is open and shimmers softly while its price loads, instead of "…".
- 1.35.4: the streak freeze says one short line: "Keeps your streak if you miss a day · 1/3"; closing Apple's payment sheet says "Canceled. You paid nothing." for a moment.
- 1.35.3: the coin packs load in the iPhone app again (the App Store helper was handed through `await`, and Capacitor's plugin object answers `then`, so it waited for ever); a full stock of streak freezes shows "✓ Full" instead of a price that did nothing.
- 1.35.2 (TestFlight): when the App Store doesn't offer the coin packs, the Shop says so (tap to ask again) and shows in small type what the App Store answered (its country and which packs it sent), instead of "…" for ever.
- 1.34.0: kinder to batteries (the jar no longer draws behind the menus, a paused jar sleeps, a still jar is drawn 20 times a second, the jar at 2x pixels at most, the sound system rests when quiet or hidden, lighter snow during a game); Play says just "Play" with no rays beside it; Daily Jar and Events as wide as the cards below; the goo packs under a "Fill your goo jar!" ribbon with growing coin piles and +20%/+30% stickers.
- 1.33.1: the home page's castle sky reaches both sides of the phone (the home section had clipped it 16px short), the bump on top of the pink slime is gone (owner: it looked funny), and the goo packs are tidy cards like the shop's looks: coins, the amount with "goo", a smaller price, the tag inside and a honey ring on the biggest pack.
- 1.33.0: goo packs in the iPhone app through Apple (see Goo for real money). And (a player: an iPhone 16 Pro got very hot after 3 minutes of play) the game asks much less of the phone: the soft shadow under each slime is drawn once per size and reused (`shadowSprite` in draw.js) instead of a canvas blur on every slime in every frame, which was over half of the drawing work; and during a game (`.app.in-game`) the light behind stops drifting and the jar, buttons and score drop their glass blur, which the phone had to redo every frame over the moving background (falling snow in winter). The far snowflakes lost their blur filter. They look the same. Then (her battery: 7% in an 8-minute game) a calm jar is drawn 30 times a second instead of 60 (`isCalm`, `CALM_FRAME_MS` in engine.js): only while nothing moves, jiggles, flashes or is aimed and the jar has no moving scenery; anything moving brings full speed back at once.
- 1.19.2 (owner: the player's name on the home page with a hello): above Play, "Good morning / afternoon / evening, Name" (a plain Hello late at night) with a pencil; a tap opens the player's page to change the nickname or sign in. A long name shortens with an ellipsis on narrow phones.
- 1.19.1 (owner: "remove the link to the other games for now"): the all-games button on the home page's top row is gone.
- 1.19.0 (owner: a December calendar, a winter countdown to the new year with gifts on Hanukkah and Christmas):
  - **Winter countdown** (`calendar.js`, `WinterCalendar.jsx`): from December 1st the home page shows a strip of night sky with a door to tap. The calendar is a night sky with northern lights, falling snow and a glowing 2027 with the days left, a bar of goo collected, and 31 frosted doors (today's glows gold and wiggles, later ones are dim with a snowflake). A tap swings the door open on its hinge and the prize pops out on a card with turning rays.
  - **What's inside**: every door holds 10 to 100 goo, 1,000 in all (a test checks), and New Year's Eve pays 100. Five doors hold a look as well, marked with a ribbon: a Snowman nose on the 1st, Hanukkah slimes and a Dreidel hat on the first and last of Hanukkah's eight days (the 5th to the 12th; those doors carry eight little candles, one more lit each night), and a Santa hat and Holly slimes on the 24th and 25th.
  - Doors open by the player's own date; a missed door can still be opened until January 7. Opened doors are kept with the account (`calendar` in saveMerge.js), so a door can't pay twice on two devices. `?calendar=5` shows the owner any December day ahead of time without paying or keeping anything.
- 1.18.1 (owner: the Almost full card's buttons looked inconsistent): the card shows a little jar whose top slimes pop in a loop, then two buttons of the same width, height and type size (Clear the top with its goo price in a white pill, and No thanks), and the goo held and "Once a game" as two small chips.
- 1.18.0 (owner: a second chance for goo, and a Van Gogh Starry Night jar):
  - **Second chance** (`clearTop` in engine.js, `RESCUE_PRICE` 200 in shop.js): when the jar would overflow, it holds still and offers "Clear the top" for 200 goo. Every piece whose top is in the upper 40% of the jar pops (at least four), the same share in every jar so it is worth the same everywhere; the score stays. Once a game, only in normal games (not the daily jar, a friend's challenge or the weekly twist, whose boards compare the same jar), and only offered with 200 goo in hand. "No thanks" ends the game as before.
  - **Starry Night jar** (`starry.js`): the jar is painted like Van Gogh's night sky in short brush strokes that follow the wind, with two big swirls, a moon and stars in rings of light, a cypress and a sleeping village. The swirls slowly turn, the stars twinkle, and the swirls gently carry the slimes round. Its slimes are painted too: thick curved strokes swirling round the middle and a dark outline (`painted` in draw.js). It opens at 170,000 points (the last on the road), isn't a daily jar, and its pictures in the picker are the same painting.
- 1.17.4 (owner: the snow on the frozen Play button stuck out past it): the snow lies on the button inside a layer cut to the button's own rounded shape (`.snow-wrap`, which follows the corners as it breathes), so it fits at every screen size (checked at 320, 375, 430 and 768 wide).
