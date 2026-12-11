
import { GoogleGenAI } from "@google/genai";

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing in backend .env");
  }

  return new GoogleGenAI({ apiKey });
}

// Generate answers using document context

export async function generateAnswer(
  question: string,
  context: string
): Promise<string> {
  const ai = getGeminiClient();

  const prompt = `
You are ViralLens, an AI document assistant.

Answer the user's question using ONLY the provided document context.

Rules:
1. Do not invent facts.
2. If the answer is not in the context, say so clearly.
3. Keep answers clear and helpful.
4. Mention available page references.

DOCUMENT CONTEXT:
${context}

USER QUESTION:
${question}
`;

  const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";

  // Maximum 4 attempts, including the first attempt
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
      });

      const answer = response.text?.trim();

      if (!answer) {
        throw new Error("Gemini returned an empty response.");
      }

      return answer;

    } catch (error) {
      const err = error as {
        status?: number | string;
        code?: number | string;
        message?: string;
      };

      const message = err.message || String(error);
      const status = Number(err.status ?? err.code);

      const retryable =
        [429, 500, 502, 503, 504].includes(status) ||
        /UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|temporarily unavailable/i.test(message);

      if (!retryable || attempt === 3) {
        console.error("Gemini generation failed:", message);
        throw error;
      }

      const delay = 2000 * Math.pow(2, attempt);

      console.warn(
        `Gemini temporarily unavailable. Retry ${attempt + 1}/3 after ${delay}ms`
      );

      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw new Error("Gemini could not generate an answer.");
}


// Generate document and question embeddings
export async function createEmbedding(
  text: string,
  taskType: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY" = "RETRIEVAL_DOCUMENT"
): Promise<number[]> {
  const ai = getGeminiClient();

  const response = await ai.models.embedContent({
    model: "gemini-embedding-001",
    contents: text,
    config: {
      taskType,
      outputDimensionality: 768,
    },
  });

  const values = response.embeddings?.[0]?.values;

  if (!values) {
    throw new Error("Unable to generate text embedding.");
  }

  return values;
}
