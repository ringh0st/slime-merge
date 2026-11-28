import SlimeIcon from './SlimeIcon.jsx';
import GooIcon from './GooIcon.jsx';
import JarIcon from './JarIcon.jsx';

const JAR = <JarIcon />;
const BOOK = (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
    <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
    <path d="M10 8.5c.8-1 2.2-1 3 0" />
  </svg>
);
const TROPHY = (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 21h7M10 17h4" />
  </svg>
);

/** The tabs: Play (home), Jars, Shop, Book, Top. */
const TABS = [
  { id: 'play', label: 'Play', art: <SlimeIcon tier={3} size={30} /> },
  { id: 'jars', label: 'Jars', art: JAR },
  { id: 'shop', label: 'Shop', art: <GooIcon /> },
  { id: 'book', label: 'Book', art: BOOK },
  { id: 'top', label: 'Top', art: TROPHY },
];

/**
 * The bar at the bottom of the pages, like a row of jelly: the tab you're on sits on a glossy blob that squishes
 * into place. A dot on a tab means something waits there (`dots`: { shop, book, jars }).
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
