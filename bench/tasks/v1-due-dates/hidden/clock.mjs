// Preloaded into the CLI: every way to read the clock gives FAKE_NOW. Lets the tests make a
// todo overdue without knowing how the arm stores the date or finds out today's.
const RealDate = Date;
const now = RealDate.parse(process.env.FAKE_NOW);
globalThis.Date = new Proxy(RealDate, {
  construct: (T, a, N) => Reflect.construct(T, a.length ? a : [now], N),
  apply: () => new RealDate(now).toString(),
  get: (T, k, r) => (k === "now" ? () => now : Reflect.get(T, k, r)),
});
RealDate.prototype.constructor = globalThis.Date;

const F = Intl.DateTimeFormat.prototype;
const { get } = Object.getOwnPropertyDescriptor(F, "format");
Object.defineProperty(F, "format", { configurable: true, get() { const f = get.call(this); return (d = now) => f(d); } });
const parts = F.formatToParts;
F.formatToParts = function (d = now) { return parts.call(this, d); };

if (globalThis.Temporal) {
  const at = () => Temporal.Instant.fromEpochMilliseconds(now);
  const zoned = (tz = Temporal.Now.timeZoneId()) => at().toZonedDateTimeISO(tz);
  Object.assign(Temporal.Now, {
    instant: at,
    zonedDateTimeISO: zoned,
    plainDateTimeISO: (tz) => zoned(tz).toPlainDateTime(),
    plainDateISO: (tz) => zoned(tz).toPlainDate(),
    plainTimeISO: (tz) => zoned(tz).toPlainTime(),
  });
}
