/** Goo, the shop's money: a gold coin with a slime drop stamped on it and a drip running off its edge. */
export default function GooIcon({ size = 18 }) {
  return (
    <svg className="goo-icon" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <defs>
        <linearGradient id="goo-coin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE58A" />
          <stop offset="1" stopColor="#F5B92E" />
        </linearGradient>
      </defs>
      {/* the drip off the bottom edge */}
      <path d="M15.2 19.2c.2 1.7.2 2.7 1.1 2.7s1-1 1-2.1c0-.7-.3-1.4-.7-1.9z" fill="#E9A21A" />
      <circle cx="12" cy="11.5" r="9" fill="url(#goo-coin)" stroke="#D48A1A" strokeWidth="1.6" />
      <circle cx="12" cy="11.5" r="6.4" fill="none" stroke="#E9A21A" strokeWidth="1" opacity="0.7" />
      {/* the stamped drop */}
      <path d="M12 6.6c1.7 2.3 3 4 3 5.6a3 3 0 0 1-6 0c0-1.6 1.3-3.3 3-5.6z" fill="#E9A21A" />
      <path d="M12 7.6c1.4 1.9 2.4 3.3 2.4 4.6a2.4 2.4 0 0 1-4.8 0c0-1.3 1-2.7 2.4-4.6z" fill="#FFF1B8" opacity="0.55" />
      <ellipse cx="8.6" cy="7.6" rx="1.6" ry="1" fill="#fff" opacity="0.8" transform="rotate(-30 8.6 7.6)" />
    </svg>
  );
}
