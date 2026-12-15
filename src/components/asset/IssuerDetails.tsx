import { POWER_TEXT, whoCanBuy, type IssuerFacts } from "@/lib/catalogue/issuer-facts";

/** Who it isn't offered to, redeeming, every issuer power, risks and sources. Used on product cards, and in Trade for products Discover doesn't list. */
export function IssuerDetails({ facts, className }: { facts: IssuerFacts; className?: string }) {
  const who = whoCanBuy(facts);
  return (
    <dl className={`space-y-4 ${className ?? ""}`}>
      {who.fullList || who.people.length > 0 ? (
        <div>
          <dt className="font-semibold">Not offered to</dt>
          <dd className="mt-0.5">
            {who.fullList ? <p>People in {who.fullList}.</p> : null}
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {who.people.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </dd>
        </div>
      ) : null}
      <div>
        <dt className="font-semibold">Selling and redeeming</dt>
        <dd className="mt-0.5">{facts.sellingAndRedeeming}</dd>
      </div>
      <div>
        <dt className="font-semibold">Everything the issuer can do to this token</dt>
        <dd className="mt-0.5">
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {facts.powers.map((k) => (
              <li key={k}>{POWER_TEXT[k]}</li>
            ))}
          </ul>
          <p className="mt-2 text-ink-muted">Having these powers is common for regulated tokens. It doesn’t mean they will be used.</p>
        </dd>
      </div>
      <div>
        <dt className="font-semibold">Good to know</dt>
        <dd className="mt-0.5">
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {facts.goodToKnow.map((g) => (
              <li key={g}>{g}</li>
            ))}
            <li>Issuer terms can change. Read the current documents before deciding anything.</li>
          </ul>
        </dd>
      </div>
      {facts.sources.length > 0 ? (
        <div>
          <dt className="font-semibold">Sources</dt>
          <dd className="mt-0.5">
            <ul className="space-y-1">
              {facts.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand underline underline-offset-2 hover:text-brand-hover hover:decoration-2">
                    {s.title}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </dd>
        </div>
      ) : null}
    </dl>
  );
}
