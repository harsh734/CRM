import { z } from "zod";

import { getOptionalEnv } from "@/lib/env";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

function stripCodeFences(value: string) {
  return value
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();
}

function extractText(responseBody: GeminiGenerateContentResponse) {
  const parts = responseBody.candidates?.[0]?.content?.parts ?? [];
  return parts
    .flatMap((part) => ("text" in part && typeof part.text === "string" ? [part.text] : []))
    .join("\n")
    .trim();
}

export function getGeminiConfig() {
  const apiKey = getOptionalEnv("GEMINI_API_KEY") ?? getOptionalEnv("GOOGLE_API_KEY");
  const model = getOptionalEnv("GEMINI_MODEL") ?? DEFAULT_GEMINI_MODEL;

  return {
    apiKey,
    model,
    isConfigured: Boolean(apiKey),
  };
}

export async function generateStructuredGeminiResponse<T>(
  prompt: string,
  schema: z.ZodSchema<T>,
  systemInstruction: string,
) {
  const { apiKey, model, isConfigured } = getGeminiConfig();

  if (!isConfigured || !apiKey) {
    throw new Error("Gemini API is not configured yet.");
  }

  const requestBody = {
    systemInstruction: {
      parts: [{ text: systemInstruction }],
    },
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json",
    },
  };

  const requestGemini = async (targetModel: string) =>
    fetch(`https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(requestBody),
    });

  let response = await requestGemini(model);

  if (!response.ok) {
    const errorText = await response.text();
    const shouldRetryWithDefaultModel =
      model !== DEFAULT_GEMINI_MODEL &&
      response.status === 404 &&
      /no longer available to new users|not_found/i.test(errorText);

    if (shouldRetryWithDefaultModel) {
      response = await requestGemini(DEFAULT_GEMINI_MODEL);
    } else {
      throw new Error(`Gemini request failed: ${response.status} ${errorText}`);
    }
  }

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini request failed: ${response.status} ${errorText}`);
  }

  const body = (await response.json()) as GeminiGenerateContentResponse;
  const text = stripCodeFences(extractText(body));

  if (!text) {
    throw new Error("Gemini returned an empty response.");
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(text);
  } catch {
    throw new Error("Gemini returned invalid JSON.");
  }

  return schema.parse(parsedJson);
}

interface GeminiGenerateContentResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
}
