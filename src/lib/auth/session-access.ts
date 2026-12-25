export enum SessionAccess {
  ACTIVE = 'active',
  // The account, membership or tenant is suspended
  LOCKED = 'locked',
  // The backend no longer accepts this session
  ENDED = 'ended'
}

const ACCESS_BY_STATUS: ReadonlyMap<number, SessionAccess> = new Map([
  [401, SessionAccess.ENDED],
  [403, SessionAccess.LOCKED]
]);

/** Only a refusal blocks the app; an outage does not. */
export function accessFromStatus(status: number): SessionAccess {
  return ACCESS_BY_STATUS.get(status) ?? SessionAccess.ACTIVE;
}
