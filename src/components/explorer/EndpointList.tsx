"use client";

import { groupByTag, type EndpointDef } from "@/lib/contract";
import { MethodBadge } from "@/components/ui/Badge";

interface Props {
  endpoints: EndpointDef[];
  selected: EndpointDef | null;
  onSelect: (endpoint: EndpointDef) => void;
}

export default function EndpointList({ endpoints, selected, onSelect }: Props) {
  const groups = groupByTag(endpoints);

  return (
    <nav aria-label="API endpoints" className="flex flex-col gap-1 p-3">
      {Object.entries(groups).map(([tag, items]) => (
        <section key={tag}>
          <h2 className="mb-1 px-2 pt-3 text-xs font-semibold uppercase tracking-widest text-muted">
            {tag}
          </h2>
          <ul role="list" className="flex flex-col gap-0.5">
            {items.map((ep) => {
              const isSelected =
                selected?.operationId === ep.operationId;
              return (
                <li key={ep.operationId}>
                  <button
                    type="button"
                    aria-current={isSelected ? "true" : undefined}
                    aria-label={`${ep.method} ${ep.path} — ${ep.summary}`}
                    onClick={() => onSelect(ep)}
                    className={[
                      "flex w-full items-start gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors",
                      "focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
                      isSelected
                        ? "bg-primary/10 text-text"
                        : "text-text hover:bg-stone-100",
                      ep.deprecated ? "opacity-60" : "",
                    ].join(" ")}
                  >
                    <span className="mt-0.5 shrink-0">
                      <MethodBadge method={ep.method} />
                    </span>
                    <span className="flex flex-col gap-0.5 overflow-hidden">
                      {ep.deprecated && (
                        <span
                          aria-label="Deprecated"
                          className="flex items-center gap-1 text-xs text-warning"
                        >
                          ⚠ Deprecated
                        </span>
                      )}
                      <span
                        className={[
                          "truncate font-mono text-xs",
                          ep.deprecated ? "line-through" : "",
                        ].join(" ")}
                      >
                        {ep.path}
                      </span>
                      <span className="truncate text-xs text-muted">
                        {ep.summary}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </nav>
  );
}
