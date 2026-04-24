const METHOD_STYLES: Record<string, string> = {
  GET: "bg-blue-100 text-blue-800",
  POST: "bg-green-100 text-green-800",
  PUT: "bg-amber-100 text-amber-800",
  PATCH: "bg-amber-100 text-amber-800",
  DELETE: "bg-red-100 text-red-800",
};

export function MethodBadge({ method }: { method: string }) {
  const styles = METHOD_STYLES[method.toUpperCase()] ?? "bg-gray-100 text-gray-800";
  return (
    <span
      className={`inline-flex items-center rounded px-1.5 py-0.5 text-xs font-bold font-mono uppercase ${styles}`}
      aria-label={`HTTP ${method}`}
    >
      {method.toUpperCase()}
    </span>
  );
}

export function StatusBadge({ status }: { status: number }) {
  let styles = "bg-gray-100 text-gray-800";
  if (status >= 200 && status < 300) styles = "bg-green-100 text-green-800";
  else if (status >= 400 && status < 500) styles = "bg-amber-100 text-amber-800";
  else if (status >= 500) styles = "bg-red-100 text-red-800";

  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-sm font-bold font-mono ${styles}`}
      aria-label={`HTTP status ${status}`}
    >
      {status}
    </span>
  );
}
