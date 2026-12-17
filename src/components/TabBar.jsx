import SlimeIcon from './SlimeIcon.jsx';
import jarIcon from '../assets/icons/jars.png';
import shopIcon from '../assets/icons/shop.png';
import trophyIcon from '../assets/icons/top.png';
import moreIcon from '../assets/icons/more.png';

/** The tabs, with the owner's soft game icons (Home is Wobblo's own pink slime): Home, Jars (with the Book), Shop, Top, and More (the Arena and the rest). */
const TABS = [
  { id: 'play', label: 'Home', icon: null },
  { id: 'jars', label: 'Jars', icon: jarIcon },
  { id: 'shop', label: 'Shop', icon: shopIcon },
  { id: 'top', label: 'Top', icon: trophyIcon },
  { id: 'more', label: 'More', icon: moreIcon },
];

/**
 * The bar at the bottom of the pages, from the owner's design: a deep violet tray with rounded top corners; the tab
 * you're on glows pink and its picture hops. A dot on a tab means something waits there (`dots`: { shop, jars }).
 */
export default function TabBar({ tab, dots = {}, onTab }) {
  return (
    <nav className="tab-bar" aria-label="Game">
      {TABS.map((item) => (
        <button
          key={item.id}
          className={`tab-item ${tab === item.id ? 'on' : ''} tab-${item.id}`}
          onClick={() => onTab(item.id)}
          aria-current={tab === item.id ? 'page' : undefined}
          aria-label={`${item.label}${dots[item.id] ? ', something new' : ''}`}
        >
          <span className="tab-blob" aria-hidden="true" />
          <span className="tab-art" key={tab === item.id ? 'on' : 'off'} aria-hidden="true">
            {item.icon ? <img src={item.icon} alt="" /> : <SlimeIcon tier={3} size={40} />}
          </span>
          <span className="tab-label">{item.label}</span>
          {dots[item.id] && <i className="tab-dot" aria-hidden="true" />}
        </button>
      ))}
    </nav>
  );
}
