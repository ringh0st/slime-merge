// The slime shop: looks bought with goo (only for show; nothing in it changes how the game plays). Palettes repaint
// every slime, face extras add a little something to every face, hats sit on the bigger slimes. Round 2 of the
// play-test: the whole shop was bought out by day 16 and goo piled up after. So the shop is a weekly shelf of six
// looks from a big pool (`weeklyShelf`), the rest come round in later weeks, and what is bought is kept for good.
import { randomFrom } from './random.js';
import { EXTRA_PALETTES } from './extraArt.js';
import { SEASON_THEMES, seasonAt } from './season.js';

/** Each palette is the ten slime colors, Drip to King. */
export const PALETTES = {
  classic: ['#7EE8C7', '#7CC8FF', '#B4A2FF', '#FF9CC6', '#FFAE73', '#FFD45E', '#93DB59', '#5FB8FF', '#C285FF', '#FF6585'],
  sunset: ['#FFD6A5', '#FFC48C', '#FFAD7A', '#FF9478', '#FF7B7B', '#F26D8F', '#E05FA0', '#C4559E', '#9E4C9A', '#FFB830'],
  ocean: ['#C8F4F0', '#9EE7E3', '#6FD6D8', '#4CC3D9', '#3AA8D8', '#3B8BD9', '#4F6FD6', '#6157CF', '#2EC4A6', '#00B4D8'],
  candy: ['#FFE0F0', '#FFC8E4', '#FFB3D9', '#E8B8FF', '#C9C2FF', '#B8E0FF', '#B8FFE0', '#FFF2A8', '#FFC2A8', '#FF8FC4'],
  forest: ['#D9F2B4', '#B8E68C', '#93D46A', '#6FBF57', '#4FA84B', '#C9A26B', '#A8804E', '#7FB069', '#E07A5F', '#F2C14E'],
  galaxy: ['#A8B8FF', '#8E9CFF', '#7B7CF2', '#8A63D9', '#A04FC9', '#C34BB0', '#E0549A', '#3F3D99', '#2B2A6E', '#FFD45E'],
  ...EXTRA_PALETTES,
};

export const SHOP_ITEMS = [
  { id: 'sunset', kind: 'palette', name: 'Sunset slimes', price: 400 },
  { id: 'ocean', kind: 'palette', name: 'Ocean slimes', price: 400 },
  { id: 'candy', kind: 'palette', name: 'Candy slimes', price: 500 },
  { id: 'forest', kind: 'palette', name: 'Forest slimes', price: 500 },
  { id: 'galaxy', kind: 'palette', name: 'Galaxy slimes', price: 800 },
  { id: 'freckles', kind: 'face', name: 'Freckles', price: 150 },
  { id: 'lashes', kind: 'face', name: 'Lashes', price: 200 },
  { id: 'whiskers', kind: 'face', name: 'Whiskers', price: 250 },
  { id: 'fangs', kind: 'face', name: 'Tiny fangs', price: 300 },
  { id: 'sparkle', kind: 'face', name: 'Sparkle eyes', price: 450 },
  { id: 'tongue', kind: 'face', name: 'Silly tongue', price: 350 },
  // The bigger pool (round 2).
  { id: 'mint', kind: 'palette', name: 'Mint slimes', price: 600 },
  { id: 'peach', kind: 'palette', name: 'Peach slimes', price: 600 },
  { id: 'berry', kind: 'palette', name: 'Berry slimes', price: 700 },
  { id: 'lava', kind: 'palette', name: 'Lava slimes', price: 900 },
  { id: 'honey', kind: 'palette', name: 'Honey slimes', price: 700 },
  { id: 'coral', kind: 'palette', name: 'Coral slimes', price: 700 },
  { id: 'lilac', kind: 'palette', name: 'Lilac slimes', price: 800 },
  { id: 'jungle', kind: 'palette', name: 'Jungle slimes', price: 800 },
  { id: 'bubblegum', kind: 'palette', name: 'Bubblegum slimes', price: 900 },
  { id: 'seaglass', kind: 'palette', name: 'Sea glass slimes', price: 1000 },
  { id: 'moonlight', kind: 'palette', name: 'Moonlight slimes', price: 1200 },
  { id: 'cocoa', kind: 'palette', name: 'Cocoa slimes', price: 1000 },
  { id: 'rainbow', kind: 'palette', name: 'Rainbow slimes', price: 1500 },
  { id: 'mustache', kind: 'face', name: 'Mustache', price: 500 },
  { id: 'monocle', kind: 'face', name: 'Monocle', price: 700 },
  { id: 'bandage', kind: 'face', name: 'Plaster', price: 300 },
  { id: 'roundglasses', kind: 'face', name: 'Round glasses', price: 500 },
  { id: 'heartcheeks', kind: 'face', name: 'Heart cheeks', price: 600 },
  { id: 'stareyes', kind: 'face', name: 'Star eyes', price: 800 },
  { id: 'chef', kind: 'hat', name: 'Chef hat', price: 600 },
  { id: 'cowboy', kind: 'hat', name: 'Cowboy hat', price: 800 },
  { id: 'beret', kind: 'hat', name: 'Beret', price: 500 },
  { id: 'headphones', kind: 'hat', name: 'Headphones', price: 900 },
  { id: 'propeller', kind: 'hat', name: 'Propeller cap', price: 700 },
  { id: 'viking', kind: 'hat', name: 'Viking helmet', price: 1000 },
  { id: 'catears', kind: 'hat', name: 'Cat ears', price: 600 },
  { id: 'froghat', kind: 'hat', name: 'Frog hat', price: 900 },
  { id: 'unicorn', kind: 'hat', name: 'Unicorn horn', price: 1500 },
  { id: 'graduation', kind: 'hat', name: 'Graduation cap', price: 800 },
  { id: 'flowerpot', kind: 'hat', name: 'Flower pot', price: 600 },
  { id: 'antenna', kind: 'hat', name: 'Alien antennae', price: 700 },
];

/**
 * The season looks (season.js), won on the season track. After its season is over a theme's looks can come to the
 * shop's shelf too, at a goo price (round 3 of the play-test: a keen player bought the shop out in about two months);
 * the crowns (`crown`) stay prizes of the track only.
 */
export const SEASON_LOOKS = [
  { id: 'earmuffs', kind: 'hat', name: 'Earmuffs', theme: 'snow', price: 1200 },
  { id: 'antlers', kind: 'hat', name: 'Antlers', theme: 'snow', price: 1200 },
  { id: 'icecrown', kind: 'hat', name: 'Ice crown', theme: 'snow', crown: true },
  { id: 'daisies', kind: 'hat', name: 'Daisy chain', theme: 'bloom', price: 1200 },
  { id: 'ladybug', kind: 'hat', name: 'Ladybug', theme: 'bloom', price: 1200 },
  { id: 'petalcrown', kind: 'hat', name: 'Petal crown', theme: 'bloom', crown: true },
  { id: 'sunhat', kind: 'hat', name: 'Sun hat', theme: 'sunny', price: 1200 },
  { id: 'snorkel', kind: 'hat', name: 'Snorkel', theme: 'sunny', price: 1200 },
  { id: 'sunburst', kind: 'hat', name: 'Sun crown', theme: 'sunny', crown: true },
  { id: 'witch', kind: 'hat', name: 'Witch hat', theme: 'harvest', price: 1200 },
  { id: 'leaf', kind: 'hat', name: 'Leaf cap', theme: 'harvest', price: 1200 },
  { id: 'acorncrown', kind: 'hat', name: 'Acorn crown', theme: 'harvest', crown: true },
  { id: 'rosy', kind: 'face', name: 'Rosy cheeks', theme: 'snow', price: 900 },
  { id: 'hearteyes', kind: 'face', name: 'Heart eyes', theme: 'bloom', price: 900 },
  { id: 'starfreckles', kind: 'face', name: 'Star freckles', theme: 'sunny', price: 900 },
  { id: 'catnose', kind: 'face', name: 'Kitty face', theme: 'harvest', price: 900 },
  { id: 'frost', kind: 'palette', name: 'Frost slimes', theme: 'snow', price: 1200 },
  { id: 'meadow', kind: 'palette', name: 'Meadow slimes', theme: 'bloom', price: 1200 },
  { id: 'tropical', kind: 'palette', name: 'Tropical slimes', theme: 'sunny', price: 1200 },
  { id: 'harvest', kind: 'palette', name: 'Harvest slimes', theme: 'harvest', price: 1200 },
];

/** The winter countdown's gifts (calendar.js): never sold, only found behind its doors. */
export const CALENDAR_LOOKS = [
  { id: 'carrotnose', kind: 'face', name: 'Snowman nose' },
  { id: 'hanukkah', kind: 'palette', name: 'Hanukkah slimes' },
  { id: 'dreidel', kind: 'hat', name: 'Dreidel' },
  { id: 'santa', kind: 'hat', name: 'Santa hat' },
  { id: 'holly', kind: 'palette', name: 'Holly slimes' },
];

/** Everything the shelf can offer in a week: the shop's looks, and the looks of themes whose season has been. */
function shelfPool(week) {
  const season = seasonAt(new Date(`${week}T00:00:00Z`));
  const past = new Set(SEASON_THEMES.slice(0, Math.min(SEASON_THEMES.length, season.number - 1)).map((theme) => theme.id));
  past.delete(season.theme.id);
  return [...SHOP_ITEMS, ...SEASON_LOOKS.filter((look) => !look.crown && past.has(look.theme))];
}

/** Looks won in the Slime Arena (arena.js): the weekly top three's Champion laurel. */
export const ARENA_LOOKS = [{ id: 'champion', kind: 'hat', name: 'Champion laurel' }];

/** Any look by id (shop, season or arena), for names and pictures. */
export const lookById = (id) => SHOP_ITEMS.find((item) => item.id === id) ?? SEASON_LOOKS.find((item) => item.id === id) ?? ARENA_LOOKS.find((item) => item.id === id) ?? CALENDAR_LOOKS.find((item) => item.id === id);

/** Hats bought or won (they live in the owned list beside palettes and faces). */
export const ownedHats = (owned) => owned.filter((id) => lookById(id)?.kind === 'hat');

export const SHELF_SIZE = 6;

/**
 * A second chance when the jar overflows (owner): the top of the pile pops and the game goes on. Once a game, 200
 * goo, and 100 more for each one already taken that day (round 5: taken every game it ate most of a child's goo).
 */
export const RESCUE_PRICE = 200;
export const rescuePrice = (log, day) => RESCUE_PRICE + 100 * (log?.day === day ? log.n : 0);

/**
 * This week's shelf: six looks the player didn't own when the week began, two of each kind where it can, picked by
 * the week (so it stays put all week, even after buying). Saved as { week, ids }; a new week makes a new one.
 */
export function weeklyShelf(saved, week, owned) {
  if (saved?.week === week) return saved;
  const r = randomFrom(`shop-${week}`);
  const pool = shelfPool(week);
  const ids = [];
  for (const kind of ['palette', 'hat', 'face']) {
    const left = pool.filter((item) => item.kind === kind && !owned.includes(item.id));
    for (let n = 0; n < 2 && left.length; n++) ids.push(left.splice(Math.floor(r() * left.length), 1)[0].id);
  }
  // A kind already bought out leaves room for more of the others.
  const rest = pool.filter((item) => !owned.includes(item.id) && !ids.includes(item.id));
  while (ids.length < SHELF_SIZE && rest.length) ids.push(rest.splice(Math.floor(r() * rest.length), 1)[0].id);
  return { week, ids };
}

/** Goo the daily jar pays too: 20 on the first day and 10 more for each day in a row, up to 80. */
export const dailyGoo = (streak) => Math.min(80, 20 + 10 * (Math.max(streak, 1) - 1));
