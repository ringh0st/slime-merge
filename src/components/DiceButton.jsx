import diceArt from '../assets/icons/dice.png';

/** The die that rolls a new nickname: the die itself is the button (owner), it tumbles on each roll. */
export default function DiceButton({ spin, onRoll }) {
  return (
    <button type="button" className="dice-btn" onClick={onRoll} aria-label="Roll another name">
      <img key={spin} src={diceArt} width="50" height="50" alt="" />
    </button>
  );
}
