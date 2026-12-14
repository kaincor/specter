"use client";

import { useRef, useState, type DragEvent } from "react";
import { UploadButton } from "./UploadButton";

type Doc = { name: string; size: string };
type Added = Doc & { id: string };

const ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.txt,.md";

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * The case's documents, with uploading that works: pick files or drop them on the list
 * and they're added below the sample ones. Files stay in the browser and are never sent anywhere.
 */
export function CaseDocuments({ caseTitle, documents }: { caseTitle: string; documents: readonly Doc[] }) {
  const [added, setAdded] = useState<Added[]>([]);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const next = Array.from(files).map((f) => ({
      id: `${f.name}-${f.size}-${f.lastModified}`,
      name: f.name,
      size: formatSize(f.size),
    }));
    setAdded((prev) => [...prev, ...next.filter((n) => !prev.some((p) => p.id === n.id))]);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  };

  return (
    <section className="mt-10">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium">Case documents</h2>
        <UploadButton caseTitle={caseTitle} onPick={() => inputRef.current?.click()} />
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      <ul
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`mt-3 divide-y divide-line overflow-hidden rounded-2xl border bg-surface transition-colors ${
          dragging ? "border-white/25 bg-surface-hover" : "border-line"
        }`}
      >
        {documents.map((doc) => (
          <li key={doc.name} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
            <span className="text-fg">{doc.name}</span>
            <span className="font-mono text-xs text-muted">{doc.size}</span>
          </li>
        ))}
        {added.map((doc) => (
          <li key={doc.id} className="word-in flex items-center justify-between gap-4 px-4 py-3 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate text-fg">{doc.name}</span>
              <span className="shrink-0 rounded-full bg-white/[0.06] px-2 py-0.5 text-[11px] text-fg-soft">Added</span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <span className="font-mono text-xs text-muted">{doc.size}</span>
              <button
                type="button"
                onClick={() => setAdded((prev) => prev.filter((d) => d.id !== doc.id))}
                aria-label={`Remove ${doc.name}`}
                className="flex size-6 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-hover hover:text-fg"
              >
                <svg width="9" height="9" viewBox="0 0 12 12" fill="none" aria-hidden>
                  <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </button>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 px-1 text-xs text-muted">
        {dragging ? "Drop to add" : "Drop files here or use Upload. They stay in your browser."}
      </p>
    </section>
  );
}
