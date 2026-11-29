import { useState } from 'react';
import { nameAction } from '../records.js';
import { randomNickname } from '../nickname.js';

/** What a reported name's row says once something was done about it. */
const DONE = { fine: 'Shown again', ask: 'Asked to change it', rename: 'Changed' };

/**
 * The admin page's Names tab (owner: "change it or tell the user to change it … a short message to the user and give
 * them a random name … until they change it"). For each reported name: It's fine (shown again), Ask to change (hidden,
 * and the player is asked each time the game opens until they pick a new name) or Change it (to a random friendly
 * name, shown first with 🎲 for another; the player is told once). See supabase/slime_name_notices.sql.
 */
export default function NameReports({ password, reports, onChange }) {
  // The row being changed, with the name it would get: { name, to }.
  const [changing, setChanging] = useState(null);
  const [problem, setProblem] = useState(null);

  const act = async (report, action, to = null) => {
    setProblem(null);
    try {
      const result = await nameAction(password, report.name, action, to);
      if (!result?.ok) return setProblem(action === 'rename' ? `${to} is taken. Roll another.` : 'That didn’t work. Try again.');
      setChanging(null);
      onChange(report.name, { reviewed: true, hidden: action !== 'fine', done: action === 'rename' ? `Changed to ${to}` : DONE[action], noOwner: action !== 'fine' && !result.notified });
    } catch (error) {
      setProblem(error.message.includes('function') ? 'Run supabase/slime_name_notices.sql in Supabase first.' : error.message);
    }
  };

  if (!reports.length) return <p className="sub">Nobody has been reported.</p>;
  return (
    <div className="owner-reports">
      {problem && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
      <ul>
        {reports.map((report) => (
          <li key={report.name} className={report.reviewed ? 'reviewed' : ''}>
            <span className="report-name">
              <b>{report.name}</b>
              <small>
                {report.reports} {report.reports === 1 ? 'report' : 'reports'}
                {report.done ? ` · ${report.done}` : report.hidden ? ' · hidden' : ''}
                {report.noOwner ? ' · an old name with no player to tell' : ''}
              </small>
            </span>
            {changing?.name === report.name ? (
              <span className="report-actions">
                <small>
                  Change to <b>{changing.to}</b>?
                </small>
                <button className="btn small ghost" onClick={() => setChanging({ name: report.name, to: randomNickname() })} aria-label="Another name">
                  🎲
                </button>
                <button className="btn small" onClick={() => act(report, 'rename', changing.to)}>
                  Change
                </button>
                <button className="btn small ghost" onClick={() => setChanging(null)} aria-label="Cancel">
                  ✕
                </button>
              </span>
            ) : (
              <span className="report-actions">
                <button className="btn small ghost" onClick={() => act(report, 'fine')}>
                  It’s fine
                </button>
                <button className="btn small ghost" onClick={() => act(report, 'ask')}>
                  Ask to change
                </button>
                <button className="btn small" onClick={() => setChanging({ name: report.name, to: randomNickname() })}>
                  Change it
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
      <p className="hint always">
        <b>Ask to change</b> hides the name and asks the player for a new one every time they open the game, until they do. <b>Change it</b> gives them a friendly name and tells them once.
      </p>
    </div>
  );
}
