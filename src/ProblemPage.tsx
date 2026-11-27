import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { Problem, ProblemSummary } from "./judge/types";
import type { Labels, Locale } from "./locale";
import { ProblemStatement } from "./ProblemStatement";
import { loadProblem, loadStarter } from "./problems";

function useAsset<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [data, setData] = useState<T>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      (value) => {
        if (!controller.signal.aborted) setData(value);
      },
      () => {
        if (!controller.signal.aborted) setFailed(true);
      },
    );
    return () => controller.abort();
  }, [load, attempt]);

  function retry() {
    setFailed(false);
    setAttempt((n) => n + 1);
  }
  return { data, failed, retry };
}

function AssetStatus({
  failed,
  retry,
  loading,
  error,
  t,
}: {
  failed: boolean;
  retry: () => void;
  loading: string;
  error: string;
  t: Labels;
}) {
  return failed ? (
    <p role="alert">
      {error}{" "}
      <button className="small" onClick={retry}>
        {t.retry}
      </button>
    </p>
  ) : (
    <p role="status">{loading}</p>
  );
}

function Starter({
  problem,
  entryFile,
  languageSelect,
  t,
  children,
}: {
  problem: Problem;
  entryFile: string;
  languageSelect: ReactNode;
  t: Labels;
  children: (source: string) => ReactNode;
}) {
  const load = useCallback(
    (signal: AbortSignal) => loadStarter(problem, entryFile, signal),
    [problem, entryFile],
  );
  const { data, failed, retry } = useAsset(load);
  return data === undefined ? (
    <>
      {languageSelect}
      <AssetStatus
        failed={failed}
        retry={retry}
        loading={t.loadingStarter}
        error={t.starterLoadFailed}
        t={t}
      />
    </>
  ) : (
    children(data)
  );
}

export function ProblemPage({
  summary,
  categoryTitle,
  entryFile,
  languageSelect,
  locale,
  t,
  children,
}: {
  summary: ProblemSummary;
  categoryTitle: string;
  entryFile: string;
  languageSelect: ReactNode;
  locale: Locale;
  t: Labels;
  children: (problem: Problem, source: string) => ReactNode;
}) {
  const load = useCallback(
    (signal: AbortSignal) => loadProblem(summary.id, signal),
    [summary.id],
  );
  const { data: problem, failed, retry } = useAsset(load);
  return (
    <>
      <section className="intro">
        <div>
          <h1>{summary.title}</h1>
          <p>
            {categoryTitle} · {t.time} {summary.timeLimitMs / 1000} s
            {problem && (
              <>
                {" "}
                ·{" "}
                <a href={problem.url} target="_blank" rel="noreferrer">
                  {t.statement}
                </a>
              </>
            )}
          </p>
        </div>
      </section>
      {problem ? (
        <>
          <ProblemStatement problem={problem} locale={locale} t={t} />
          <Starter
            key={entryFile}
            problem={problem}
            entryFile={entryFile}
            languageSelect={languageSelect}
            t={t}
          >
            {(source) => children(problem, source)}
          </Starter>
        </>
      ) : (
        <AssetStatus
          failed={failed}
          retry={retry}
          loading={t.loadingProblem}
          error={t.problemLoadFailed}
          t={t}
        />
      )}
    </>
  );
}
