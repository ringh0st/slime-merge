import { useEffect, useState } from 'react';
import { deleteAccount, enabledProviders, signIn, signOut } from '../account.js';

/**
 * The Rinimini Games account, inside the Me card: one sign-in (Apple or Google) for all of Rinimini's games.
 * Signed out: "Save your progress" and two logo buttons. Signed in: a line saying so, and Sign out / Delete account
 * as quiet links (deleting asks first). `logosOnly`: only the two logos. `onAsk(provider)`: the age isn't known yet, so a tap asks it first (age.js), then goes on to that sign-in. Optional: guests keep playing with their progress on the phone.
 */
export default function Account({ user, onAsk = null, logosOnly = false }) {
  const [providers, setProviders] = useState({});
  const [problem, setProblem] = useState('');
  // Deleting the account asks first: null, 'ask' or 'deleting'.
  const [deleting, setDeleting] = useState(null);
  useEffect(() => {
    enabledProviders().then(setProviders);
  }, []);
  const go = async (provider) => {
    setProblem('');
    const { error } = await signIn(provider);
    if (error) setProblem('Couldn’t open the sign-in. Check your internet and try again.');
  };
  // Logo buttons, side by side (owner: "you add buttons for everything… like a webpage, not a game").
  const logos = (
    <span className="sign-logos">
      {providers.apple !== false && (
        <button className="sign-logo apple" onClick={() => (onAsk ? onAsk('apple') : go('apple'))} aria-label="Sign in with Apple">
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.5 2-3.6a4.3 4.3 0 0 0-3.4-1.8c-1.4-.2-2.8.8-3.5.8s-1.9-.8-3.1-.8a4.6 4.6 0 0 0-3.9 2.4c-1.7 2.9-.4 7.1 1.2 9.4.8 1.1 1.7 2.4 2.9 2.4s1.6-.8 3-.8 1.8.8 3.1.7 2-1.1 2.8-2.3a9.6 9.6 0 0 0 1.3-2.6s-2.4-1-2.4-3.8zM14.1 5.6A4 4 0 0 0 15 2.7a4.1 4.1 0 0 0-2.7 1.4 3.9 3.9 0 0 0-1 2.8 3.4 3.4 0 0 0 2.8-1.3z" />
          </svg>
        </button>
      )}
      <button className="sign-logo google" onClick={() => (onAsk ? onAsk('google') : go('google'))} aria-label="Sign in with Google">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" />
          <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.5l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" />
          <path fill="#FBBC05" d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9z" />
          <path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8A10 10 0 0 0 3.1 7.5l3.3 2.6C7.2 7.8 9.4 6 12 6z" />
        </svg>
      </button>
    </span>
  );
  // Just the two logos (the welcome screen says what they're for itself).
  if (logosOnly && !user)
    return (
      <>
        {logos}
        {problem && (
          <p className="problem" role="alert">
            {problem}
          </p>
        )}
      </>
    );
  return (
    <section className="account" aria-label="Rinimini Games account">
      {user ? (
        <>
          <p className="account-on">
            <span aria-hidden="true">✓</span> Saved to your account{user.name ? ` · ${user.name}` : ''}
          </p>
          {deleting ? (
            <div className="delete-ask" role="alertdialog" aria-labelledby="delete-what">
              <p id="delete-what">Delete your account? Its saved progress goes too (Slime Merge and Lumipals). Your slimes on this phone stay.</p>
              <span className="delete-actions">
                <button
                  className="btn small danger"
                  disabled={deleting === 'deleting'}
                  onClick={async () => {
                    setDeleting('deleting');
                    const failed = await deleteAccount();
                    setDeleting(null);
                    if (failed) setProblem('Couldn’t delete the account. Check your internet and try again.');
                  }}
                >
                  {deleting === 'deleting' ? '…' : 'Delete'}
                </button>
                <button className="link-btn" onClick={() => setDeleting(null)}>
                  Keep it
                </button>
              </span>
            </div>
          ) : (
            <span className="account-links">
              <button className="link-btn" onClick={() => signOut()}>
                Sign out
              </button>
              {/* Apple's rule: an account made in the app can be deleted in the app. */}
              <button className="link-btn" onClick={() => setDeleting('ask')}>
                Delete account
              </button>
            </span>
          )}
        </>
      ) : (
        <>
          <p className="account-why">Save your progress</p>
          {logos}
        </>
      )}
      {problem && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
    </section>
  );
}
