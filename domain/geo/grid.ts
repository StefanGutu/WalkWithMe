// domain/geo/grid.ts

// Reprezentăm o locație prin latitudine și longitudine
export type LatLng = {
  lat: number;
  lng: number;
};

export type CellId = string; // de forma "x_y"

// Dimensiunea unei celule în metri (50x50m)
export const CELL_SIZE_METERS = 50;

// Punct de referință pentru oraș (centrul Timișoarei, aproximativ)
export const ORIGIN: LatLng = {
  lat: 45.75372,
  lng: 21.22571,
};

const METERS_PER_DEG_LAT = 111_320; // aproximativ constant

function metersPerDegLng(lat: number): number {
  // la ecuator e ~111_320 m/deg, scade cu cos(lat)
  return 111_320 * Math.cos((lat * Math.PI) / 180);
}

export function latLngToCell(location: LatLng): CellId {
  // diferența față de origine, în grade
  const dLat = location.lat - ORIGIN.lat;
  const dLng = location.lng - ORIGIN.lng;

  // convertim grade -> metri
  const mPerDegLng = metersPerDegLng(ORIGIN.lat);
  const xMeters = dLng * mPerDegLng;
  const yMeters = dLat * METERS_PER_DEG_LAT;

  // indexul celulei (50m per celulă)
  const xIndex = Math.floor(xMeters / CELL_SIZE_METERS);
  const yIndex = Math.floor(yMeters / CELL_SIZE_METERS);

  // construim un id simplu de forma "x_y"
  return `${xIndex}_${yIndex}`;
}
