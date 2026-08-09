"use client";

import { useEffect, useState } from "react";

import type { GeographyOption } from "@/lib/geography";

interface GeographyFieldsProps {
  defaultAddress?: string | null;
  defaultCity?: string | null;
  defaultCountry?: string | null;
  defaultCountryCode?: string | null;
  defaultRegion?: string | null;
  defaultRegionCode?: string | null;
  disabled?: boolean;
  required?: boolean;
}

interface GeographyResponse {
  cities?: string[];
  countries?: GeographyOption[];
  error?: string;
  regions?: GeographyOption[];
}

export function GeographyFields({
  defaultAddress,
  defaultCity,
  defaultCountry,
  defaultCountryCode,
  defaultRegion,
  defaultRegionCode,
  disabled = false,
  required = false,
}: GeographyFieldsProps) {
  const [countries, setCountries] = useState<GeographyOption[]>([]);
  const [regions, setRegions] = useState<GeographyOption[]>([]);
  const [countryCode, setCountryCode] = useState(defaultCountryCode ?? "");
  const [regionCode, setRegionCode] = useState(defaultRegionCode ?? "");
  const [city, setCity] = useState(defaultCity ?? "");
  const [cityOptions, setCityOptions] = useState<string[]>([]);
  const [cityIsCustom, setCityIsCustom] = useState(false);
  const [touched, setTouched] = useState(false);
  const [loadingCountries, setLoadingCountries] = useState(true);
  const [loadingRegions, setLoadingRegions] = useState(Boolean(defaultCountryCode));
  const [loadingCities, setLoadingCities] = useState(Boolean(defaultCountryCode));
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;

    fetchGeography()
      .then((response) => {
        if (!active) return;
        const nextCountries = response.countries ?? [];
        setCountries(nextCountries);
        const inferredCountryCode = findCodeByName(nextCountries, defaultCountry);
        if (!defaultCountryCode && inferredCountryCode) {
          setLoadingRegions(true);
          setLoadingCities(true);
        }
        setCountryCode((currentCode) => {
          if (currentCode) return currentCode;
          return inferredCountryCode ?? "";
        });
      })
      .catch(() => {
        if (active) setLoadError("Unable to load countries.");
      })
      .finally(() => {
        if (active) setLoadingCountries(false);
      });

    return () => {
      active = false;
    };
  }, [defaultCountry, defaultCountryCode]);

  useEffect(() => {
    if (!countryCode) {
      return;
    }

    let active = true;

    fetchGeography({ country: countryCode })
      .then((response) => {
        if (!active) return;
        const nextRegions = response.regions ?? [];
        setRegions(nextRegions);
        setLoadingCities(nextRegions.length === 0 || Boolean(defaultRegion));
        setRegionCode((currentCode) => {
          if (currentCode && nextRegions.some((region) => region.code === currentCode)) {
            return currentCode;
          }
          return findCodeByName(nextRegions, defaultRegion) ?? "";
        });
      })
      .catch(() => {
        if (active) setLoadError("Unable to load states or regions.");
      })
      .finally(() => {
        if (active) setLoadingRegions(false);
      });

    return () => {
      active = false;
    };
  }, [countryCode, defaultRegion]);

  useEffect(() => {
    if (
      cityIsCustom ||
      !countryCode ||
      loadingRegions ||
      (regions.length > 0 && !regionCode)
    ) {
      return;
    }

    let active = true;

    fetchGeography({
      country: countryCode,
      region: regionCode,
      scope: "cities",
    })
      .then((response) => {
        if (!active) return;
        const nextCities = response.cities ?? [];
        setCityOptions(nextCities);

        const existingCity = defaultCity?.trim();
        if (
          existingCity &&
          city === existingCity &&
          !nextCities.some((cityName) => samePlaceName(cityName, existingCity))
        ) {
          setCityIsCustom(true);
        }
      })
      .catch(() => {
        if (!active) return;
        setCityOptions([]);
        setLoadError("Unable to load cities.");
      })
      .finally(() => {
        if (active) setLoadingCities(false);
      });

    return () => {
      active = false;
    };
  }, [
    city,
    cityIsCustom,
    countryCode,
    defaultCity,
    loadingRegions,
    regionCode,
    regions.length,
  ]);

  const selectedCountry = countries.find((country) => country.code === countryCode);
  const selectedRegion = regions.find((region) => region.code === regionCode);
  const regionLabel = selectedRegion?.type
    ? titleCase(selectedRegion.type)
    : "State / Province / Region";

  return (
    <fieldset className="grid gap-4 md:col-span-2 md:grid-cols-2" disabled={disabled}>
      <input type="hidden" name="country" value={selectedCountry?.name ?? defaultCountry ?? ""} />
      <input type="hidden" name="region" value={selectedRegion?.name ?? defaultRegion ?? ""} />
      <input type="hidden" name="city_is_custom" value={cityIsCustom ? "true" : "false"} />
      <input type="hidden" name="geography_touched" value={touched ? "true" : "false"} />

      <Field label="Country" name="country_code">
        <select
          id="country_code"
          name="country_code"
          className="field"
          value={countryCode}
          required={required}
          onChange={(event) => {
            const nextCountryCode = event.target.value;
            if (nextCountryCode === countryCode) {
              return;
            }

            setTouched(true);
            setLoadingRegions(Boolean(nextCountryCode));
            setLoadingCities(Boolean(nextCountryCode));
            setLoadError("");
            setCountryCode(nextCountryCode);
            setRegions([]);
            setRegionCode("");
            setCity("");
            setCityOptions([]);
            setCityIsCustom(false);
          }}
        >
          <option value="">{loadingCountries ? "Loading countries..." : "Select country"}</option>
          {countries.map((country) => (
            <option key={country.code} value={country.code}>
              {country.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label={regionLabel} name="region_code">
        <select
          id="region_code"
          name="region_code"
          className="field"
          value={regionCode}
          required={required && regions.length > 0}
          disabled={disabled || !countryCode || loadingRegions || regions.length === 0}
          onChange={(event) => {
            const nextRegionCode = event.target.value;
            setTouched(true);
            setLoadingCities(Boolean(nextRegionCode));
            setLoadError("");
            setRegionCode(nextRegionCode);
            setCity("");
            setCityOptions([]);
            setCityIsCustom(false);
          }}
        >
          <option value="">
            {loadingRegions
              ? "Loading regions..."
              : regions.length === 0
                ? "Not applicable"
                : "Select state / province / region"}
          </option>
          {regions.map((region) => (
            <option key={region.code} value={region.code}>
              {region.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="City" name="city">
        {cityIsCustom ? (
          <input
            id="city"
            name="city"
            className="field"
            value={city}
            required={required}
            placeholder="Enter city or town"
            autoComplete="address-level2"
            onChange={(event) => {
              setTouched(true);
              setCity(event.target.value);
            }}
          />
        ) : (
          <select
            id="city"
            name="city"
            className="field"
            value={city}
            required={required}
            disabled={
              disabled ||
              !countryCode ||
              loadingRegions ||
              (regions.length > 0 && !regionCode) ||
              loadingCities ||
              cityOptions.length === 0
            }
            onChange={(event) => {
              setTouched(true);
              setCity(event.target.value);
            }}
          >
            <option value="">
              {loadingCities
                ? "Loading cities..."
                : !countryCode
                  ? "Select country first"
                  : regions.length > 0 && !regionCode
                    ? "Select region first"
                    : cityOptions.length === 0
                      ? "No listed cities"
                      : "Select city"}
            </option>
            {cityOptions.map((cityName) => (
              <option key={cityName} value={cityName}>
                {cityName}
              </option>
            ))}
          </select>
        )}
        {!cityIsCustom ? (
          <button
            type="button"
            className="text-xs font-semibold text-[#31558e] hover:text-[#173d78]"
            onClick={() => {
              setTouched(true);
              setCityIsCustom(true);
              setLoadingCities(false);
              setLoadError("");
              setCity("");
              setCityOptions([]);
            }}
          >
            City not listed
          </button>
        ) : null}
      </Field>

      <Field label="Address" name="location">
        <input
          id="location"
          name="location"
          className="field"
          defaultValue={defaultAddress ?? ""}
          placeholder="Street, area, landmark, district..."
          onChange={() => setTouched(true)}
        />
      </Field>

      {loadError ? (
        <p className="md:col-span-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{loadError}</p>
      ) : null}
    </fieldset>
  );
}

function Field({ children, label, name }: { children: React.ReactNode; label: string; name: string }) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor={name}>
        {label}
      </label>
      {children}
    </div>
  );
}

async function fetchGeography(
  params: Record<string, string> = {},
  signal?: AbortSignal,
): Promise<GeographyResponse> {
  const searchParams = new URLSearchParams(
    Object.entries(params).filter(([, value]) => Boolean(value)),
  );
  const response = await fetch(`/api/geography${searchParams.size ? `?${searchParams}` : ""}`, {
    signal,
  });

  if (!response.ok) {
    throw new Error("Geography request failed.");
  }

  return response.json() as Promise<GeographyResponse>;
}

function findCodeByName(options: GeographyOption[], name: string | null | undefined) {
  const normalizedName = name?.trim().toLocaleLowerCase();
  if (!normalizedName) return null;

  return options.find((option) => option.name.toLocaleLowerCase() === normalizedName)?.code ?? null;
}

function titleCase(value: string) {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function samePlaceName(left: string, right: string) {
  return left.localeCompare(right, undefined, { sensitivity: "accent" }) === 0;
}
