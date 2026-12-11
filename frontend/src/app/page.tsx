
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../components/AuthProvider";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface DocumentRecord {
  id: string;
  name: string;
  fileSize: string | number;
  totalPages: number;
  status: string;
  createdAt: string;
  totalChunks: number;
}
interface SearchUsage {
  searchesLimit: number;
  searchesUsed: number;
  searchesRemaining: number;
  resetAt: string | null;
}
export default function Home() {
  const router = useRouter();
  const {
    user,
    token,
    isLoading: authLoading,
    logout,
  } = useAuth();

  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [searchUsage, setSearchUsage] = useState<SearchUsage | null>(null);
const [usageLoading, setUsageLoading] = useState(true);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadDocuments = useCallback(async () => {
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
        throw new Error(result.message || "Unable to load documents.");
      }

      setDocuments(result.documents);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load documents."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);
const loadSearchUsage = useCallback(async () => {
  if (!token) return;

  try {
    const response = await fetch(`${API_BASE}/chat/usage`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Unable to load search usage.");
    }

    setSearchUsage(result);
  } catch (error) {
    console.error("Search usage error:", error);
  } finally {
    setUsageLoading(false);
  }
}, [token]);
  useEffect(() => {
    if (authLoading) return;

    if (!user || !token) {
      router.replace("/login");
      return;
    }

    loadDocuments();
    loadSearchUsage();
}, [authLoading, user, token, router, loadDocuments, loadSearchUsage]);

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files || []);

    if (selected.length === 0 || !token) return;

    setUploading(true);

    let successCount = 0;

    for (const file of selected) {
      const formData = new FormData();
      formData.append("file", file);

      try {
        const response = await fetch(`${API_BASE}/documents/upload`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Upload failed.");
        }

        successCount++;
      } catch (err) {
        alert(
          `${file.name}: ${
            err instanceof Error ? err.message : "Upload failed."
          }`
        );
      }
    }

    await loadDocuments();
    setUploading(false);
    e.target.value = "";

    if (successCount > 0) {
      alert(`${successCount} PDF(s) uploaded successfully!`);
    }
  }

  async function handleDelete(document: DocumentRecord) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${document.name}"? This action cannot be undone.`
    );

    if (!confirmed || !token) return;

    setDeletingId(document.id);

    try {
      const response = await fetch(
        `${API_BASE}/documents/${document.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to delete document.");
      }

      setDocuments((prev) =>
        prev.filter((item) => item.id !== document.id)
      );

      alert("Document deleted successfully.");
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Unable to delete document."
      );
    } finally {
      setDeletingId(null);
    }
  }

  function formatFileSize(bytes: string | number) {
    const size = Number(bytes);

    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;

    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  const totalChunks = documents.reduce(
    (total, document) => total + document.totalChunks,
    0
  );

  const readyDocuments = documents.filter(
    (document) => document.status === "ready"
  ).length;

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">
          Loading your workspace...
        </p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8fafc] text-slate-900">

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-white px-5 py-4 lg:hidden">
        <h1 className="text-xl font-bold tracking-tight">
          Viral<span className="text-blue-600">Lens.</span>
        </h1>

        <button
          onClick={() => setMobileMenu(!mobileMenu)}
          className="rounded-lg border px-3 py-2 text-sm"
          aria-label="Toggle navigation"
        >
          {mobileMenu ? "Close" : "☰ Menu"}
        </button>
      </header>

      <div className="flex min-h-screen">

        {/* Sidebar */}
        <aside
          className={`${
            mobileMenu ? "block" : "hidden"
          } fixed inset-y-0 left-0 z-40 w-64 border-r bg-white p-6 lg:sticky lg:top-0 lg:block lg:h-screen`}
        >
          <div className="mb-10 hidden lg:block">
            <h1 className="text-2xl font-bold">
              Viral<span className="text-blue-600">Lens.</span>
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Intelligence in every document
            </p>
          </div>

          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-400">
            Workspace
          </p>

          <nav className="space-y-2">
            {[
              ["▦", "Dashboard"],
              ["▤", "My Documents"],
              ["✧", "AI Chat"],
            ].map(([icon, name], index) => (
              <button
                key={name}
                onClick={() => setMobileMenu(false)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium ${
                  index === 0
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span>{icon}</span>
                {name}
              </button>
            ))}
          </nav>

          {/* Mobile User Profile */}
          <div className="mt-8 rounded-xl bg-slate-50 p-4 lg:hidden">
            <p className="text-sm font-semibold text-slate-800">
              {user.name}
            </p>
            <p className="mt-1 break-all text-xs text-slate-500">
              {user.email}
            </p>

            <button
              onClick={handleLogout}
              className="mt-4 w-full rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Logout
            </button>
          </div>

          <div className="absolute bottom-6 left-6 right-6 rounded-2xl bg-slate-50 p-4">
            <p className="text-sm font-semibold">ViralLens AI</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Your personal document intelligence workspace.
            </p>
          </div>
        </aside>

        {/* Main Content */}
        <section className="min-w-0 flex-1">

          {/* Desktop Header */}
          <header className="hidden items-center justify-between border-b bg-white px-8 py-5 lg:flex">
            <div>
              <h2 className="font-semibold">Document Workspace</h2>
              <p className="text-xs text-slate-400">
                Your knowledge, all in one place.
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm font-semibold text-slate-800">
                  {user.name}
                </p>
                <p className="text-xs text-slate-500">
                  {user.email}
                </p>
              </div>

              <button
                onClick={handleLogout}
                className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                Logout
              </button>
            </div>
          </header>

          <div className="mx-auto max-w-6xl p-5 sm:p-8 lg:p-10">

            {/* Welcome */}
            <div className="mb-8">
              <p className="mb-2 text-sm font-medium text-blue-600">
                YOUR AI WORKSPACE
              </p>

              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Welcome, {user.name}!
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500 sm:text-base">
                Upload your documents. Ask questions. Find answers faster.
              </p>
            </div>

            {/* Stats */}
            <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-5">
              <div className="rounded-2xl border bg-white p-4 sm:p-6">
                <p className="text-xs text-slate-500 sm:text-sm">
                  Documents
                </p>
                <p className="mt-2 text-2xl font-bold">
                  {documents.length}
                </p>
              </div>

              <div className="rounded-2xl border bg-white p-4 sm:p-6">
                <p className="text-xs text-slate-500 sm:text-sm">
                  Ready Documents
                </p>
                <p className="mt-2 text-2xl font-bold text-green-600">
                  {readyDocuments}
                </p>
              </div>

              <div className="col-span-2 rounded-2xl border bg-white p-4 sm:col-span-1 sm:p-6">
                <p className="text-xs text-slate-500 sm:text-sm">
                  Total Chunks
                </p>
                <p className="mt-2 text-2xl font-bold text-blue-600">
                  {totalChunks}
                </p>
              </div>
            </div>
<div className="col-span-2 rounded-2xl border bg-white p-4 sm:col-span-1 sm:p-6">
  <p className="text-xs text-slate-500 sm:text-sm">
    AI Searches Remaining
  </p>

  <p className="mt-2 text-2xl font-bold text-purple-600">
    {usageLoading
      ? "..."
      : searchUsage
        ? `${searchUsage.searchesRemaining}/3`
        : "--"}
  </p>

  <p className="mt-1 text-xs text-slate-400">
    Free searches per 24 hoursAI Chat — Coming Soon
  </p>
</div>
            {/* Upload */}
            <div className="mb-8 rounded-2xl border bg-white p-5 sm:p-8">
              <div className="mb-5">
                <h3 className="text-lg font-bold">Upload Documents</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Add your PDF documents to your workspace.
                </p>
              </div>

              <label
                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/50 px-4 py-10 text-center transition hover:border-blue-400 hover:bg-blue-50 ${
                  uploading ? "pointer-events-none opacity-60" : ""
                }`}
              >
                <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-2xl text-blue-700">
                  ↑
                </span>

                <span className="font-semibold text-slate-800">
                  {uploading
                    ? "Uploading documents..."
                    : "Click to upload your PDF"}
                </span>

                <span className="mt-2 text-xs text-slate-500">
                  PDF files supported · Maximum 10 MB each
                </span>

                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  multiple
                  onChange={handleFiles}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>

            {/* Documents Library */}
            <div className="mb-8 rounded-2xl border bg-white p-5 sm:p-7">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold">Your Documents</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    All documents saved in your workspace.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400">
                    {documents.length} files
                  </span>

                  <button
                    onClick={loadDocuments}
                    className="rounded-lg border px-3 py-2 text-xs font-medium hover:bg-slate-50"
                  >
                    ↻ Refresh
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Loading your documents...
                </div>
              ) : error ? (
                <div className="rounded-xl bg-red-50 p-5 text-center">
                  <p className="text-sm text-red-600">{error}</p>
                  <button
                    onClick={loadDocuments}
                    className="mt-3 text-sm font-semibold text-blue-600"
                  >
                    Try again
                  </button>
                </div>
              ) : documents.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-3xl">📁</p>
                  <p className="mt-3 text-sm font-medium">
                    No documents yet
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Upload your first PDF to get started.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {documents.map((document) => (
                    <div
                      key={document.id}
                      className="flex min-w-0 flex-col gap-3 rounded-xl border p-4 transition hover:border-blue-200 sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-xl">
                          📄
                        </span>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {document.name}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {formatFileSize(document.fileSize)} ·{" "}
                            {document.totalPages} pages ·{" "}
                            {document.totalChunks} chunks
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            Uploaded {formatDate(document.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            document.status === "ready"
                              ? "bg-green-50 text-green-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {document.status}
                        </span>

                        <button
                          onClick={() => handleDelete(document)}
                          disabled={deletingId === document.id}
                          className="rounded-lg border border-red-100 px-3 py-2 text-xs font-medium text-red-500 transition hover:bg-red-50 disabled:opacity-50"
                        >
                          {deletingId === document.id
                            ? "Deleting..."
                            : "Delete"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Chat Preview */}
            <div className="rounded-2xl bg-slate-900 p-6 text-white sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-widest text-blue-300">
                AI ASSISTANT
              </p>

              <h3 className="mt-3 text-xl font-bold">
                Have a question about your documents?
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-300">
                Ask questions and get answers backed by references from your
                uploaded documents.
              </p>

            <button
  onClick={() => router.push("/chat")}
  className="mt-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
>
  Open AI Chat →
</button>
            </div>

            <footer className="py-8 text-center text-xs text-slate-400">
              © 2026 ViralLens. Built for smarter document understanding.
            </footer>

          </div>
        </section>
      </div>
    </main>
  );
}
