import frame from '../assets/home/frame.svg';
import starlight from '../assets/home/starlight.svg';
import upperClouds from '../assets/home/upper-clouds.svg';
import cloudSea from '../assets/home/distant-cloud-sea.svg';
import westTurret from '../assets/home/west-turret.svg';
import castleHall from '../assets/home/castle-hall.svg';
import slenderSpire from '../assets/home/slender-spire.svg';
import eastSpire from '../assets/home/east-spire.svg';
import royalTower from '../assets/home/royal-tower.svg';
import promontory from '../assets/home/castle-promontory.svg';
import lowClouds from '../assets/home/low-clouds.svg';
import hills from '../assets/home/rolling-hills.svg';
import banks from '../assets/home/corner-banks.svg';
import leftFoliage from '../assets/home/left-foliage.svg';
import rightFoliage from '../assets/home/right-foliage.svg';
import aurora from '../assets/home/aurora.svg';
import stageShadow from '../assets/home/stage-shadow.svg';
import dew from '../assets/home/dew.svg';
import honey from '../assets/home/honey.svg';
import crest from '../assets/home/berry-crest.svg';
import jelly from '../assets/home/jelly-body.svg';
import reflected from '../assets/home/reflected-light.svg';
import gloss from '../assets/home/gloss.svg';
import eye from '../assets/home/eye.svg';
import eyeSparkle from '../assets/home/eye-sparkle.svg';
import smile from '../assets/home/smile.svg';
import cheek from '../assets/home/cheek.svg';
import smileGlint from '../assets/home/smile-glint.svg';
import twinkle0 from '../assets/home/twinkle0.svg';
import twinkle1 from '../assets/home/twinkle1.svg';
import twinkle2 from '../assets/home/twinkle2.svg';
import twinkle3 from '../assets/home/twinkle3.svg';
import twinkle4 from '../assets/home/twinkle4.svg';
import twinkle5 from '../assets/home/twinkle5.svg';
import twinkle6 from '../assets/home/twinkle6.svg';
import twinkle7 from '../assets/home/twinkle7.svg';
import goldStar from '../assets/home/wordmark-star.svg';

/*
 * The home page's picture, from the owner's Figma design ("Slime Merge · Arcade Home"): a violet castle sky behind the
 * top of the page, and in front of it falling snow, the three slimes (Berry with Dew and Honey) and the wordmark.
 * Places are the design's own numbers on its 390-wide sky and 350 × 298 hero, kept as shares so it grows with the
 * phone.
 */

/** The sky's layers: [picture, inset top right bottom left (shares of the 390 × 370 sky)]. */
const SKY = [
  [starlight, '7.61% 6.47% 55.18% 10.83%'],
  [upperClouds, '22.57% 0 65.59% 0'],
  [cloudSea, '49.19% 0 17.84% 0'],
  [westTurret, '47.03% 25.64% 36.76% 69.74%'],
  [castleHall, '46.49% 5.13% 36.49% 73.33%'],
  [slenderSpire, '40.81% 19.49% 38.38% 75.38%'],
  [eastSpire, '40.27% 1.79% 39.73% 92.82%'],
  [royalTower, '27.3% 8.92% 40% 82.76%'],
  [promontory, '57.18% 0 21.08% 46.15%'],
  [lowClouds, '56.09% 0 17.84% 0'],
  [hills, '69.08% 0 0 0'],
  [banks, '86.76% 0 0 0'],
  [leftFoliage, '81.24% 86.1% 4.86% 0'],
  [rightFoliage, '79.46% 0 6.49% 86.09%'],
];

/** An inset (top right bottom left, as shares; negative reaches outside) as a box, since a picture doesn't stretch to
 * its insets. */
const fill = (inset) => {
  const [t, r, b, l] = inset.split(' ').map(parseFloat);
  return { left: `${l}%`, top: `${t}%`, width: `${100 - l - r}%`, height: `${100 - t - b}%` };
};

/** The violet castle sky, drifting a little (it sits behind the page's top, under the player's bar). */
export function ArcadeSky() {
  return (
    <div className="arcade-sky" aria-hidden="true">
      <div className="arcade-sky-art">
        <img src={frame} alt="" style={fill('0 0 0 0')} />
        {SKY.map(([src, inset]) => (
          <img key={src} src={src} alt="" style={fill(inset)} />
        ))}
      </div>
      <div className="arcade-sky-blend" />
    </div>
  );
}

/** A box on the 350 × 298 hero, in shares, so the whole picture scales with the page. */
const box = (left, top, width, height) => ({
  left: `${(left / 350) * 100}%`,
  top: `${(top / 298) * 100}%`,
  width: `${(width / 350) * 100}%`,
  height: `${(height / 298) * 100}%`,
});
/** A box on Berry (143 × 143), turned around its middle: the design's rotated parts sit centred in a wider frame. */
const onBerry = (left, top, frameW, frameH, width, height, turn = 0) => ({
  left: `${((left + (frameW - width) / 2) / 143) * 100}%`,
  top: `${((top + (frameH - height) / 2) / 143) * 100}%`,
  width: `${(width / 143) * 100}%`,
  height: `${(height / 143) * 100}%`,
  transform: turn ? `rotate(${turn}deg)` : undefined,
});

/** The falling snow: [left, top, size] on the hero (the design's 22 flakes); each falls and comes round again. */
const FLAKES = [
  [28, 42, 5],
  [95, 14, 3],
  [189, 57, 4],
  [300, 17, 5],
  [327, 81, 10],
  [26, 113, 9],
  [81, 153, 4],
  [124, 103, 6],
  [228, 133, 5],
  [316, 183, 4],
  [324, 243, 10],
  [49, 219, 4],
  [22, 276, 6],
  [65, 320, 10],
  [273, 310, 4],
  [302, 288, 5],
  [214, 217, 4],
  [105, 281, 5],
  [145, 342, 4],
  [337, 327, 3],
  [248, 89, 4],
  [135, 53, 3],
];

/** The twinkling stars round the slimes: [picture, left, top, size, glow inset share] on the hero. */
const TWINKLES = [
  [twinkle0, 24, 197, 17, 47.06],
  [twinkle1, 66, 156, 9, 88.89],
  [twinkle2, 104, 167, 5, 160],
  [twinkle3, 291, 169, 17, 47.06],
  [twinkle4, 312, 235, 8, 100],
  [twinkle5, 260, 202, 7, 114.29],
  [twinkle6, 242, 138, 7, 114.29],
  [twinkle7, 49, 243, 7, 114.29],
];

export default function CastleHero() {
  return (
    <div className="castle-hero">
      <div className="hero-snow" aria-hidden="true">
        {FLAKES.map(([left, top, size], i) => (
          <span
            key={i}
            className="hero-flake"
            style={{
              left: `${(left / 350) * 100}%`,
              '--size': `${size}px`,
              // Start where the design has it: the lane falls from -6% to 106% of the hero in 12 s.
              animationDelay: `${(-((top / 298) * 100 + 6) / 112) * 12}s`,
              '--sway': `${3 + (i % 4) * 2}px`,
              '--sway-time': `${3 + (i % 3)}s`,
            }}
          >
            <i />
          </span>
        ))}
      </div>
      <img className="hero-part" src={aurora} alt="" aria-hidden="true" style={box(6, 131, 338, 157)} />
      <img className="hero-part" src={stageShadow} alt="" aria-hidden="true" style={box(32, 273, 286, 19)} />
      <span className="hero-slime dew" style={box(43, 206, 76, 76)} aria-hidden="true">
        <img src={dew} alt="" style={fill('-23.68% -26.09% -34.78% -26.09%')} />
      </span>
      <span className="hero-slime honey" style={box(230, 211, 74, 74)} aria-hidden="true">
        <img src={honey} alt="" style={fill('-24.32% -26.09% -34.78% -26.09%')} />
      </span>
      <span className="hero-slime berry" style={box(103.5, 141, 143, 143)} aria-hidden="true">
        <img src={crest} alt="" style={onBerry(43, -14.44, 31.19, 25.71, 27, 19, -16)} />
        <img src={jelly} alt="" style={fill('-7.62% -11.43% -15.24% -11.43%')} />
        <img src={reflected} alt="" style={onBerry(67.21, 86.72, 69.78, 45.55, 64.35, 32.89, -12)} />
        <img src={gloss} alt="" style={onBerry(30.03, 7.55, 36.03, 27.25, 32.89, 14.73, -25)} />
        <span className="berry-eyes">
          <img className="berry-eye" src={eye} alt="" style={onBerry(48.62, 72.93, 13.16, 15.26, 13.16, 15.26)} />
          <img className="berry-eye" src={eye} alt="" style={onBerry(82.94, 72.93, 13.16, 15.26, 13.16, 15.26)} />
          <img
            className="berry-sparkle"
            src={eyeSparkle}
            alt=""
            style={onBerry(50.99, 74.36, 4.21, 4.47, 4.21, 4.47)}
          />
          <img
            className="berry-sparkle"
            src={eyeSparkle}
            alt=""
            style={onBerry(85.31, 74.36, 4.21, 4.47, 4.21, 4.47)}
          />
        </span>
        <img src={smile} alt="" style={onBerry(65, 88, 13, 10, 13, 10)} />
        <img src={cheek} alt="" style={onBerry(30.6, 87.95, 16.59, 7.44, 16.59, 7.44)} />
        <img src={cheek} alt="" style={onBerry(95.09, 87.95, 16.59, 7.44, 16.59, 7.44)} />
        <img src={smileGlint} alt="" style={onBerry(68, 94, 7, 3, 7, 3)} />
      </span>
      {TWINKLES.map(([src, left, top, size, glow], i) => (
        <span
          key={src}
          className="hero-twinkle"
          style={{
            ...box(left, top, size, size),
            animationDelay: `${-i * 1.7}s`,
            animationDuration: `${4 + (i % 3)}s`,
          }}
          aria-hidden="true"
        >
          <img src={src} alt="" style={fill(`-${glow} -${glow} -${glow} -${glow}`)} />
        </span>
      ))}
      <h1 className="arcade-wordmark">
        <span>Slime</span>
        <span className="merge">Merge</span>
      </h1>
      <span className="wordmark-star" style={box(255.2, 21, 28, 28)} aria-hidden="true">
        <img src={goldStar} alt="" style={fill('-21.43% -22.55% -19.02% -22.55%')} />
      </span>
    </div>
  );
}
