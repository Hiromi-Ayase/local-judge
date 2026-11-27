import { useEffect, useRef, useState } from "react";
import { judge } from "./judge/judge";
import {
  JudgeError,
  type CaseResult,
  type LanguageAdapter,
  type Problem,
  type Progress,
  type SourceFiles,
  type JudgeCase,
} from "./judge/types";

export type CaseGroup = "official" | "custom";
type Verdict = CaseResult["status"] | "CE" | "IE" | "WJ" | "stopped";
export interface Submission {
  id: string;
  submitted: number;
  problemId: string;
  problem: string;
  languageId: string;
  language: string;
  entryFile: string;
  files: SourceFiles;
  bytes: number;
  group: CaseGroup;
  total: number;
  verdict: Verdict;
  cases: { name: string; status: CaseResult["status"]; elapsed: number }[];
  diagnostic?: string;
}

function firstFailure(s: Submission) {
  return s.cases.find((c) => c.status !== "AC")?.status;
}

export function displayedVerdict(s: Submission): Verdict {
  return s.verdict === "WJ" ? (firstFailure(s) ?? "WJ") : s.verdict;
}

// One key per submission lets independent tabs finish without overwriting
// each other's history. Drafts use their own namespace.
const prefix = "casebench.submission.v1.";
function parseRecord(value: string | null): Submission | undefined {
  try {
    const s = JSON.parse(value ?? "null");
    if (
      s &&
      typeof s.id === "string" &&
      typeof s.submitted === "number" &&
      Array.isArray(s.cases) &&
      typeof s.files?.[s.entryFile] === "string"
    )
      return s;
  } catch {
    /* Ignore a damaged entry while keeping the rest of the history. */
  }
}
function readHistory() {
  const items: Submission[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(prefix)) {
        const entry = parseRecord(localStorage.getItem(key));
        if (entry) items.push(entry);
      }
    }
  } catch {
    /* Storage can be unavailable in private browsing. */
  }
  return items.sort((a, b) => b.submitted - a.submitted);
}
function replace(items: Submission[], submission: Submission) {
  return [submission, ...items.filter((s) => s.id !== submission.id)].sort(
    (a, b) => b.submitted - a.submitted,
  );
}

export function useSubmissions() {
  const [items, setItems] = useState(readHistory);
  const [progress, setProgress] = useState<Progress>();
  const [saveFailed, setSaveFailed] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const memoryOnly = useRef(new Set<string>());
  const active = useRef<{
    abort: AbortController;
    submission: Submission;
    discarded: boolean;
  } | null>(null);
  function save(submission: Submission) {
    try {
      localStorage.setItem(prefix + submission.id, JSON.stringify(submission));
      memoryOnly.current.delete(submission.id);
    } catch {
      setSaveFailed(true);
    }
  }
  function forget(ids?: ReadonlySet<string>) {
    const task = active.current;
    if (task && (!ids || ids.has(task.submission.id))) {
      task.discarded = true;
      task.abort.abort();
    }
    if (ids) {
      for (const id of ids) memoryOnly.current.delete(id);
    } else {
      memoryOnly.current.clear();
    }
    setItems((old) => (ids ? old.filter((s) => !ids.has(s.id)) : []));
  }

  function remove(ids: readonly string[]) {
    const deleted = new Set<string>();
    for (const id of ids) {
      try {
        if (!memoryOnly.current.has(id)) localStorage.removeItem(prefix + id);
        deleted.add(id);
      } catch {
        // Keep entries that could not be deleted available for another attempt.
      }
    }
    forget(deleted);
    const success = deleted.size === ids.length;
    setDeleteFailed(!success);
    return success;
  }

  function clear() {
    const ids = new Set(items.map((s) => s.id));
    try {
      // Include records from other tabs even if their storage event is queued.
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith(prefix)) ids.add(key.slice(prefix.length));
      }
    } catch {
      // Submissions from this session can still be cleared without storage.
    }
    return remove([...ids]);
  }

  useEffect(() => {
    function storage(event: StorageEvent) {
      if (event.storageArea !== localStorage) return;
      if (event.key === null) {
        forget();
        return;
      }
      if (!event.key.startsWith(prefix)) return;
      // Another tab may have already removed a record since this event was queued.
      const value = localStorage.getItem(event.key);
      if (value === null) {
        forget(new Set([event.key.slice(prefix.length)]));
        return;
      }
      const record = parseRecord(value);
      if (record) setItems((old) => replace(old, record));
    }
    function interrupt() {
      if (active.current && !active.current.discarded) {
        save({ ...active.current.submission, verdict: "stopped" });
        active.current.abort.abort();
      }
    }
    window.addEventListener("storage", storage);
    window.addEventListener("pagehide", interrupt);
    return () => {
      window.removeEventListener("storage", storage);
      window.removeEventListener("pagehide", interrupt);
      interrupt();
    };
  }, []);

  async function submit(
    problem: Problem,
    language: LanguageAdapter,
    files: SourceFiles,
    group: CaseGroup,
    cases: JudgeCase[],
  ) {
    if (active.current) return;
    const submission: Submission = {
      id: Array.from(crypto.getRandomValues(new Uint32Array(2)), (v) =>
        v.toString(16).padStart(8, "0"),
      ).join(""),
      submitted: Date.now(),
      problemId: problem.id,
      problem: problem.title,
      languageId: language.id,
      language: language.label,
      entryFile: language.entryFile,
      files: { ...files },
      bytes: Object.values(files).reduce(
        (total, text) => total + new TextEncoder().encode(text).length,
        0,
      ),
      group,
      total: cases.length,
      verdict: "WJ",
      cases: [],
    };
    const task = { abort: new AbortController(), submission, discarded: false };
    memoryOnly.current.add(submission.id);
    active.current = task;
    setBusy(true);
    setProgress({ phase: "loading" });
    setItems((old) => replace(old, submission));
    try {
      await judge(
        language,
        submission.files,
        cases,
        problem.timeLimitMs,
        task.abort.signal,
        setProgress,
        (i, r) => {
          if (task.discarded) return;
          const item = {
            name: cases[i].name,
            status: r.status,
            elapsed: r.elapsed,
          };
          task.submission = {
            ...task.submission,
            cases: [...task.submission.cases, item],
          };
          const snapshot = task.submission;
          setItems((old) => replace(old, snapshot));
        },
        group === "official" ? problem.checkerPath : undefined,
      );
      task.submission = {
        ...task.submission,
        verdict: firstFailure(task.submission) ?? "AC",
      };
    } catch (error) {
      const stopped = task.abort.signal.aborted;
      task.submission = {
        ...task.submission,
        verdict: stopped
          ? "stopped"
          : error instanceof JudgeError
            ? error.verdict
            : "IE",
        diagnostic: stopped
          ? undefined
          : error instanceof Error
            ? error.message
            : String(error),
      };
    } finally {
      const result = task.submission;
      if (!task.discarded) {
        save(result);
        setItems((old) => replace(old, result));
      }
      active.current = null;
      setBusy(false);
      setProgress(undefined);
    }
  }
  return {
    items,
    submit,
    busy,
    progress,
    saveFailed,
    deleteFailed,
    remove,
    clear,
    stop: () => active.current?.abort.abort(),
  };
}
