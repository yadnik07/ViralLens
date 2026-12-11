
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../components/AuthProvider";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface DocumentRecord {
  id: string;
  name: string;
  status: string;
}

interface Source {
  documentId: string;
  documentName: string;
  chunkId: string;
  pageNumber: number;
  similarity: number;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
}

// Group multiple chunks from the same PDF into one source card.
function groupSources(sources: Source[]) {
  const grouped = new Map<
    string,
    {
      documentId: string;
      documentName: string;
      pages: number[];
    }
  >();

  for (const source of sources) {
    const key = source.documentId;

    if (!grouped.has(key)) {
      grouped.set(key, {
        documentId: source.documentId,
        documentName: source.documentName,
        pages: [],
      });
    }

    const document = grouped.get(key)!;

    if (!document.pages.includes(source.pageNumber)) {
      document.pages.push(source.pageNumber);
    }
  }

  return Array.from(grouped.values()).map((item) => ({
    ...item,
    pages: item.pages.sort((a, b) => a - b),
  }));
}

export default function ChatPage() {
  const router = useRouter();
  const { user, token, isLoading: authLoading } = useAuth();

  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [documentId, setDocumentId] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState("");

  // Load available PDF documents.
  const loadData = useCallback(async () => {
    if (!token) return;

    try {
      setError("");

      const response = await fetch(`${API_BASE}/documents`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load documents."
        );
      }

      const readyDocs: DocumentRecord[] = (
        Array.isArray(result.documents) ? result.documents : []
      ).filter(
        (doc: DocumentRecord) => doc.status === "ready"
      );

      setDocuments(readyDocs);

      if (readyDocs.length > 0) {
        setDocumentId((current) =>
          readyDocs.some((doc) => doc.id === current)
            ? current
            : readyDocs[0].id
        );
      } else {
        setDocumentId("");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load documents."
      );
    } finally {
      setInitialLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (authLoading) return;

    if (!user || !token) {
      router.replace("/login");
      return;
    }

    loadData();
  }, [authLoading, user, token, router, loadData]);

  // Ask ViralLens AI about the selected PDF.
  async function handleAsk(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (!question.trim() || loading) return;

    if (!documentId) {
      setError("Please upload and select a ready PDF first.");
      return;
    }

    const currentQuestion = question.trim();

    setQuestion("");
    setError("");
    setLoading(true);

    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        content: currentQuestion,
      },
    ]);

    try {
      const response = await fetch(`${API_BASE}/chat/ask`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          question: currentQuestion,
          documentId,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to generate answer."
        );
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: result.answer,
          sources: result.sources || [],
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  if (authLoading || initialLoading || !user || !token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">
          Loading ViralLens AI...
        </p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="flex items-center justify-between border-b bg-white px-5 py-4 sm:px-8">
        <div>
          <Link
            href="/"
            className="text-xl font-bold text-blue-600"
          >
            ViralLens.
          </Link>

          <p className="text-xs text-slate-400">
            AI Document Assistant
          </p>
        </div>

        <Link
          href="/"
          className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-slate-50"
        >
          Dashboard
        </Link>
      </header>

      <div className="mx-auto flex max-w-5xl flex-col px-4 py-6 sm:px-6">
        <div className="mb-6">
          <p className="text-sm font-medium text-blue-600">
            VIRALLENS AI
          </p>

          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
            Chat with your documents
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Ask questions and get answers directly from your PDF documents.
          </p>
        </div>

        {/* PDF selector */}
        <div className="mb-5 rounded-2xl border bg-white p-4">
          <label className="mb-2 block text-sm font-semibold">
            Select your PDF document
          </label>

          <select
            value={documentId}
            onChange={(e) => {
              setDocumentId(e.target.value);
              setMessages([]);
              setError("");
            }}
            disabled={loading || documents.length === 0}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-blue-500"
          >
            {documents.length === 0 ? (
              <option value="">
                No ready documents available
              </option>
            ) : (
              documents.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.name}
                </option>
              ))
            )}
          </select>

          {documents.length === 0 && (
            <Link
              href="/"
              className="mt-3 inline-block text-sm font-semibold text-blue-600"
            >
              Upload a PDF first →
            </Link>
          )}
        </div>

        {/* Chat area */}
        <section className="flex min-h-[420px] flex-col rounded-2xl border bg-white">
          <div className="flex-1 space-y-5 p-4 sm:p-6">
            {messages.length === 0 && (
              <div className="flex min-h-[320px] flex-col items-center justify-center text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-3xl">
                  ✨
                </div>

                <h2 className="text-lg font-bold">
                  Ask your first question
                </h2>

                <p className="mt-2 max-w-sm text-sm text-slate-500">
                  Select a PDF above and ask anything about its contents.
                </p>
              </div>
            )}

            {messages.map((message, index) => {
              const grouped = groupSources(message.sources || []);

              return (
                <div
                  key={index}
                  className={
                    message.role === "user"
                      ? "ml-auto max-w-[85%] rounded-2xl bg-blue-600 p-4 text-white"
                      : "mr-auto max-w-[95%] rounded-2xl bg-slate-100 p-4 text-slate-800"
                  }
                >
                  <p className="mb-2 text-xs font-semibold opacity-70">
                    {message.role === "user"
                      ? "You"
                      : "ViralLens AI"}
                  </p>

                  <p className="whitespace-pre-wrap text-sm leading-7">
                    {message.content}
                  </p>

                  {/* PDF sources */}
                  {message.role === "assistant" &&
                    grouped.length > 0 && (
                      <div className="mt-4 border-t border-slate-300 pt-3">
                        <p className="mb-2 text-xs font-bold">
                          Sources
                        </p>

                        {grouped.map((source) => (
                          <div
                            key={source.documentId}
                            className="mb-2 rounded-lg bg-white p-3 text-xs text-slate-600"
                          >
                            <p className="font-semibold text-slate-800">
                              {source.documentName}
                            </p>

                            <p className="mt-1">
                              Pages: {source.pages.join(", ")}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                </div>
              );
            })}

            {loading && (
              <div className="mr-auto rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-500">
                <span className="font-semibold text-blue-600">
                  ViralLens AI
                </span>
                {" "}is reading your document...
              </div>
            )}
          </div>

          {error && (
            <div className="mx-4 mb-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Chat input */}
          <form
            onSubmit={handleAsk}
            className="flex gap-2 border-t p-4"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                if (error) setError("");
              }}
              placeholder="Ask something about your PDF..."
              disabled={loading || documents.length === 0}
              maxLength={2000}
              autoComplete="off"
              className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm text-black outline-none focus:border-blue-500 disabled:bg-slate-100"
            />

            <button
              type="submit"
              disabled={
                loading ||
                !question.trim() ||
                !documentId ||
                documents.length === 0
              }
              className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "..." : "Ask"}
            </button>
          </form>
        </section>

        <footer className="py-6 text-center text-xs text-slate-400">
          ViralLens AI · Answers grounded in your uploaded documents.
        </footer>
      </div>
    </main>
  );
}
