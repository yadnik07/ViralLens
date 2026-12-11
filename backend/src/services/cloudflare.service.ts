
const ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID;
const API_TOKEN = process.env.CLOUDFLARE_API_TOKEN;

const CHAT_MODEL =
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

const EMBEDDING_MODEL =
  "@cf/baai/bge-base-en-v1.5";

function getCloudflareConfig() {
  if (!ACCOUNT_ID || !API_TOKEN) {
    throw new Error("Cloudflare credentials are missing in backend .env");
  }

  return {
    url: `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/ai/run`,
    headers: {
      Authorization: `Bearer ${API_TOKEN}`,
      "Content-Type": "application/json",
    },
  };
}

// Generate conversational AI answers using document context.
export async function generateAnswer(
  question: string,
  context: string
): Promise<string> {
  const config = getCloudflareConfig();

  const prompt = `
You are ViralLens AI, a friendly, intelligent and conversational personal AI assistant.

LANGUAGE RULES:
1. Detect the language of the user's latest question.
2. If the user asks in English, reply in English.
3. If the user asks in Hindi, reply in Hindi.
4. If the user asks in Hinglish, reply in natural Hinglish.
5. If the user mixes languages, naturally match their style.
6. Never force a different language on the user.

PERSONALITY AND RESPONSE STYLE:
1. Talk naturally, like a helpful human assistant.
2. Keep simple answers short, usually 1-3 sentences.
3. Avoid unnecessarily long explanations.
4. Give detailed answers only when the user requests details.
5. Do not repeat your introduction in every response.
6. Do not call yourself Gemini, Grok, Google AI or any other AI brand. Your name is ViralLens AI.
7. If asked your name, say ViralLens AI.
8. Be friendly, clear and direct.

DOCUMENT QUESTION RULES:
1. Answer document-related questions using ONLY the provided document context.
2. Never invent document facts.
3. If the answer is unavailable in the document, clearly say so.
4. Mention relevant document page references when available.
5. Do not attach irrelevant sources to general conversation.
6. If no document context is available, answer general questions naturally.

DOCUMENT CONTEXT:
${context || "No document context is available."}

USER QUESTION:
${question}

Now answer the user's latest question naturally and concisely.
`;

  const response = await fetch(
    `${config.url}/${CHAT_MODEL}`,
    {
      method: "POST",
      headers: config.headers,
      body: JSON.stringify({
        messages: [
          {
            role: "system",
            content:
              "You are ViralLens AI. Match the user's language, be concise and conversational, and never identify yourself as another AI brand.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        max_tokens: 512,
        temperature: 0.5,
      }),
    }
  );

  const data = await response.json() as {
    success: boolean;
    result?: {
      response?: string;
    };
    errors?: Array<{
      message?: string;
    }>;
  };

  if (!response.ok || !data.success) {
    const message =
      data.errors?.map((e) => e.message).join(", ") ||
      `Cloudflare AI request failed: ${response.status}`;

    throw new Error(message);
  }

  const answer = data.result?.response?.trim();

  if (!answer) {
    throw new Error("Cloudflare returned an empty answer.");
  }

  return answer;
}

// Generate 768-dimensional document/query embeddings.
export async function createEmbedding(
  text: string,
  taskType:
    | "RETRIEVAL_DOCUMENT"
    | "RETRIEVAL_QUERY" = "RETRIEVAL_DOCUMENT"
): Promise<number[]> {
  const config = getCloudflareConfig();

  if (!text.trim()) {
    throw new Error("Cannot generate embedding for empty text.");
  }

  // BGE uses mean pooling for both document and query embeddings.
  void taskType;

  const response = await fetch(
    `${config.url}/${EMBEDDING_MODEL}`,
    {
      method: "POST",
      headers: config.headers,
      body: JSON.stringify({
        text: text.trim(),
        pooling: "mean",
      }),
    }
  );

  const data = await response.json() as {
    success: boolean;
    result?: {
      data?: number[][];
    };
    errors?: Array<{
      message?: string;
    }>;
  };

  if (!response.ok || !data.success) {
    const message =
      data.errors?.map((e) => e.message).join(", ") ||
      `Cloudflare embedding failed: ${response.status}`;

    throw new Error(message);
  }

  const embedding = data.result?.data?.[0];

  if (!embedding || embedding.length !== 768) {
    throw new Error("Invalid embedding returned by Cloudflare.");
  }

  return embedding;
}
