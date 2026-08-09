import { getCurrentUser, isIndiaMartOnlyImporter, userCanImport } from "@/lib/auth";
import { buildImportPreview, parseImportFile } from "@/lib/imports";
import { findDuplicateLeadKeys } from "@/lib/data";
import type { ImportDestination } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!userCanImport(user)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const requestedDestination = String(formData.get("destination") ?? "standard");

    if (!(file instanceof File)) {
      return Response.json({ error: "A CSV or Excel file is required." }, { status: 400 });
    }

    if (!["standard", "indiamart", "export"].includes(requestedDestination)) {
      return Response.json({ error: "Import destination is invalid." }, { status: 400 });
    }

    if (isIndiaMartOnlyImporter(user) && requestedDestination !== "indiamart") {
      return Response.json({ error: "This account can import IndiaMART leads only." }, { status: 403 });
    }

    const destination = isIndiaMartOnlyImporter(user) ? "indiamart" : requestedDestination;

    const rawPreview = parseImportFile(
      file.name,
      await file.arrayBuffer(),
      destination as ImportDestination,
    );
    const existingMatches = await findDuplicateLeadKeys();

    return Response.json(buildImportPreview(rawPreview, existingMatches));
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to preview the import file.",
      },
      { status: 400 },
    );
  }
}
