
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../components/AuthProvider";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";;

interface DocumentRecord {
  id: string;
  name: string;
  status: string;
}

interface SearchUsage {
  searchesLimit: number;
  searchesUsed: number;
  searchesRemaining: number;
  resetAt: string | null;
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

export default function ChatPage() {
  const router = useRouter();
  const { user, token, isLoading: authLoading } = useAuth();

  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [documentId, setDocumentId] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [usage, setUsage] = useState<SearchUsage | null>(null);

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    if (!token) return;

    try {
      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const [documentsResponse, usageResponse] = await Promise.all([
        fetch(`${API_BASE}/documents`, { headers }),
        fetch(`${API_BASE}/chat/usage`, { headers }),
      ]);

      const documentsResult = await documentsResponse.json();
      const usageResult = await usageResponse.json();

      if (!documentsResponse.ok || !documentsResult.success) {
        throw new Error(
          documentsResult.message || "Unable to load documents."
        );
      }

      if (!usageResponse.ok || !usageResult.success) {
        throw new Error(
          usageResult.message || "Unable to load search usage."
        );
      }

      const readyDocs = documentsResult.documents.filter(
        (doc: DocumentRecord) => doc.status === "ready"
      );

      setDocuments(readyDocs);
      setUsage(usageResult);

      if (readyDocs.length > 0) {
        setDocumentId((current) =>
          readyDocs.some((doc: DocumentRecord) => doc.id === current)
            ? current
            : readyDocs[0].id
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load chat."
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

  async function handleAsk(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!question.trim() || loading) return;

    if (!documentId) {
      setError("Please upload and select a ready PDF first.");
      return;
    }

    if (usage && usage.searchesRemaining <= 0) {
      setError("Your 3 free searches have been used. Please wait for the next available search.");
      return;
    }

    const currentQuestion = question.trim();

    setQuestion("");
    setError("");
    setLoading(true);

    setMessages((prev) => [
      ...prev,
      { role: "user", content: currentQuestion },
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
        if (result.code === "GEMINI_QUOTA_EXHAUSTED") {
  setError(
    "Google Gemini's daily free quota is exhausted. Please try again after the quota resets. Your search credit is safe."
  );
  await loadData();
  return;
}
        if (result.searchesRemaining !== undefined) {
          setUsage((prev) =>
            prev
              ? {
                  ...prev,
                  searchesUsed: result.searchesUsed,
                  searchesRemaining: result.searchesRemaining,
                  resetAt: result.resetAt,
                }
              : prev
          );
        }

        throw new Error(result.message || "Unable to generate answer.");
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: result.answer,
          sources: result.sources || [],
        },
      ]);

      setUsage((prev) =>
        prev
          ? {
              ...prev,
              searchesUsed: result.searchesUsed,
              searchesRemaining: result.searchesRemaining,
              resetAt: result.resetAt,
            }
          : prev
      );

    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );

      // Failed requests do not consume a search.
      await loadData();
    } finally {
      setLoading(false);
    }
  }

  if (authLoading || initialLoading || !user || !token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">Loading AI Chat...</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="flex items-center justify-between border-b bg-white px-5 py-4 sm:px-8">
        <div>
          <Link href="/" className="text-xl font-bold text-blue-600">
            ViralLens.
          </Link>
          <p className="text-xs text-slate-400">AI Document Assistant</p>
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

        <div className="mb-5 rounded-2xl border bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">
                Free AI Searches
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Your rolling 24-hour limit
              </p>
            </div>

            <p className="text-2xl font-bold text-purple-600">
              {usage
                ? `${usage.searchesRemaining}/3`
                : "--"}
            </p>
          </div>

          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-purple-600 transition-all"
              style={{
                width: `${usage ? (usage.searchesRemaining / 3) * 100 : 0}%`,
              }}
            />
          </div>
        </div>

        <div className="mb-5 rounded-2xl border bg-white p-4">
          <label className="mb-2 block text-sm font-semibold">
            Select your PDF document
          </label>

          <select
            value={documentId}
            onChange={(e) => setDocumentId(e.target.value)}
            disabled={loading || documents.length === 0}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-blue-500"
          >
            {documents.length === 0 ? (
              <option value="">No ready documents available</option>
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

            {messages.map((message, index) => (
              <div
                key={index}
                className={
                  message.role === "user"
                    ? "ml-auto max-w-[85%] rounded-2xl bg-blue-600 p-4 text-white"
                    : "mr-auto max-w-[95%] rounded-2xl bg-slate-100 p-4 text-slate-800"
                }
              >
                <p className="mb-2 text-xs font-semibold opacity-70">
                  {message.role === "user" ? "You" : "ViralLens AI"}
                </p>

                <p className="whitespace-pre-wrap text-sm leading-7">
                  {message.content}
                </p>

                {message.sources && message.sources.length > 0 && (
                  <div className="mt-4 border-t border-slate-300 pt-3">
                    <p className="mb-2 text-xs font-bold">
                      Sources
                    </p>

                    {message.sources.map((source, sourceIndex) => (
                      <div
                        key={`${source.chunkId}-${sourceIndex}`}
                        className="mb-2 rounded-lg bg-white p-3 text-xs text-slate-600"
                      >
                        <p className="font-semibold text-slate-800">
                          {source.documentName}
                        </p>
                        <p className="mt-1">
                          Page {source.pageNumber}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="mr-auto rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-500">
                Gemini is reading your document...
              </div>
            )}
          </div>

          {error && (
            <div className="mx-4 mb-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <form
            onSubmit={handleAsk}
            className="flex gap-2 border-t p-4"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask something about your PDF..."
              disabled={
                loading ||
                documents.length === 0 ||
                usage?.searchesRemaining === 0
              }
              maxLength={2000}
              className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm text-black outline-none focus:border-blue-500 disabled:bg-slate-100"
            />

            <button
              type="submit"
              disabled={
                loading ||
                !question.trim() ||
                !documentId ||
                usage?.searchesRemaining === 0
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
