// The slime shop: looks bought with goo (only for show; nothing in it changes how the game plays). Palettes repaint
// every slime, face extras add a little something to every face. Prices are set so a player doing the daily tasks
// and the daily jar (about 150–230 goo a day) buys something new every few days for many weeks.

/** Each palette is the ten slime colors, Drip to King. */
export const PALETTES = {
  classic: ['#7EE8C7', '#7CC8FF', '#B4A2FF', '#FF9CC6', '#FFAE73', '#FFD45E', '#93DB59', '#5FB8FF', '#C285FF', '#FF6585'],
  sunset: ['#FFD6A5', '#FFC48C', '#FFAD7A', '#FF9478', '#FF7B7B', '#F26D8F', '#E05FA0', '#C4559E', '#9E4C9A', '#FFB830'],
  ocean: ['#C8F4F0', '#9EE7E3', '#6FD6D8', '#4CC3D9', '#3AA8D8', '#3B8BD9', '#4F6FD6', '#6157CF', '#2EC4A6', '#00B4D8'],
  candy: ['#FFE0F0', '#FFC8E4', '#FFB3D9', '#E8B8FF', '#C9C2FF', '#B8E0FF', '#B8FFE0', '#FFF2A8', '#FFC2A8', '#FF8FC4'],
  forest: ['#D9F2B4', '#B8E68C', '#93D46A', '#6FBF57', '#4FA84B', '#C9A26B', '#A8804E', '#7FB069', '#E07A5F', '#F2C14E'],
  galaxy: ['#A8B8FF', '#8E9CFF', '#7B7CF2', '#8A63D9', '#A04FC9', '#C34BB0', '#E0549A', '#3F3D99', '#2B2A6E', '#FFD45E'],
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
];

/** Goo the daily jar pays too: 20 on the first day and 10 more for each day in a row, up to 80. */
export const dailyGoo = (streak) => Math.min(80, 20 + 10 * (Math.max(streak, 1) - 1));
