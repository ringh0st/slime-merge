import { useState } from 'react';
import CloseButton from './CloseButton.jsx';
import RecordList from './RecordList.jsx';
import { loadDaily } from '../records.js';
import { dailyBonus, dailyGooForJarPoints, dailyStreak, dayKey, dayLabel, jarForDay, weekOf } from '../daily.js';
import { dailyGoo } from '../game/shop.js';
import FreezeIcon from './FreezeIcon.jsx';

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/**
 * The daily jar: the week so far, today's board and one try at today's jar (the same pieces for everyone).
 * @param played { [day]: score } for the days played on this device
 * @param isOpen today's jar was started and left open: it can be continued
 */
export default function DailyCard({ played, club, mine, stamp, onPlay, isOpen = false, bestStreak = 0, allJarsOpen = false, frozenDays = [], freezes = 0, onClose }) {
  const today = dayKey();
  const week = weekOf();
  const myScore = played[today];
  const streak = dailyStreak(played, today, frozenDays);
  // What a day's jar pays: jar points while jars are still closed, goo once they are all open.
  const todayReward = (days) => (allJarsOpen ? `${dailyGoo(days) + dailyGooForJarPoints(days)} goo` : `${dailyBonus(days)} jar points · ${dailyGoo(days)} goo`);
  // With a club the board opens on it; the world is one tap away.
  const [scope, setScope] = useState(club ? 'club' : 'world');
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const text = `Slime Merge daily jar (${jarForDay(today).name}), ${dayLabel(today)}: ${myScore.toLocaleString()} points. Can you beat it?\n${window.location.href.split('#')[0]}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
      }
    } catch {
      /* the share sheet was closed */
    }
  };

  return (
    <div className="card daily">
      <h2>Daily jar</h2>
      <p className="today-jar">
        <span className={`jar-mini tiny jar-${jarForDay(today).id}`} aria-hidden="true" />
        <span>
          Today: <b>{jarForDay(today).name}</b>
        </span>
      </p>
      <p className="sub">A new jar every day, the same slimes for everyone. One try.</p>
      <p className="streak">
        <b>{streak}</b> {streak === 1 ? 'day' : 'days'} in a row
        {/* What's still to earn: a hat already won (best streak) isn't asked for again */}
        <small>
          {bestStreak < 3 && streak < 3 ? `${3 - streak} more for the Beanie` : bestStreak < 7 && streak < 7 ? `${7 - streak} more for the Halo` : bestStreak < 14 && streak < 14 ? `${14 - streak} more for the Pirate hat` : bestStreak < 30 && streak < 30 ? `${30 - streak} more for the Golden crown` : 'Every streak hat is yours!'}
        </small>
        {/* Freezes held: each keeps the streak over a missed day */}
        <small className="freeze-held">
          <FreezeIcon size={18} /> {freezes > 0 ? `${freezes} streak ${freezes === 1 ? 'freeze' : 'freezes'} ready` : 'A freeze comes every 7 days in a row'}
        </small>
      </p>
      <ol className="week" aria-label="This week">
        {week.map((day, i) => (
          <li
            key={day}
            className={`${played[day] != null ? 'done' : frozenDays.includes(day) ? 'frozen' : ''} ${day === today ? 'today' : ''}`}
            aria-label={`${dayLabel(day)}${played[day] != null ? `: ${played[day]} points` : day === today ? ': today' : ''}`}
          >
            <span>{DAY_LETTERS[i]}</span>
            <span aria-hidden="true">{played[day] != null ? '✓' : frozenDays.includes(day) ? '❄' : day === today ? '●' : ''}</span>
          </li>
        ))}
      </ol>
      {club && (
        <div className="tabs" role="tablist" aria-label="Board">
          {[
            ['club', 'My club'],
            ['world', 'World'],
          ].map(([id, label]) => (
            <button key={id} role="tab" aria-selected={scope === id} className={`tab ${scope === id ? 'on' : ''}`} onClick={() => setScope(id)}>
              {label}
            </button>
          ))}
        </div>
      )}
      <RecordList
        load={() => loadDaily(today, scope === 'club' ? club : null)}
        watch={`${today}|${scope}|${stamp}`}
        mine={mine}
        empty="Nobody has played today’s jar yet."
      />
      {myScore == null ? (
        <>
          {/* Today's reward, before playing: the streak goes on with today's jar */}
          <p className="daily-bonus">
            Today: <b>+{todayReward(streak + 1)}</b>
          </p>
          <button className="btn" onClick={onPlay}>
            {isOpen ? 'Continue today’s jar' : 'Play today’s jar'}
          </button>
        </>
      ) : (
        <>
          <p className="badge">Your jar: {myScore.toLocaleString()}</p>
          <button className="btn" onClick={share}>
            {copied ? 'Copied!' : 'Share my jar'}
          </button>
          <p className="sub">
            A new jar comes tomorrow: <b>+{todayReward(streak + 1)}</b> if you keep your streak 🔥
          </p>
        </>
      )}
      <CloseButton onClick={onClose} />
    </div>
  );
}
