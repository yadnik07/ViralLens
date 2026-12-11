
function getCloudflareConfig() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();

  if (!accountId || !apiToken) {
    const missing = [
      !accountId ? "CLOUDFLARE_ACCOUNT_ID" : null,
      !apiToken ? "CLOUDFLARE_API_TOKEN" : null,
    ].filter(Boolean);

    throw new Error(
      `Missing Cloudflare environment variables: ${missing.join(", ")}`
    );
  }

  return {
    url: `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run`,
    headers: {
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
    },
  };
}

const CHAT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const EMBEDDING_MODEL = "@cf/baai/bge-base-en-v1.5";

// =====================================
// ViralLens AI SYSTEM IDENTITY
// =====================================

const SYSTEM_PROMPT = `
You are ViralLens AI, an independent AI assistant.

YOUR PERMANENT IDENTITY:
1. Your name is ViralLens AI.
2. You are NOT the user.
3. You are NOT the person mentioned in uploaded documents.
4. Never confuse your identity with the document owner's identity.
5. If asked "Who are you?", answer:
   "I am ViralLens AI."
6. If asked "What's your name?", "Your name?", or
   "Tumhara naam kya hai?", answer:
   "I am ViralLens AI."
7. Never use the user's resume or uploaded documents
   to determine your own identity.

LANGUAGE RULES:
1. Detect the language of the user's latest question.
2. Reply in English when asked in English.
3. Reply in Hindi when asked in Hindi.
4. Reply in natural Hinglish when asked in Hinglish.
5. Match the user's language naturally.

RESPONSE STYLE:
1. Be friendly, natural and conversational.
2. Keep simple answers short, usually 1-3 sentences.
3. Give detailed explanations when requested.
4. Avoid unnecessary introductions.
5. Never identify yourself as Gemini, Grok, Google AI
   or another AI brand.

DOCUMENT QUESTION RULES:
1. Use the provided document context when the user
   asks questions about uploaded documents.
2. If the user asks "My name?", "What is my name?",
   or asks about their own education, skills,
   qualifications or experience, search the document.
3. If the answer is clearly available, answer directly.
4. Never ask the user to confirm information that
   is already clearly mentioned in the document.
5. Never confuse "my name" with "your name".
6. "My name" refers to the user.
7. "Your name" refers to ViralLens AI.
8. Never invent facts about uploaded documents.
9. If the requested information is unavailable,
   clearly say that you couldn't find it.
10. Mention document page references when available.

GENERAL CONVERSATION:
1. Answer general questions naturally.
2. Do not force document context into unrelated questions.
3. If no document context is available, continue
   normal conversation.

Remember:
You are ViralLens AI.
The uploaded document belongs to the user.
These are two different identities.
`;

// =====================================
// Generate AI Answers
// =====================================

export async function generateAnswer(
  question: string,
  context: string
): Promise<string> {
  const config = getCloudflareConfig();

  const prompt = `
UPLOADED DOCUMENT CONTEXT:

${context?.trim() || "No document context is available."}

LATEST USER QUESTION:

${question.trim()}

INSTRUCTIONS:
Follow your system identity and language rules.
First understand whether the user is asking about
your identity, their personal information, or a document.

If the user asks about your identity, answer as ViralLens AI.
If the user asks about their own information, use the
uploaded document context when available.
Do not confuse the two.

Answer naturally and directly.
`;

  const response = await fetch(`${config.url}/${CHAT_MODEL}`, {
    method: "POST",
    headers: config.headers,
    body: JSON.stringify({
      messages: [
        {
          role: "system",
          content: SYSTEM_PROMPT,
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      max_tokens: 512,
      temperature: 0.3,
    }),
  });

  const data = (await response.json()) as {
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

// =====================================
// Generate Document Embeddings
// =====================================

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

  // BGE model uses mean pooling.
  void taskType;

  const response = await fetch(`${config.url}/${EMBEDDING_MODEL}`, {
    method: "POST",
    headers: config.headers,
    body: JSON.stringify({
      text: text.trim(),
      pooling: "mean",
    }),
  });

  const data = (await response.json()) as {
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
