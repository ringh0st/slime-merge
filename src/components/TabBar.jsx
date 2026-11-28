import SlimeIcon from './SlimeIcon.jsx';
import GooIcon from './GooIcon.jsx';
import JarIcon from './JarIcon.jsx';

const JAR = <JarIcon />;
const SWORDS = (
  <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2" />
    <path d="M9.5 17.5 21 6V3h-3L6.5 14.5M11 19l-6-6M8 16l-4 4M5 21l-2-2" />
  </svg>
);
const TROPHY = (
  <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 21h7M10 17h4" />
  </svg>
);

/** The tabs, Play in the middle (owner): Arena, Jars (with the Book), Play (home), Shop, Top. */
const TABS = [
  { id: 'arena', label: 'Arena', art: SWORDS },
  { id: 'jars', label: 'Jars', art: JAR },
  { id: 'play', label: 'Play', art: <SlimeIcon tier={3} size={36} /> },
  { id: 'shop', label: 'Shop', art: <GooIcon size={30} /> },
  { id: 'top', label: 'Top', art: TROPHY },
];

/**
 * The bar at the bottom of the pages, like a row of jelly: the tab you're on sits on a glossy blob that squishes
 * into place. A dot on a tab means something waits there (`dots`: { shop, jars }).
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
          <span className="tab-art" key={tab === item.id ? 'on' : 'off'}>
            {item.art}
          </span>
          <span className="tab-label">{item.label}</span>
          {dots[item.id] && <i className="tab-dot" aria-hidden="true" />}
        </button>
      ))}
    </nav>
  );
}
