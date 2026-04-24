"use client";

import { useState } from "react";
import type { EndpointDef } from "@/lib/contract";
import type { ProxyResponse } from "@/lib/types";
import EndpointList from "@/components/explorer/EndpointList";
import RequestBuilder from "@/components/request-builder/RequestBuilder";
import ResponseViewer from "@/components/response-viewer/ResponseViewer";

interface Props {
  endpoints: EndpointDef[];
}

export default function AppShell({ endpoints }: Props) {
  const [selected, setSelected] = useState<EndpointDef | null>(null);
  const [response, setResponse] = useState<ProxyResponse | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSelect = (endpoint: EndpointDef) => {
    setSelected(endpoint);
    setResponse(null);
    setSidebarOpen(false); // close mobile drawer on selection
  };

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* ── Desktop sidebar ── */}
      <aside
        className="hidden w-72 shrink-0 flex-col overflow-y-auto border-r border-stone-200 bg-surface md:flex"
        aria-label="Endpoint explorer"
      >
        <EndpointList
          endpoints={endpoints}
          selected={selected}
          onSelect={handleSelect}
        />
      </aside>

      {/* ── Mobile drawer overlay ── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 md:hidden"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside
        className={[
          "fixed top-14 bottom-0 left-0 z-30 w-72 overflow-y-auto bg-surface shadow-xl transition-transform md:hidden",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
        aria-label="Endpoint explorer"
        aria-hidden={!sidebarOpen}
      >
        <EndpointList
          endpoints={endpoints}
          selected={selected}
          onSelect={handleSelect}
        />
      </aside>

      {/* ── Main content area ── */}
      <div className="flex min-w-0 flex-1 flex-col md:flex-row">
        {/* Mobile: endpoints toggle button */}
        <div className="flex items-center border-b border-stone-200 bg-background px-4 py-2 md:hidden">
          <button
            type="button"
            aria-expanded={sidebarOpen}
            aria-controls="mobile-sidebar"
            onClick={() => setSidebarOpen((o) => !o)}
            className={[
              "flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium text-text",
              "bg-stone-100 hover:bg-stone-200",
              "focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
            ].join(" ")}
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h7"
              />
            </svg>
            Endpoints
          </button>
          {selected && (
            <span className="ml-3 truncate font-mono text-xs text-muted">
              {selected.path}
            </span>
          )}
        </div>

        {/* Center panel: Request builder — key resets form state on endpoint change */}
        <section
          aria-label="Request builder"
          className="flex min-h-0 flex-1 flex-col overflow-y-auto border-b border-stone-200 md:border-b-0 md:border-r"
        >
          <RequestBuilder
            key={selected?.operationId ?? "none"}
            endpoint={selected}
            onResponse={setResponse}
          />
        </section>

        {/* Right panel: Response viewer */}
        <section
          aria-label="Response viewer"
          className="flex min-h-0 flex-1 flex-col overflow-y-auto md:w-105 md:flex-none"
        >
          <ResponseViewer response={response} />
        </section>
      </div>
    </div>
  );
}
