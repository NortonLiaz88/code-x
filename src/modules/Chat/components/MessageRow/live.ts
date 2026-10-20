import React from 'react';

/**
 * True inside a message that is arriving: one that just came in, or one
 * already on screen that a streamed answer is still filling. A code block
 * that mounts in it fades in on its own; in a message from the history it
 * appears at once.
 */
export const LiveMessage = React.createContext(false);
