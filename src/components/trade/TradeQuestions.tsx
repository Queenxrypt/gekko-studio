/**
 * Four separate questions that are easy to confuse: being listed, having a
 * route, passing the purchase checks and being executable right now. Each
 * answer is computed independently by the caller.
 */

export type Answer = { tone: "yes" | "no" | "pending"; text: string; detail: string };

const TONE: Record<Answer["tone"], string> = {
  yes: "bg-ink text-ivory",
  no: "bg-cherry text-ivory",
  pending: "border border-ink/25 bg-ivory text-ink",
};

export function TradeQuestions({ answers }: { answers: readonly { question: string; answer: Answer }[] }) {
  return (
    <ol className="grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
      {answers.map(({ question, answer }, i) => (
        <li key={question} className="bg-stone px-5 py-5">
          <p className="font-display text-4xl leading-none font-extrabold text-cherry" aria-hidden="true">
            {i + 1}
          </p>
          <p className="mt-2 font-semibold">{question}</p>
          <p className="mt-2">
            <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${TONE[answer.tone]}`}>{answer.text}</span>
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">{answer.detail}</p>
        </li>
      ))}
    </ol>
  );
}
