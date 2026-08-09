import "server-only";

import {
  getAllCitiesOfCountry,
  getCitiesOfState,
  getCountries,
  getCountryByCode,
  getStateByCode,
  getStatesOfCountry,
  searchCitiesByName,
} from "@countrystatecity/countries";

export interface GeographyOption {
  code: string;
  name: string;
  type?: string | null;
}

export interface ResolvedGeography {
  country: string;
  countryCode: string;
  region: string | null;
  regionCode: string | null;
  city: string;
}

interface ResolveGeographyInput {
  city: string;
  cityIsCustom?: boolean;
  countryCode: string;
  regionCode?: string;
}

export async function listCountries(): Promise<GeographyOption[]> {
  const countries = await getCountries();

  return countries
    .map((country) => ({
      code: country.iso2,
      name: country.name,
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export async function listRegions(countryCode: string): Promise<GeographyOption[]> {
  const regions = await getStatesOfCountry(normalizeCode(countryCode));

  return regions
    .map((region) => ({
      code: region.iso2,
      name: region.name,
      type: region.type,
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export async function listCities(
  countryCode: string,
  regionCode?: string,
): Promise<string[]> {
  const normalizedCountryCode = normalizeCode(countryCode);
  const normalizedRegionCode = normalizeCode(regionCode);

  if (!normalizedCountryCode) {
    return [];
  }

  const cities = normalizedRegionCode
    ? await getCitiesOfState(normalizedCountryCode, normalizedRegionCode)
    : await getAllCitiesOfCountry(normalizedCountryCode);

  return uniqueCityNames(cities.map((city) => city.name));
}

export async function searchCities(
  countryCode: string,
  regionCode: string | undefined,
  query: string,
): Promise<string[]> {
  const normalizedCountryCode = normalizeCode(countryCode);
  const normalizedRegionCode = normalizeCode(regionCode);
  const normalizedQuery = query.trim();

  if (!normalizedCountryCode || normalizedQuery.length < 2) {
    return [];
  }

  const cities = normalizedRegionCode
    ? await searchCitiesByName(normalizedCountryCode, normalizedRegionCode, normalizedQuery)
    : (await getAllCitiesOfCountry(normalizedCountryCode)).filter((city) =>
        city.name.toLocaleLowerCase().includes(normalizedQuery.toLocaleLowerCase()),
      );

  return uniqueCityNames(cities.map((city) => city.name)).slice(0, 50);
}

export async function resolveGeography({
  city,
  cityIsCustom = false,
  countryCode,
  regionCode,
}: ResolveGeographyInput): Promise<ResolvedGeography> {
  const normalizedCountryCode = normalizeCode(countryCode);
  const normalizedRegionCode = normalizeCode(regionCode);
  const normalizedCity = city.trim();
  const country = await getCountryByCode(normalizedCountryCode);

  if (!country) {
    throw new Error("Select a valid country.");
  }

  const regions = await getStatesOfCountry(normalizedCountryCode);
  let region: Awaited<ReturnType<typeof getStateByCode>> = null;

  if (regions.length > 0) {
    if (!normalizedRegionCode) {
      throw new Error("Select a state, province, or region.");
    }

    region = await getStateByCode(normalizedCountryCode, normalizedRegionCode);
    if (!region) {
      throw new Error("Select a valid state, province, or region.");
    }
  }

  if (!normalizedCity) {
    throw new Error("Select or enter a city.");
  }

  if (!cityIsCustom) {
    const availableCities = normalizedRegionCode
      ? await getCitiesOfState(normalizedCountryCode, normalizedRegionCode)
      : await getAllCitiesOfCountry(normalizedCountryCode);
    const canonicalCity = availableCities.find(
      (candidate) => candidate.name.localeCompare(normalizedCity, undefined, { sensitivity: "accent" }) === 0,
    );

    if (!canonicalCity) {
      throw new Error('Select a city from the suggestions or use "City not listed".');
    }

    return {
      country: country.name,
      countryCode: country.iso2,
      region: region?.name ?? null,
      regionCode: region?.iso2 ?? null,
      city: canonicalCity.name,
    };
  }

  return {
    country: country.name,
    countryCode: country.iso2,
    region: region?.name ?? null,
    regionCode: region?.iso2 ?? null,
    city: normalizedCity,
  };
}

function normalizeCode(value: string | null | undefined) {
  return value?.trim().toUpperCase() ?? "";
}

function uniqueCityNames(names: string[]) {
  return Array.from(new Set(names)).sort((left, right) => left.localeCompare(right));
}
