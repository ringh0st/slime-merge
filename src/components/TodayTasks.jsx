import { GooIcon } from './SlimeShop.jsx';
import { ALL_TASKS_BONUS, TASK_GOO, taskDone, taskText } from '../game/tasks.js';

/** Today's three tasks on the home page, each with its goo and a ring that fills; the shop is one tap away. */
export default function TodayTasks({ log, goo, onShop }) {
  const doneCount = log.tasks.filter(taskDone).length;
  return (
    <section className="today-tasks" aria-labelledby="today-tasks">
      <div className="home-daily-head">
        <b id="today-tasks">Today’s tasks</b>
        <button className="chip goo-chip" onClick={onShop} aria-label={`Slime shop, ${goo} goo`}>
          <GooIcon /> {goo.toLocaleString()} · Shop
        </button>
      </div>
      <ul>
        {log.tasks.map((task, i) => {
          const share = Math.min(1, task.have / task.n);
          return (
            <li key={i} className={taskDone(task) ? 'done' : ''}>
              <span className="task-ring" style={{ '--share': share }} aria-hidden="true">
                {taskDone(task) ? '✓' : ''}
              </span>
              <span className="task-text">{taskText(task)}</span>
              <span className="task-goo">
                <GooIcon /> {TASK_GOO[i]}
              </span>
            </li>
          );
        })}
      </ul>
      <small className="task-bonus">{doneCount === 3 ? 'All done! New tasks tomorrow.' : `All three: +${ALL_TASKS_BONUS} more goo`}</small>
    </section>
  );
}
