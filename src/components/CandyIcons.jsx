/**
 * The colored pictures for the top buttons and Settings (owner's pick "A" from the icon mock): the bought candy pack
 * has no moon, sun, music note or speaker (its pause sits on its own tile), so these are drawn in its style: a bold fill, a dark outline in a deeper
 * shade of the same color and a small white shine. An "off" button greys them and adds a red line (`.is-off` in
 * styles.css), so off never shows by color alone.
 */
const SIZE = 30;

export const CandyMoon = (
  <svg className="candy-icon" viewBox="0 0 40 40" width={SIZE} height={SIZE} aria-hidden="true">
    <path d="M24 4.5A15.5 15.5 0 1 0 35.5 27 12.5 12.5 0 0 1 24 4.5z" fill="#ffd25e" stroke="#7a4a12" strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M11 13a11 11 0 0 0 1 13" fill="none" stroke="#fff6cf" strokeWidth="3.2" strokeLinecap="round" />
    <circle cx="14" cy="27" r="2" fill="#e8a93a" />
    <circle cx="20" cy="31" r="1.4" fill="#e8a93a" />
    <path d="M32 7l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" fill="#ffd25e" stroke="#7a4a12" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);

export const CandySun = (
  <svg className="candy-icon" viewBox="0 0 40 40" width={SIZE} height={SIZE} aria-hidden="true">
    <g stroke="#7a4a12" strokeWidth="6" strokeLinecap="round">
      <path d="M20 3.5v4M20 32.5v4M3.5 20h4M32.5 20h4M8.3 8.3l2.8 2.8M28.9 28.9l2.8 2.8M8.3 31.7l2.8-2.8M28.9 11.1l2.8-2.8" />
    </g>
    <g stroke="#ffc23d" strokeWidth="2.6" strokeLinecap="round">
      <path d="M20 3.5v4M20 32.5v4M3.5 20h4M32.5 20h4M8.3 8.3l2.8 2.8M28.9 28.9l2.8 2.8M8.3 31.7l2.8-2.8M28.9 11.1l2.8-2.8" />
    </g>
    <circle cx="20" cy="20" r="9" fill="#ffd25e" stroke="#7a4a12" strokeWidth="2.6" />
    <path d="M15.5 17a5.5 5.5 0 0 1 4-3" fill="none" stroke="#fff6cf" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);

export const CandyMusic = (
  <svg className="candy-icon" viewBox="0 0 40 40" width={SIZE} height={SIZE} aria-hidden="true">
    <path d="M15 9l17-4v20M15 9v20" fill="none" stroke="#7a2848" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M15 9l17-4v20M15 9v20" fill="none" stroke="#ff7fae" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    <ellipse cx="10.5" cy="30" rx="6" ry="4.8" fill="#ff7fae" stroke="#7a2848" strokeWidth="2.6" />
    <ellipse cx="27.5" cy="26" rx="6" ry="4.8" fill="#ff7fae" stroke="#7a2848" strokeWidth="2.6" />
    <ellipse cx="9" cy="28.5" rx="2" ry="1.3" fill="#fff" />
    <ellipse cx="26" cy="24.5" rx="2" ry="1.3" fill="#fff" />
  </svg>
);

export const CandySound = (
  <svg className="candy-icon" viewBox="0 0 40 40" width={SIZE} height={SIZE} aria-hidden="true">
    <path d="M5 15h7l9-8v26l-9-8H5z" fill="#ffad6b" stroke="#7a3a12" strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M8 18h3" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M26 14a8 8 0 0 1 0 12M30 10a14 14 0 0 1 0 20" fill="none" stroke="#7a3a12" strokeWidth="6" strokeLinecap="round" />
    <path d="M26 14a8 8 0 0 1 0 12M30 10a14 14 0 0 1 0 20" fill="none" stroke="#ffad6b" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);

export const CandyPause = (
  <svg className="candy-icon" viewBox="0 0 40 40" width={SIZE} height={SIZE} aria-hidden="true">
    <rect x="9" y="7" width="8.5" height="26" rx="4.25" className="candy-ink" />
    <rect x="22.5" y="7" width="8.5" height="26" rx="4.25" className="candy-ink" />
    <path d="M12.2 11v6M25.7 11v6" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
