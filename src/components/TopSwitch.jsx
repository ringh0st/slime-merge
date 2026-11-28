/**
 * The top of the Top tab: the world board or the player's jar club, and the Rinimini Games account, one tap apart.
 * @param board 'records' | 'club'; @param account { user, isReady } or null (no sign-in in the store apps yet)
 */
export default function TopSwitch({ board, onBoard, account, onAccount }) {
  return (
    <div className="top-switch">
      <div className="tabs" role="tablist" aria-label="Board">
        {[
          ['records', 'World'],
          ['club', 'Jar club'],
        ].map(([id, label]) => (
          <button key={id} role="tab" aria-selected={board === id} className={`tab ${board === id ? 'on' : ''}`} onClick={() => board !== id && onBoard(id)}>
            {label}
          </button>
        ))}
      </div>
      {account?.isReady && (
        <button className={`account-chip ${account.user ? 'on' : ''}`} onClick={onAccount}>
          {account.user ? '✓ Rinimini Games account' : 'Sign in to save your progress'}
        </button>
      )}
    </div>
  );
}
