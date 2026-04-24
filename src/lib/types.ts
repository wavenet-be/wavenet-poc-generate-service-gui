/** Shape of a completed proxy response, shared between RequestBuilder and ResponseViewer. */
export interface ProxyResponse {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  duration: number;
  url: string;
}
