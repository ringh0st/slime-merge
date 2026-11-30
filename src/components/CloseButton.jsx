/**
 * The ✕ in a card's top corner (owner: "this back button, it's like a webpage, not a game"): how every card and
 * pop-up closes, instead of a Back button at the bottom. The card it sits in is `position: relative`.
 */
export default function CloseButton({ onClick, label = 'Close' }) {
  return (
    <button type="button" className="close-x" onClick={onClick} aria-label={label}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
}
