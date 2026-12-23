// Preloaded into the CLI: the clock reads FAKE_NOW. Lets the tests make a todo overdue
// without knowing how the arm stores the date.
const RealDate = Date;
const now = RealDate.parse(process.env.FAKE_NOW);
globalThis.Date = class extends RealDate {
  constructor(...a) { a.length ? super(...a) : super(now); }
  static now() { return now; }
};
