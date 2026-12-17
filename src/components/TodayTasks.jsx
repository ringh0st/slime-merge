import { useState } from 'react';
import GooIcon from './GooIcon.jsx';
import FreezeIcon from './FreezeIcon.jsx';
import giftIcon from '../assets/icons/gift.png';
import { ALL_TASKS_BONUS, TASK_GOO, taskDone, taskText } from '../game/tasks.js';
import { WEEKLY_CHEST, WEEKLY_TASK_GOO, weeklyDone, weeklyText } from '../game/weekly.js';

/** A task's ring that fills, its words and its goo. */
const TaskRow = ({ text, have, n, isDone, goo }) => (
  <li className={isDone ? 'done' : ''}>
    <span className="task-ring" style={{ '--share': Math.min(1, have / n) }} aria-hidden="true">
      {isDone ? '✓' : ''}
    </span>
    <span className="task-text">
      {text}
      {!isDone && n > 1 && (
        <small className="task-count">
          {Math.min(have, n).toLocaleString()}/{n.toLocaleString()}
        </small>
      )}
    </span>
    <span className="task-goo">
      <GooIcon /> {goo}
    </span>
  </li>
);

/**
 * The tasks on the home page: today's three, and the week's seven with a chest for all of them (round 2 of the
 * play-test), on two tabs. The shop is one tap away.
 */
export default function TodayTasks({ log, week, goo, onShop }) {
  const [isWeek, setIsWeek] = useState(false);
  const doneToday = log.tasks.filter(taskDone).length;
  const doneWeek = week.tasks.filter(weeklyDone).length;
  return (
    <section className="today-tasks" aria-label="Tasks">
      <div className="home-daily-head">
        <span className="task-tabs" role="tablist">
          <button role="tab" aria-selected={!isWeek} className={!isWeek ? 'on' : ''} onClick={() => setIsWeek(false)}>
            Today <small>{doneToday}/3</small>
          </button>
          <button role="tab" aria-selected={isWeek} className={isWeek ? 'on' : ''} onClick={() => setIsWeek(true)}>
            Week <small>{doneWeek}/7</small>
          </button>
        </span>
        <button className="chip goo-chip" onClick={onShop} aria-label={`Slime shop, ${goo} coins`}>
          <GooIcon /> {goo.toLocaleString()}
        </button>
      </div>
      {isWeek ? (
        <>
          <ul>
            {week.tasks.map((task, i) => (
              <TaskRow key={i} text={weeklyText(task)} have={task.have} n={task.n} isDone={weeklyDone(task)} goo={WEEKLY_TASK_GOO} />
            ))}
          </ul>
          <div className={`week-chest ${week.chestPaid ? 'open' : ''}`}>
            <span className="chest-art" aria-hidden="true">
              {week.chestPaid ? '✓' : <img src={giftIcon} alt="" />}
            </span>
            <span className="chest-meter" aria-hidden="true">
              <i style={{ width: `${(doneWeek / 7) * 100}%` }} />
            </span>
            <span className="task-goo">
              <GooIcon /> {WEEKLY_CHEST.goo} + <FreezeIcon size={18} />
            </span>
          </div>
        </>
      ) : (
        <>
          <ul>
            {log.tasks.map((task, i) => (
              <TaskRow key={i} text={taskText(task)} have={task.have} n={task.n} isDone={taskDone(task)} goo={TASK_GOO[i]} />
            ))}
          </ul>
          <small className="task-bonus">{doneToday === 3 ? 'All done! New tasks tomorrow.' : `All three: +${ALL_TASKS_BONUS} more coins`}</small>
        </>
      )}
    </section>
  );
}
