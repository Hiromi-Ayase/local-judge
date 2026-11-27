import type { Problem } from "./judge/types";

function directory(id: string) {
  return `problems/data/${encodeURIComponent(id)}`;
}

async function fetchAsset(path: string, signal: AbortSignal) {
  const response = await fetch(`${import.meta.env.BASE_URL}${path}`, {
    signal,
  });
  if (!response.ok)
    throw Error(`Cannot load ${path} (HTTP ${response.status}).`);
  return response;
}

export async function loadProblem(
  id: string,
  signal: AbortSignal,
): Promise<Problem> {
  const response = await fetchAsset(`${directory(id)}/problem.json`, signal);
  const problem: Problem = await response.json();
  if (problem.id !== id) throw Error(`Unexpected problem ID for ${id}.`);
  return problem;
}

export async function loadStarter(
  problem: Problem,
  entryFile: string,
  signal: AbortSignal,
) {
  if (!problem.starters.includes(entryFile)) return "";
  const response = await fetchAsset(
    `${directory(problem.id)}/starters/${encodeURIComponent(entryFile)}`,
    signal,
  );
  return response.text();
}
