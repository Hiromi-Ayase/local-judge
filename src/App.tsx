import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Button } from "@astryxdesign/core/Button";
import { useImperativeAlertDialog } from "@astryxdesign/core/AlertDialog";
import { Theme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import { Editor } from "./editor";
import { ProblemList } from "./ProblemList";
import { ProblemPage } from "./ProblemPage";
import { SubmissionDetail, SubmissionList } from "./SubmissionViews";
import { useSubmissions, type CaseGroup } from "./submissions";
import {
  type Catalog,
  type JudgeCase,
  type LanguageAdapter,
  type Problem,
  type SourceFiles,
  type TestCase,
} from "./judge/types";
import { languages } from "./languages";
import { copy, type Locale, type Labels } from "./locale";

const languageKey = "casebench.language";

type Draft = { files: SourceFiles; custom: TestCase[] };
const unsavedDrafts = new Map<string, Draft>();
type RequestConfirmation = (
  action: string,
  description: string,
  onConfirm: () => void,
) => void;
const emptyCase = (): TestCase => ({ name: "", input: "", expected: "" });
function saved(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function validHeader(language: LanguageAdapter, name: string) {
  return (
    /^[\w-][\w.-]*$/.test(name) &&
    !!language.headerExtensions?.some((ext) => name.toLowerCase().endsWith(ext))
  );
}
function restore(
  language: LanguageAdapter,
  problem: Problem,
  key: string,
  starter: string,
): Draft {
  try {
    const stored =
      saved(key) ??
      (language.id === "cpp17"
        ? saved(`casebench.v2.${problem.id}.cpp17-gcc`)
        : null);
    const value = JSON.parse(stored ?? "null") as Draft | null;
    if (
      value &&
      typeof value.files?.[language.entryFile] === "string" &&
      Object.entries(value.files).every(
        ([k, v]) =>
          (k === language.entryFile || validHeader(language, k)) &&
          typeof v === "string",
      ) &&
      Array.isArray(value.custom) &&
      value.custom.length &&
      value.custom.every(
        (c) =>
          c && typeof c.input === "string" && typeof c.expected === "string",
      )
    )
      return value;
  } catch {
    /* Invalid or older draft. */
  }
  return {
    files: { [language.entryFile]: starter },
    custom: [emptyCase()],
  };
}

function Bench({
  problem,
  language,
  starter,
  languageSelect,
  t,
  busy,
  confirming,
  requestConfirmation,
  submit,
}: {
  problem: Problem;
  language: LanguageAdapter;
  starter: string;
  languageSelect: ReactNode;
  t: Labels;
  busy: boolean;
  confirming: boolean;
  requestConfirmation: RequestConfirmation;
  submit: (files: SourceFiles, group: CaseGroup, cases: JudgeCase[]) => void;
}) {
  const key = `casebench.v2.${problem.id}.${language.id}`;
  const [draft, setDraft] = useState(
    () => unsavedDrafts.get(key) ?? restore(language, problem, key, starter),
  );
  const [file, setFile] = useState(language.entryFile),
    [group, setGroup] = useState<"official" | "custom">("official"),
    [caseIndex, setCaseIndex] = useState(0);
  const [persisted, setPersisted] = useState(true);
  const cases = group === "official" ? problem.cases : draft.custom;
  const selected = draft.custom[caseIndex];
  const isEntry = file === language.entryFile;
  const initialSource = isEntry ? starter : "";
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(draft));
      unsavedDrafts.delete(key);
      setPersisted(true);
    } catch {
      unsavedDrafts.set(key, draft);
      setPersisted(false);
    }
  }, [key, draft]);
  const changeSource = useCallback(
    (source: string) => {
      setDraft((draft) => ({
        ...draft,
        files: { ...draft.files, [file]: source },
      }));
    },
    [file],
  );
  useEffect(() => {
    function hotkey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        if (!busy && !confirming) submit(draft.files, group, cases);
      }
    }
    // Handle Run before the editor's default Mod-Enter (insert blank line).
    document.addEventListener("keydown", hotkey, true);
    return () => document.removeEventListener("keydown", hotkey, true);
  });
  function pickGroup(next: typeof group) {
    setGroup(next);
    setCaseIndex(0);
  }
  function editCase(field: "input" | "expected", value: string) {
    setDraft({
      ...draft,
      custom: draft.custom.map((c, i) =>
        i === caseIndex ? { ...c, [field]: value } : c,
      ),
    });
  }
  return (
    <div className="workbench">
      <section className="panel source">
        <header className="panel-head">
          <h2>
            <span className="symbol" aria-hidden="true">
              &lt;/&gt;
            </span>
            {t.source}
          </h2>
          <button
            type="button"
            className="small"
            disabled={busy || draft.files[file] === initialSource}
            onClick={() =>
              requestConfirmation(
                isEntry ? t.resetSource : t.clearFile,
                isEntry ? t.confirmResetSource(file) : t.confirmClearFile(file),
                () => changeSource(initialSource),
              )
            }
          >
            {isEntry ? t.resetSource : t.clearFile}
          </button>
        </header>
        {languageSelect}
        <div className="filebar">
          <div className="tabs">
            {Object.keys(draft.files).map((name) => (
              <button
                key={name}
                aria-pressed={file === name}
                className={file === name ? "active" : ""}
                onClick={() => setFile(name)}
              >
                {name}
              </button>
            ))}
          </div>
          {file !== language.entryFile && (
            <button
              className="remove-file"
              disabled={busy}
              onClick={() => {
                const files = { ...draft.files };
                delete files[file];
                setFile(language.entryFile);
                setDraft({ ...draft, files });
              }}
            >
              {t.remove}
            </button>
          )}
        </div>
        <Editor
          key={file}
          source={draft.files[file]}
          label={language.label}
          language={language.id}
          readOnly={busy}
          change={changeSource}
        />
        {!persisted && (
          <p className="draft-error" role="alert">
            {t.unsaved}
          </p>
        )}
      </section>
      <section className="panel tests">
        <header className="panel-head">
          <h2>
            <span className="symbol" aria-hidden="true">
              ≡
            </span>
            {t.tests}
          </h2>
          <span className="count">
            {t.time} {problem.timeLimitMs / 1000} s
          </span>
        </header>
        <div className="casebar">
          <div className="tabs">
            {(["official", "custom"] as const).map((g) => (
              <button
                key={g}
                disabled={busy}
                aria-pressed={g === group}
                className={g === group ? "active" : ""}
                onClick={() => pickGroup(g)}
              >
                {t[g]}{" "}
                {g === "official" ? problem.cases.length : draft.custom.length}
              </button>
            ))}
          </div>
        </div>
        <div className="case-body">
          {group === "official" ? (
            <p>{t.allOfficial}</p>
          ) : (
            <>
              <div className="choose-case">
                <select
                  aria-label={t.case}
                  value={caseIndex}
                  onChange={(e) => setCaseIndex(Number(e.target.value))}
                >
                  {cases.map((c, i) => (
                    <option key={i} value={i}>
                      {c.name || `${t.case} ${i + 1}`}
                    </option>
                  ))}
                </select>
                <div>
                  <button
                    className="link"
                    disabled={busy}
                    onClick={() => {
                      setCaseIndex(draft.custom.length);
                      setDraft({
                        ...draft,
                        custom: [...draft.custom, emptyCase()],
                      });
                    }}
                  >
                    ＋ {t.add}
                  </button>{" "}
                  <button
                    className="link"
                    disabled={busy || cases.length === 1}
                    onClick={() => {
                      setCaseIndex(Math.min(caseIndex, cases.length - 2));
                      setDraft({
                        ...draft,
                        custom: draft.custom.filter((_, i) => i !== caseIndex),
                      });
                    }}
                  >
                    {t.remove}
                  </button>
                </div>
              </div>
              {(["input", "expected"] as const).map((field, i) => (
                <div key={field}>
                  <div className="field-head">
                    <label htmlFor={field}>{t[field]}</label>
                    <span>{i === 0 ? "stdin" : "stdout"}</span>
                  </div>
                  <textarea
                    id={field}
                    spellCheck={false}
                    readOnly={busy}
                    value={selected[field]}
                    onChange={(e) => editCase(field, e.target.value)}
                  />
                </div>
              ))}
            </>
          )}
          <div className="primary-action">
            <Button
              label={t.submit}
              aria-describedby="submission-note"
              isDisabled={busy}
              variant="primary"
              size="lg"
              onClick={() => submit(draft.files, group, cases)}
            />
            <p id="submission-note">{t.submissionNote}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
function watchLocation(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}
export function App({ catalog }: { catalog: Catalog }) {
  const [locale, setLocale] = useState<Locale>(() =>
    saved("casebench.locale") === "en" ? "en" : "ja",
  );
  const hash = useSyncExternalStore(watchLocation, () => window.location.hash);
  const [, view, routeId] = hash.slice(1).split("/");
  const historyView = view === "submissions";
  const [languageId, setLanguage] = useState(
    () => saved(languageKey) ?? languages[0].id,
  );
  const category =
    view === "problems" && routeId
      ? catalog.categories.find((c) => c.problems.some((p) => p.id === routeId))
      : undefined;
  const summary = category?.problems.find((p) => p.id === routeId);
  const language = languages.find((l) => l.id === languageId) ?? languages[0];
  useEffect(() => {
    try {
      localStorage.setItem(languageKey, language.id);
    } catch {
      /* Keep the selection for the current session when storage is unavailable. */
    }
  }, [language.id]);
  const t = copy[locale];
  const history = useSubmissions();
  const dialog = useImperativeAlertDialog();
  const { hide } = dialog;
  const requestConfirmation: RequestConfirmation = (
    action,
    description,
    onConfirm,
  ) => {
    dialog.show({
      title: action,
      description,
      actionLabel: action,
      cancelLabel: t.cancel,
      onAction: () => {
        hide();
        onConfirm();
      },
    });
  };
  function deleteSubmission(id: string) {
    requestConfirmation(t.remove, t.confirmDelete(id), () => {
      if (history.remove([id]) && historyView && routeId === id)
        window.location.hash = "/submissions";
    });
  }
  useEffect(() => {
    hide();
    window.scrollTo(0, 0);
  }, [hash, hide]);
  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      localStorage.setItem("casebench.locale", locale);
    } catch {
      /* Session-only preference. */
    }
  }, [locale]);
  const languageSelect = (
    <div className="source-controls">
      <label className="source-language">
        {t.language}
        <select
          value={language.id}
          onChange={(event) => setLanguage(event.target.value)}
        >
          {languages.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
  return (
    <Theme theme={neutralTheme}>
      <div className="app-shell">
        <header className="mast">
          <div className="bar">
            <div className="wordmark">
              <span className="mark" aria-hidden="true">
                ›_
              </span>
              Local Judge
            </div>
            <div className="top-right">
              <select
                aria-label={t.display}
                value={locale}
                onChange={(e) => setLocale(e.target.value as Locale)}
              >
                <option value="ja">日本語</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>
        </header>
        <main>
          <nav className="page-nav" aria-label={t.workspace}>
            <a
              href="#/problems"
              aria-current={
                historyView ? undefined : summary ? "location" : "page"
              }
            >
              {t.problems}
            </a>
            <a
              href="#/submissions"
              aria-current={historyView ? "page" : undefined}
            >
              {t.submissions}
            </a>
          </nav>
          {history.saveFailed && <p role="alert">{t.saveFailed}</p>}
          {history.deleteFailed && <p role="alert">{t.deleteFailed}</p>}
          {historyView ? (
            routeId ? (
              <SubmissionDetail
                key={routeId}
                s={history.items.find((s) => s.id === routeId)}
                t={t}
                locale={locale}
                progress={history.progress}
                stop={history.stop}
                onDelete={deleteSubmission}
              />
            ) : (
              <SubmissionList
                items={history.items}
                t={t}
                locale={locale}
                progress={history.progress}
                stop={history.stop}
                onDelete={deleteSubmission}
                onClear={() =>
                  requestConfirmation(
                    t.clearSubmissions,
                    t.confirmClear,
                    history.clear,
                  )
                }
              />
            )
          ) : category && summary ? (
            <ProblemPage
              key={summary.id}
              summary={summary}
              categoryTitle={category.title[locale]}
              entryFile={language.entryFile}
              languageSelect={languageSelect}
              locale={locale}
              t={t}
            >
              {(problem, starter) => (
                <Bench
                  key={language.id}
                  {...{ problem, language, starter, t }}
                  languageSelect={languageSelect}
                  busy={history.busy}
                  confirming={dialog.isOpen}
                  requestConfirmation={requestConfirmation}
                  submit={(files, group, cases) => {
                    if (history.busy) return;
                    void history.submit(problem, language, files, group, cases);
                    window.location.hash = "/submissions";
                  }}
                />
              )}
            </ProblemPage>
          ) : (
            <ProblemList
              categories={catalog.categories}
              locale={locale}
              items={history.items}
              t={t}
            />
          )}
        </main>
        <footer className="site-footer">
          <div className="footer-inner">
            <span className="footer-name">Local Judge</span>
            <a
              href="https://github.com/Hiromi-Ayase/local-judge"
              target="_blank"
              rel="noreferrer"
            >
              {t.githubRepository} <span aria-hidden="true">↗</span>
            </a>
            <a href="https://github.com/yosupo06/library-checker-problems">
              {t.problemSource} <span aria-hidden="true">↗</span>
            </a>
          </div>
        </footer>
      </div>
      {dialog.element}
    </Theme>
  );
}
