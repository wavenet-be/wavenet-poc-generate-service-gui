"use client";

import { useState, useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { buildProxyUrl, type EndpointDef } from "@/lib/contract";
import type { ProxyResponse } from "@/lib/types";
import { MethodBadge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";

interface Props {
  endpoint: EndpointDef | null;
  onResponse: (response: ProxyResponse) => void;
}

async function executeRequest(url: string): Promise<ProxyResponse> {
  const start = Date.now();
  const res = await fetch(url);
  const body = await res.text();
  const headers: Record<string, string> = {};
  res.headers.forEach((value, key) => {
    headers[key] = value;
  });
  return {
    status: res.status,
    statusText: res.statusText,
    headers,
    body,
    duration: Date.now() - start,
    url,
  };
}

export default function RequestBuilder({ endpoint, onResponse }: Props) {
  const [paramValues, setParamValues] = useState<Record<string, string>>({});
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

  const onResponseRef = useRef(onResponse);
  useEffect(() => {
    onResponseRef.current = onResponse;
  }, [onResponse]);

  const mutation = useMutation({
    mutationFn: (url: string) => executeRequest(url),
    onSuccess: (data) => {
      onResponseRef.current(data);
    },
  });

  if (!endpoint) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
        <div className="rounded-full bg-amber-100 p-4">
          <svg
            className="h-8 w-8 text-primary"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M8 9l4-4 4 4m0 6l-4 4-4-4"
            />
          </svg>
        </div>
        <p className="text-sm text-muted">
          Select an endpoint from the sidebar to build a request.
        </p>
      </div>
    );
  }

  const pathParams = endpoint.parameters.filter((p) => p.in === "path");
  const queryParams = endpoint.parameters.filter((p) => p.in === "query");

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    for (const param of endpoint.parameters) {
      if (param.required && !paramValues[param.name]) {
        errors[param.name] = "This field is required";
      }
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const url = buildProxyUrl(endpoint, paramValues);
    mutation.mutate(url);
  };

  const handleChange = (name: string, value: string) => {
    setParamValues((prev) => ({ ...prev, [name]: value }));
    if (validationErrors[name]) {
      setValidationErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  return (
    <section aria-label="Request builder" className="flex h-full flex-col">
      {/* Endpoint header */}
      <div className="border-b bg-surface px-4 py-3">
        <div className="flex items-center gap-2">
          <MethodBadge method={endpoint.method} />
          <span className="font-mono text-sm font-medium text-text">
            {endpoint.path}
          </span>
        </div>
        {endpoint.description && (
          <p className="mt-1 text-xs text-muted">{endpoint.description}</p>
        )}
      </div>

      {/* Parameters form */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-1 flex-col gap-4 overflow-y-auto p-4"
        noValidate
      >
        {pathParams.length > 0 && (
          <fieldset>
            <legend className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted">
              Path Parameters
            </legend>
            <div className="flex flex-col gap-3">
              {pathParams.map((param) => (
                <ParamField
                  key={param.name}
                  param={param}
                  value={paramValues[param.name] ?? ""}
                  onChange={(v) => handleChange(param.name, v)}
                  error={validationErrors[param.name]}
                />
              ))}
            </div>
          </fieldset>
        )}

        {queryParams.length > 0 && (
          <fieldset>
            <legend className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted">
              Query Parameters
            </legend>
            <div className="flex flex-col gap-3">
              {queryParams.map((param) => (
                <ParamField
                  key={param.name}
                  param={param}
                  value={paramValues[param.name] ?? ""}
                  onChange={(v) => handleChange(param.name, v)}
                  error={validationErrors[param.name]}
                />
              ))}
            </div>
          </fieldset>
        )}

        {pathParams.length === 0 && queryParams.length === 0 && (
          <p className="text-sm text-muted">
            This endpoint has no parameters.
          </p>
        )}

        {/* Mutation error */}
        {mutation.isError && (
          <div role="alert" aria-live="polite" className="rounded-md bg-red-50 px-3 py-2 text-sm text-error">
            {mutation.error instanceof Error
              ? mutation.error.message
              : "Request failed"}
          </div>
        )}

        <div className="mt-auto pt-2">
          <button
            type="submit"
            disabled={mutation.isPending}
            aria-busy={mutation.isPending}
            className={[
              "flex w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold text-white transition-colors",
              "focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
              mutation.isPending
                ? "cursor-not-allowed bg-primary/60"
                : "bg-primary hover:bg-amber-600",
            ].join(" ")}
          >
            {mutation.isPending && <Spinner label="Sending request…" />}
            {mutation.isPending ? "Sending…" : "Send Request"}
          </button>
        </div>
      </form>
    </section>
  );
}

interface ParamFieldProps {
  param: EndpointDef["parameters"][number];
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

function ParamField({ param, value, onChange, error }: ParamFieldProps) {
  const inputId = `param-${param.name}`;
  const errorId = `param-${param.name}-error`;
  const hasEnum = param.schema.enum && param.schema.enum.length > 0;

  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={inputId}
        className="flex items-center gap-1 text-sm font-medium text-text"
      >
        <span className="font-mono">{param.name}</span>
        {param.required && (
          <span className="text-error" aria-label="required">
            *
          </span>
        )}
      </label>
      {param.description && (
        <p className="text-xs text-muted">{param.description}</p>
      )}
      {hasEnum ? (
        <select
          id={inputId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-required={param.required}
          aria-describedby={error ? errorId : undefined}
          aria-invalid={!!error}
          className={[
            "rounded-md border bg-surface px-3 py-2 text-sm text-text",
            "focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
            error ? "border-error" : "border-stone-300",
          ].join(" ")}
        >
          <option value="">— select —</option>
          {param.schema.enum!.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={inputId}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-required={param.required}
          aria-describedby={error ? errorId : undefined}
          aria-invalid={!!error}
          placeholder={param.required ? "Required" : "Optional"}
          className={[
            "rounded-md border bg-surface px-3 py-2 text-sm text-text placeholder:text-stone-400",
            "focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
            error ? "border-error" : "border-stone-300",
          ].join(" ")}
        />
      )}
      {error && (
        <p
          id={errorId}
          role="alert"
          aria-live="polite"
          className="text-xs text-error"
        >
          {error}
        </p>
      )}
    </div>
  );
}
