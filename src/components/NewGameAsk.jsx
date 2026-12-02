import CloseButton from './CloseButton.jsx';
import JarArt from './JarArt.jsx';

/**
 * Asked before a new game replaces one that is still open (from the jars page or the home page's Play): the open
 * game ends, its points are kept. `openGame` is { jar, score }.
 */
export default function NewGameAsk({ jar, openGame, onPlay, onCancel }) {
  return (
    <div className="card jars" role="alertdialog" aria-labelledby="new-game-title">
      <JarArt jar={jar} big />
      <h2 id="new-game-title">New game in the {jar.name}?</h2>
      <p className="sub">
        Your open game in the <b>{openGame.jar.name}</b> ({openGame.score.toLocaleString()} points) will end. Its points are kept.
      </p>
      <button className="btn" onClick={onPlay} autoFocus>
        Play
      </button>
      <CloseButton onClick={onCancel} />
    </div>
  );
}
