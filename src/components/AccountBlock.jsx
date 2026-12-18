import { useState } from 'react';
import Account from './Account.jsx';
import AgeAsk from './AgeAsk.jsx';
import { signIn } from '../account.js';
import { CHILD_UNDER } from '../age.js';

/**
 * The account part of the Me card and of Settings (owner: sign in and out from Settings too): sign-in for 13 and
 * older (the age is asked first if unknown), or Saved / Sign out / Delete account; then the age group with Change.
 * @param account { user, isReady } or null (no sign-in: the staging copy)
 * @param age 'child' | 'older' | null
 */
export default function AccountBlock({ account, age, onAge, onFixAge }) {
  const [askingFor, setAskingFor] = useState(null);
  const isSignedIn = Boolean(account?.user);
  const canSignIn = account?.isReady;
  return (
    <>
      {askingFor && !age ? (
        <AgeAsk
          onAge={(years) => {
            setAskingFor(null);
            onAge(years);
            // 13 or older: on to the sign-in they tapped.
            if (years >= CHILD_UNDER) signIn(askingFor);
          }}
          onCancel={() => setAskingFor(null)}
        />
      ) : (
        canSignIn &&
        (isSignedIn || age === 'older' ? (
          <Account user={account.user} />
        ) : (
          !age && <Account user={null} onAsk={setAskingFor} />
        ))
      )}
      {/* The age group as set (only the group is kept, never the age), with Change, once (age.js). */}
      {age && !isSignedIn && (
        <p className="age-line">
          <span>
            Age: <b>{age === 'child' ? 'under 13' : '13 or older'}</b>
          </span>
          {onFixAge && (
            <button
              className="link-btn"
              onClick={() => {
                onFixAge();
                setAskingFor(true);
              }}
            >
              Change
            </button>
          )}
        </p>
      )}
    </>
  );
}
