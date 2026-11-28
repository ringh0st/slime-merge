// The winter look (owner: "since it's winter, make the app like winter, the button as well"): snow falling over the
// background, a cool icy tint, and a frozen Play button. On by itself from 20 November to the end of February;
// `?winter` or `?nowinter` on the address forces it on or off for a look.

/** Whether the winter look is on for `date`. */
export function isWinter(date = new Date()) {
  const forced = new URLSearchParams(window.location.search);
  if (forced.has('winter')) return true;
  if (forced.has('nowinter')) return false;
  const month = date.getMonth();
  return month === 11 || month === 0 || month === 1 || (month === 10 && date.getDate() >= 20);
}
