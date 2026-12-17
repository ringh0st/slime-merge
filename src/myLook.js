import { createContext } from 'react';

/**
 * How the player looks right now ({ tier, golden, hat }), for the boards: the player's own rows show their current
 * slime, not the one they had when each score was saved (owner: "I chose my slimy as a profile picture, but in the
 * top list I'm a different color").
 */
export const MyLook = createContext(null);
