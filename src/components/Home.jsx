import { isArenaOpen } from '../stage.js';
import { isInstalled } from '../install.js';
import { jarById } from '../game/jars.js';
import { dailyStreak, dayKey, jarForDay } from '../daily.js';
import NextUnlock from './NextUnlock.jsx';
import TodayTasks from './TodayTasks.jsx';
import LevelBar from './LevelBar.jsx';
import SeasonCard from './SeasonCard.jsx';
import TwistCard from './TwistCard.jsx';
import FreezeIcon from './FreezeIcon.jsx';
import CastleHero, { ArcadeSky } from './CastleHero.jsx';
import dailyJarArt from '../assets/home/daily-jar.webp';
import penguinArt from '../assets/home/winter-penguin.webp';
import calIcon from '../assets/home/cal-icon.svg';
import snowIcon from '../assets/home/snow-icon.svg';
import playIcon from '../assets/home/play-icon.svg';

/** The big Play (owner's design): a honey clay pill with gold sparks either side. It says just "Play" (owner: no jar
 * name on it); screen readers still hear which jar starts. */
function PlayButton({ onClick, jarName }) {
  return (
    <div className="arcade-play-row">
      <span className="play-rays left" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <button className="arcade-play" onClick={onClick} aria-label={`Play ${jarName}`}>
        <img src={playIcon} alt="" aria-hidden="true" />
        <span>Play</span>
      </button>
      <span className="play-rays right" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </div>
  );
}

/**
 * The home page: the game's front door, after the owner's Figma design ("Arcade Home"): a violet castle sky, the
 * slimes and the wordmark, the big green Play, the daily jar and the events, then the week's twist, season, tasks
 * and the arena.
 * @param open opens one of the pages: 'daily' | 'jars' | 'club' | 'book' | 'records'
 */
export default function Home({ best, life, jar, dailyPlayed, passedBy, target, name, onPlay, onNewGame, savedRun, onContinue, tasks, week, goo, invite, onInvite, onDismissInvite, open, season, seasonLog, twist, twistLog, onTwist, frozenDays = [], freezes = 0, freezeNote, onFreezeNote, onHowTo, isNameTaken = false, calendar = null }) {
  const today = dayKey();
  const todayScore = dailyPlayed[today];
  const streak = dailyStreak(dailyPlayed, today, frozenDays);
  return (
    <div className="home arcade-home">
      <ArcadeSky />
      <CastleHero />
      {/* A nickname somebody else got first: the player picks a new one on their page */}
      {isNameTaken && (
        <button className="name-chip taken" onClick={() => open('account')}>
          <b>{name}</b> is someone else’s · pick a new name
        </button>
      )}

      {/* A game that was left open comes first: continue it, or start over. But a jar picked after it was left
          means the player wants that jar, so then Play comes first and the old game is the small button. */}
      {savedRun && (savedRun.day || savedRun.twist || savedRun.jarId === jar.id) ? (
        <>
          <PlayButton onClick={onContinue} label="Continue" />
          <span className="arcade-under">
            {savedRun.day ? 'Daily jar' : savedRun.twist ? 'Weekly twist' : jarById(savedRun.jarId).name} · {savedRun.score.toLocaleString()} points
          </span>
          <button className="chip-btn arcade-chip" onClick={onNewGame}>
            Start a new game
          </button>
        </>
      ) : (
        <>
          <PlayButton onClick={onPlay} jarName={jar.name.replace(/ jar$/i, '')} />
          {best > 0 && <span className="arcade-under">Your best · {best.toLocaleString()}</span>}
          {savedRun && (
            <button className="chip-btn arcade-chip" onClick={onContinue}>
              Continue your {jarById(savedRun.jarId).name} game · {savedRun.score.toLocaleString()}
            </button>
          )}
        </>
      )}

      {/* A new player: the picture demo, one tap away (it opened by itself the first time) */}
      {life.games === 0 && best === 0 && !savedRun && (
        <button className="howto-chip" onClick={onHowTo}>
          <span aria-hidden="true">▶</span> How to play
        </button>
      )}

      {/* A friend's challenge link: their score, their jar, the same slimes */}
      {invite && (
        <div className="invite" role="region" aria-label="A challenge">
          <b>{invite.name} challenges you!</b>
          <span>
            {invite.score.toLocaleString()} points in the {jarById(invite.jarId).name}, with the same slimes. Can you beat it?
          </span>
          <div className="invite-actions">
            <button className="btn" onClick={onInvite}>
              Play the challenge
            </button>
            <button className="chip-btn" onClick={onDismissInvite}>
              Not now
            </button>
          </div>
        </div>
      )}

      {passedBy.length > 0 && (
        <button className="passed" onClick={() => open('club')}>
          <b>{passedBy[0]}</b>
          {passedBy.length > 1 ? ` and ${passedBy.length - 1} more` : ''} passed you this week! Play back →
        </button>
      )}

      {/* The daily jar: the jar of the day pays each day, and the streak (owner's design: a jar card with Open) */}
      <button className="arcade-daily" onClick={() => open('daily')}>
        <img className="arcade-daily-art" src={dailyJarArt} alt="" aria-hidden="true" />
        <span className="arcade-daily-text">
          <b>Daily Jar</b>
          <small>{todayScore == null ? `${jarForDay(today).name} today · play for goo` : `Done today · ${todayScore.toLocaleString()} points`}</small>
          {(streak > 1 || freezes > 0) && (
            <span className="arcade-daily-chips">
              {streak > 1 && <i className="streak-chip">{streak} days in a row</i>}
              {freezes > 0 && (
                <i className="freeze-chip" aria-label={`${freezes} streak ${freezes === 1 ? 'freeze' : 'freezes'}`}>
                  <FreezeIcon size={14} />×{freezes}
                </i>
              )}
            </span>
          )}
        </span>
        <span className={`arcade-open ${todayScore == null ? '' : 'done'}`} aria-hidden="true">
          {todayScore == null ? 'Open' : 'See'}
        </span>
      </button>

      {/* Events: the winter countdown in December (owner's design: a panel with the event as a picture card) */}
      {calendar && (
        <section className="arcade-events" aria-label="Events">
          <h2 className="arcade-events-head">
            <img src={calIcon} alt="" aria-hidden="true" />
            Events
          </h2>
          <button className="arcade-event" onClick={() => open('calendar')}>
            <img className="arcade-event-art" src={penguinArt} alt="" aria-hidden="true" />
            <img className="arcade-event-icon" src={snowIcon} alt="" aria-hidden="true" />
            <span className="arcade-event-text">
              <b>Winter Countdown</b>
              <small>
                {calendar.waiting ? `${calendar.waiting === 1 ? '1 door' : `${calendar.waiting} doors`} ready` : calendar.left > 1 ? 'Come back tomorrow' : 'Every door is open'}
                {calendar.left > 1 ? ` · ${calendar.left} days to 2027` : calendar.left === 1 ? ' · 2027 tonight!' : ''}
              </small>
            </span>
            {calendar.waiting > 0 && <i className="arcade-event-dot" aria-hidden="true" />}
          </button>
        </section>
      )}

      {/* A freeze kept the streak over a missed day */}
      {freezeNote && (
        <button className="freeze-note" onClick={onFreezeNote}>
          <FreezeIcon size={30} />
          {freezeNote.lost ? (
            <span>
              <b>Your {freezeNote.lost}-day streak ended.</b> {freezeNote.missed} days were missed; a freeze covers one.
            </span>
          ) : (
            <span>
              <b>{freezeNote.streak} days kept!</b> A streak freeze covered the {freezeNote.used === 1 ? 'day' : `${freezeNote.used} days`} you missed.
            </span>
          )}
        </button>
      )}

      {life.games > 0 && <LevelBar points={life.points} />}
      {life.games > 0 && <TwistCard twist={twist} log={twistLog} onPlay={onTwist} />}
      {life.games > 0 && <SeasonCard season={season} log={seasonLog} onOpen={() => open('season')} />}
      {life.games > 0 && <TodayTasks log={tasks} week={week} goo={goo} onShop={() => open('shop')} />}
      {life.games > 0 && <NextUnlock life={life} />}

      {target && (
        <p className="target">
          Next to beat in your club: <b>{target.name}</b> · {target.score.toLocaleString()}
        </p>
      )}

      {/* A card like the daily jar, so Play stays the one loud button. */}
      <button className="home-daily arena-card" onClick={() => open('arena')}>
        <span className="home-daily-head">
          <b>Slime Arena</b>
          <span className="chip fresh">{isArenaOpen ? 'Play' : 'Soon'}</span>
        </span>
        <small>{isArenaOpen ? 'Play at the same time: big merges throw rocks at the other jar · win goo and climb the weekly board' : 'Coming soon: battle a friend, big merges throw rocks into their jar'}</small>
      </button>



      {!isInstalled() && (
        <button className="install-chip" onClick={() => open('install')}>
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="6" y="2.5" width="12" height="19" rx="3" />
            <path d="M12 8v6M9 11h6" />
          </svg>
          Add to Home Screen
        </button>
      )}
      <p className="hint">Tap or click to drop · ← → and Space work too</p>
      {/* The privacy policy, always one tap away (App Store rule); it opens in the browser */}
      <a className="privacy-link" href="https://slime.lumipals.app/privacy.html" target="_blank" rel="noopener noreferrer">
        Privacy
      </a>
    </div>
  );
}
