import lockArt from '../assets/icons/lock.png';

/**
 * Before a child buys coins: a short note to ask a grown-up (owner: no sum to solve, it's awkward for a grown-up who
 * can't do it fast). Then Apple's own sheet pays, and Ask to Buy sends it to a parent's phone where Family Sharing has it on.
 * @param onGo on to Apple's payment sheet; @param onCancel put away
 */
export default function AskGrownUp({ onGo, onCancel }) {
  return (
    <div className="gate" role="group" aria-labelledby="gate-title">
      <img className="gate-lock" src={lockArt} width="52" height="52" alt="" />
      <p id="gate-title" className="gate-title">
        Ask a grown-up
      </p>
      <p className="gate-text">Coins cost real money. Ask a grown-up before you buy.</p>
      <button type="button" className="btn gate-go" onClick={onGo}>
        A grown-up said yes
      </button>
      <button type="button" className="link-btn" onClick={onCancel}>
        Not now
      </button>
    </div>
  );
}
