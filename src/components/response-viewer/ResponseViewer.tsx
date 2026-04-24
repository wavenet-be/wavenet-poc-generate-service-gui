"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import type { ProxyResponse } from "@/lib/types";
import { StatusBadge } from "@/components/ui/Badge";

const SyntaxHighlighter = dynamic(() => import("./SyntaxHighlighter"), {
  ssr: false,
  loading: () => (
    <div className="h-32 animate-pulse rounded-md bg-stone-200" />
  ),
});

function detectLang(headers: Record<string, string>): string {
  const ct = (headers["content-type"] ?? "").toLowerCase();
  if (ct.includes("json")) return "json";
  if (ct.includes("xml")) return "xml";
  if (ct.includes("html")) return "html";
  return "text";
}

function formatBody(body: string, lang: string): string {
  if (lang === "json") {
    try {
      return JSON.stringify(JSON.parse(body), null, 2);
    } catch {
      // not valid JSON — return as-is
    }
  }
  return body;
}

interface Props {
  response: ProxyResponse | null;
}

export default function ResponseViewer({ response }: Props) {
  const [headersOpen, setHeadersOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!response) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
        <div className="rounded-full bg-stone-100 p-4">
          <svg
            className="h-8 w-8 text-muted"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
        </div>
        <p className="text-sm text-muted">
          Response will appear here after sending a request.
        </p>
      </div>
    );
  }

  const lang = detectLang(response.headers);
  const formattedBody = formatBody(response.body, lang);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(response.body);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section aria-label="Response viewer" className="flex h-full flex-col">
      {/* Status bar */}
      <div className="flex items-center justify-between border-b bg-surface px-4 py-3">
        <div className="flex items-center gap-3">
          <StatusBadge status={response.status} />
          <span className="text-sm text-muted">{response.statusText}</span>
          <span className="text-xs text-muted">{response.duration}ms</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy response body to clipboard"
          className={[
            "rounded px-2 py-1 text-xs font-medium transition-colors",
            "focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
            copied
              ? "bg-green-100 text-success"
              : "bg-stone-100 text-muted hover:bg-stone-200",
          ].join(" ")}
        >
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4">
        <SyntaxHighlighter code={formattedBody} lang={lang} />
      </div>

      {/* Response headers (collapsible) */}
      <div className="border-t">
        <button
          type="button"
          aria-expanded={headersOpen}
          aria-controls="response-headers"
          onClick={() => setHeadersOpen((o) => !o)}
          className={[
            "flex w-full items-center justify-between px-4 py-2 text-xs font-semibold uppercase tracking-widest text-muted",
            "hover:bg-stone-50 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
          ].join(" ")}
        >
          <span>Response Headers</span>
          <svg
            className={`h-3 w-3 transition-transform ${headersOpen ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>
        {headersOpen && (
          <div
            id="response-headers"
            className="max-h-48 overflow-y-auto border-t bg-stone-50 px-4 pb-3"
          >
            <dl className="mt-2 flex flex-col gap-1">
              {Object.entries(response.headers).map(([key, value]) => (
                <div key={key} className="flex gap-2 text-xs">
                  <dt className="shrink-0 font-mono font-semibold text-text">
                    {key}:
                  </dt>
                  <dd className="break-all text-muted">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </section>
  );
}
