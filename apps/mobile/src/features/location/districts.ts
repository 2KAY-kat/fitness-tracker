import {
  all as districts,
  getNeighbors,
  search,
  type District,
} from "malawi-districts";

export type { District };

export const malawiDistricts: District[] = districts;

export function searchDistricts(query: string): District[] {
  const normalized = query.trim();
  return normalized ? search(normalized) : malawiDistricts;
}

export function getDistrict(name: string): District | undefined {
  const normalized = name.trim().toLocaleLowerCase();
  return malawiDistricts.find(
    (district) => district.name.toLocaleLowerCase() === normalized,
  );
}

export function getDistrictNeighbors(name: string): District[] {
  return getNeighbors(name)
    .map((neighbor) => getDistrict(neighbor))
    .filter((district): district is District => Boolean(district));
}

/**
 * Returns the closest published district centroid.
 *
 * This is a suggestion only, not an administrative boundary lookup.
 * The package ships centroid coordinates, not district polygons.
 */
export function getClosestDistrictCentroid(
  latitude: number,
  longitude: number,
): { district: District; distanceKm: number } | undefined {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

  let closest: { district: District; distanceKm: number } | undefined;

  for (const district of malawiDistricts) {
    const distanceKm = haversineKm(
      latitude,
      longitude,
      district.lat,
      district.lng,
    );

    if (!closest || distanceKm < closest.distanceKm) {
      closest = { district, distanceKm };
    }
  }

  return closest;
}

function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return 2 * earthRadiusKm * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
