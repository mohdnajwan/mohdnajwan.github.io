// The page's stops, in order. Each stop is a page section and a place on the drive.
// t is progress along the road (0..1). Keep ids in sync with section ids in index.html.

/** @typedef {{ id: string, label: string, place: string, t: number }} Stop */

/** @type {readonly Stop[]} */
export const STOPS = Object.freeze([
  { id: "top", label: "Home", place: "Kampung house", t: 0.03 },
  { id: "experience", label: "Experience", place: "Office tower", t: 0.17 },
  { id: "mayah", label: "Sekolah Mayah", place: "Sekolah Mayah", t: 0.31 },
  { id: "kopitiam", label: "Kopitiam", place: "Kopitiam row", t: 0.45 },
  { id: "racing", label: "Racing", place: "Circuit", t: 0.59 },
  { id: "about", label: "About", place: "Home and campus", t: 0.75 },
  { id: "contact", label: "Contact", place: "To Penang", t: 0.9 },
]);

/** Road length in km shown on the odometer, for flavour. */
export const ROUTE_KM = 12.4;
