import { useEffect, useState } from "react";
import { loadCase } from "./judge/judge";
import type { Problem, TestCase } from "./judge/types";
import type { Locale, Labels } from "./locale";
export function ProblemStatement({
  problem,
  locale,
  t,
}: {
  problem: Problem;
  locale: Locale;
  t: Labels;
}) {
  const content = problem.statement[locale];
  const [samples, setSamples] = useState<TestCase[]>([]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const examples = problem.samples.map((name) => {
      const item = problem.cases.find((c) => c.name === name);
      return item
        ? loadCase(item, controller.signal)
        : Promise.reject(new Error(`Missing sample ${name}`));
    });
    setFailed(false);
    setSamples([]);
    Promise.all(examples).then(
      (loaded) => {
        if (!controller.signal.aborted) setSamples(loaded);
      },
      () => {
        if (!controller.signal.aborted) setFailed(true);
      },
    );
    return () => controller.abort();
  }, [problem, attempt]);
  return (
    <article className="panel statement" aria-label={t.description}>
      {(["statement", "constraints", "input", "output"] as const).map(
        (section, i) => (
          <section key={section}>
            <h2>
              {[t.description, t.constraints, t.inputFormat, t.outputFormat][i]}
            </h2>
            {/* Static Markdown/MathML generated from the pinned upstream task, with raw HTML disabled. */}
            <div dangerouslySetInnerHTML={{ __html: content[section] }} />
          </section>
        ),
      )}
      {failed && (
        <p role="alert">
          {t.sampleLoadFailed}{" "}
          <button className="small" onClick={() => setAttempt(attempt + 1)}>
            {t.retry}
          </button>
        </p>
      )}
      {samples.map((sample, i) => (
        <div className="sample-pair" key={sample.name}>
          <section>
            <h2>
              {t.sampleInput} {i + 1}
            </h2>
            <pre>{sample.input.trimEnd()}</pre>
          </section>
          <section>
            <h2>
              {t.sampleOutput} {i + 1}
            </h2>
            <pre>{sample.expected.trimEnd()}</pre>
          </section>
        </div>
      ))}
    </article>
  );
}
