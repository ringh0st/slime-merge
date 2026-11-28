import SlimeIcon from './SlimeIcon.jsx';
import Nickname from './Nickname.jsx';
import RecordList from './RecordList.jsx';
import { loadRecords } from '../records.js';
import { isInstalled } from '../install.js';
import { TIERS } from '../game/tiers.js';
import { JARS, isJarOpen, jarById } from '../game/jars.js';
import { unlockedHats } from '../game/goals.js';
import { HAT_IDS } from '../game/goals.js';
import { dailyStreak, dayKey, jarForDay, weekOf } from '../daily.js';
import NextUnlock from './NextUnlock.jsx';
import TodayTasks from './TodayTasks.jsx';
import LevelBar from './LevelBar.jsx';

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/**
 * The home page: the game's front door. Play is the big button; with it the player's nickname, today's daily jar,
 * a live fight with a friend, three doors (jars, club, slime book) that show where the player stands, and the top
 * three players of all time.
 * @param open opens one of the pages: 'daily' | 'jars' | 'club' | 'book' | 'records'
 */
export default function Home({ best, life, jar, hat, club, discovered, dailyPlayed, passedBy, target, name, onName, stamp, onPlay, savedRun, onContinue, tasks, goo, invite, onInvite, onDismissInvite, account, open }) {
  const today = dayKey();
  const todayScore = dailyPlayed[today];
  const openJars = JARS.filter((j) => isJarOpen(j, life.points)).length;
  return (
    <div className="home">
      <div className="hero-slimes">
        <SlimeIcon tier={1} size={62} hat={hat} />
        <SlimeIcon tier={5} size={96} hat={hat} />
        <SlimeIcon tier={3} size={74} hat={hat} />
      </div>
      <h1>Slime Merge</h1>
      <p className="tag">Drop. Match. Merge. Don’t overflow.</p>
      <Nickname name={name} onChange={onName} />
      {/* The Rinimini Games account (not in the store apps yet: their sign-in needs the app's own return link) */}
      {account?.isReady && (
        <button className={`account-chip ${account.user ? 'on' : ''}`} onClick={() => open('account')}>
          {account.user ? '✓ Saved to your Rinimini Games account' : 'Sign in to save your progress'}
        </button>
      )}

      {life.games === 0 && best === 0 && !savedRun && (
        <ul className="howto">
          <li>
            <span className="dot" style={{ background: TIERS[2].color }} />
            Two matching slimes merge into a bigger one.
          </li>
          <li>
            <span className="dot" style={{ background: TIERS[4].color }} />
            Chain merges quickly for combo multipliers.
          </li>
          <li>
            <span className="dot" style={{ background: TIERS[9].color }} />
            Stay under the line, or it’s game over.
          </li>
        </ul>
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
      {savedRun && (savedRun.day || savedRun.jarId === jar.id) ? (
        <>
          <button className="btn play-big" onClick={onContinue}>
            Continue
            <small>
              {savedRun.day ? 'Daily jar' : jarById(savedRun.jarId).name} · {savedRun.score.toLocaleString()} points
            </small>
          </button>
          <button className="chip-btn" onClick={onPlay}>
            Start a new game
          </button>
        </>
      ) : (
        <>
          <button className="btn play-big" onClick={onPlay}>
            Play
            <small>
              {jar.name}
              {best > 0 ? ` · Best ${best.toLocaleString()}` : ''}
            </small>
          </button>
          {savedRun && (
            <button className="chip-btn" onClick={onContinue}>
              Continue your {jarById(savedRun.jarId).name} game · {savedRun.score.toLocaleString()}
            </button>
          )}
        </>
      )}

      {life.games > 0 && <LevelBar points={life.points} />}
      {life.games > 0 && <NextUnlock life={life} />}
      {life.games > 0 && <TodayTasks log={tasks} goo={goo} onShop={() => open('shop')} />}

      {target && (
        <p className="target">
          Next to beat in your club: <b>{target.name}</b> · {target.score.toLocaleString()}
        </p>
      )}

      {/* A card like the daily jar, so Play stays the one loud button. */}
      <button className="home-daily" onClick={() => open('fight')}>
        <span className="home-daily-head">
          <b>Fight a friend</b>
          <span className="chip fresh">Fight</span>
        </span>
        <small>Live, with a code · 3 minutes</small>
      </button>

      <button className="home-daily" onClick={() => open('daily')}>
        <span className="home-daily-head">
          <b>
            Daily jar
            {dailyStreak(dailyPlayed, today) > 1 && <i className="streak-chip">{dailyStreak(dailyPlayed, today)} days in a row</i>}
          </b>
          <span className={`chip ${todayScore == null ? 'fresh' : ''}`}>{todayScore == null ? 'Play today’s' : `Done · ${todayScore.toLocaleString()}`}</span>
        </span>
        <small>
          Today: <b>{jarForDay(today).name}</b> · the same slimes for everyone, one try
        </small>
        <span className="week" aria-hidden="true">
          {weekOf().map((day, i) => (
            <span key={day} className={`${dailyPlayed[day] != null ? 'done' : ''} ${day === today ? 'today' : ''}`}>
              {DAY_LETTERS[i]}
            </span>
          ))}
        </span>
      </button>

      <div className="home-doors">
        <button onClick={() => open('jars')}>
          <span className={`jar-mini jar-${jar.id}`} aria-hidden="true">
            <SlimeIcon tier={3} size={24} />
            <SlimeIcon tier={6} size={32} />
          </span>
          <b>Jars</b>
          <small>
            {openJars} of {JARS.length} open
          </small>
        </button>
        <button onClick={() => open('club')}>
          <span className="door-art" aria-hidden="true">
            <SlimeIcon tier={9} size={40} />
            <SlimeIcon tier={6} size={34} hat="bow" />
          </span>
          <b>Jar club</b>
          <small>{club ?? 'Play with family'}</small>
        </button>
        <button onClick={() => open('book')}>
          <span className="door-art" aria-hidden="true">
            <SlimeIcon tier={4} size={40} hat={hat ?? 'top'} />
          </span>
          <b>Slime book</b>
          <small>
            {Math.min(discovered + 1, TIERS.length)}/{TIERS.length} slimes
            <br />
            {unlockedHats(life).length}/{HAT_IDS.length} hats
          </small>
        </button>
      </div>
      <section className="home-top" aria-labelledby="top-players">
        <div className="home-daily-head">
          <b id="top-players">Top players</b>
          <button className="chip" onClick={() => open('records')}>
            See all
          </button>
        </div>
        <RecordList load={() => loadRecords('all')} watch={stamp} mine={name || null} limit={3} />
      </section>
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
      {/* For the owner: the player counts, behind the owner's password. */}
      <button className="admin-link" onClick={() => open('stats')}>
        Admin
      </button>
    </div>
  );
}
