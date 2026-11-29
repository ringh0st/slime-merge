/**
 * The weekly twist on the home page, like the daily jar's card: the twist, its jar, the week's best and a
 * "×2 season stars" tag.
 */
export default function TwistCard({ twist, log, onPlay }) {
  return (
    <button className="home-daily twist-card" onClick={onPlay}>
      <span className="home-daily-head">
        <b>
          <span className={`jar-mini tiny jar-${twist.jar.id}`} aria-hidden="true" /> {twist.twist.name}
        </b>
        <span className="chip fresh">×2 ★</span>
      </span>
      <small>
        {twist.twist.text} · <b>{twist.jar.name}</b>
      </small>
      <small className="twist-best">{log.games ? `Your best this week: ${log.best.toLocaleString()}` : new Date().getUTCDay() === 0 ? 'Last day this week · play as often as you like' : 'New this week · play as often as you like'}</small>
    </button>
  );
}
