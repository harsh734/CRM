import { getCurrentUser } from "@/lib/auth";
import { listCities, listCountries, listRegions, searchCities } from "@/lib/geography";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const countryCode = searchParams.get("country")?.trim().toUpperCase() ?? "";
  const regionCode = searchParams.get("region")?.trim().toUpperCase() ?? "";
  const query = searchParams.get("q")?.trim() ?? "";
  const scope = searchParams.get("scope")?.trim().toLowerCase() ?? "";

  try {
    if (!countryCode) {
      return Response.json({ countries: await listCountries() });
    }

    if (query) {
      return Response.json({
        cities: await searchCities(countryCode, regionCode || undefined, query),
      });
    }

    if (scope === "cities") {
      return Response.json({
        cities: await listCities(countryCode, regionCode || undefined),
      });
    }

    return Response.json({ regions: await listRegions(countryCode) });
  } catch (error) {
    console.error("Failed to load geography options", error);
    return Response.json({ error: "Unable to load geography options." }, { status: 400 });
  }
}
