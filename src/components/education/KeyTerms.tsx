import { GLOSSARY, type GlossaryId } from "@/lib/glossary";

/** Collapsed "key terms" panel for beginners. Native details, so it needs no script. */
export function KeyTerms({ terms, className }: { terms: readonly GlossaryId[]; className?: string }) {
  return (
    <details className={`rounded-[var(--radius-card)] border border-line bg-stone px-5 py-4 sm:px-7 ${className ?? ""}`}>
      <summary className="cursor-pointer font-semibold">
        New to this? <span className="text-cherry underline underline-offset-2">Key terms in plain language</span>
      </summary>
      <dl className="mt-4 grid gap-x-8 gap-y-4 pb-2 text-sm leading-relaxed sm:grid-cols-2 xl:grid-cols-3">
        {terms.map((id) => (
          <div key={id}>
            <dt className="font-semibold">{GLOSSARY[id].term}</dt>
            <dd className="mt-0.5 text-ink-muted">{GLOSSARY[id].definition}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
