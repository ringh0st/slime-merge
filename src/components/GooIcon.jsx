import coin from '../assets/icons/coin.png';

/** The shop's money: a shiny candy coin with a star (owner's pick from her icon pack). */
export default function GooIcon({ size = 18 }) {
  return <img className="goo-icon" src={coin} width={size} height={size} alt="" aria-hidden="true" />;
}
