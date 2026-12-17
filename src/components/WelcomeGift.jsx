import { GiftBurst, Prize, prizeLine } from './WinterCalendar.jsx';
import { lookById } from '../game/shop.js';
import blue from '../assets/icons/gift-blue.png';
import blueBox from '../assets/icons/gift-blue-box.png';
import blueLid from '../assets/icons/gift-blue-lid.png';
import green from '../assets/icons/gift-green.png';
import greenBox from '../assets/icons/gift-green-box.png';
import greenLid from '../assets/icons/gift-green-lid.png';
import purple from '../assets/icons/gift-purple.png';
import purpleBox from '../assets/icons/gift-purple-box.png';
import purpleLid from '../assets/icons/gift-purple-lid.png';

/** The gift's wrapping takes turns day by day (owner's picks from her icon pack, each cut into a box and its lid). */
const GIFTS = [
  { whole: blue, box: blueBox, lid: blueLid },
  { whole: green, box: greenBox, lid: greenLid },
  { whole: purple, box: purpleBox, lid: purpleLid },
];

/**
 * The gift waiting when the app opens (owner: so players don't miss the day's calendar door): after the opening
 * screen, today's present drops in and wiggles until it's tapped; the coins (and any look) are the player's the moment
 * it opens. Collect then goes on to the Daily Jar invitation.
 * @param door the door it opens; @param opened the doors opened so far; @param upTo the last door open by now
 * @param onOpened pays the door; @param onDone after Collect
 */
export default function WelcomeGift({ door, opened, upTo, today, onOpened, onDone }) {
  return (
    <GiftBurst door={door} art={GIFTS[door.day % GIFTS.length]} waitForTap onOpened={onOpened} onClose={onDone}>
      <p className="cal-eyebrow">Today’s gift · December {door.day}</p>
      <div className="prize-big">
        <Prize door={door} size={96} />
      </div>
      <h2 id="prize-title">{door.look ? lookById(door.look).name : `+${door.goo} coins`}</h2>
      <p className="sub">{prizeLine(door, [...opened, door.day], upTo, today)}</p>
      <button className="btn" autoFocus onClick={onDone}>
        Collect
      </button>
    </GiftBurst>
  );
}
