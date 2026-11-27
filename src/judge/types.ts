export type SourceFiles = Record<string, string>;
export interface TestCase {
  name: string;
  input: string;
  expected: string;
}
export interface OfficialCase {
  name: string;
  inputPath: string;
  outputPath: string;
}
export type JudgeCase = TestCase | OfficialCase;
export interface ProblemSummary {
  id: string;
  title: string;
  officialCaseCount: number;
  timeLimitMs: number;
}
export interface Problem extends ProblemSummary {
  checkerPath?: string;
  starters: string[];
  statement: Record<
    "ja" | "en",
    Record<"statement" | "constraints" | "input" | "output", string>
  >;
  samples: string[];
  url: string;
  sourceUrl: string;
  cases: OfficialCase[];
}
export interface ProblemCategory {
  id: string;
  title: Record<"ja" | "en", string>;
  problems: ProblemSummary[];
}
export interface Catalog {
  revision: string;
  categories: ProblemCategory[];
}
export type RuntimeStatus = "OK" | "RE" | "TLE" | "OLE";
export interface ExecutionResult {
  status: RuntimeStatus;
  elapsed: number;
  output: string;
  stderr: string;
  message: string;
}
export interface CaseResult extends Omit<ExecutionResult, "status"> {
  status: Exclude<RuntimeStatus, "OK"> | "AC" | "WA";
}
export type Progress =
  | { phase: "loading"; percent?: number }
  | { phase: "compiling" }
  | { phase: "running"; index: number; total: number };
export interface RunLimits {
  timeMs: number;
  outputBytes: number;
}
export interface PreparedSubmission {
  runCase(
    input: string,
    limits: RunLimits,
    signal: AbortSignal,
  ): Promise<ExecutionResult>;
  dispose?(): void;
}
export interface LanguageAdapter {
  readonly id: string;
  readonly label: string;
  readonly entryFile: string;
  readonly headerExtensions?: readonly string[];
  prepare(
    files: SourceFiles,
    signal: AbortSignal,
    progress: (event: Progress) => void,
  ): Promise<PreparedSubmission>;
}
export class JudgeError extends Error {
  constructor(
    public readonly verdict: "CE" | "IE",
    message: string,
  ) {
    super(message);
  }
}
