import closeArt from '../assets/icons/btn-close.png';

/**
 * The ✕ in a card's top corner (owner: "this back button, it's like a webpage, not a game"): how every card and
 * pop-up closes, instead of a Back button at the bottom. The candy ✕ from the bought icon pack (owner's pick "A"). The card it sits in is `position: relative`.
 */
export default function CloseButton({ onClick, label = 'Close' }) {
  return (
    <button type="button" className="close-x" onClick={onClick} aria-label={label}>
      <img src={closeArt} alt="" />
    </button>
  );
}
