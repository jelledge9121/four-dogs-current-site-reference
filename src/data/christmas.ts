import edition from "./christmas/active.mjs";
export const campaign = edition;
export const assets = "/downloads/christmas/" + edition.year;
export const formNames = {
  entry: "doggone-christmas-bingo-entry-" + edition.year,
  recommendation: "doggone-christmas-lights-recommendations-" + edition.year,
};
export function entryState(now = Date.now()) {
  if (now >= Date.parse(edition.closesExclusive)) return "closed";
  if (now < Date.parse(edition.opens)) return "upcoming";
  return edition.rulesApproved ? "open" : "pending";
}

const easternLong = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  month: "long",
  day: "numeric",
  year: "numeric",
});
export const opensLabel = easternLong.format(new Date(edition.opens));
export const closesLabel = easternLong.format(
  new Date(Date.parse(edition.closesExclusive) - 1),
);
export const drawLabel = easternLong.format(
  new Date(edition.draw + "T12:00:00-05:00"),
);
