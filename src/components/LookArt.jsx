import SlimeIcon from './SlimeIcon.jsx';
import GooIcon from './GooIcon.jsx';
import FreezeIcon from './FreezeIcon.jsx';
import { PALETTES } from '../game/shop.js';

/**
 * The picture of a reward or a look: a palette (three slimes in its colors), a face, a hat, goo or a freeze.
 * @param look { kind: 'palette' | 'face' | 'hat' | 'goo' | 'freeze', id?, n? }
 */
export default function LookArt({ look, size = 64 }) {
  if (look.kind === 'palette')
    return (
      <span className="look-art palette" aria-hidden="true">
        {/* Three slimes that overlap a little, so the picture stays about `size` wide and never pokes out of a tile */}
        {[2, 5, 8].map((tier, i) => (
          <span key={tier} style={{ marginLeft: i ? -size * 0.12 : 0 }}>
            <SlimeIcon tier={tier} size={tier === 5 ? size * 0.58 : size * 0.42} color={PALETTES[look.id]?.[tier]} face={null} />
          </span>
        ))}
      </span>
    );
  if (look.kind === 'face') return <SlimeIcon tier={5} size={size} face={look.id} />;
  if (look.kind === 'hat') return <SlimeIcon tier={4} size={size} hat={look.id} />;
  if (look.kind === 'freeze')
    return (
      <span className="look-art" aria-hidden="true">
        <FreezeIcon size={size * 0.6} />
      </span>
    );
  return (
    <span className="look-art goo" aria-hidden="true">
      <GooIcon />
      <b>{look.n}</b>
    </span>
  );
}
