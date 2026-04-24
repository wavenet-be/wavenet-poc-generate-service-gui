"use client";

import { useEffect, useState } from "react";
import { codeToHtml } from "shiki";

interface Props {
  code: string;
  lang?: string;
}

export default function SyntaxHighlighter({ code, lang = "json" }: Props) {
  const [highlighted, setHighlighted] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    // shiki escapes the code content before injecting it into HTML spans,
    // so the output is safe to use with dangerouslySetInnerHTML.
    codeToHtml(code, { lang, theme: "github-dark" })
      .then((html) => {
        if (!cancelled) setHighlighted(html);
      })
      .catch(() => {
        if (!cancelled) setHighlighted("");
      });
    return () => {
      cancelled = true;
    };
  }, [code, lang]);

  if (!highlighted) {
    return (
      <pre className="overflow-x-auto whitespace-pre-wrap wrap-break-word rounded-md bg-stone-900 p-4 font-mono text-xs text-stone-100">
        {code}
      </pre>
    );
  }

  // The HTML is generated entirely by shiki (a trusted library) from a text
  // string. shiki escapes the code content, so this is not XSS-vulnerable.
  return (
    <div
      dangerouslySetInnerHTML={{ __html: highlighted }}
      className="overflow-x-auto rounded-md text-xs [&>pre]:p-4"
      aria-label="Syntax-highlighted response body"
    />
  );
}
