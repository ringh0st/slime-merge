import SlimeIcon from './SlimeIcon.jsx';
import { starryPicture } from '../game/starry.js';

/** The little jar picture: the jar's own look with slimes inside (`big`: the one in the card at the top, bobbing). */
export default function JarArt({ jar, big = false }) {
  return (
    <span className={`jar-mini jar-${jar.id} ${big ? 'jar-hero-art' : ''}`} style={jar.isPainted ? { backgroundImage: `url(${starryPicture()})` } : undefined} aria-hidden="true">
      {big ? (
        <>
          <SlimeIcon tier={2} size={46} className="bob" painted={jar.isPainted} />
          <SlimeIcon tier={6} size={80} className="bob slow" painted={jar.isPainted} />
          <SlimeIcon tier={4} size={60} className="bob" painted={jar.isPainted} />
          <SlimeIcon tier={1} size={34} className="bob slow" painted={jar.isPainted} />
        </>
      ) : (
        <>
          <SlimeIcon tier={3} size={24} painted={jar.isPainted} />
          <SlimeIcon tier={6} size={32} painted={jar.isPainted} />
          <SlimeIcon tier={1} size={18} painted={jar.isPainted} />
        </>
      )}
    </span>
  );
}

