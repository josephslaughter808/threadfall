const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "openai/gpt-oss-120b";

export async function generateStructured<T>(options: {
  instructions: string;
  input: unknown;
  schemaName: string;
  schema: object;
}): Promise<T> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("Threadfall's Groq key is not configured.");

  const response = await fetch(GROQ_CHAT_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: options.instructions },
        { role: "user", content: JSON.stringify(options.input) },
      ],
      reasoning_effort: "low",
      max_completion_tokens: 4500,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: options.schemaName,
          strict: true,
          schema: options.schema,
        },
      },
    }),
  });

  const payload = (await response.json()) as {
    error?: { message?: string };
    choices?: Array<{ message?: { content?: string } }>;
  };
  if (!response.ok) {
    throw new Error(payload.error?.message || `Groq request failed with status ${response.status}.`);
  }

  const text = payload.choices?.[0]?.message?.content;
  if (!text) throw new Error("The narrative model returned no structured output.");
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error("The narrative model returned unreadable structured output.");
  }
}
