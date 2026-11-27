import type { ProblemCategory } from "./judge/types";
import type { Labels, Locale } from "./locale";
import type { Submission } from "./submissions";

export function ProblemList({
  categories,
  locale,
  items,
  t,
}: {
  categories: ProblemCategory[];
  locale: Locale;
  items: Submission[];
  t: Labels;
}) {
  const attempted = new Set<string>();
  const solved = new Set<string>();
  for (const item of items) {
    if (item.group !== "official") continue;
    attempted.add(item.problemId);
    if (item.verdict === "AC") solved.add(item.problemId);
  }
  return (
    <section
      className="history problem-list"
      aria-labelledby="problem-list-heading"
    >
      <h1 id="problem-list-heading">{t.problems}</h1>
      {categories.map((category) => (
        <section
          className="problem-category"
          key={category.id}
          aria-labelledby={`category-${category.id}`}
        >
          <h2 id={`category-${category.id}`}>{category.title[locale]}</h2>
          <div className="panel table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  {[t.problem, t.time, t.officialCases, t.problemStatus].map(
                    (label) => (
                      <th key={label} scope="col">
                        {label}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {category.problems.map((problem) => (
                  <tr key={problem.id}>
                    <td>
                      <a href={`#/problems/${problem.id}`}>{problem.title}</a>
                    </td>
                    <td>{problem.timeLimitMs / 1000} s</td>
                    <td>{problem.officialCaseCount}</td>
                    <td>
                      {solved.has(problem.id) ? (
                        <span className="verdict verdict-AC" title={t.AC}>
                          AC
                        </span>
                      ) : attempted.has(problem.id) ? (
                        t.attempted
                      ) : (
                        t.unattempted
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </section>
  );
}
