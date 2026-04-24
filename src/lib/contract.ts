import rawContract from "@/contract/contract.json";

// --- Minimal OAS 3.x types for parsing the contract ---

interface OasSchema {
  type?: string;
  format?: string;
  enum?: string[];
  minimum?: number;
  maximum?: number;
  nullable?: boolean;
}

interface OasParameter {
  name: string;
  in: "query" | "path" | "header";
  required?: boolean;
  description?: string;
  schema?: OasSchema;
}

interface OasOperation {
  operationId: string;
  summary: string;
  description?: string;
  tags?: string[];
  parameters?: OasParameter[];
  deprecated?: boolean;
}

type HttpMethod = "get" | "post" | "put" | "patch" | "delete";

type OasPathItem = Partial<Record<HttpMethod, OasOperation>>;

interface OasSpec {
  info: { title: string; description: string; version: string };
  paths: Record<string, OasPathItem>;
}

// --- Exported types ---

export interface ParameterSchema {
  type?: string;
  enum?: string[];
  minimum?: number;
  maximum?: number;
}

export interface EndpointParameter {
  name: string;
  in: "query" | "path" | "header";
  required: boolean;
  description?: string;
  schema: ParameterSchema;
}

export interface EndpointDef {
  method: string;
  path: string;
  operationId: string;
  summary: string;
  description?: string;
  tags: string[];
  parameters: EndpointParameter[];
  deprecated: boolean;
}

export interface ContractInfo {
  title: string;
  description: string;
  version: string;
}

// --- Parse contract ---

const HTTP_METHODS: HttpMethod[] = ["get", "post", "put", "patch", "delete"];

function parseEndpoints(spec: OasSpec): EndpointDef[] {
  const endpoints: EndpointDef[] = [];
  for (const [path, pathItem] of Object.entries(spec.paths)) {
    for (const method of HTTP_METHODS) {
      const op = pathItem[method];
      if (!op) continue;
      endpoints.push({
        method: method.toUpperCase(),
        path,
        operationId: op.operationId,
        summary: op.summary,
        description: op.description,
        tags: op.tags ?? [],
        parameters: (op.parameters ?? []).map((p) => ({
          name: p.name,
          in: p.in,
          required: p.required ?? false,
          description: p.description,
          schema: {
            type: p.schema?.type,
            enum: p.schema?.enum,
            minimum: p.schema?.minimum,
            maximum: p.schema?.maximum,
          },
        })),
        deprecated: op.deprecated ?? false,
      });
    }
  }
  return endpoints;
}

// We own contract.json and know its structure, so this cast is safe.
const spec = rawContract as unknown as OasSpec;

export const info: ContractInfo = spec.info;
export const endpoints: EndpointDef[] = parseEndpoints(spec);

/** Group endpoints by their first tag. */
export function groupByTag(
  defs: EndpointDef[]
): Record<string, EndpointDef[]> {
  const groups: Record<string, EndpointDef[]> = {};
  for (const ep of defs) {
    const tag = ep.tags[0] ?? "Other";
    if (!groups[tag]) groups[tag] = [];
    groups[tag].push(ep);
  }
  return groups;
}

/** Build a proxy-relative URL for the given endpoint and parameter values.
 *  All user-supplied values are encoded via encodeURIComponent (OWASP A03). */
export function buildProxyUrl(
  endpoint: EndpointDef,
  paramValues: Record<string, string>
): string {
  let path = endpoint.path;

  for (const param of endpoint.parameters.filter((p) => p.in === "path")) {
    const value = paramValues[param.name] ?? "";
    path = path.replace(
      `{${param.name}}`,
      encodeURIComponent(value)
    );
  }

  const qs = new URLSearchParams();
  for (const param of endpoint.parameters.filter((p) => p.in === "query")) {
    const value = paramValues[param.name];
    if (value !== undefined && value !== "") {
      qs.append(param.name, value);
    }
  }

  const search = qs.toString();
  return `/api/proxy${path}${search ? `?${search}` : ""}`;
}
