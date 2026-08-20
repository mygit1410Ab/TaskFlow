// Manual Jest mock - Realm's native binding isn't available under Jest (or
// in this sandboxed dev environment at all, see README's known limitations).
// Extends far enough for src/db/schemas/Task.ts's class definitions and
// src/db/realm.ts's open/write/close calls to load without throwing.
class RealmObject {}

class Realm {
  static Object = RealmObject;
  static open = jest.fn(() => Promise.resolve(new Realm()));

  isClosed = false;
  objects = jest.fn(() => []);
  objectForPrimaryKey = jest.fn(() => undefined);
  write = jest.fn(fn => fn());
  create = jest.fn();
  close = jest.fn();
}

module.exports = Realm;
