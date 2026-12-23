// All turfs are in Dhaka, so "now" always means Dhaka time,
// whatever time zone the server runs in (Vercel servers use UTC).
export function nowInDhaka() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type) => parts.find((part) => part.type === type)?.value ?? "";
  return { today: `${get("year")}-${get("month")}-${get("day")}`, hour: Number(get("hour")) };
}

// Has this booking's hour started? (e.g. 6 PM booking, now 6:10 PM = started)
export function hasStarted(booking) {
  const { today, hour } = nowInDhaka();
  return booking.date < today || (booking.date === today && booking.startHour <= hour);
}

// Has this booking's hour ended? Only then can the owner mark it completed.
export function isGameOver(booking) {
  const { today, hour } = nowInDhaka();
  return booking.date < today || (booking.date === today && booking.startHour + 1 <= hour);
}
