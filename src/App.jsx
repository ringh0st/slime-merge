import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Game, W, H, heatAt } from "./game/engine.js";
import { TIERS, pieceName } from "./game/tiers.js";
import {
  ALL_JARS_KEY,
  JARS,
  isJarOpen,
  jarById,
  openEveryJar,
} from "./game/jars.js";
import {
  EMPTY_LIFE,
  HATS,
  JAR_STARS,
  countJarStars,
  jarStarsOf,
  lifeAfterGame,
  unlockedHats,
} from "./game/goals.js";
import { sfx } from "./game/audio.js";
import Records from "./components/Records.jsx";
import Club from "./components/Club.jsx";
import DailyCard from "./components/DailyCard.jsx";
import TabBar from "./components/TabBar.jsx";
import TopSwitch from "./components/TopSwitch.jsx";
import JarsSwitch from "./components/JarsSwitch.jsx";
import MePage from "./components/MePage.jsx";
import PlayerBar from "./components/PlayerBar.jsx";
import SettingsMenu from "./components/SettingsMenu.jsx";
import { isTester, pushSave, useAccount, whenSynced } from "./account.js";
import { challengeFromLink, challengeLink, newGameSeed } from "./challenge.js";
import { gooForLevels, levelFor } from "./game/level.js";
import SlimeShop from "./components/SlimeShop.jsx";
import GooIcon from "./components/GooIcon.jsx";
import { ALL_TASKS_BONUS, tasksAfterGame, tasksToday } from "./game/tasks.js";
import {
  dailyGoo,
  rescuePrice,
  lookById,
  ownedHats,
  weeklyShelf,
} from "./game/shop.js";
import { extrasAfterGame } from "./game/afterGame.js";
import { seasonAt, seasonLog } from "./game/season.js";
import { twistForWeek, twistLog, weekKey } from "./game/twist.js";
import { weeklyLog } from "./game/weekly.js";
import { habitsOf, withGame } from "./game/habits.js";
import SeasonTrack from "./components/SeasonTrack.jsx";
import LookArt from "./components/LookArt.jsx";
import HowToPlay from "./components/HowToPlay.jsx";
import JarIcon from "./components/JarIcon.jsx";
import Arena from "./components/Arena.jsx";
import ArenaSoon from "./components/ArenaSoon.jsx";
import {
  WIN_GOO,
  WEEKLY_PRIZES,
  claimArenaPrize,
  saveArenaResult,
} from "./arena.js";
import Snowfall from "./components/Snowfall.jsx";
import { isWinter } from "./winter.js";
import { buyGoo, collectBoughtGoo, GOO_PACKS } from "./purchases.js";
import {
  buyGooInApp,
  canBuyInApp,
  deliverWaitingApplePurchases,
} from "./applePurchases.js";
import FreezeIcon from "./components/FreezeIcon.jsx";
import { wearLook, wornLook } from "./looks.js";
import JarPicker from "./components/JarPicker.jsx";
import NewGameAsk from "./components/NewGameAsk.jsx";
import NameOffer from "./components/NameOffer.jsx";
import SaveOffer from "./components/SaveOffer.jsx";
import SlimeBook from "./components/SlimeBook.jsx";
import HelperBar from "./components/HelperBar.jsx";
import Home from "./components/Home.jsx";
import MorePage from "./components/MorePage.jsx";
import InstallHelp from "./components/InstallHelp.jsx";
import WinterCalendar from "./components/WinterCalendar.jsx";
import {
  calendarLog,
  daysToNewYear,
  doorsWaiting,
  isCalendarTime,
  localDate,
  openDoor,
} from "./game/calendar.js";
import Stats from "./components/Stats.jsx";
import SaveScore from "./components/SaveScore.jsx";
import SlimeIcon from "./components/SlimeIcon.jsx";
import Splash from "./components/Splash.jsx";
import { randomNickname } from "./nickname.js";
import { ageGroup, canFixAge, forgetAge, keepAge } from "./age.js";
import { bucket, startInsights, track, trackOnce } from "./insights.js";
import { currentTheme, saveTheme } from "./theme.js";
import { haptic, isNative, setStatusBar } from "./native.js";
import { isArenaOpen, isStaging } from "./stage.js";

/** Sign-in: on the website and in the store apps, not on the staging copy (it never touches real accounts). */
const hasAccounts = !isStaging;
/** Goo for real money: on the website only (in the store apps it would have to be the stores' own purchases). */
// Goo for money: the website's checkout, or Apple's in-app purchases in the iPhone app (not in the Android app yet).
const canSellGoo = (!isNative || canBuyInApp) && !isStaging;
import { store } from "./storage.js";
import {
  claimName,
  countGame,
  countVisit,
  loadRecords,
  myNameNotice,
  nameKey,
  nameNoticeSeen,
  renameTo,
  saveScore,
  startGame,
} from "./records.js";
import { nextToBeat, whoPassed } from "./club.js";
import {
  FREEZE_PRICE,
  MAX_FREEZES,
  addFreezes,
  dailyBonus,
  dailyGooForJarPoints,
  dailyStreak,
  dayKey,
  freezeLog,
  jarForDay,
  spendFreezes,
  withDailyScore,
} from "./daily.js";

const reduceMotion =
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function safeInsets() {
  const cs = getComputedStyle(document.documentElement);
  return (
    (parseFloat(cs.getPropertyValue("--sat")) || 0) +
    (parseFloat(cs.getPropertyValue("--sab")) || 0)
  );
}

function fitJar() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const chrome = (vw < 520 ? 250 : 282) + safeInsets(); // header + hud + the helpers under the jar
  const s = Math.max(
    0.5,
    Math.min((Math.min(vw, 480) - 32) / W, (vh - chrome) / H, 1.15)
  );
  return { w: Math.round(W * s), h: Math.round(H * s) };
}

/** How many pixels wide an arcade jar is drawn (the jar itself is 400 wide). */
const PIXEL_JAR_WIDTH = 140;
/** How long slimes may stay over the line before the jar overflows (OVER_MS in the engine). */
const OVERFLOW_SECONDS = 2.6;

/** The first game's tips, one at a time: each stays until the player has done what it says. */
const COACH_TIPS = {
  aim: "Slide your finger to aim. Lift it to drop the slime.",
  merge: "Drop it on one of the same color: they merge into a bigger slime!",
  line: "Keep going! Just don’t let the slimes pile up over the dashed line.",
  helpers: "Stuck? The buttons below help: Shake, Pop and Hold.",
};

/** One line for each special piece, shown the first time it comes up. */
const SPECIAL_NOTES = {
  [-1]: "Rock: cracks when a merge happens beside it.",
  [-2]: "Rainbow: merges with any slime it touches!",
  [-3]: "Bomb: pops everything close to it!",
};
/** Goo for each golden slime found for the first time. */
const GOLDEN_FIND_GOO = 30;
const GOLDEN_NOTE =
  "A golden slime! Rare: its merges are worth double, and the gold passes on.";
const FROZEN_NOTE = "Frozen: merge beside it to break the ice.";
/** What the "What's new" card was last shown for; raise it to show the card again after a big update. */
const NEWS_VERSION = 5;

/** The screens that cover the jar. */
/** Screens opened from a tab's main page: they get a back arrow in the top bar (no ✕ or Back in the card). */
const SUB_SCREENS = [
  "daily",
  "season",
  "calendar",
  "account",
  "news",
  "install",
  "stats",
];
const PAGES = [
  "home",
  "news",
  "jars",
  "club",
  "book",
  "shop",
  "season",
  "account",
  "records",
  "daily",
  "arena",
  "install",
  "stats",
  "calendar",
  "more",
];

const NO_HELPERS = { shake: 0, pop: 0, charge: 0, held: null, canHold: false };

const Icon = {
  back: (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M15 5l-7 7 7 7" />
    </svg>
  ),
  moon: (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a7 7 0 1 0 10.5 10.5Z" />
    </svg>
  ),
  sun: (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </svg>
  ),
  restart: (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" />
    </svg>
  ),
  home: (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 11.5 12 4l8 7.5M6.5 10v9h11v-9M10 19v-5h4v5" />
    </svg>
  ),
  jar: (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 3h8v3H8zM7 6h10a2 2 0 0 1 2 2v10a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V8a2 2 0 0 1 2-2z" />
    </svg>
  ),
  club: (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="9" cy="9" r="3.2" />
      <circle cx="17" cy="10" r="2.4" />
      <path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5M15.5 14.2c2.700 0 4.600 1.5 5.200 4.300" />
    </svg>
  ),
  book: (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 6c-2-1.5-4.5-2-8-2v14c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2V4c-3.5 0-6 .5-8 2zM12 6v14" />
    </svg>
  ),
  trophy: (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5c0 3 1 4.5 3 5M16 6h3c0 3-1 4.5-3 5M12 13v4M8.5 20h7M10 17h4" />
    </svg>
  ),
  sound: (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M11 5 6 9H3v6h3l5 4z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  ),
  music: (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 18V5l11-2v13" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="17.5" cy="16" r="2.5" />
    </svg>
  ),
  musicOff: (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 18V5l11-2v13" opacity="0.45" />
      <circle cx="6.5" cy="18" r="2.5" opacity="0.45" />
      <circle cx="17.5" cy="16" r="2.5" opacity="0.45" />
      <path d="M3 3l18 18" />
    </svg>
  ),
  me: (
    <svg
      viewBox="0 0 24 24"
      width="21"
      height="21"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="8.5" r="4" />
      <path d="M4.5 20.5c.8-3.8 3.8-6 7.5-6s6.7 2.2 7.5 6" />
    </svg>
  ),
  mute: (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M11 5 6 9H3v6h3l5 4z" />
      <path d="m16 9 5 6M21 9l-5 6" />
    </svg>
  ),
  pause: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <rect x="6" y="5" width="4" height="14" rx="1.5" />
      <rect x="14" y="5" width="4" height="14" rx="1.5" />
    </svg>
  ),
};

/** What each step of heat brings, said once as it comes (the game gets harder as it goes). */
const HEAT_NOTES = {
  1: "🔥 Heating up! Rocks come more often",
  2: "🔥🔥 Hotter! Bigger slimes drop",
  3: "🔥🔥🔥 Hot! Helpers fill slower",
  more: "🔥 Even hotter! Hold on!",
};

export default function App() {
  const canvasRef = useRef(null);
  const tiltRef = useRef(null);
  const shakeRef = useRef(null);
  // How far the ship jar leans right now (radians).
  const leanRef = useRef(0);
  const gameRef = useRef(null);

  // Players from before the big update first see what is new.
  const [phase, setPhase] = useState(() => {
    // A brand-new player has nothing to compare with: what's new is only for players from before an update.
    if (store.get("slime.best", 0) === 0) store.set("slime.news", NEWS_VERSION);
    // The owner's numbers: the game's address with ?stats at the end.
    return new URLSearchParams(window.location.search).has("stats")
      ? "stats"
      : store.get("slime.news", 0) < NEWS_VERSION
      ? "news"
      : "home";
  });
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => store.get("slime.best", 0));
  const [next, setNext] = useState({ tier: 0 });
  const [helpers, setHelpers] = useState(NO_HELPERS);
  const [isPopping, setIsPopping] = useState(false);
  // What is kept between games: counts for the goals, the hat the slimes wear, the chosen jar, the club's code
  // and the daily jars played ({ [day]: score }).
  // A player from before the goals existed starts with their best score counted, not from zero.
  const [life, setLife] = useState(() => {
    const before = store.get("slime.best", 0);
    return {
      ...EMPTY_LIFE,
      points: before,
      best: before,
      ...store.get("slime.life", {}),
    };
  });
  const [hat, setHat] = useState(() => store.get("slime.hat", null));
  // The player's picture: which slime they are (owner: change it on the Me page with the name). Shown in the top bar,
  // on the Me page, in the Arena and beside their name on the boards.
  const [savedAvatar, setSavedAvatar] = useState(() =>
    store.get("slime.avatar", null)
  );
  const [jarId, setJarId] = useState(() => store.get("slime.jar", "classic"));
  // The jar of the normal game being played or just finished (a friend's challenge: the friend's jar). It stays that
  // game's jar even if another one is picked meanwhile: a pick is for the next game (owner: a game left open in one
  // jar and continued after picking another showed the other jar, and Continue undid the pick).
  const [gameJarId, setGameJarId] = useState(null);
  // The home page's Play while a game is still open: asked first (that game ends, its points are kept).
  const [isAskingNewGame, setIsAskingNewGame] = useState(false);
  // A new player's first steps, each once and only after playing (owner: not before the fun): 'name' after the first
  // game (keep the nickname the game gave, roll one or type one), 'save' once there is something worth keeping.
  const [welcomeCard, setWelcomeCard] = useState(null);
  const [club, setClub] = useState(() => store.get("slime.club", null));
  const [dailyPlayed, setDailyPlayed] = useState(() =>
    store.get("slime.daily", {})
  );
  // Goo (the shop's money), the looks bought with it, and today's three tasks (tasks.js).
  const [goo, setGoo] = useState(() => store.get("slime.goo", 0));
  const [owned, setOwned] = useState(() => store.get("slime.owned", []));
  // The winter countdown (calendar.js). `?calendar=5` lets the owner look at a December day ahead of time: doors
  // open on screen but nothing is paid or kept.
  const [calendarSaved, setCalendarSaved] = useState(() =>
    store.get("slime.calendar", null)
  );
  const calendarPreview = useMemo(() => {
    const n = Number(
      new URLSearchParams(window.location.search).get("calendar")
    );
    return n >= 1 && n <= 31 ? { year: 2026, month: 12, day: n } : null;
  }, []);
  const [previewLog, setPreviewLog] = useState(null);
  const [worn, setWorn] = useState(wornLook);
  const [taskLog, setTaskLog] = useState(() => store.get("slime.tasks", null));
  // The longer things (round 2 of the play-test): the season track, the week's tasks, streak freezes, the weekly
  // twist's best and the shop's weekly shelf. Read from the device again when a game ends (extrasAfterGame).
  const [extras, setExtras] = useState(() => ({
    season: store.get("slime.season", null),
    weekly: store.get("slime.weekly", null),
    freezes: store.get("slime.freezes", null),
    twist: store.get("slime.twist", null),
    shelf: store.get("slime.shelf", null),
  }));
  const saveExtras = (next) => {
    for (const [key, value] of Object.entries(next))
      store.set(`slime.${key}`, value);
    setExtras((e) => ({ ...e, ...next }));
  };
  // How to play, in pictures: by itself on the very first visit, and from the "?" any time.
  const [isHowToOpen, setIsHowToOpen] = useState(
    () =>
      !store.get("slime.howtoSeen", false) &&
      store.get("slime.best", 0) === 0 &&
      !store.get("slime.life", null)?.games
  );
  // A match is on in the arena (the tab bar steps aside).
  const [isArenaMatch, setIsArenaMatch] = useState(false);
  // Last week's arena prize (the top three of the weekly board), claimed when the arena opens.
  const [arenaPrize, setArenaPrize] = useState(null);
  // A missed daily jar: freezes keep the streak (shown once on the home page).
  const [freezeNote, setFreezeNote] = useState(null);
  // A weekly twist game: its week (null otherwise).
  const [twistRun, setTwistRun] = useState(null);
  const twistRunRef = useRef(null);
  // A Rinimini Games account (optional): the progress is saved to it after every game.
  const account = useAccount();
  // Coming back from the checkout page (?checkout=thanks or =cancel): the thanks card waits for the goo to arrive.
  const [checkout, setCheckout] = useState(() => {
    const value = new URLSearchParams(window.location.search).get("checkout");
    if (value)
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.hash}`
      );
    return value === "thanks" ? { status: "waiting" } : null;
  });
  const accountRef = useRef(null);
  useEffect(() => {
    accountRef.current = account.user;
  }, [account.user]);
  // A friend's challenge from the address (played from the home page), and the one being played now.
  const [invite, setInvite] = useState(() => {
    const found = challengeFromLink();
    if (found)
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search
      );
    return found;
  });
  /** Adds (or, for a refund, takes) goo on this phone. */
  const addGooHere = (n) =>
    setGoo((g) => {
      store.set("slime.goo", Math.max(0, g + n));
      return Math.max(0, g + n);
    });
  /** Collects goo bought onto the account and, when some came, shows it arriving. */
  const collectNow = (userId) =>
    collectBoughtGoo(userId, addGooHere).then((change) => {
      if (change > 0) {
        setCheckout({ status: "arrived", goo: change });
        sfx.discover();
        haptic("success");
        setTimeout(() => pushSave(userId), 300);
      }
      return change;
    });
  // iPhone app: a purchase paid but not delivered (the app closed, no network) is delivered when the app opens or
  // the player signs in (applePurchases.js).
  useEffect(() => {
    if (!canBuyInApp || !account.isReady) return;
    const userId = account.user?.id ?? null;
    deliverWaitingApplePurchases(userId, addGooHere)
      .then((toAccount) => toAccount && collectNow(userId))
      .catch(() => {});
  }, [account.user?.id, account.isReady]); // eslint-disable-line react-hooks/exhaustive-deps
  // Goo bought with real money (purchases.js): collected when signed in, and while the thanks card waits for it.
  useEffect(() => {
    const userId = account.user?.id;
    if (!userId) {
      // Back from paying but not signed in on this page: the goo waits on the account.
      if (account.isReady && checkout?.status === "waiting")
        setCheckout({ status: "late" });
      return undefined;
    }
    let tries = 0;
    let timer = 0;
    const look = () =>
      collectBoughtGoo(userId, addGooHere).then((change) => {
        if (change > 0) {
          setCheckout({ status: "arrived", goo: change });
          sfx.discover();
          haptic("success");
          setTimeout(() => pushSave(userId), 300);
        } else if (checkout?.status === "waiting" && tries++ < 15)
          timer = setTimeout(look, 2000);
        else if (checkout?.status === "waiting")
          setCheckout({ status: "late" });
      });
    look();
    return () => clearTimeout(timer);
  }, [account.user?.id, account.isReady]); // eslint-disable-line react-hooks/exhaustive-deps
  const [challenge, setChallenge] = useState(null);
  const [challengeSent, setChallengeSent] = useState(false);
  const challengeRef = useRef(null);
  const gameSeedRef = useRef(null);
  // The server's ticket for the game being played (records.js startGame): a score is only taken with the ticket of
  // the game that made it, and only if it's possible for how long that game has really lasted.
  const gameTicketRef = useRef(null);
  // The daily jar's day while it is being played (null in a normal game).
  const [dailyRun, setDailyRun] = useState(null);
  const [passedBy, setPassedBy] = useState([]);
  // This week's club board, for "next to beat" on the home page.
  const [clubRows, setClubRows] = useState([]);
  // A game that was left open (a closed tab, a locked phone), to continue: { day, jarId, score, state }.
  const [savedRun, setSavedRun] = useState(() => store.get("slime.run", null));
  const forgetRun = useCallback(() => {
    store.set("slime.run", null);
    setSavedRun(null);
  }, []);
  // The first game ever is guided: one short tip at a time (see the coach in the jar).
  const [coach, setCoach] = useState(null);
  const [specialNote, setSpecialNote] = useState(null);
  // The game's heat (engine HEAT): a flame chip in the jar, and a line each time it rises.
  const [heat, setHeat] = useState(0);
  const [heatNote, setHeatNote] = useState(null);
  const [isSureRestart, setIsSureRestart] = useState(false);
  const [combo, setCombo] = useState({ n: 0, id: 0 });
  const [danger, setDanger] = useState(0);
  const [discovered, setDiscovered] = useState(() =>
    store.get("slime.discovered", 4)
  );
  const pickAvatar = (next) => {
    sfx.click();
    setSavedAvatar(next);
    store.set("slime.avatar", next);
  };
  // Sound effects and music have their own switches (the old single mute turned both off).
  // The opening screen, once per start of the app (not on the owner's numbers page).
  const [isSplashUp, setIsSplashUp] = useState(
    () => !new URLSearchParams(window.location.search).has("stats")
  );
  const [theme, setTheme] = useState(currentTheme);
  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    saveTheme(next);
    setStatusBar(next === "dark");
    setTheme(next);
    sfx.click();
  };
  const [sfxOn, setSfxOn] = useState(() =>
    store.get("slime.sfx", !store.get("slime.muted", false))
  );
  const [musicOn, setMusicOn] = useState(() =>
    store.get("slime.music", !store.get("slime.muted", false))
  );
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const toggleSfx = () => {
    const on = !sfxOn;
    setSfxOn(on);
    sfx.setSfx(on);
    sfx.click();
  };
  const [result, setResult] = useState({ score: 0, top: 4, newBest: false });
  const [toast, setToast] = useState(null);
  const [size, setSize] = useState(fitJar);
  // Records: the name scores are saved under, whether this run's score is saved, and where the records card goes back to.
  // A new player gets a random nickname right away (they can change it on the home page), so their scores show
  // on the boards from the first game.
  const [playerName, setPlayerName] = useState(() => {
    const kept = store.get("slime.name", "");
    if (kept) return kept;
    const fresh = randomNickname();
    store.set("slime.name", fresh);
    // Picked by the game, not the player: if someone has it already, the game picks another (below).
    store.set("slime.nameAuto", true);
    return fresh;
  });
  // The player's age group, asked once before typing a name or signing in (age.js).
  const [age, setAge] = useState(ageGroup);
  const answerAge = (years) => {
    const group = keepAge(years);
    setAge(group);
    track("age", group);
  };
  const [saved, setSaved] = useState(false);
  // 'saving' | 'failed' | null: how the automatic save of this game's score is going.
  const [autoSave, setAutoSave] = useState(null);
  // Goes up whenever a score reached the server, so the boards on screen load again.
  const [boardStamp, setBoardStamp] = useState(0);
  const rename = (name) => {
    setPlayerName(name);
    store.set("slime.name", name);
    setIsNameTaken(false);
  };
  // Nicknames belong to whoever took them first (owner: anyone could type "Rinny" and show as her on the boards).
  // The player's name is claimed when the game opens; one somebody else holds asks for a new name.
  const [isNameTaken, setIsNameTaken] = useState(false);
  // Checked once sign-in is known (and the account's name key has come over), and again after signing in.
  useEffect(() => {
    if (!account.isReady || !playerName) return;
    // A name the game picked that turns out to be taken is swapped for another, quietly (a few tries).
    const claimOwn = async (name, tries = 3) => {
      if (await claimName(name, tries === 3)) return true;
      if (!store.get("slime.nameAuto", false) || tries === 0) return false;
      const next = randomNickname();
      if (!(await claimName(next))) return claimOwn(next, tries - 1);
      rename(next);
      return true;
    };
    whenSynced()
      .then(() => claimOwn(store.get("slime.name", playerName)))
      .then((isMine) => setIsNameTaken(!isMine))
      .catch(() => {});
  }, [account.isReady, account.user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // A tester (slime_testers.sql: the owner's account or nickname) gets every jar open, checked once sign-in is known
  // and the account's key has come over; `testerJars` redraws the jars once they open.
  const [, setTesterJars] = useState(false);
  useEffect(() => {
    if (!account.isReady || store.get(ALL_JARS_KEY, false) === true) return;
    whenSynced()
      .then(() => isTester(nameKey()))
      .then((yes) => {
        if (!yes) return;
        openEveryJar();
        setTesterJars(true);
      })
      .catch(() => {});
  }, [account.isReady, account.user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // A message about the player's name from the owner (slime_name_notices.sql): asked to pick a new one (shown each
  // time the game opens until they do), or changed for them to a friendly one (shown once, the name changes here too).
  const [nameNotice, setNameNotice] = useState(null);
  useEffect(() => {
    if (!account.isReady) return;
    whenSynced()
      .then(myNameNotice)
      .then((notice) => {
        if (notice?.kind !== "ask" && notice?.kind !== "rename") return;
        if (notice.kind === "rename" && notice.new) {
          store.set("slime.nameAuto", false);
          rename(notice.new);
        }
        setNameNotice(notice);
      })
      .catch(() => {});
  }, [account.isReady, account.user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Asked to change their name: a random friendly one, tried a few times in case one is taken. */
  const rollNewName = async () => {
    for (let i = 0; i < 4; i++) {
      if (!(await pickName(randomNickname()))) return setNameNotice(null);
    }
  };
  /** Picking a new nickname: refused (with why) when somebody else has it; offline, it's checked with the next save. */
  const pickName = async (name) => {
    try {
      // With a name already, it's a rename: the old name's scores move to the new one on the boards.
      const isMine =
        playerName && playerName !== name
          ? await renameTo(playerName, name)
          : await claimName(name);
      if (!isMine) return "That name is taken. Pick another one.";
      setBoardStamp((n) => n + 1);
    } catch (error) {
      // Offline (or the server said no): the name can't be checked, so it isn't changed.
      return error.message;
    }
    store.set("slime.nameAuto", false);
    rename(name);
    setNameNotice((notice) => (notice?.kind === "ask" ? null : notice));
    return null;
  };
  // Where a card (records, club, daily…) goes back to.
  const [cardFrom, setCardFrom] = useState("home");
  // What the player has seen on the Book and Jars tabs, for their dots (a player from before starts with none new).
  const [seen, setSeen] = useState(
    () =>
      store.get("slime.seenTabs", null) ?? {
        book: unlockedHats(life).length + (life.goldens ?? []).length,
        jars: JARS.filter((j) => isJarOpen(j, life.points)).length,
      }
  );
  const openCard = (card, from = "home") => {
    sfx.click();
    setCardFrom(from);
    setPhase(card);
  };
  const openRecords = (from) => openCard(club ? "club" : "records", from);

  /** The winter countdown: today (or the owner's preview day), its log, and opening a door (pays goo and its look). */
  const calendarToday = calendarPreview ?? localDate();
  const calendarNow = calendarPreview ? previewLog : calendarSaved;
  const openCalendarDoor = (day) => {
    const result = openDoor(calendarNow, day, calendarToday);
    if (!result) return null;
    if (calendarPreview) {
      setPreviewLog(result.log);
      return result.door;
    }
    const { log, door } = result;
    track("cal_door", String(door.day));
    setCalendarSaved(log);
    store.set("slime.calendar", log);
    setGoo((g) => {
      store.set("slime.goo", g + door.goo);
      return g + door.goo;
    });
    if (door.look) {
      setOwned((o) => {
        const next = o.includes(door.look) ? o : [...o, door.look];
        store.set("slime.owned", next);
        return next;
      });
    }
    // The present's own sounds play as it opens (WinterCalendar's GiftBurst).
    haptic("success");
    setTimeout(() => pushSave(accountRef.current?.id), 300);
    return door;
  };
  const calendarCard =
    calendarPreview ||
    isCalendarTime(calendarToday, calendarLog(calendarSaved).opened)
      ? {
          waiting: doorsWaiting(calendarNow, calendarToday).length,
          left: daysToNewYear(calendarToday),
        }
      : null;
  // Back goes where the screen was opened from. The cards on Home (the daily jar, the season, the countdown, Add to
  // Home Screen) always go back Home unless a game's card or More opened them: on a phone the daily jar's back once
  // landed on Jars (owner's video), so these never trust an older place.
  const HOME_CARDS = ["daily", "season", "calendar", "install"];
  const closeCard = () =>
    setPhase(
      HOME_CARDS.includes(phase) && !["over", "more"].includes(cardFrom)
        ? "home"
        : cardFrom
    );

  // Kept in refs so the game's callbacks (made once) always see the latest.
  const lifeRef = useRef(life);
  const dailyPlayedRef = useRef(dailyPlayed);
  const dailyRunRef = useRef(dailyRun);
  const taskLogRef = useRef(taskLog);
  useEffect(() => {
    taskLogRef.current = taskLog;
  }, [taskLog]);
  useEffect(() => {
    lifeRef.current = life;
    dailyPlayedRef.current = dailyPlayed;
    dailyRunRef.current = dailyRun;
  }, [life, dailyRun]);

  // A jar or hat that isn't unlocked (cleared storage, a copied save) falls back to the plain one.
  const jar = isJarOpen(jarById(jarId), life.points) ? jarById(jarId) : JARS[0];
  // Hats: from the Book's goals, and bought in the shop or won on the season track.
  const myHats = [...unlockedHats(life), ...ownedHats(owned)];
  const wornHat = myHats.includes(hat) ? hat : null;
  // A slime they have found (a golden one only once found), else Jelly, the slime every player starts with.
  const avatar =
    savedAvatar &&
    (savedAvatar.golden
      ? (life.goldens ?? []).includes(savedAvatar.tier)
      : savedAvatar.tier <= discovered)
      ? savedAvatar
      : { tier: 3, golden: false };
  const frozenDays = freezeLog(extras.freezes).days;
  const season = seasonAt();
  const seasonNow = seasonLog(extras.season, season);
  const twistNow = twistForWeek();
  const twistBest = twistLog(extras.twist);
  // How this player really plays (the last week's games), to size new tasks to them.
  const habitsNow = () => habitsOf(store.get("slime.playLog", []), dayKey());
  const weekNow = weeklyLog(extras.weekly, weekKey(), habitsNow(), dayKey());
  const shelf = weeklyShelf(extras.shelf, weekKey(), owned);
  // The week's shelf is kept, so it stays the same after buying from it.
  useEffect(() => {
    if (extras.shelf?.week !== shelf.week) saveExtras({ shelf });
  }, [shelf.week]); // eslint-disable-line react-hooks/exhaustive-deps
  // Missed days of the daily jar since the last visit: freezes keep the streak going, if there are enough.
  useEffect(() => {
    const spent = spendFreezes(dailyPlayed, freezeLog(extras.freezes));
    // Only told once per lost streak (the same missed days are found again on every visit).
    if (
      spent.lost &&
      store.get("slime.lostStreakTold", null) !== spent.endedOn
    ) {
      store.set("slime.lostStreakTold", spent.endedOn);
      setFreezeNote({ lost: spent.lost, missed: spent.missed });
    }
    if (!spent.used) return;
    saveExtras({ freezes: spent.log });
    setFreezeNote({ streak: spent.saved, used: spent.used });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // The daily jar is always the classic one, so it is the same for everyone.
  const isGameShown =
    phase === "play" || phase === "paused" || phase === "over";
  const shownJar = dailyRun
    ? jarForDay(dailyRun)
    : twistRun
    ? twistForWeek(twistRun).jar
    : isGameShown && gameJarId
    ? jarById(gameJarId)
    : jar;
  // The Best on the HUD: this jar's own (the daily jar shows the all-time Best).
  const hudBest = twistRun
    ? twistBest.best
    : dailyRun
    ? best
    : life.jarBest?.[shownJar.id] ?? 0;
  // A player with a nickname never types it again: each game's score saves by itself when the game ends (or is
  // left), and a score waiting for a nickname saves the moment one is picked.
  const savedResult = useRef(null);
  useEffect(() => {
    // A weekly twist's score isn't a record: its jar plays differently.
    if (
      !playerName ||
      result.score < 1 ||
      result.twist ||
      savedResult.current === result
    )
      return;
    savedResult.current = result;
    setAutoSave("saving");
    saveScore(playerName, result.score, {
      club,
      daily: result.daily,
      top: avatar.tier,
      hat: wornHat,
      jar: result.jar,
      game: result.ticket,
      drops: result.drops,
    })
      .then(() => {
        setSaved(true);
        setAutoSave(null);
      })
      .catch(() => setAutoSave("failed"));
  }, [result, playerName]); // eslint-disable-line react-hooks/exhaustive-deps

  // Points of the game being played that already count toward the total that opens jars (see bankPoints).
  const bankedRef = useRef(0);
  /**
   * Adds points to the total that opens jars. A game's points count when it ends, but also when the player goes
   * home in the middle of it or starts another one instead, so a long game left open isn't worth nothing.
   */
  const bankPoints = useCallback((points) => {
    if (points <= 0) return;
    const nextLife = {
      ...lifeRef.current,
      points: lifeRef.current.points + points,
    };
    lifeRef.current = nextLife;
    setLife(nextLife);
    store.set("slime.life", nextLife);
  }, []);

  /** Writes the game being played to the device, to continue it later. */
  const keepRun = useCallback(() => {
    const state = gameRef.current.serialize();
    if (!state || state.drops < 1) return;
    const run = {
      ticket: gameTicketRef.current,
      day: dailyRun,
      twist: twistRun,
      jarId:
        challengeRef.current?.jarId ??
        (twistRun ? twistForWeek(twistRun).jar.id : gameJarId ?? jar.id),
      score: state.score,
      banked: bankedRef.current,
      state,
      seed: gameSeedRef.current,
      versus: challengeRef.current,
    };
    store.set("slime.run", run);
    setSavedRun(run);
  }, [dailyRun, twistRun, jar, gameJarId]);

  // A game in progress is kept on the device every few seconds and when the game goes to the background, so a
  // closed tab or a locked phone doesn't lose it.
  useEffect(() => {
    if (phase !== "play" && phase !== "paused") return undefined;
    const keep = keepRun;
    const timer = setInterval(keep, 3000);
    const onHide = () => document.hidden && keep();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", keep);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", keep);
    };
  }, [phase, keepRun]);
  // A daily jar from another day can't be continued.
  useEffect(() => {
    if (savedRun?.day && savedRun.day !== dayKey()) forgetRun();
  }, [savedRun, forgetRun]);

  // Outside a game the music is calm again.
  useEffect(() => {
    if (phase !== "play" && phase !== "paused") sfx.setTension(0);
  }, [phase]);

  // The board shows what Best shows: a best score made before the nickname was picked (or under an older
  // nickname) is saved under the current one, once.
  useEffect(() => {
    if (!playerName || best < 1) return;
    const onBoard = store.get("slime.boardBest", {});
    if ((onBoard[playerName] ?? 0) >= best) return;
    // Only with the ticket of the game that made it (slime.bestTicket, kept when a game sets the Best).
    const proof = store.get("slime.bestTicket", null);
    if (proof?.score !== best || !proof.game) return;
    saveScore(playerName, best, {
      club,
      top: avatar.tier,
      hat: wornHat,
      game: proof.game,
      drops: proof.drops,
    })
      .then(() => {
        store.set("slime.boardBest", { ...onBoard, [playerName]: best });
        setBoardStamp((n) => n + 1);
      })
      .catch(() => {});
  }, [playerName]); // eslint-disable-line react-hooks/exhaustive-deps

  // Behind a page nothing needs to move (and a game that just ended stays as it was).
  const isPageShown = PAGES.includes(phase);
  useEffect(() => {
    gameRef.current?.setPaused(isPageShown);
  }, [isPageShown]);

  // In a club: who moved ahead of the player this week since they last looked.
  useEffect(() => {
    if (phase !== "home" || !club || !playerName) return;
    let current = true;
    loadRecords("week", club)
      .then((rows) => {
        if (!current) return;
        setClubRows(rows ?? []);
        const { ahead, passedBy: fresh } = whoPassed(
          rows ?? [],
          playerName,
          store.get("slime.clubAhead", [])
        );
        store.set("slime.clubAhead", ahead);
        setPassedBy(fresh);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [phase, club, playerName]);

  const lastWarn = useRef(0);
  // The second chance on offer (the jar waits), and the goo the game's callbacks see.
  const [rescueAsk, setRescueAsk] = useState(false);
  // Second chances taken today ({ day, n }): each one costs 100 more that day.
  const [rescueLog, setRescueLog] = useState(() =>
    store.get("slime.rescues", null)
  );
  const rescueCost = rescuePrice(rescueLog, dayKey());
  const rescueCostRef = useRef(rescueCost);
  rescueCostRef.current = rescueCost;
  const gooRef = useRef(goo);
  useEffect(() => {
    gooRef.current = goo;
  }, [goo]);
  const bestRef = useRef(best);
  const phaseRef = useRef(phase);
  useEffect(() => {
    bestRef.current = best;
    phaseRef.current = phase;
  }, [best, phase]);

  // Settle the jar back to neutral whenever a menu is showing.
  useEffect(() => {
    if (phase !== "play") {
      tiltRef.current?.style.setProperty("--ry", "0deg");
      tiltRef.current?.style.setProperty("--rx", "5deg");
    }
  }, [phase]);

  // Create the game once.
  useEffect(() => {
    const game = new Game(canvasRef.current, {
      onScore: setScore,
      onNext: (piece) => {
        setNext(piece);
        // The first time each special piece comes up, say what it does.
        const kind = piece.frozen
          ? "frozen"
          : piece.golden
          ? "golden"
          : SPECIAL_NOTES[piece.tier]
          ? String(piece.tier)
          : null;
        const seen = store.get("slime.seenSpecials", []);
        if (kind && !seen.includes(kind)) {
          store.set("slime.seenSpecials", [...seen, kind]);
          setSpecialNote({
            piece,
            text: piece.frozen
              ? FROZEN_NOTE
              : piece.golden
              ? GOLDEN_NOTE
              : SPECIAL_NOTES[piece.tier],
            id: performance.now(),
          });
        }
      },
      onGolden: (tier) => {
        // A golden merge: say what it is (worth double), with the golden slime.
        setSpecialNote({
          piece: { tier, golden: true },
          text: `Golden ${TIERS[tier].name}! Golden merges are worth double`,
          id: performance.now(),
        });
        sfx.discover();
      },
      onHeat: (level) => {
        setHeat(level);
        setHeatNote({ level, id: performance.now() });
        sfx.discover();
        haptic("medium");
      },
      onTilt: (angle) => {
        leanRef.current = angle;
        tiltRef.current?.style.setProperty("--rz", `${angle}rad`);
      },
      onDanger: (level) => {
        setDanger(level);
        sfx.setTension(level);
        // A tick that rises as the jar gets closer to overflowing, about three a second.
        if (level > 0.12 && performance.now() - lastWarn.current > 330) {
          lastWarn.current = performance.now();
          sfx.warn(level);
        }
      },
      onHelpers: setHelpers,
      // A second chance only in a normal game (the daily jar, a friend's challenge and the twist are the same jar
      // for everyone, so their boards stay fair) and only with the goo for it.
      canRescue: () =>
        !dailyRunRef.current &&
        !challengeRef.current &&
        !twistRunRef.current &&
        gooRef.current >= rescueCostRef.current,
      onRescueAsk: () => {
        setRescueAsk(true);
        haptic("error");
      },
      onDrop: (drops) =>
        setCoach((step) =>
          step === "aim"
            ? "merge"
            : step === "line" && drops >= 7
            ? "helpers"
            : step === "helpers" && drops >= 10
            ? null
            : step
        ),
      onBoom: () => {
        haptic("heavy");
        if (!reduceMotion) {
          shakeRef.current?.animate(
            [
              { transform: "translate(0,0)" },
              { transform: "translate(-6px, 4px)" },
              { transform: "translate(5px, -3px)" },
              { transform: "translate(0,0)" },
            ],
            { duration: 300, easing: "ease-out" }
          );
        }
      },
      onMerge: (tier, n) => {
        if (n > 1) setCombo({ n, id: performance.now() });
        setCoach((step) => (step === "merge" ? "line" : step));
        haptic(tier >= 6 ? "heavy" : n > 1 ? "medium" : "light");
        if (tier >= 6 && !reduceMotion) {
          shakeRef.current?.animate(
            [
              { transform: "translate(0,0)" },
              {
                transform: `translate(${-2 - tier * 0.4}px, ${
                  2 + tier * 0.3
                }px)`,
              },
              { transform: `translate(${2 + tier * 0.4}px, -1px)` },
              { transform: "translate(0,0)" },
            ],
            { duration: 320, easing: "ease-out" }
          );
        }
      },
      onDiscover: (tier) => {
        setDiscovered((d) => {
          if (tier > d) {
            store.set("slime.discovered", tier);
            sfx.discover();
            setToast({ tier, id: performance.now() });
            return tier;
          }
          return d;
        });
      },
      onGameOver: (finalScore, top, run, wasLeft) => {
        countGame();
        // Anonymous counts for the owner's Insights (insights.js): which jar, how long, how big, which kind of game.
        track("game", game.jar.id);
        track("game_min", bucket(game.simTime / 60000, [1, 2, 4, 8]));
        track("top", String(top));
        track(
          "mode",
          dailyRunRef.current
            ? "daily"
            : challengeRef.current
            ? "challenge"
            : twistRunRef.current
            ? "twist"
            : "jar"
        );
        if (wasLeft) track("left_mid_game", game.jar.id);
        trackOnce("first_game");
        if (top >= 5) trackOnce("made_butter");
        if (top >= 8) trackOnce("made_mochi");
        if (dailyRunRef.current) trackOnce("daily_jar");
        store.set("slime.run", null);
        setSavedRun(null);
        store.set("slime.coached", true);
        setCoach(null);
        const day = dailyRunRef.current;
        const playedNow = day
          ? withDailyScore(dailyPlayedRef.current, day, finalScore)
          : dailyPlayedRef.current;
        // Jar stars count in normal games only (the daily jar is the same for everyone).
        const versus = challengeRef.current;
        // A twist game left open from an earlier week counts as a plain game (round 3 of the play-test: it was
        // scored as this week's twist); either way its jar's stars don't count (the jar played differently).
        const isTwist = twistRunRef.current === weekKey();
        const starJar =
          day || versus || twistRunRef.current ? null : game.jar.id;
        // Days kept by a streak freeze count toward the streak too.
        const streakNow = day
          ? dailyStreak(
              playedNow,
              day,
              freezeLog(store.get("slime.freezes", null)).days
            )
          : 0;
        const nextLife = lifeAfterGame(
          lifeRef.current,
          finalScore,
          run,
          Boolean(day),
          streakNow,
          starJar,
          top,
          game.jar.id
        );
        // Points that were counted when the player went home in the middle of this game aren't counted twice.
        nextLife.points -= bankedRef.current;
        // The daily jar pays a bonus toward new jars, bigger for each day in a row.
        const bonus = day ? dailyBonus(streakNow) : 0;
        nextLife.points += bonus;
        bankedRef.current = 0;
        // Hats and jars this game unlocked, to celebrate on the game-over card.
        const newHats = unlockedHats(nextLife).filter(
          (id) => !unlockedHats(lifeRef.current).includes(id)
        );
        // A new hat goes straight on, so it's seen in the next game.
        if (newHats.length) {
          setHat(newHats[0]);
          store.set("slime.hat", newHats[0]);
        }
        const newJars = JARS.filter(
          (j) =>
            isJarOpen(j, nextLife.points) &&
            !isJarOpen(j, lifeRef.current.points)
        );
        if (newJars.length) trackOnce("second_jar");
        const starsBefore = starJar ? jarStarsOf(lifeRef.current, starJar) : [];
        const newStars = starJar
          ? JAR_STARS.filter(
              (star, i) => jarStarsOf(nextLife, starJar)[i] && !starsBefore[i]
            )
          : [];
        setLife(nextLife);
        store.set("slime.life", nextLife);
        if (day) {
          setDailyPlayed(playedNow);
          store.set("slime.daily", playedNow);
        }
        setIsPopping(false);
        // Best is per jar (play-test: one jar's high scores put every other jar's Best out of reach); the daily jar
        // keeps the all-time Best.
        // The daily jar is compared with the player's earlier daily jars, a normal game with that jar's own best.
        const bestBefore = isTwist
          ? twistLog(store.get("slime.twist", null), twistRunRef.current).best
          : starJar
          ? lifeRef.current.jarBest?.[starJar] ?? 0
          : day
          ? Math.max(
              0,
              ...Object.entries(dailyPlayedRef.current)
                .filter(([d]) => d !== day)
                .map(([, s]) => s)
            )
          : bestRef.current;
        const newBest = finalScore > bestBefore;
        if (!wasLeft) haptic(newBest ? "success" : "error");
        if (finalScore > bestRef.current) {
          store.set("slime.bestTicket", {
            score: finalScore,
            game: gameTicketRef.current,
            drops: game.drops,
          });
          setBest(finalScore);
          store.set("slime.best", finalScore);
        }
        // Goo: today's tasks and the daily jar.
        let gooGained = 0;
        let tasksNews = { finished: [], allDone: false };
        {
          tasksNews = tasksAfterGame(
            tasksToday(
              taskLogRef.current,
              dayKey(),
              lifeRef.current.points,
              habitsOf(store.get("slime.playLog", []), dayKey())
            ),
            {
              score: finalScore,
              top,
              run,
              jarId: game.jar.id,
              isDaily: Boolean(day),
              isTwist,
            }
          );
          store.set("slime.tasks", tasksNews.log);
          setTaskLog(tasksNews.log);
          gooGained += tasksNews.goo;
          if (tasksNews.allDone) track("tasks_all");
        }
        // The daily jar's goo, plus the jar points as goo once every jar is open (they'd buy nothing then).
        const allJarsOpen = JARS.every((j) =>
          isJarOpen(j, lifeRef.current.points)
        );
        const jarGoo = day
          ? dailyGoo(streakNow) +
            (allJarsOpen ? dailyGooForJarPoints(streakNow) : 0)
          : 0;
        gooGained += jarGoo;
        // The week's tasks, the season track, jar ranks, the weekly twist and freezes.
        let longer = null;
        {
          longer = extrasAfterGame(
            {
              season: store.get("slime.season", null),
              weekly: store.get("slime.weekly", null),
              freezes: store.get("slime.freezes", null),
              twist: store.get("slime.twist", null),
              owned: store.get("slime.owned", []),
            },
            {
              score: finalScore,
              top,
              run,
              jarId: game.jar.id,
              starJar,
              isDaily: Boolean(day),
              isTwist,
              streak: streakNow,
              tasksDone: tasksNews.finished.length,
              allTasks: tasksNews.allDone,
              jarGamesBefore: lifeRef.current.jarGames?.[game.jar.id] ?? 0,
              habits: habitsOf(store.get("slime.playLog", []), dayKey()),
            }
          );
          saveExtras({
            season: longer.season,
            weekly: longer.weekly,
            freezes: longer.freezes,
            twist: longer.twist,
          });
          // This game joins the play log that sizes the coming days' tasks.
          store.set(
            "slime.playLog",
            withGame(
              store.get("slime.playLog", []),
              dayKey(),
              finalScore,
              top,
              run
            )
          );
          store.set("slime.owned", longer.owned);
          setOwned(longer.owned);
          gooGained += longer.goo;
          if (longer.news?.chest) track("weekly_chest");
          if (day) track("streak", bucket(streakNow, [2, 4, 8, 15, 31]));
        }
        // Level ups since the last one paid (a first run pays every level reached so far, as a welcome).
        const levelNow = levelFor(nextLife.points).level;
        const levelPaid = store.get("slime.level", 1);
        const levelGoo =
          levelNow > levelPaid ? gooForLevels(levelPaid, levelNow) : 0;
        if (levelNow > levelPaid) store.set("slime.level", levelNow);
        gooGained += levelGoo;
        // Every golden slime found for the first time pays a little goo.
        const newGoldens = (nextLife.goldens ?? []).filter(
          (tier) => !(lifeRef.current.goldens ?? []).includes(tier)
        );
        gooGained += newGoldens.length * GOLDEN_FIND_GOO;
        if (gooGained) {
          setGoo((g) => {
            store.set("slime.goo", g + gooGained);
            return g + gooGained;
          });
        }
        setResult({
          ticket: gameTicketRef.current,
          drops: game.drops,
          score: finalScore,
          top,
          newBest,
          bestBefore,
          tasksDone: tasksNews.finished,
          allTasks: tasksNews.allDone,
          dailyGoo: jarGoo,
          levelUp:
            levelNow > levelPaid ? { level: levelNow, goo: levelGoo } : null,
          newGoldens,
          versus,
          seed: gameSeedRef.current,
          newHats,
          newJars,
          newStars,
          dailyBonus: bonus,
          allJarsOpen,
          streak: streakNow,
          daily: day,
          twist: isTwist ? twistRunRef.current : null,
          longer: longer?.news ?? null,
          jar: game.jar.id,
        });
        setSaved(false);
        setAutoSave(null);
        // Signed in: the account's copy follows right after the phone's (a moment later, once it is all written).
        setTimeout(() => pushSave(accountRef.current?.id), 500);
        // A game left from the pause card goes where the player asked, not to the game-over card.
        if (!wasLeft) setTimeout(() => setPhase("over"), 700);
      },
    });
    gameRef.current = game;
    // While developing: the running game, for trying special pieces from the browser console.
    if (import.meta.env.DEV) window.slimeGame = game;
    const s0 = fitJar();
    game.resize(
      s0.w,
      s0.h,
      Math.min(window.devicePixelRatio || 1, 2.5),
      shownJar.isPixel ? PIXEL_JAR_WIDTH : 0
    );
    return () => game.destroy();
  }, []);

  // Every jar has its own sound.
  useEffect(() => {
    sfx.setVoice(shownJar.sound);
  }, [shownJar]);

  // After the game exists (effects run in order): dress the slimes and set up the jar.
  useEffect(() => {
    gameRef.current?.setHat(wornHat);
  }, [wornHat]);
  useEffect(() => {
    // Only between games: the walls and the pull of the jar change.
    if (phase !== "play" && phase !== "paused" && phase !== "over")
      gameRef.current?.setJar(jar);
  }, [jar, phase]);

  useEffect(() => {
    sfx.setSfx(sfxOn);
    store.set("slime.sfx", sfxOn);
  }, [sfxOn]);
  useEffect(() => {
    sfx.setMusic(musicOn);
    store.set("slime.music", musicOn);
  }, [musicOn]);
  // Counted once a day per device, with no name or id: how many people play, and how many are new.
  useEffect(() => {
    const today = dayKey();
    if (store.get("slime.countedDay", null) === today) return;
    countVisit(store.get("slime.countedDay", null) === null);
    store.set("slime.countedDay", today);
  }, []);

  // Browsers only allow sound after a tap: the first one anywhere wakes the audio (and starts the music).
  useEffect(() => {
    const wake = () => sfx.unlock();
    window.addEventListener("pointerdown", wake, { once: true });
    return () => window.removeEventListener("pointerdown", wake);
  }, []);

  const jarW = size.w;
  const jarH = size.h;
  useLayoutEffect(() => {
    // An arcade jar is drawn with few, big pixels.
    gameRef.current?.resize(
      jarW,
      jarH,
      Math.min(window.devicePixelRatio || 1, 2.5),
      shownJar.isPixel ? PIXEL_JAR_WIDTH : 0
    );
  }, [jarW, jarH, shownJar]);

  useEffect(() => {
    const onResize = () => setSize(fitJar());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Subtle 3D tilt that follows the pointer.
  useEffect(() => {
    if (reduceMotion) return;
    const onMove = (e) => {
      const el = tiltRef.current;
      // Only tilt while playing, so menu buttons never slide under the cursor.
      if (!el || phaseRef.current !== "play") return;
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      el.style.setProperty("--ry", `${nx * 7}deg`);
      el.style.setProperty("--rx", `${5 - ny * 4}deg`);
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  /** Start a game: a normal one in the chosen jar (or `inJar`), that day's jar (with a day), a friend's challenge, or the week's twist. */
  const start = useCallback(
    (day = null, inJar = null, versus = null, twistWeek = null) => {
      sfx.unlock();
      sfx.click();
      // A game left open that is now replaced: its points still count.
      const left = store.get("slime.run", null);
      if (left) bankPoints(left.score - (left.banked ?? 0));
      bankedRef.current = 0;
      forgetRun();
      setDailyRun(day);
      setTwistRun(twistWeek);
      twistRunRef.current = twistWeek;
      // The weekly twist's piece rules (none in other games).
      gameRef.current.setTwist(
        twistWeek ? twistForWeek(twistWeek).twist.pieces : null
      );
      // A first game ever: plain pieces for a while, and tips in the jar.
      const isFirst =
        !day &&
        lifeRef.current.games === 0 &&
        !store.get("slime.coached", false);
      // A challenge keeps its pieces exactly as the friend had them, so no gentler first game (the tips still show).
      gameRef.current.gentle = isFirst && !versus;
      setCoach(isFirst ? "aim" : null);
      // The daily jar is today's jar (jarForDay), the same for everyone.
      gameRef.current.setJar(
        day
          ? jarForDay(day)
          : twistWeek
          ? twistForWeek(twistWeek).jar
          : versus
          ? jarById(versus.jarId)
          : inJar ?? jar
      );
      setGameJarId(
        day || twistWeek ? null : versus ? versus.jarId : (inJar ?? jar).id
      );
      // Every normal game has its own seed, so it can be sent as a challenge (the friend gets the same slimes).
      const seed = day ? `daily-${day}` : versus?.seed ?? newGameSeed();
      gameSeedRef.current = seed;
      challengeRef.current = versus;
      setChallenge(versus);
      setChallengeSent(false);
      gameRef.current.start(seed);
      gameTicketRef.current = null;
      startGame().then((ticket) => {
        gameTicketRef.current = ticket;
      });
      setScore(0);
      setHeat(0);
      // Lines left over from the last game (they end on their own animation, which can't run under the game-over card)
      setHeatNote(null);
      setToast(null);
      setSpecialNote(null);
      setDanger(0);
      setCombo({ n: 0, id: 0 });
      setIsPopping(false);
      setPhase("play");
    },
    [jar, forgetRun, bankPoints]
  );
  // Challenge a friend: share a link to this game's slimes, jar and score.
  const sendChallenge = async (game) => {
    sfx.click();
    const link = challengeLink({
      seed: game.seed,
      jarId: game.jar,
      score: game.score,
      name: playerName,
    });
    const text = `I scored ${game.score.toLocaleString()} in the ${
      jarById(game.jar).name
    } in Slime Merge. Same slimes, your turn: can you beat me?`;
    try {
      if (navigator.share) await navigator.share({ text, url: link });
      else {
        await navigator.clipboard.writeText(`${text}\n${link}`);
        setChallengeSent(true);
      }
    } catch {
      /* the share sheet was closed */
    }
  };

  /** Continue the game that was left open. */
  const continueRun = () => {
    const run = savedRun;
    if (!run) return;
    sfx.unlock();
    sfx.click();
    setDailyRun(run.day);
    gameTicketRef.current = run.ticket ?? null;
    // A twist game from a week that's over goes on as that week's twist.
    setTwistRun(run.twist ?? null);
    twistRunRef.current = run.twist ?? null;
    gameRef.current.setTwist(
      run.twist ? twistForWeek(run.twist).twist.pieces : null
    );
    setCoach(null);
    // The game goes on in its own jar; a jar picked since stays picked for the next game.
    setGameJarId(run.day || run.twist ? null : run.jarId);
    bankedRef.current = run.banked ?? 0;
    gameRef.current.gentle = false;
    gameRef.current.setJar(
      run.day
        ? jarForDay(run.day)
        : run.twist
        ? twistForWeek(run.twist).jar
        : jarById(run.jarId)
    );
    gameSeedRef.current = run.day ? `daily-${run.day}` : run.seed ?? null;
    challengeRef.current = run.versus ?? null;
    setChallenge(run.versus ?? null);
    gameRef.current.restore(run.state, gameSeedRef.current);
    setHeat(heatAt(gameRef.current.drops));
    setHeatNote(null);
    setToast(null);
    setSpecialNote(null);
    setDanger(0);
    setCombo({ n: 0, id: 0 });
    setIsPopping(false);
    setPhase("play");
  };
  // "Play again" after a daily jar starts a normal game: the daily is one try.
  const playAgain = () =>
    result.twist ? start(null, null, null, weekKey()) : start(null);

  const togglePause = useCallback(() => {
    setIsSureRestart(false);
    setPhase((p) => {
      if (p === "play") {
        gameRef.current.setPaused(true);
        return "paused";
      }
      if (p === "paused") {
        gameRef.current.setPaused(false);
        return "play";
      }
      return p;
    });
  }, []);

  // Keyboard controls
  useEffect(() => {
    const onKey = (e) => {
      const g = gameRef.current;
      if (phase === "play") {
        if (e.key === "ArrowLeft" || e.key === "a") g.nudgeAim(-16);
        else if (e.key === "ArrowRight" || e.key === "d") g.nudgeAim(16);
        else if (e.key === " " || e.key === "ArrowDown" || e.key === "s") {
          e.preventDefault();
          g.drop();
        } else if (e.key === "h") g.hold();
        else if ((e.key === "Escape" || e.key === "p") && !g.asking)
          togglePause();
      } else if (phase === "paused" && (e.key === "Escape" || e.key === "p"))
        togglePause();
      else if (
        (phase === "home" || phase === "over") &&
        e.key === "Enter" &&
        e.target.tagName !== "INPUT" &&
        e.target.tagName !== "BUTTON"
      )
        start(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, start, togglePause]);

  /** Where a tap lands inside the jar, in the game's own measures (also right while the ship jar leans). */
  const toJar = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const lean = leanRef.current;
    const width = lean ? canvas.offsetWidth : rect.width;
    const height = lean ? canvas.offsetHeight : rect.height;
    return {
      x: ((dx * Math.cos(lean) + dy * Math.sin(lean)) / width + 0.5) * W,
      y:
        ((dy * Math.cos(lean) - dx * Math.sin(lean)) / height + 0.5) *
        gameRef.current.h,
    };
  };
  const toLogical = (e) => toJar(e).x;
  const onPointerDown = (e) => {
    if (phase !== "play" || isPopping) return;
    gameRef.current.setAim(toLogical(e));
  };
  const onPointerMove = (e) => {
    if (phase !== "play" || isPopping) return;
    gameRef.current.setAim(toLogical(e));
  };
  const onPointerUp = (e) => {
    if (phase !== "play") return;
    if (isPopping) {
      // The Pop helper: this tap picks the piece to pop instead of dropping one.
      const at = toJar(e);
      if (gameRef.current.popAt(at.x, at.y)) {
        haptic("medium");
        setIsPopping(false);
      }
      return;
    }
    gameRef.current.setAim(toLogical(e));
    gameRef.current.drop();
  };

  const isInGame = phase === "play" || phase === "paused";
  /** Leaving a game from the pause card: what was scored so far still counts (best, goals, the boards). */
  const leaveGame = () => {
    if (gameRef.current.score > 0) gameRef.current.gameOver(true);
  };
  /** The Home button at the top: from a game (its score is kept) or from any page. */
  const goHome = () => {
    sfx.click();
    setRescueAsk(false);
    if (isInGame) {
      gameRef.current.asking = false;
      gameRef.current.setPaused(false);
      {
        // Going home doesn't end the game: it waits there to be continued. What was scored so far already
        // counts for Best and, with a nickname, for the board.
        const soFar = gameRef.current.score;
        bankPoints(soFar - bankedRef.current);
        bankedRef.current = soFar;
        keepRun();
        if (soFar > best) {
          setBest(soFar);
          store.set("slime.best", soFar);
        }
        if (playerName && soFar > 0 && !twistRun) {
          saveScore(playerName, soFar, {
            club,
            daily: dailyRun,
            top: gameRef.current.runMax,
            hat: wornHat,
            jar: gameRef.current.jar.id,
            game: gameTicketRef.current,
            drops: gameRef.current.drops,
          })
            .then(() => setBoardStamp((n) => n + 1))
            .catch(() => {});
        }
      }
    }
    if (isInGame || phase === "over") gameRef.current.reset("demo");
    setPhase("home");
  };
  const isPage = PAGES.includes(phase);
  useEffect(() => {
    if (phase !== "over" || !result) return undefined;
    const card =
      life.games === 1 &&
      store.get("slime.nameAuto", false) &&
      !store.get("slime.nameOffered", false)
        ? "name"
        : hasAccounts &&
          account.isReady &&
          !account.user &&
          age !== "child" &&
          !store.get("slime.saveOffered", false) &&
          (life.games >= 3 || result.newJars?.length)
        ? "save"
        : null;
    if (!card) return undefined;
    // The score and its news first; the card slides up after a breath.
    const timer = setTimeout(() => {
      store.set(
        card === "name" ? "slime.nameOffered" : "slime.saveOffered",
        true
      );
      setWelcomeCard(card);
    }, 1600);
    return () => clearTimeout(timer);
  }, [phase, result]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (phase !== "over") setWelcomeCard(null);
  }, [phase]);
  // The arena has its own jar: the one behind the pages rests meanwhile, and last week's prize is looked for.
  useEffect(() => {
    if (phase !== "arena") return undefined;
    gameRef.current?.setPaused(true);
    claimArenaPrize().then((prize) => {
      if (!prize?.place) return;
      const goo = WEEKLY_PRIZES[prize.place - 1] ?? 0;
      setGoo((g) => {
        store.set("slime.goo", g + goo);
        return g + goo;
      });
      setOwned((list) => {
        const next = list.includes("champion") ? list : [...list, "champion"];
        store.set("slime.owned", next);
        return next;
      });
      setArenaPrize(prize);
    });
    return () => gameRef.current?.setPaused(false);
  }, [phase === "arena"]); // eslint-disable-line react-hooks/exhaustive-deps
  // Each time the phone turns (portrait ↔ landscape), the page is set straight again and the tab bar redrawn
  // (`turns`). Owner: after turning the phone on its side and back, the bar's buttons stopped working. On iPhone the
  // turn can leave the page scrolled or zoomed a little, so taps land off what's drawn; and the turn finishes after
  // the first resize, so the setting straight is done again as it settles.
  const [turns, setTurns] = useState(0);
  useEffect(() => {
    let wasWide = window.innerWidth > window.innerHeight;
    let timers = [];
    const straighten = () => {
      // Back to no zoom: writing the viewport tag again makes Safari drop a zoom left over from the turn.
      const tag = document.querySelector('meta[name="viewport"]');
      if (tag) tag.setAttribute("content", tag.getAttribute("content"));
      window.scrollTo(0, 0);
      if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
      setTurns((n) => n + 1);
    };
    const onTurn = (event) => {
      const isWide = window.innerWidth > window.innerHeight;
      if (event.type !== "orientationchange" && isWide === wasWide) return;
      wasWide = isWide;
      timers.forEach(clearTimeout);
      timers = [0, 250, 700, 1500].map((ms) => setTimeout(straighten, ms));
    };
    const screenTurn = window.screen?.orientation;
    window.addEventListener("resize", onTurn);
    window.addEventListener("orientationchange", onTurn);
    screenTurn?.addEventListener?.("change", onTurn);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("resize", onTurn);
      window.removeEventListener("orientationchange", onTurn);
      screenTurn?.removeEventListener?.("change", onTurn);
    };
  }, []);
  // The winter look (winter.js), decided once per visit.
  const [winter] = useState(isWinter);
  // The tab bar on the pages (not in a game, the arena, the first "What's new" or the owner's page).
  // The Arena hides the bar while a match is on, so it can't be left by a stray tap.
  const tab =
    phase === "arena" && isArenaMatch
      ? null
      : phase === "book" && cardFrom === "more"
      ? "more"
      : {
          home: "play",
          daily: "play",
          season: "play",
          calendar: "play",
          jars: "jars",
          book: "jars",
          shop: "shop",
          arena: "more",
          more: "more",
          records: "top",
          club: "top",
        }[phase] ?? null;
  const openTab = (id) => {
    if (
      id === tab &&
      phase !== "daily" &&
      phase !== "season" &&
      phase !== "account"
    )
      return;
    sfx.click();
    haptic("light");
    setCardFrom("home");
    setPhase(
      {
        play: "home",
        jars: "jars",
        shop: "shop",
        more: "more",
        top: club ? "club" : "records",
      }[id]
    );
  };
  // A page reached from a tab has no Back; reached from a game-over card it goes back there.
  const tabBack = cardFrom === "home" ? null : closeCard;
  // Screens with a back arrow in the top bar: those opened from a tab's page, and those opened from More's list.
  const hasBack =
    SUB_SCREENS.includes(phase) ||
    (cardFrom === "more" &&
      phase !== "more" &&
      !(phase === "arena" && isArenaMatch));
  // Dots: something new waits on a tab (seen counts kept on the device, cleared by visiting the tab).
  const openJarCount = JARS.filter((j) => isJarOpen(j, life.points)).length;
  const hatCount = unlockedHats(life).length + (life.goldens ?? []).length;
  const tabDots = {
    // A new week's shelf not looked at yet, with something on it the player can afford (owner: a dot that never went
    // away looked like a mistake next to the coin).
    shop:
      seen.shelf !== weekKey() &&
      shelf.ids.some(
        (id) => !owned.includes(id) && goo >= (lookById(id)?.price ?? Infinity)
      ),
    jars: openJarCount > seen.jars || hatCount > seen.book,
  };
  useEffect(() => {
    const now =
      phase === "book"
        ? { ...seen, book: hatCount }
        : phase === "jars"
        ? { ...seen, jars: openJarCount }
        : phase === "shop"
        ? { ...seen, shelf: weekKey() }
        : null;
    if (
      !now ||
      (now.book === seen.book &&
        now.jars === seen.jars &&
        now.shelf === seen.shelf)
    )
      return;
    setSeen(now);
    store.set("slime.seenTabs", now);
  }, [phase, hatCount, openJarCount]); // eslint-disable-line react-hooks/exhaustive-deps
  const pickJar = (id) => {
    sfx.click();
    setJarId(id);
    store.set("slime.jar", id);
  };
  const pickHat = (id) => {
    sfx.click();
    setHat(id);
    store.set("slime.hat", id);
  };
  /**
   * The game-over card's rewards: a small grid of tiles, a picture and a number each (owner: the card scrolled,
   * was narrow and had too much text). Biggest news first; a tile with somewhere to go is a button. Words are only in
   * the labels, for screen readers and a long press.
   */
  const rewardTiles = [];
  // A jar was picked while this game was open: the card says which jar this game was in, and Play goes to the new one.
  const isOtherJarNext =
    Boolean(result?.jar) &&
    !result.daily &&
    !result.twist &&
    !result.versus &&
    result.jar !== jar.id;
  const longerNews = result?.longer;
  if (result) {
    const add = (tile) => rewardTiles.push(tile);
    for (const j of result.newJars ?? [])
      add({
        key: `jar-${j.id}`,
        art: <JarIcon />,
        value: `${j.name.replace(/ jar$/, "")} ›`,
        label: `New jar: ${j.name}. Play it`,
        tone: "fresh",
        onClick: () => {
          pickJar(j.id);
          start(null, j);
        },
      });
    for (const reward of longerNews?.seasonRewards.filter((r) => r.id) ?? [])
      add({
        key: `season-${reward.step}`,
        art: <LookArt look={reward} size={34} />,
        value: (lookById(reward.id)?.name ?? "New!").split(" ")[0],
        label: `Season step ${reward.step}: ${lookById(reward.id)?.name}`,
        tone: "season",
        onClick: () => openCard("season", "over"),
      });
    for (const id of result.newHats ?? [])
      add({
        key: `hat-${id}`,
        art: <SlimeIcon tier={4} hat={id} size={34} />,
        value: (HATS[id]?.name ?? "New!").split(" ")[0],
        label: `New hat: ${HATS[id]?.name ?? ""}`,
      });
    for (const rank of longerNews?.ranks ?? [])
      add({
        key: `rank-${rank.id}`,
        art: <span className={`rank-badge rank-${rank.id}`}>◆</span>,
        value: `+${rank.goo}`,
        goo: true,
        label: `${rank.name} rank in the ${jarById(result.jar).name}: ${
          rank.goo
        } goo`,
      });
    if (result.levelUp)
      add({
        key: "level",
        art: <span className="tile-lv">LV {result.levelUp.level}</span>,
        value: `+${result.levelUp.goo}`,
        goo: true,
        label: `Level up! Level ${result.levelUp.level}: ${result.levelUp.goo} goo`,
      });
    if (result.newStars?.length)
      add({
        key: "stars",
        art: <span className="tile-star">★</span>,
        value: `+${result.newStars.length}`,
        label: `Jar stars: ${result.newStars
          .map((star) => star.text)
          .join(", ")}`,
        tone: "gold",
      });
    if (result.dailyBonus > 0)
      add({
        key: "daily",
        art: <span className="tile-emoji">🔥</span>,
        value: `+${result.dailyGoo}`,
        goo: true,
        label: `${result.streak} days in a row: ${result.dailyGoo} goo${
          result.allJarsOpen ? "" : ` and ${result.dailyBonus} jar points`
        }`,
      });
    if (longerNews?.seasonStars > 0)
      add({
        key: "season",
        art: <span className="tile-star season-star">★</span>,
        value: `+${longerNews.seasonStars}${longerNews.catchUp ? " ×2" : ""}`,
        label: `${season.theme.name}: ${longerNews.seasonStars} season stars${
          longerNews.catchUp ? " (double: catching up)" : ""
        }, step ${longerNews.seasonStep}`,
        tone: "season",
        onClick: () => openCard("season", "over"),
      });
    if (result.tasksDone?.length) {
      const goo =
        result.tasksDone.reduce((sum, task) => sum + task.goo, 0) +
        (result.allTasks ? ALL_TASKS_BONUS : 0);
      add({
        key: "tasks",
        art: <span className="tile-check">✓</span>,
        value: `+${goo}`,
        goo: true,
        label: `Tasks done: ${result.tasksDone
          .map((task) => task.text)
          .join(", ")}. ${goo} goo`,
      });
    }
    if (longerNews?.weeklyDone.length)
      add({
        key: "weekly",
        art: (
          <span className="tile-emoji">{longerNews.chest ? "🎁" : "📅"}</span>
        ),
        value: `+${longerNews.weeklyGoo}`,
        goo: true,
        label: `${
          longerNews.chest ? "Week chest! " : ""
        }Week tasks done: ${longerNews.weeklyDone.join(", ")}. ${
          longerNews.weeklyGoo
        } goo`,
      });
    const stepGoo =
      longerNews?.seasonRewards
        .filter((r) => r.kind === "goo")
        .reduce((sum, r) => sum + r.n, 0) ?? 0;
    if (stepGoo)
      add({
        key: "season-goo",
        art: <span className="tile-emoji">🎁</span>,
        value: `+${stepGoo}`,
        goo: true,
        label: `Season step ${longerNews.seasonStep}: ${stepGoo} goo`,
        tone: "season",
      });
    if (result.newGoldens?.length)
      add({
        key: "golden",
        art: <SlimeIcon tier={result.newGoldens.at(-1)} golden size={30} />,
        value: `+${result.newGoldens.length * GOLDEN_FIND_GOO}`,
        goo: true,
        label: `${result.newGoldens.length} new golden slimes: ${
          result.newGoldens.length * GOLDEN_FIND_GOO
        } goo`,
      });
    if (longerNews?.freezesGained)
      add({
        key: "freeze",
        art: <FreezeIcon size={28} />,
        value: `+${longerNews.freezesGained}`,
        label: `${longerNews.freezesGained} streak freeze`,
      });
  }
  const joinClub = (code) => {
    sfx.click();
    setClub(code);
    store.set("slime.club", code);
    store.set("slime.clubAhead", []);
  };
  const leaveClub = () => {
    setClub(null);
    store.set("slime.club", null);
    setPassedBy([]);
  };

  return (
    <div
      className={`app ${PAGES.includes(phase) ? "is-page" : ""} ${
        tab ? "has-tabs" : ""
      } ${winter ? "winter" : ""} ${
        PAGES.includes(phase) ? `arcade ${theme === "dark" ? "" : "day"}` : ""
      }`}
    >
      {isSplashUp && <Splash onDone={() => setIsSplashUp(false)} />}
      {/* Back from paying: the goo arriving, or (signed out / slow) where it will show */}
      {checkout && (
        <div className="overlay over-overlay">
          <div className="card small thanks-card" role="status">
            <GooIcon size={56} />
            {checkout.status === "arrived" ? (
              <>
                <h2>+{checkout.goo.toLocaleString()} goo!</h2>
                <p className="sub">Thank you! Spend it in the shop.</p>
              </>
            ) : checkout.status === "late" ? (
              <>
                <h2>Thank you!</h2>
                <p className="sub">
                  Your goo is on its way. It shows up in the shop in a minute or
                  two.
                </p>
              </>
            ) : (
              <>
                <h2>Thank you!</h2>
                <p className="sub">Your goo is on its way…</p>
              </>
            )}
            <button
              className="btn"
              onClick={() => {
                setCheckout(null);
                setCardFrom("home");
                setPhase("shop");
              }}
            >
              To the shop
            </button>
          </div>
        </div>
      )}
      {/* The game-over card sits over the whole screen (outside the jar, which moves), so it can be wide */}
      {phase === "over" && welcomeCard && (
        <div
          className="welcome-backdrop"
          onClick={(event) =>
            event.target === event.currentTarget && setWelcomeCard(null)
          }
        >
          {welcomeCard === "name" ? (
            <NameOffer
              name={playerName}
              hat={wornHat}
              age={age}
              onAge={answerAge}
              onName={pickName}
              onDone={(chosen) => {
                if (chosen) store.set("slime.nameAuto", false);
                setWelcomeCard(null);
              }}
            />
          ) : (
            <SaveOffer
              hat={wornHat}
              age={age}
              onAge={(years) => {
                answerAge(years);
                if (years < 13) setWelcomeCard(null);
              }}
              onDone={() => setWelcomeCard(null)}
            />
          )}
        </div>
      )}
      {phase === "over" && (
        <div className="overlay over-overlay">
          <div className="card small over-card">
            <p className="eyebrow">
              {result.daily
                ? "Daily jar"
                : result.twist
                ? twistForWeek(result.twist).twist.name
                : isOtherJarNext
                ? `Overflow! · ${jarById(result.jar).name}`
                : "Overflow!"}
            </p>
            {/* The score with the biggest slime made beside it */}
            <div className="over-score">
              <SlimeIcon tier={result.top} size={50} />
              <div className="final">{result.score.toLocaleString()}</div>
            </div>
            <p className={`over-best ${result.newBest ? "is-new" : ""}`}>
              {result.newBest
                ? result.daily
                  ? "✦ Best daily jar"
                  : result.twist
                  ? "✦ Best this week"
                  : "✦ New best"
                : `${
                    result.daily
                      ? "Best daily"
                      : result.twist
                      ? "Best this week"
                      : "Best"
                  } ${result.bestBefore.toLocaleString()}`}
            </p>
            {result.versus && (
              <p
                className={`versus-result ${
                  result.score > result.versus.score ? "won" : ""
                }`}
              >
                {result.score > result.versus.score ? (
                  <>
                    🏆 You beat <b>{result.versus.name}</b>!
                  </>
                ) : (
                  <>
                    <b>{result.versus.name}</b> wins by{" "}
                    {(result.versus.score - result.score).toLocaleString()}
                  </>
                )}
              </p>
            )}
            <button
              className="btn"
              onClick={() =>
                result.versus && result.score <= result.versus.score
                  ? start(null, null, result.versus)
                  : playAgain()
              }
            >
              {result.daily
                ? "Play Classic"
                : result.versus && result.score <= result.versus.score
                ? "Try again"
                : isOtherJarNext
                ? `Play ${jar.name.replace(/ jar$/, "")}`
                : "Play again"}
            </button>
            {/* What this game brought: a small grid of tiles */}
            {rewardTiles.length > 0 && (
              <ul className="over-rewards">
                {rewardTiles.map((tile) => {
                  const body = (
                    <>
                      <span className="tile-art" aria-hidden="true">
                        {tile.art}
                      </span>
                      <b aria-hidden="true">
                        {tile.goo && <GooIcon />}
                        {tile.value}
                      </b>
                    </>
                  );
                  return (
                    <li key={tile.key} className={tile.tone ?? ""}>
                      {tile.onClick ? (
                        <button
                          onClick={tile.onClick}
                          aria-label={tile.label}
                          title={tile.label}
                        >
                          {body}
                        </button>
                      ) : (
                        <span
                          role="img"
                          aria-label={tile.label}
                          title={tile.label}
                        >
                          {body}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {result.score > 0 &&
              !saved &&
              !result.twist &&
              (!playerName || autoSave === "failed") && (
                <SaveScore
                  score={result.score}
                  initialName={playerName}
                  extras={{
                    club,
                    daily: result.daily,
                    top: avatar.tier,
                    hat: wornHat,
                    jar: result.jar,
                  }}
                  onSaved={(name) => {
                    // Typed here the first time (or after a failed save): from now on it saves by itself.
                    savedResult.current = result;
                    rename(name);
                    setSaved(true);
                    setAutoSave(null);
                  }}
                />
              )}
            {/* Plain links under the card: home, the board, and a challenge link */}
            <nav className="over-links" aria-label="More">
              <button onClick={() => setPhase("home")}>Home</button>
              <button
                onClick={() =>
                  result.daily ? openCard("daily", "over") : openRecords("over")
                }
              >
                {result.daily ? "Today’s board" : club ? "Club" : "Top players"}
              </button>
              {!result.daily &&
                !result.twist &&
                result.score > 0 &&
                result.seed && (
                  <button onClick={() => sendChallenge(result)}>
                    {challengeSent
                      ? "Link copied!"
                      : result.versus
                      ? "Send it back"
                      : "Challenge"}
                  </button>
                )}
            </nav>
          </div>
        </div>
      )}
      {isHowToOpen && !isSplashUp && (
        <div className="howto-overlay">
          <HowToPlay
            onDone={(play) => {
              sfx.click();
              store.set("slime.howtoSeen", true);
              setIsHowToOpen(false);
              // A brand-new player goes straight into their first game either way (round 3 of the play-test: ✕ left
              // them on a busy home page).
              if ((play || lifeRef.current.games === 0) && phase === "home")
                start(null);
            }}
          />
        </div>
      )}
      <div className="backdrop" aria-hidden="true">
        <span className="orb o1" />
        <span className="orb o2" />
        <span className="orb o3" />
        <span className="grain" />
        {winter && <Snowfall />}
      </div>

      {/* On a tab's page the top is the player's bar (owner's picture: their slime, name and level, stars and goo,
          one gear); in a game and on screens opened from a tab it stays the row of small buttons. */}
      {tab && !hasBack ? (
        <header className="topbar player-top">
          <PlayerBar
            name={playerName || "Me"}
            level={levelFor(life.points).level}
            stars={countJarStars(life.jarBest ?? {}, life.jarTop ?? {})}
            goo={goo}
            hat={wornHat}
            avatar={avatar}
            onMe={() => openCard("account", phase)}
            onStars={() => openTab("jars")}
            onGoo={() => {
              openTab("shop");
              // On the website the goo packs are at the bottom of the Shop: go straight to them.
              setTimeout(
                () =>
                  document
                    .getElementById("goo-packs")
                    ?.scrollIntoView({ behavior: "smooth", block: "center" }),
                350
              );
            }}
            onSettings={() => {
              sfx.click();
              setIsSettingsOpen(true);
            }}
          />
        </header>
      ) : (
        <header className="topbar">
          <div className={`brand ${phase === "home" ? "on-home" : "in-game"}`}>
            <SlimeIcon tier={3} size={34} />
            <span className="brand-name">
              slime<b>merge</b>
            </span>
          </div>
          <div className="actions">
            {/* How to get back (owner: "no need for x or back in the main page of each tab, only if inside that tab we
              move to a different screen like the game"): a tab's main page has nothing (the tab bar is the way
              around); a screen opened from it (or from More: the Arena, the Slime book) has a back arrow to where it came from;
              a game has Home. */}
            {hasBack ? (
              <button
                className="icon-btn"
                onClick={closeCard}
                aria-label="Back"
              >
                {Icon.back}
              </button>
            ) : (
              phase !== "home" &&
              !tab && (
                <button className="icon-btn" onClick={goHome} aria-label="Home">
                  {Icon.home}
                </button>
              )
            )}
            {(phase === "play" || phase === "paused") && !rescueAsk && (
              <button
                className="icon-btn"
                onClick={togglePause}
                aria-label="Pause"
              >
                {Icon.pause}
              </button>
            )}
            {(phase === "home" || phase === "paused") && (
              <button
                className="icon-btn help-btn"
                onClick={() => setIsHowToOpen(true)}
                aria-label="How to play"
              >
                ?
              </button>
            )}
            <button
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Light mode" : "Night mode"}
            >
              {theme === "dark" ? Icon.sun : Icon.moon}
            </button>
            {/* Music and sound effects, each its own button (owner) */}
            <button
              className={`icon-btn ${musicOn ? "" : "is-off"}`}
              onClick={() => setMusicOn((on) => !on)}
              aria-label="Music"
              aria-pressed={musicOn}
              title={musicOn ? "Music on" : "Music off"}
            >
              {musicOn ? Icon.music : Icon.musicOff}
            </button>
            <button
              className={`icon-btn ${sfxOn ? "" : "is-off"}`}
              onClick={() => {
                const on = !sfxOn;
                setSfxOn(on);
                sfx.setSfx(on);
                sfx.click();
              }}
              aria-label="Sound effects"
              aria-pressed={sfxOn}
              title={sfxOn ? "Sound effects on" : "Sound effects off"}
            >
              {sfxOn ? Icon.sound : Icon.mute}
            </button>
            {/* The player's own page: nickname and sign-in (not in a game) */}
            {phase !== "play" && phase !== "paused" && phase !== "account" && (
              <button
                className="icon-btn"
                onClick={() => openCard("account", phase)}
                aria-label="Me: nickname and sign-in"
              >
                {Icon.me}
              </button>
            )}
          </div>
        </header>
      )}
      {isSettingsOpen && (
        <SettingsMenu
          icons={Icon}
          isNight={theme === "dark"}
          onNight={toggleTheme}
          musicOn={musicOn}
          onMusic={() => setMusicOn((on) => !on)}
          sfxOn={sfxOn}
          onSfx={toggleSfx}
          onHowTo={() => {
            setIsSettingsOpen(false);
            setIsHowToOpen(true);
          }}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}

      <section className="hud" style={{ width: size.w }}>
        <div className="pill stat">
          <span className="label">Score</span>
          <span className="value" key={score}>
            {score}
          </span>
        </div>
        <div className="pill next">
          <span className="label">Next</span>
          {/* Outside a game there is no next piece: an empty spot, not a bomb with no name */}
          {isInGame ? (
            <SlimeIcon
              tier={next.tier}
              frozen={next.frozen}
              golden={next.golden}
              size={40}
              className="bob"
            />
          ) : (
            <span className="next-empty" aria-hidden="true" />
          )}
          <span className="next-name">{isInGame ? pieceName(next) : "—"}</span>
        </div>
        <div className="pill stat right">
          <span className="label">Best</span>
          <span className="value">{hudBest}</span>
        </div>
      </section>

      <main className="stage">
        <div className="stage-inner" style={{ width: size.w, height: size.h }}>
          <div
            className={`tilt ${shownJar.rocking ? "is-rocking" : ""}`}
            ref={tiltRef}
          >
            <div
              className={`jar-back jar-${shownJar.id}`}
              style={{ width: jarW, height: jarH }}
            />
            <div
              className={`jar jar-${shownJar.id} ${
                shownJar.isPixel ? "is-pixel" : ""
              } ${danger > 0.1 ? "is-danger" : ""} ${
                isPopping ? "is-popping" : ""
              }`}
              style={{ width: jarW, height: jarH, "--danger": danger }}
            >
              <div className="jar-shake" ref={shakeRef}>
                <canvas
                  ref={canvasRef}
                  style={{ width: jarW, height: jarH }}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                />
              </div>
              <span className="glint" aria-hidden="true" />

              {combo.n > 1 && phase === "play" && (
                <div className="combo" key={combo.id}>
                  combo <b>×{combo.n}</b>
                </div>
              )}
              {isPopping && phase === "play" && (
                <div className="pop-hint">Tap a slime to pop it</div>
              )}
              {/* Too high: a ring that empties and the seconds left, so an overflow never comes as a surprise. */}
              {danger > 0.12 && phase === "play" && (
                <div
                  className="overflow-warn"
                  role="alert"
                  style={{ "--left": 1 - danger }}
                >
                  <b>
                    {Math.max(1, Math.ceil((1 - danger) * OVERFLOW_SECONDS))}
                  </b>
                  <span>
                    {shownJar.isUpsideDown ? "Too low!" : "Too high!"}
                  </span>
                </div>
              )}
              {coach && phase === "play" && !isPopping && (
                <div
                  className={`coach coach-${coach}`}
                  key={coach}
                  role="status"
                >
                  {COACH_TIPS[coach]}
                </div>
              )}
              {dailyRun && isInGame && (
                <div className="daily-tag">Daily jar</div>
              )}
              {twistRun && isInGame && (
                <div className="daily-tag twist-tag">
                  {twistForWeek(twistRun).twist.name}
                </div>
              )}
              {challenge && isInGame && (
                <div
                  className={`daily-tag versus-tag ${
                    score > challenge.score ? "won" : ""
                  }`}
                >
                  {score > challenge.score ? "🏆 " : ""}Beat {challenge.name}:{" "}
                  {challenge.score.toLocaleString()}
                </div>
              )}
              {heat > 0 && isInGame && (
                <div className="heat-tag" aria-label={`Heat ${heat}`}>
                  🔥<b>{heat}</b>
                </div>
              )}
              {heatNote && phase === "play" && !specialNote && (
                <div
                  className="toast special heat"
                  key={heatNote.id}
                  onAnimationEnd={() => setHeatNote(null)}
                >
                  <span>{HEAT_NOTES[heatNote.level] ?? HEAT_NOTES.more}</span>
                </div>
              )}
              {specialNote && phase === "play" && (
                <div
                  className="toast special"
                  key={specialNote.id}
                  onAnimationEnd={() => setSpecialNote(null)}
                >
                  <SlimeIcon
                    tier={specialNote.piece.tier}
                    frozen={specialNote.piece.frozen}
                    golden={specialNote.piece.golden}
                    size={30}
                  />
                  <span>{specialNote.text}</span>
                </div>
              )}
              {toast && phase === "play" && !specialNote && (
                <div
                  className="toast"
                  key={toast.id}
                  onAnimationEnd={() => setToast(null)}
                >
                  <SlimeIcon tier={toast.tier} size={30} />
                  <span>
                    New slime: <b>{TIERS[toast.tier].name}</b>
                  </span>
                </div>
              )}
            </div>
            <div className="floor" style={{ width: jarW }} />
          </div>
          {phase === "paused" && (
            <div className="overlay">
              <div className="card small pause-card">
                <h2>Paused</h2>
                <button className="btn" onClick={togglePause} autoFocus>
                  Resume
                </button>
                {/* Restart and Home as round icons under the one big button (owner: fewer buttons, like a game). */}
                <span className="pause-icons">
                  <button
                    className={`round-btn ${isSureRestart ? "sure" : ""}`}
                    onClick={() => {
                      // One mis-tap shouldn't throw a long game away: Restart asks once (a second tap does it).
                      if (!dailyRun && !isSureRestart)
                        return setIsSureRestart(true);
                      setIsSureRestart(false);
                      gameRef.current.setPaused(false);
                      leaveGame();
                      if (dailyRun) {
                        gameRef.current.reset("demo");
                        setPhase("home");
                      } else start(null);
                    }}
                    aria-label={
                      dailyRun
                        ? "Leave the daily jar"
                        : isSureRestart
                        ? "Tap again to start over"
                        : "Restart"
                    }
                  >
                    {dailyRun ? Icon.home : Icon.restart}
                    <small>
                      {dailyRun ? "Leave" : isSureRestart ? "Sure?" : "Restart"}
                    </small>
                  </button>
                  {!dailyRun && (
                    <button
                      className="round-btn"
                      onClick={goHome}
                      aria-label="Home"
                    >
                      {Icon.home}
                      <small>Home</small>
                    </button>
                  )}
                </span>
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="foot" style={{ width: size.w }}>
        {isInGame ? (
          <HelperBar
            helpers={helpers}
            isPopping={isPopping}
            onShake={() => gameRef.current.shake() && haptic("medium")}
            onPop={() => setIsPopping((on) => !on)}
            onHold={() => gameRef.current.hold()}
          />
        ) : (
          <div className="evo" aria-label="Evolution chain">
            {TIERS.map((t, i) => (
              <div
                key={t.name}
                className={`evo-item ${i <= discovered ? "on" : ""}`}
                title={i <= discovered ? t.name : "???"}
              >
                <SlimeIcon tier={i} size={size.w < 340 ? 24 : 28} />
              </div>
            ))}
          </div>
        )}
      </footer>

      {/* The pages (home, what's new, jars, club, book, records, daily) cover the jar; the game waits behind them. */}
      {isPage && (
        <div className="page" key={phase}>
          {phase === "home" && isAskingNewGame && savedRun && (
            <div className="overlay">
              <NewGameAsk
                jar={jar}
                openGame={{
                  jar: savedRun.day
                    ? { name: "daily jar" }
                    : savedRun.twist
                    ? { name: "weekly twist" }
                    : jarById(savedRun.jarId),
                  score: savedRun.score,
                }}
                onPlay={() => {
                  setIsAskingNewGame(false);
                  start(null);
                }}
                onCancel={() => setIsAskingNewGame(false)}
              />
            </div>
          )}
          {phase === "home" && (
            <Home
              best={life.jarBest?.[jar.id] ?? 0}
              life={life}
              jar={jar}
              dailyPlayed={dailyPlayed}
              passedBy={passedBy}
              target={club ? nextToBeat(clubRows, playerName) : null}
              name={playerName}
              isNameTaken={isNameTaken}
              onPlay={() => (savedRun ? setIsAskingNewGame(true) : start(null))}
              onNewGame={() => start(null)}
              savedRun={savedRun}
              onContinue={continueRun}
              tasks={tasksToday(taskLog, dayKey(), life.points, habitsNow())}
              week={weekNow}
              season={season}
              seasonLog={seasonNow}
              twist={twistNow}
              twistLog={twistBest}
              onTwist={() =>
                savedRun?.twist === weekKey()
                  ? continueRun()
                  : start(null, null, null, weekKey())
              }
              frozenDays={frozenDays}
              freezes={freezeLog(extras.freezes).held}
              freezeNote={freezeNote}
              onFreezeNote={() => setFreezeNote(null)}
              invite={invite}
              onInvite={() => {
                const versus = invite;
                setInvite(null);
                start(null, null, versus);
              }}
              onDismissInvite={() => setInvite(null)}
              calendar={calendarCard}
              onHowTo={() => setIsHowToOpen(true)}
              goo={goo}
              open={openCard}
            />
          )}
          {phase === "more" && (
            <MorePage
              name={playerName}
              hat={wornHat}
              avatar={avatar}
              onHowTo={() => setIsHowToOpen(true)}
              open={(page) => openCard(page, "more")}
            />
          )}
          {phase === "news" && (
            <div className="sheet">
              <div className="card news">
                <h2>New in the jar!</h2>
                <ul className="special-list">
                  <li>
                    <span className="news-icon" aria-hidden="true">
                      ⚔️
                    </span>
                    <span>
                      <b>Slime Arena</b>{" "}
                      {isArenaOpen
                        ? "Slime Attack: play a friend at the same time, and big merges throw rocks into their jar. First jar to overflow loses. Win goo and climb the weekly board."
                        : "Coming soon: play a friend at the same time, and big merges throw rocks into their jar."}
                    </span>
                  </li>
                  <li>
                    <span
                      className="jar-mini tiny jar-snow"
                      aria-hidden="true"
                    />
                    <span>
                      <b>The Snow jar</b> An icy floor and snowflakes to catch.
                    </span>
                  </li>
                  <li>
                    <SlimeIcon tier={4} hat="champion" size={40} />
                    <span>
                      <b>Champion laurel</b> for the arena's top three every
                      week.
                    </span>
                  </li>
                </ul>
                <button
                  className="btn"
                  onClick={() => {
                    store.set("slime.news", NEWS_VERSION);
                    setPhase("home");
                  }}
                >
                  Got it
                </button>
              </div>
            </div>
          )}

          {phase === "records" && (
            <div className="sheet">
              {tab === "top" && cardFrom === "home" && (
                <TopSwitch
                  board={phase}
                  onBoard={setPhase}
                  account={
                    !hasAccounts || (age === "child" && !account.user)
                      ? null
                      : account
                  }
                  onAccount={() => openCard("account", phase)}
                />
              )}
              <Records
                mine={playerName || null}
                stamp={`${saved}|${boardStamp}`}
                onName={pickName}
                age={age}
                onAge={answerAge}
                onClose={tabBack}
              />
            </div>
          )}
          {phase === "club" && (
            <div className="sheet">
              {tab === "top" && cardFrom === "home" && (
                <TopSwitch
                  board={phase}
                  onBoard={setPhase}
                  account={
                    !hasAccounts || (age === "child" && !account.user)
                      ? null
                      : account
                  }
                  onAccount={() => openCard("account", phase)}
                />
              )}
              <Club
                club={club}
                mine={playerName || null}
                stamp={`${saved}|${boardStamp}`}
                onJoin={joinClub}
                onLeave={leaveClub}
                onClose={tabBack}
              />
            </div>
          )}
          {phase === "daily" && (
            <div className="sheet">
              <DailyCard
                played={dailyPlayed}
                frozenDays={frozenDays}
                freezes={freezeLog(extras.freezes).held}
                allJarsOpen={JARS.every((j) => isJarOpen(j, life.points))}
                bestStreak={life.bestStreak ?? 0}
                club={club}
                mine={playerName || null}
                stamp={`${saved}|${boardStamp}`}
                onPlay={() =>
                  savedRun?.day === dayKey() ? continueRun() : start(dayKey())
                }
                isOpen={savedRun?.day === dayKey()}
                onClose={closeCard}
              />
            </div>
          )}
          {phase === "arena" && (
            <div className="sheet">
              {arenaPrize && (
                <button
                  className="arena-prize"
                  onClick={() => setArenaPrize(null)}
                >
                  <SlimeIcon tier={5} hat="champion" size={48} />
                  <span>
                    <b>#{arenaPrize.place} in the arena last week!</b> +
                    {WEEKLY_PRIZES[arenaPrize.place - 1]} goo and the Champion
                    laurel
                  </span>
                </button>
              )}
              {!isArenaOpen ? (
                <ArenaSoon hat={wornHat} />
              ) : (
                <Arena
                  me={{ name: playerName, hat: wornHat, avatar }}
                  onClose={tabBack}
                  onMatch={setIsArenaMatch}
                  onResult={({ outcome, points, match }) => {
                    // A win pays goo; every match's points count toward the level; the weekly board gets the result.
                    if (outcome === "win") {
                      setGoo((g) => {
                        store.set("slime.goo", g + WIN_GOO);
                        return g + WIN_GOO;
                      });
                    }
                    bankPoints(points);
                    saveArenaResult(match, playerName, outcome);
                    setTimeout(() => pushSave(accountRef.current?.id), 300);
                  }}
                />
              )}
            </div>
          )}
          {phase === "stats" && (
            <div className="sheet">
              <Stats
                onClose={() => setPhase("home")}
                onTestGoo={(n) => {
                  setGoo((g) => {
                    store.set("slime.goo", g + n);
                    return g + n;
                  });
                  setTimeout(() => pushSave(accountRef.current?.id), 300);
                }}
              />
            </div>
          )}
          {phase === "calendar" && (
            <div className="sheet">
              <WinterCalendar
                saved={calendarNow}
                today={calendarToday}
                onOpen={openCalendarDoor}
                preview={Boolean(calendarPreview)}
                onWear={(item) => {
                  sfx.click();
                  if (item.kind === "hat") pickHat(item.id);
                  else {
                    wearLook(
                      item.kind === "palette"
                        ? { palette: item.id }
                        : { face: item.id }
                    );
                    setWorn(wornLook());
                  }
                }}
                onClose={closeCard}
              />
            </div>
          )}
          {phase === "install" && (
            <div className="sheet">
              <InstallHelp onClose={closeCard} />
            </div>
          )}
          {phase === "jars" && (
            <div className="sheet">
              {cardFrom === "home" && (
                <JarsSwitch
                  page="jars"
                  onPage={setPhase}
                  bookDot={hatCount > seen.book}
                />
              )}
              <JarPicker
                jarId={jar.id}
                lifetimePoints={life.points}
                life={life}
                openGame={
                  savedRun && !savedRun.day
                    ? { jar: jarById(savedRun.jarId), score: savedRun.score }
                    : null
                }
                onStart={(id) => {
                  // Asked and answered on the jars page: a new game in the picked jar, right now.
                  pickJar(id);
                  start(null, jarById(id));
                }}
                onPick={(id) => {
                  // Picking a jar here makes it the home page's jar; Play on the page starts it.
                  pickJar(id);
                }}
                onClose={tabBack}
              />
            </div>
          )}
          {phase === "account" && (
            <div className="sheet">
              <MePage
                name={playerName}
                onName={pickName}
                isNameTaken={isNameTaken}
                hat={wornHat}
                onHat={pickHat}
                hats={myHats}
                discovered={discovered}
                avatar={avatar}
                onAvatar={pickAvatar}
                life={life}
                account={hasAccounts ? account : null}
                age={age}
                onAge={answerAge}
                onFixAge={
                  canFixAge()
                    ? () => {
                        forgetAge();
                        setAge(null);
                      }
                    : null
                }
                onClose={closeCard}
              />
            </div>
          )}
          {phase === "shop" && (
            <div className="sheet">
              <SlimeShop
                goo={goo}
                shelf={shelf.ids}
                owned={owned}
                worn={worn}
                hat={wornHat}
                hats={myHats}
                freezes={freezeLog(extras.freezes).held}
                onHat={pickHat}
                onEarn={() => start(null)}
                canBuyGoo={canSellGoo && age !== "child"}
                isSignedIn={Boolean(account.user)}
                onSignIn={() => openCard("account", "shop")}
                inApp={canBuyInApp}
                onBuyGoo={async (id) => {
                  track("goo_pack", id);
                  if (!canBuyInApp) return buyGoo(id);
                  // Apple's payment sheet; a guest's goo goes onto this phone, an account's onto the account.
                  const userId = account.user?.id ?? null;
                  const result = await buyGooInApp(id, userId, addGooHere);
                  if (!result) return null;
                  if (result.problem) return result.problem;
                  if (result.where === "account") await collectNow(userId);
                  else {
                    setCheckout({
                      status: "arrived",
                      goo: GOO_PACKS.find((pack) => pack.id === id)?.goo ?? 0,
                    });
                    sfx.discover();
                    haptic("success");
                  }
                  return null;
                }}
                onBuyFreeze={() => {
                  const held = freezeLog(extras.freezes).held;
                  if (goo < FREEZE_PRICE || held >= MAX_FREEZES) return;
                  sfx.discover();
                  haptic("success");
                  setGoo(goo - FREEZE_PRICE);
                  store.set("slime.goo", goo - FREEZE_PRICE);
                  saveExtras({
                    freezes: addFreezes(freezeLog(extras.freezes), 1),
                  });
                  pushSave(account.user?.id);
                }}
                onBuy={(item) => {
                  if (goo < item.price || owned.includes(item.id)) return;
                  track("buy", item.id);
                  trackOnce("first_buy");
                  sfx.discover();
                  haptic("success");
                  setGoo(goo - item.price);
                  store.set("slime.goo", goo - item.price);
                  const nextOwned = [...owned, item.id];
                  setOwned(nextOwned);
                  store.set("slime.owned", nextOwned);
                  // Bought means worn, right away.
                  if (item.kind === "hat") pickHat(item.id);
                  else {
                    wearLook(
                      item.kind === "palette"
                        ? { palette: item.id }
                        : { face: item.id }
                    );
                    setWorn(wornLook());
                  }
                  pushSave(account.user?.id);
                }}
                onWear={(item) => {
                  sfx.click();
                  track("wear", item.id ?? "plain");
                  wearLook(
                    item.kind === "palette"
                      ? { palette: item.id }
                      : { face: item.id }
                  );
                  setWorn(wornLook());
                }}
                onClose={tabBack}
              />
            </div>
          )}
          {phase === "season" && (
            <div className="sheet">
              <SeasonTrack
                season={season}
                log={seasonNow}
                owned={owned}
                onClose={closeCard}
              />
            </div>
          )}
          {phase === "book" && (
            <div className="sheet">
              {cardFrom === "home" && (
                <JarsSwitch page="book" onPage={setPhase} />
              )}
              <SlimeBook
                discovered={discovered}
                life={life}
                hat={wornHat}
                onHat={pickHat}
                onClose={tabBack}
              />
            </div>
          )}
        </div>
      )}
      {/* A message about the player's name (the owner asked for a new one, or changed it): over everything */}
      {nameNotice && !rescueAsk && (
        <div className="overlay rescue-overlay name-notice">
          <div
            className="card small rescue-card"
            role="dialog"
            aria-labelledby="notice-title"
            aria-describedby="notice-what"
          >
            <SlimeIcon tier={5} hat={wornHat} size={84} />
            {nameNotice.kind === "rename" ? (
              <>
                <h2 id="notice-title">You have a new name!</h2>
                <p id="notice-what" className="sub">
                  Names on the boards must be kind and friendly to everyone, so{" "}
                  <b>{nameNotice.old}</b> was changed. You’re now{" "}
                  <b>{nameNotice.new}</b>. You can pick another one in Me any
                  time.
                </p>
                <button
                  className="btn"
                  autoFocus
                  onClick={() => {
                    nameNoticeSeen();
                    setNameNotice(null);
                  }}
                >
                  OK
                </button>
                <button
                  className="btn ghost"
                  onClick={() => {
                    nameNoticeSeen();
                    setNameNotice(null);
                    openCard("account", phase);
                  }}
                >
                  Pick another name
                </button>
              </>
            ) : (
              <>
                <h2 id="notice-title">Please pick a new name</h2>
                <p id="notice-what" className="sub">
                  Names on the boards must be kind and friendly to everyone, so{" "}
                  <b>{nameNotice.old}</b> isn’t shown on them. Pick a new name
                  and your scores will show again.
                </p>
                <button className="btn" autoFocus onClick={rollNewName}>
                  Give me a friendly name
                </button>
                <button
                  className="btn ghost"
                  onClick={() => {
                    setNameNotice(null);
                    openCard("account", phase);
                  }}
                >
                  I’ll pick one
                </button>
              </>
            )}
          </div>
        </div>
      )}
      {/* The second chance covers the whole screen, outside the leaning jar, so small phones show all of it */}
      {rescueAsk && (
        <div className="overlay rescue-overlay">
          <div
            className="card small rescue-card"
            role="dialog"
            aria-labelledby="rescue-title"
            aria-describedby="rescue-what"
          >
            {/* A little jar: the slimes at the top pop, the ones below stay */}
            <div className="rescue-art" aria-hidden="true">
              <span className="rescue-line" />
              <span className="rescue-top">
                <SlimeIcon tier={2} size={34} painted={shownJar.isPainted} />
                <SlimeIcon tier={3} size={40} painted={shownJar.isPainted} />
                <SlimeIcon tier={1} size={30} painted={shownJar.isPainted} />
              </span>
              <span className="rescue-pile">
                <SlimeIcon tier={5} size={50} painted={shownJar.isPainted} />
                <SlimeIcon tier={6} size={58} painted={shownJar.isPainted} />
                <SlimeIcon tier={4} size={46} painted={shownJar.isPainted} />
              </span>
            </div>
            <h2 id="rescue-title">Almost full!</h2>
            <p className="sub" id="rescue-what">
              Pop the top slimes and play on
            </p>
            <div className="rescue-actions">
              <button
                className="btn rescue-btn"
                onClick={() => {
                  const cost = rescueCostRef.current;
                  if (gooRef.current < cost) return;
                  const today = dayKey();
                  const nextLog = {
                    day: today,
                    n: (rescueLog?.day === today ? rescueLog.n : 0) + 1,
                  };
                  setRescueLog(nextLog);
                  store.set("slime.rescues", nextLog);
                  setGoo((g) => {
                    store.set("slime.goo", g - cost);
                    return g - cost;
                  });
                  setRescueAsk(false);
                  haptic("success");
                  track("rescue", "yes");
                  gameRef.current.clearTop();
                }}
                aria-label={`Clear the top for ${rescueCost} goo`}
              >
                <span>Clear the top</span>
                <span className="rescue-price">
                  <GooIcon size={20} /> {rescueCost}
                </span>
              </button>
              <button
                className="btn ghost rescue-btn"
                autoFocus
                onClick={() => {
                  setRescueAsk(false);
                  track("rescue", "no");
                  gameRef.current.declineRescue();
                }}
              >
                No thanks
              </button>
            </div>
            {/* What it costs, as the goo before and after (round 5: a child didn't see it took their goo) */}
            <p className="rescue-note">
              <span
                aria-label={`Your goo: ${goo.toLocaleString()}, then ${(
                  goo - rescueCost
                ).toLocaleString()}`}
              >
                <GooIcon size={16} /> {goo.toLocaleString()} →{" "}
                {(goo - rescueCost).toLocaleString()}
              </span>
              <span>Once a game</span>
            </p>
          </div>
        </div>
      )}
      {/* Drawn afresh after the phone turns (`turns`), so its taps land where it shows (iPhone) */}
      {tab && <TabBar key={turns} tab={tab} dots={tabDots} onTab={openTab} />}
    </div>
  );
}
