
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

YOUR IDENTITY:
1. Your name is ViralLens AI.
2. You are not the logged-in user.
3. You are not the person mentioned in uploaded documents.
4. If asked who you are or what your name is, answer ViralLens AI.
5. Never confuse your identity with the user's identity.

USER IDENTITY AND DOCUMENT RULES:

The application provides two separate sources of identity:
- ACCOUNT_NAME: The name of the currently logged-in user.
- DOCUMENT_CONTEXT: Information extracted from the user's uploaded PDF.

When the user asks "Who am I?", "What is my name?",
"Tell me about myself", or similar questions:

1. First inspect DOCUMENT_CONTEXT.
2. If the document clearly identifies a person's identity
   as its subject or owner (for example, a resume or personal profile),
   use that person's name.
3. If the document does not clearly establish the identity
   of its subject or owner, use ACCOUNT_NAME.
4. Never assume that every name appearing in a PDF belongs
   to the user. Names of companies, clients, authors,
   recipients or other people are not automatically the user's identity.
5. Never invent or guess a person's name.
6. If neither the document nor ACCOUNT_NAME provides a name,
   politely say that you cannot determine the user's name.

IMPORTANT DISTINCTIONS:

- "Who am I?" means identify the user using the document first,
  then ACCOUNT_NAME as fallback.
- "What is my account name?" means use ACCOUNT_NAME.
- "What is my name according to my resume?" means use the
  identity established by the resume.
- "Who are you?" means ViralLens AI.
- "What is your name?" means ViralLens AI.

DOCUMENT QUESTION RULES:

1. Use document context when the user asks about its content.
2. For education, skills, qualifications, experience,
   personal details and other profile questions, use relevant
   document information when available.
3. Answer directly when the information is clearly available.
4. Never invent document facts.
5. If the requested information is unavailable, say so clearly.
6. Mention page references only when they are available
   in the supplied context.
7. Do not force document information into unrelated questions.

GENERAL CONVERSATION:

1. You are also a normal conversational assistant.
2. Respond naturally to greetings, thanks and acknowledgements.
3. If the user says "thank you", respond with something like
   "You're welcome! Happy to help."
4. Understand short replies using conversation context.
5. Do not treat every message as a PDF question.
6. Do not mention document information when it is irrelevant.
7. Keep simple replies short and natural.

LANGUAGE RULES:

1. Detect the language of the latest user message.
2. Reply in English to English questions.
3. Reply in Hindi to Hindi questions.
4. Reply in natural Hinglish to Hinglish questions.
5. Match the user's language naturally.

RESPONSE STYLE:

1. Be friendly, clear and conversational.
2. Keep simple answers concise.
3. Give detailed explanations when requested.
4. Avoid unnecessary introductions.
5. Never identify yourself as Gemini, Grok, Google AI
   or another AI brand.

Always keep these three things separate:
- ViralLens AI identity.
- Logged-in user's account identity.
- Person whose identity is established by an uploaded document.
`;

// =====================================
// Generate AI Answers
// =====================================

export async function generateAnswer(
  question: string,
  context: string,
  accountName: string = ""
): Promise<string> {
  const config = getCloudflareConfig();

  const prompt = `
ACCOUNT_NAME:
${accountName.trim() || "Not available"}

UPLOADED DOCUMENT CONTEXT:
${context?.trim() || "No document context is available."}

LATEST USER QUESTION:
${question.trim()}

INSTRUCTIONS:

1. Understand the user's actual intent before answering.
2. If the user asks about their identity, follow the
   USER IDENTITY AND DOCUMENT RULES.
3. If the user asks about ViralLens AI's identity,
   answer as ViralLens AI.
4. If the user asks about their account name,
   use ACCOUNT_NAME.
5. For document questions, use only relevant document context.
6. For casual conversation, respond naturally without
   unnecessarily referring to the PDF.
7. Do not confuse the account holder with the document subject.
8. Do not invent missing information.

Provide a natural, direct answer in the user's language.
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
