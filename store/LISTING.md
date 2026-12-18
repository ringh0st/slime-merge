# App Store listing: copy and paste

Everything App Store Connect asks for on the app's page, ready to paste. The limits Apple sets are in brackets.

## Name [30]

Wobblo: Slime Merge

(Owner's pick: "Slime Merge" alone is taken. "Wobblo" is a word no other app uses, so typing it finds only this game, and "Slime Merge" after it is found by people searching for slime or merge games. The name under the icon on the phone stays "Slime Merge".)

## Subtitle [30]

Cute jelly drop puzzle game

## Promotional text [170]

Drop, merge and grow the King! 19 jars to play, from honey to space to Van Gogh's Starry Night, a daily jar, a winter calendar and new looks every week.

## Description [4000]

Drop squishy slimes into the jar. Two of the same kind merge into a bigger one. Keep merging to grow the King, and don't let the jar overflow!

EASY TO START, HARD TO PUT DOWN
• One finger: aim, let go, watch them merge
• Chain merges for combos and big scores
• Shake, Pop and Hold helpers save a full jar

19 JARS, 19 WAYS TO PLAY
• Honey jar: thick and sticky
• Space jar: floaty low gravity
• Balloon jar: upside down, they float up
• Snow jar: an icy floor, catch the snowflakes
• Magnet, Hourglass, Squeeze, Twin and more
• Arcade jars in big pixels: eat the dots, smash the bricks, clear the lines
• The Starry Night jar: a painted night sky whose swirls turn your slimes

SOMETHING NEW EVERY DAY
• The daily jar: the same slimes for everyone, one try
• Three tasks a day and a weekly twist
• Seasons with stars to collect and looks to win
• Golden slimes to find

COMPETE WITH FRIENDS
• Weekly score boards with prizes for the top three
• Jar clubs: a private board for you and your friends with a shared code
• Challenge a friend to beat your score with a link

MAKE THEM YOURS
• Hats, faces and color sets for your slimes from the weekly shop
• Earn goo by playing. No ads.

Optional: sign in with Apple or Google to keep your slimes on any device.

## Keywords [100]

merge,slime,drop,puzzle,physics,jelly,casual,watermelon,fruit,combine,match,squishy,cute

## What's New (for updates later)

Version 1.3:

A new welcome screen: pick your name with a roll of the die.
Sign in and get 500 coins!
Golden slimes now show their own color.
Sign in, sign out and settings in one place.
Bigger, easier pop-ups and many small fixes.

## URLs

- Support URL: https://slime.lumipals.app/privacy.html
- Copyright: 2026 Rinimini Games
- Marketing URL (optional): https://slime.lumipals.app/
- Privacy Policy URL: https://slime.lumipals.app/privacy.html

## Screenshots

`store/screenshots-6.9/` holds six, already at the 6.9" size Apple asks for (1320 × 2868). Upload them in the order below (Pictures).

Apple makes the smaller iPhone sizes from these. The app is iPhone only, so no iPad screenshots are needed.

## App Review notes (App Review Information → Notes)

No account or sign-in is needed. Tap Play to start. Signing in (the welcome screen, the Me page or Settings) is optional, with Sign in with Apple or Google, only for players 13 and over, and the account can be deleted in the Me page or in Settings (Delete account). Signing in once gives a one-time gift of 500 coins.

The game is for all ages. Every player starts with a random friendly nickname (like "HappyMochi42"). A neutral age question (birthday month and year, both starting blank) is asked only when needed: before signing in, typing a nickname or the first coin purchase. Only "under 13" or "13 and over" is kept, on the device. Players under 13 can only roll a new random name from friendly words; they can't type one. Typed names are checked against a list of blocked words, a player can report a name by tapping it on a board, and the developer can hide a name, ask the player to change it, or change it to a random friendly name. The app has no chat.

The Arena tab shows a "Coming soon" screen: the two-player Arena isn't in this version.

Coins are earned by playing and can also be bought as consumable in-app purchases (three coin packs, Apple's StoreKit). Coins only buy cosmetic looks, hats and streak freezes; there are no random paid rewards and nothing in the game needs buying. Real prices are shown on each pack. Players under 13 first see an "Ask a grown-up" step, and Apple's Ask to Buy lets parents approve. The coin packs can be tested with a sandbox account (Shop → Coin packs).

## Age rating answers

As answered on the first submission (Apple calculated 13+): everything "None" or "No", except
- User-Generated Content: Yes (public nicknames on the boards; filtered and reportable)
- Contests: Frequent (the weekly boards with in-game prizes)

## Category and price

Primary: Games → Puzzle. Secondary: Games → Casual. Price: Free. Made for all ages; not in Apple's Kids category.

Google Play: content rating "Everyone"; target audience: all age groups (it follows the Families policy: neutral age question, no typed names for under-13s, no ads, no purchases in the app, sign-in only for 13 and over).

## Pictures (December 2026, the new design: candy icons, coins, the daily gift)

- **Screenshots** (`screenshots-6.9/` 1320×2868, `screenshots-6.3/` and `upload-6.3/` 1206×2622), in this order. The first three show in search results, so play comes first:
  1. Drop. Merge. Grow the King! (a game in the Classic jar)
  2. Cute slimes, no ads (Home)
  3. Play inside Starry Night
  4. A gift every day (the daily gift chest opening)
  5. 19 magical jars
  6. Dress up your slimes (the shop)
- **App Preview** (`app-preview-886x1920.mp4`, 29.5 s, 30 fps, for the 6.9" iPhone): Home, merging in Classic, the jars, Starry Night. Poster frame: about 12 s.
- **Header** (`header-3840x1646.png`) and **Search Results** (`search-results-3840x2560.png`): Wobblo with three phones (Classic, the new Home, Starry Night).
- To make them again (`make/`): `seed.js` sets up a sample player (Rinny); take the screens from `npm run preview` at 440×956 (×3) and put them beside `compose.html` as `g-Classic.png`, `s-home.png`, `g-Starry.png`, `s-gift.png` (the welcome gift about 1.3 s after its tap), `s-jars.png`, `s-shop.png` and the Wobblo picture as `mascot.png` (`assets/icon-foreground.png`) with Fredoka 600/700 from `dist/assets`; `node render.cjs` writes them to `out/`; `node video2.cjs` records the three clips for the preview.
- The Home screenshot shows the Winter Countdown card; after New Year, take Home again so it doesn't look old.
