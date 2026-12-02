// The mockup streams nothing: only the type the log screen asks for is kept.
/**
 * What the screen is allowed to say about the connection.
 *
 * Taken from the connection rather than from what the reader asked for. The
 * two used to be the same variable, which is how a stream that had ended left
 * a badge reading "Streaming" over a screen nothing would ever reach again.
 */
export type Connection =
  | { state: 'connecting' }
  | { state: 'live' }
  | { state: 'reconnecting' }
  | { state: 'paused' }
  /** Over, and not worth reopening. */
  | { state: 'stopped'; why: string }
