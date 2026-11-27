import { useEffect, useState } from "react";
import { Editor } from "./editor";
import type { Labels, Locale } from "./locale";
import { displayedVerdict, type Submission } from "./submissions";
import type { Progress } from "./judge/types";

type ViewProps = { t: Labels; locale: Locale };
type LiveProps = { progress?: Progress; stop: () => void };
type DeleteProps = { onDelete: (id: string) => void };
function date(s: Submission, locale: Locale) {
  return new Date(s.submitted).toLocaleString(locale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}
function elapsed(s: Submission) {
  return s.cases.length
    ? Math.round(Math.max(...s.cases.map((c) => c.elapsed))) + " ms"
    : "—";
}
function Badge({ verdict, t }: { verdict: Submission["verdict"]; t: Labels }) {
  const label =
    verdict === "stopped"
      ? t.halted
      : verdict === "WJ"
        ? t.wj
        : t[verdict === "CE" ? "ce" : verdict === "IE" ? "ie" : verdict];
  return (
    <span className={"verdict verdict-" + verdict} title={label}>
      {verdict === "stopped" ? "AB" : verdict}
    </span>
  );
}
function Live({
  s,
  t,
  progress,
  stop,
}: { s: Submission; t: Labels } & LiveProps) {
  if (s.verdict !== "WJ") return null;
  const current = progress?.phase === "running" ? progress.index + 1 : 0;
  return (
    <span className="live-status">
      <span
        role="status"
        style={{ minInlineSize: `${2 * String(s.total).length + 3}ch` }}
      >
        {`(${current}/${s.total})`}
      </span>
      <button className="link" onClick={stop}>
        {t.stop}
      </button>
    </span>
  );
}
export function SubmissionList({
  items,
  t,
  locale,
  progress,
  stop,
  onDelete,
  onClear,
}: { items: Submission[]; onClear: () => void } & DeleteProps &
  ViewProps &
  LiveProps) {
  const [problem, setProblem] = useState(""),
    [language, setLanguage] = useState(""),
    [verdict, setVerdict] = useState(""),
    [page, setPage] = useState(0);
  useEffect(() => {
    if (problem && !items.some((s) => s.problemId === problem)) setProblem("");
    if (language && !items.some((s) => s.languageId === language))
      setLanguage("");
  }, [items, language, problem]);
  const filtered = items.filter(
    (s) =>
      (!problem || s.problemId === problem) &&
      (!language || s.languageId === language) &&
      (!verdict || displayedVerdict(s) === verdict),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 20)),
    current = Math.min(page, pages - 1);
  const filters = [
    {
      label: t.problem,
      value: problem,
      set: setProblem,
      options: new Map(items.map((s) => [s.problemId, s.problem])),
    },
    {
      label: t.language,
      value: language,
      set: setLanguage,
      options: new Map(items.map((s) => [s.languageId, s.language])),
    },
    {
      label: t.verdict,
      value: verdict,
      set: setVerdict,
      options: new Map(
        ["AC", "WA", "CE", "RE", "TLE", "OLE", "IE", "WJ", "stopped"].map(
          (v) => [v, v === "stopped" ? "AB" : v],
        ),
      ),
    },
  ];
  return (
    <section className="history">
      <div className="history-heading">
        <h1>{t.submissions}</h1>
        <button
          className="small delete-action"
          onClick={onClear}
          disabled={!items.length}
        >
          {t.clearSubmissions}
        </button>
      </div>
      <div className="panel">
        <div className="history-filters">
          {filters.map((f) => (
            <label key={f.label}>
              {f.label}
              <select
                value={f.value}
                onChange={(e) => {
                  f.set(e.target.value);
                  setPage(0);
                }}
              >
                <option value="">{t.all}</option>
                {Array.from(f.options, ([v, label]) => (
                  <option key={v} value={v}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                {[
                  t.when,
                  t.problem,
                  t.language,
                  t.target,
                  t.codeSize,
                  t.verdict,
                  t.elapsed,
                  t.actions,
                ].map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.slice(20 * current, 20 * (current + 1)).map((s) => (
                <tr key={s.id}>
                  <td>
                    <time dateTime={new Date(s.submitted).toISOString()}>
                      {date(s, locale)}
                    </time>
                  </td>
                  <td>
                    <a href={`#/problems/${s.problemId}`}>{s.problem}</a>
                  </td>
                  <td>{s.language}</td>
                  <td>{t[s.group]}</td>
                  <td>{s.bytes} B</td>
                  <td>
                    <Badge verdict={displayedVerdict(s)} t={t} />
                    <Live s={s} t={t} progress={progress} stop={stop} />
                  </td>
                  <td>{elapsed(s)}</td>
                  <td>
                    <div className="submission-actions">
                      <a
                        href={`#/submissions/${s.id}`}
                        aria-label={`${t.detail} · ${s.problem} #${s.id}`}
                      >
                        {t.detail}
                      </a>
                      <button
                        className="link delete-action"
                        aria-label={`${t.remove} · ${s.problem} #${s.id}`}
                        onClick={() => onDelete(s.id)}
                      >
                        {t.remove}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!filtered.length && (
          <p className="empty-history">
            {items.length ? t.noMatches : t.emptyHistory}
          </p>
        )}
      </div>
      {pages > 1 && (
        <nav className="pagination">
          <button disabled={!current} onClick={() => setPage(current - 1)}>
            {t.prev}
          </button>
          <span>
            {current + 1} / {pages}
          </span>
          <button
            disabled={current + 1 === pages}
            onClick={() => setPage(current + 1)}
          >
            {t.next}
          </button>
        </nav>
      )}
    </section>
  );
}

export function SubmissionDetail({
  s,
  t,
  locale,
  progress,
  stop,
  onDelete,
}: { s: Submission | undefined } & DeleteProps & ViewProps & LiveProps) {
  const [file, setFile] = useState(s?.entryFile);
  if (!s)
    return (
      <section className="history">
        <h1>{t.submission}</h1>
        <p>{t.missing}</p>
        <a href="#/submissions">{t.submissions}</a>
      </section>
    );
  const filename = file && Object.hasOwn(s.files, file) ? file : s.entryFile;
  const info = [
    [t.when, date(s, locale)],
    [t.problem, <a href={`#/problems/${s.problemId}`}>{s.problem}</a>],
    [t.language, s.language],
    [t.target, t[s.group]],
    [t.codeSize, `${s.bytes} B`],
    [
      t.verdict,
      <>
        <Badge verdict={displayedVerdict(s)} t={t} />
        <Live s={s} t={t} progress={progress} stop={stop} />
      </>,
    ],
    [t.maxTime, elapsed(s)],
    [
      t.passed,
      `${s.cases.filter((c) => c.status === "AC").length} / ${s.total}`,
    ],
  ] as const;
  return (
    <article className="history submission-detail">
      <a href="#/submissions">← {t.submissions}</a>
      <div className="history-heading">
        <h1>
          {t.submission} #{s.id}
        </h1>
        <button className="small delete-action" onClick={() => onDelete(s.id)}>
          {t.remove}
        </button>
      </div>
      <h2>{t.source}</h2>
      <div className="panel">
        <div className="filebar">
          <div className="tabs">
            {Object.keys(s.files).map((name) => (
              <button
                className={filename === name ? "active" : ""}
                key={name}
                aria-pressed={filename === name}
                onClick={() => setFile(name)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <Editor
          key={filename}
          source={s.files[filename]}
          label={s.language}
          language={s.languageId}
          readOnly
          theme="light"
        />
      </div>
      <h2>{t.info}</h2>
      <div className="panel">
        <table className="data-table facts">
          <tbody>
            {info.map(([label, value]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {s.diagnostic && (
        <section>
          <h2>{s.verdict === "CE" ? t.ce : t.ie}</h2>
          <pre id="diagnostic">{s.diagnostic}</pre>
        </section>
      )}
      {!!s.cases.length && (
        <section>
          <h2>{t.judgeResults}</h2>
          <div className="panel">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t.case}</th>
                  <th>{t.verdict}</th>
                  <th>{t.elapsed}</th>
                </tr>
              </thead>
              <tbody>
                {s.cases.map((c, i) => (
                  <tr key={i}>
                    <td>{c.name || `${t.case} ${i + 1}`}</td>
                    <td>
                      <Badge verdict={c.status} t={t} />
                    </td>
                    <td>{Math.round(c.elapsed)} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </article>
  );
}
