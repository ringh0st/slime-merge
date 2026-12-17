import { useEffect, useState } from 'react';
import { loadInsights } from '../records.js';
import { jarById } from '../game/jars.js';
import { lookById } from '../game/shop.js';
import { TIERS } from '../game/tiers.js';
import { dayLabel } from '../daily.js';

/** The first steps a new player takes, in order (insights.js trackOnce). */
const STEPS = [
  ['first_game', 'Finished a first game'],
  ['made_butter', 'Made a Butter'],
  ['second_jar', 'Opened a new jar'],
  ['daily_jar', 'Played the daily jar'],
  ['first_buy', 'Bought a look'],
  ['arena_match', 'Played an Arena match'],
  ['made_mochi', 'Made a Mochi'],
];

/** How a detail reads: a jar's or a look's name, a slime's name for a size. */
const NAMES = {
  game: (d) => jarById(d)?.name ?? d,
  left_mid_game: (d) => jarById(d)?.name ?? d,
  buy: (d) => lookById(d)?.name ?? d,
  preview: (d) => lookById(d)?.name ?? d,
  wear: (d) => lookById(d)?.name ?? d,
  top: (d) => TIERS[Number(d)]?.name ?? d,
  cal_door: (d) => `December ${d}`,
};

/** The sections of the page: a title, a line on what it tells, and the events in it. */
const SECTIONS = [
  ['Jars', 'Which jars get played, how long a game lasts, how big it gets', [['game', 'Games per jar'], ['game_min', 'Minutes a game'], ['top', 'Biggest slime made'], ['mode', 'Kind of game'], ['left_mid_game', 'Left in the middle']]],
  ['Shop', 'What players look at, buy and wear', [['preview', 'Looked at up close'], ['buy', 'Bought'], ['wear', 'Put on'], ['rescue', 'Second chance: yes or no'], ['goo_pack', 'Opened a coin pack to buy']]],
  ['Arena', 'How players find matches and how matches end', [['arena', 'What they did'], ['arena_end', 'How matches ended'], ['arena_min', 'Minutes a match']]],
  ['Habits', 'The daily and weekly things', [['tasks_all', 'All 3 daily tasks done'], ['weekly_chest', 'Weekly chest won'], ['streak', 'Daily streak when playing the daily jar'], ['cal_door', 'Calendar doors opened']]],
  ['Players', 'Where and who, in rough groups only', [['open', 'Opened the game on'], ['version', 'Version'], ['lang', 'Phone language (new players)'], ['zone', 'Time zone (new players)'], ['age', 'Age group (when asked)']]],
  ['Errors', 'Things that broke, to fix', [['error', 'What broke'], ['error_where', 'On which version']]],
];

const pct = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : '–');
/** Days a first-day group has had: a share is only shown once it could be whole (the next day, a week, a month). */
const ageOf = (day) => Math.floor((Date.now() - new Date(`${day}T00:00:00Z`).getTime()) / 86400000);
const READY = { d1: 2, d7: 8, d30: 31 };

/** One event's details as bars: the last 7 days and the last 30. */
function EventBars({ rows, name }) {
  if (!rows.length) return <p className="sub insight-none">Nothing yet.</p>;
  const most = Math.max(...rows.map((row) => row.month));
  return (
    <ul className="insight-bars">
      {rows.slice(0, 10).map((row) => (
        <li key={row.d} style={{ '--w': `${(row.month / most) * 100}%` }}>
          <span>{(name ?? ((d) => d))(row.d) || '–'}</span>
          <b>{row.week ?? 0}</b>
          <b>{row.month}</b>
        </li>
      ))}
    </ul>
  );
}

/**
 * The admin page's Insights tab (owner: "what other details can I collect … legal … will benefit me"): anonymous counts
 * only (supabase/slime_insights.sql, src/insights.js). Coming back by first day, the first steps of new players, and
 * the counts by section, for the last 7 and 30 days.
 */
export default function Insights({ password }) {
  const [data, setData] = useState(null);
  const [problem, setProblem] = useState(null);
  useEffect(() => {
    loadInsights(password)
      .then(setData)
      .catch((error) => setProblem(error.message.includes('function') ? 'Run supabase/slime_insights.sql in Supabase first.' : error.message));
  }, [password]);
  if (problem)
    return (
      <p className="problem" role="alert">
        {problem}
      </p>
    );
  if (!data) return <p className="sub">Counting…</p>;

  const of = (event) => data.events.filter((row) => row.e === event);
  const sum = (key) => data.returns.reduce((n, row) => n + (row[key] ?? 0), 0);
  const newPlayers = sum('new');
  /** The share coming back, over the groups old enough to tell. */
  const share = (key) => {
    const ready = data.returns.filter((row) => ageOf(row.day) >= READY[key]);
    return pct(
      ready.reduce((n, row) => n + (row[key] ?? 0), 0),
      ready.reduce((n, row) => n + (row.new ?? 0), 0),
    );
  };
  const cell = (row, key) => (ageOf(row.day) >= READY[key] ? pct(row[key] ?? 0, row.new) : '…');
  const stepsOf = Object.fromEntries(of('step').map((row) => [row.d, row.month]));
  return (
    <div className="insights">
      <p className="hint always">Anonymous counts only: nothing says who a player is. Counting started with version 1.24. “…” means too soon to tell.</p>

      <h3 className="shop-head">Coming back</h3>
      <ul className="stat-tiles">
        <li>
          <b>{share('d1')}</b>
          <span>came back the next day</span>
        </li>
        <li>
          <b>{share('d7')}</b>
          <span>in their first week</span>
        </li>
        <li>
          <b>{share('d30')}</b>
          <span>a month later</span>
        </li>
      </ul>
      {data.returns.length > 0 && (
        <table className="stat-days">
          <thead>
            <tr>
              <th>First day</th>
              <th>New</th>
              <th>Next day</th>
              <th>Week</th>
              <th>Month</th>
            </tr>
          </thead>
          <tbody>
            {data.returns.slice(0, 14).map((row) => (
              <tr key={row.day}>
                <td>{dayLabel(row.day)}</td>
                <td>{row.new ?? 0}</td>
                <td>{cell(row, 'd1')}</td>
                <td>{cell(row, 'd7')}</td>
                <td>{cell(row, 'd30')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h3 className="shop-head">First steps</h3>
      <p className="sub">Of {newPlayers} new players in 45 days, how many got this far.</p>
      <ul className="insight-bars steps">
        {STEPS.map(([id, label]) => (
          <li key={id} style={{ '--w': `${newPlayers ? Math.min(100, ((stepsOf[id] ?? 0) / newPlayers) * 100) : 0}%` }}>
            <span>{label}</span>
            <b>{stepsOf[id] ?? 0}</b>
            <b>{pct(stepsOf[id] ?? 0, newPlayers)}</b>
          </li>
        ))}
      </ul>

      {SECTIONS.map(([title, about, events]) => (
        <section key={title}>
          <h3 className="shop-head">{title}</h3>
          <p className="sub">{about}</p>
          {events.map(([event, label]) => (
            <div key={event} className="insight-event">
              <p className="insight-head">
                <span>{label}</span>
                <small>7 days · 30 days</small>
              </p>
              <EventBars rows={of(event)} name={NAMES[event]} />
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
