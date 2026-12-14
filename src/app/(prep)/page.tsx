import { sampleCase } from "@/lib/data/case";
import { precedentList } from "@/lib/data/precedents";

export default function UploadPage() {
  return (
    <div className="max-w-3xl">
      <p className="font-mono text-xs tracking-wide text-muted uppercase">{sampleCase.client.role}</p>
      <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.15] tracking-tight">{sampleCase.title}</h1>
      <p className="mt-3 max-w-2xl text-sm leading-[22px] text-fg-soft">{sampleCase.summary}</p>

      <section className="mt-10">
        <h2 className="text-sm font-medium">Case documents</h2>
        <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {sampleCase.documents.map((doc) => (
            <li key={doc.name} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
              <span className="text-fg">{doc.name}</span>
              <span className="font-mono text-xs text-muted">{doc.size}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-sm font-medium">Relevant precedents</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {precedentList.map((p) => (
            <li key={p.id} className="rounded-2xl border border-line bg-surface p-4">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-medium">{p.name}</p>
                <span className="font-mono text-xs text-muted">{Math.round(p.relevance * 100)}%</span>
              </div>
              <p className="mt-0.5 font-mono text-[11px] text-muted">{p.year}</p>
              <p className="mt-2.5 text-sm leading-[22px] text-fg-soft">{p.holding}</p>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-10 text-sm text-muted">The full upload flow is next on the list.</p>
    </div>
  );
}
