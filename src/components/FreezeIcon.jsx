/** A streak freeze: an ice cube with a flame inside. */
export default function FreezeIcon({ size = 22 }) {
  return (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
    <rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="#bfe9ff" stroke="#6cc4f0" strokeWidth="1.6" />
    <path d="M12 7.5c1.6 2 3 3.4 3 5.2a3 3 0 0 1-6 0c0-1 .5-1.8 1.2-2.6.1 1 .6 1.5 1.2 1.6-.3-1.6.1-2.9.6-4.2z" fill="#ff9a52" />
    <path d="M6.5 7.5l2-2" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
}
