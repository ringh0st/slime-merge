import { isArenaOpen } from '../stage.js';
import SlimeIcon from './SlimeIcon.jsx';
import { isInstalled } from '../install.js';
import { jarById } from '../game/jars.js';
import { dailyStreak, dayKey, jarForDay, weekOf } from '../daily.js';
import NextUnlock from './NextUnlock.jsx';
import TodayTasks from './TodayTasks.jsx';
import LevelBar from './LevelBar.jsx';
import SeasonCard from './SeasonCard.jsx';
import TwistCard from './TwistCard.jsx';
import FreezeIcon from './FreezeIcon.jsx';
import SlimyButton from './SlimyButton.jsx';

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/**
 * The home page: the game's front door. Play is the big button; with it the player's nickname, today's daily jar,
 * a live fight with a friend, three doors (jars, club, slime book) that show where the player stands, and the top
 * three players of all time.
 * @param open opens one of the pages: 'daily' | 'jars' | 'club' | 'book' | 'records'
 */
/** Good morning, afternoon or evening by the player's clock (and a plain hello late at night). */
function greetingNow(hour = new Date().getHours()) {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  if (hour >= 17 && hour < 22) return 'Good evening';
  return 'Hello';
}

export default function Home({ best, life, jar, hat, dailyPlayed, passedBy, target, name, onPlay, onNewGame, savedRun, onContinue, tasks, week, goo, invite, onInvite, onDismissInvite, open, season, seasonLog, twist, twistLog, onTwist, frozenDays = [], freezes = 0, freezeNote, onFreezeNote, onHowTo, isNameTaken = false, calendar = null }) {
  const today = dayKey();
  const todayScore = dailyPlayed[today];
  const streak = dailyStreak(dailyPlayed, today, frozenDays);
  return (
    <div className="home">
      <div className="hero-slimes">
        <SlimeIcon tier={1} size={62} hat={hat} />
        <SlimeIcon tier={5} size={96} hat={hat} />
        <SlimeIcon tier={3} size={74} hat={hat} />
      </div>
      <h1>Slime Merge</h1>
      <p className="tag">Drop. Match. Merge. Don’t overflow.</p>
      {/* A nickname somebody else got first: the player picks a new one on their page (the person button) */}
      {isNameTaken ? (
        <button className="name-chip taken" onClick={() => open('account')}>
          <b>{name}</b> is someone else’s · pick a new name
        </button>
      ) : (
        /* A hello by the time of day, with the player's name (owner); a tap opens their page to change it or sign in */
        <button className="greeting" onClick={() => open('account')} aria-label={name ? `${greetingNow()}, ${name}. Change your nickname` : `${greetingNow()}! Pick a nickname`}>
          <span>{greetingNow()}</span>
          {name ? <b>{name}</b> : <b className="no-name">pick a nickname</b>}
          <svg className="greeting-pen" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 20h4L19 9l-4-4L4 16z" />
          </svg>
        </button>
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

      {/* A game that was left open comes first: continue it, or start over. But a jar picked after it was left
          means the player wants that jar, so then Play comes first and the old game is the small button. */}
      {savedRun && (savedRun.day || savedRun.twist || savedRun.jarId === jar.id) ? (
        <>
          <SlimyButton onClick={onContinue}>
            Continue
            <small>
              {savedRun.day ? 'Daily jar' : savedRun.twist ? 'Weekly twist' : jarById(savedRun.jarId).name} · {savedRun.score.toLocaleString()} points
            </small>
          </SlimyButton>
          <button className="chip-btn" onClick={onNewGame}>
            Start a new game
          </button>
        </>
      ) : (
        <>
          <SlimyButton onClick={onPlay}>
            Play
            <small>
              {jar.name}
              {best > 0 ? ` · Best ${best.toLocaleString()}` : ''}
            </small>
          </SlimyButton>
          {savedRun && (
            <button className="chip-btn" onClick={onContinue}>
              Continue your {jarById(savedRun.jarId).name} game · {savedRun.score.toLocaleString()}
            </button>
          )}
        </>
      )}

      {/* The winter countdown in December: how many days to the new year, and doors waiting to be opened */}
      {calendar && (
        <button className={`home-cal ${calendar.waiting ? 'has-door' : ''}`} onClick={() => open('calendar')}>
          <span className="aurora" aria-hidden="true" />
          <span className="home-cal-door" aria-hidden="true">
            <b>{calendar.waiting || '✓'}</b>
          </span>
          <span className="home-cal-text">
            <b>Winter countdown</b>
            <small>
              {calendar.waiting ? `${calendar.waiting === 1 ? 'A door is' : `${calendar.waiting} doors are`} ready to open` : calendar.left > 1 ? 'Come back tomorrow' : 'Every door is open'}
              {calendar.left > 1 ? ` · ${calendar.left} days to 2027` : calendar.left === 1 ? ' · 2027 tonight!' : ''}
            </small>
          </span>
          <span className="home-cal-go" aria-hidden="true">
            ›
          </span>
        </button>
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
      {/* The day's reasons to come back first: the daily jar and the week's twist, right under Play */}
      <button className="home-daily" onClick={() => open('daily')}>
        <span className="home-daily-head">
          <b>
            Daily jar
            {streak > 1 && <i className="streak-chip">{streak} days in a row</i>}
            {freezes > 0 && (
              <i className="freeze-chip" aria-label={`${freezes} streak ${freezes === 1 ? 'freeze' : 'freezes'}`}>
                <FreezeIcon size={16} />×{freezes}
              </i>
            )}
          </b>
          <span className={`chip ${todayScore == null ? 'fresh' : ''}`}>{todayScore == null ? 'Play today’s' : `Done · ${todayScore.toLocaleString()}`}</span>
        </span>
        <small>
          Today: <b>{jarForDay(today).name}</b> · the same slimes for everyone, one try
        </small>
        <span className="week" aria-hidden="true">
          {weekOf().map((day, i) => (
            <span key={day} className={`${dailyPlayed[day] != null ? 'done' : frozenDays.includes(day) ? 'frozen' : ''} ${day === today ? 'today' : ''}`}>
              {DAY_LETTERS[i]}
            </span>
          ))}
        </span>
      </button>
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
