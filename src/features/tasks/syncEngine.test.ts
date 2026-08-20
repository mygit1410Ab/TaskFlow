import { isRemoteNewer } from './syncEngine';

describe('isRemoteNewer (sync conflict resolution)', () => {
  it('a remote record with no local copy always wins', () => {
    expect(isRemoteNewer({ updatedAt: 100 }, undefined)).toBe(true);
    expect(isRemoteNewer({ updatedAt: 100 }, null)).toBe(true);
  });

  it('a strictly newer remote record wins', () => {
    expect(isRemoteNewer({ updatedAt: 200 }, { updatedAt: 100 })).toBe(true);
  });

  it('an equally-recent or older remote record loses (local wins, or is already in sync)', () => {
    expect(isRemoteNewer({ updatedAt: 100 }, { updatedAt: 100 })).toBe(false);
    expect(isRemoteNewer({ updatedAt: 50 }, { updatedAt: 100 })).toBe(false);
  });
});
