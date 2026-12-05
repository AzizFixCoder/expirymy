// Server-only Gemini client. Runs in Vercel functions (and the Vite dev
// middleware), never in the browser, so GEMINI_API_KEY is never exposed.
// Files under api/_lib are not routes.

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

/** Free-tier friendly default; override with GEMINI_MODEL if Google renames it. */
export const DEFAULT_MODEL = "gemini-flash-lite-latest";

export class GeminiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

type Part = { text: string } | { inlineData: { mimeType: string; data: string } };

export async function generateJson<T>(opts: {
  system: string;
  parts: Part[];
  schema: Record<string, unknown>;
  temperature?: number;
  timeoutMs?: number;
}): Promise<T> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new GeminiError("AI service is not configured", 503);
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 25000);
  let res: Response;
  try {
    res = await fetch(`${ENDPOINT}/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: opts.system }] },
        contents: [{ role: "user", parts: opts.parts }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: opts.schema,
          temperature: opts.temperature ?? 0.2,
        },
      }),
    });
  } catch {
    throw new GeminiError("AI service did not respond in time", 504);
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    // 429 = free quota used up. Don't leak Google's error body to the client.
    const status = res.status === 429 ? 429 : 502;
    console.error("Gemini error", res.status, (await res.text()).slice(0, 500));
    throw new GeminiError(status === 429 ? "AI quota reached" : "AI service error", status);
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new GeminiError("AI returned an unreadable answer", 502);
  }
}
