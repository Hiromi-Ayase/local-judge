"""Sync the pinned Library Checker suites and the current starters into public/problems.

The local and CI cache contains one verified entry per problem. Use --archive
with an already downloaded upstream tar.gz to populate the cache offline.
"""

import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tarfile
import tempfile
import tomllib
from pathlib import Path


REPOSITORY = "https://github.com/yosupo06/library-checker-problems"
ROOT = Path(__file__).resolve().parents[1]
OUTPUT_DIR = ROOT / "public" / "problems"
CACHE_DIR = ROOT / ".cache" / "library-checker"
TOKEN_CHECKER_HASH = "6e9b1ffacf111a87c040efbccb5de2862f897c97d0618ba2dc106cc996c584ba"


def sha256(path: Path) -> str:
    with path.open("rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def matches_hash(path: Path, expected: str) -> bool:
    return path.is_file() and sha256(path) == expected


def write_json(path: Path, value: dict) -> None:
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def link_or_copy(source: Path, dest: Path) -> None:
    try:
        os.link(source, dest)
    except OSError:
        shutil.copyfile(source, dest)


def replace_directory(source: Path, dest: Path, backup: Path) -> None:
    if dest.exists():
        dest.rename(backup)
    try:
        source.rename(dest)
    except OSError:
        if backup.exists() and not dest.exists():
            backup.rename(dest)
        raise


def source_archive(manifest: dict, supplied: Path | None, work: Path) -> Path:
    digest = manifest["archiveSha256"]
    cached = CACHE_DIR / f"{digest}.tar.gz"
    if supplied is None and matches_hash(cached, digest):
        return cached
    download = work / "upstream.tar.gz"
    if supplied is None:
        url = f"https://codeload.github.com/yosupo06/library-checker-problems/tar.gz/{manifest['revision']}"
        subprocess.run(["curl", "--fail", "--location", "--retry", "3", "--output", str(download), url], check=True)
    else:
        shutil.copyfile(supplied, download)
    if not matches_hash(download, digest):
        raise ValueError("SHA-256 mismatch for the upstream archive")
    download.replace(cached)
    return cached


def read_statement(folder: Path, info: dict, output_notes: dict) -> dict:
    payload = {"source": (folder / "task.md").read_text(), "params": info.get("params", {}), "outputNotes": output_notes}
    rendered = subprocess.run(
        ["node", Path(__file__).with_name("render-statement.mjs")],
        input=json.dumps(payload), text=True, stdout=subprocess.PIPE, check=True,
    )
    return json.loads(rendered.stdout)


def cache_valid(entry: Path) -> bool:
    try:
        hashes = json.loads((entry / "checksums.json").read_text())
        return bool(hashes.get("problem.json")) and all(
            matches_hash(entry / name, digest) for name, digest in hashes.items()
        )
    except (OSError, ValueError, AttributeError):
        return False


def prepare_problem(upstream: Path, path: str, selection: dict, dest: Path, revision: str) -> None:
    folder = upstream / path
    problem_id = folder.name
    with (folder / "info.toml").open("rb") as file:
        info = tomllib.load(file)
    names = [f"{Path(t['name']).stem}_{i:02d}" for t in info["tests"] for i in range(t["number"])]
    official = json.loads((folder / "hash.json").read_text())
    hashes = {f"{ext}/{name}.{ext}": official[f"{name}.{ext}"] for name in names for ext in ("in", "out")}
    # An installation predating this cache may already have the exact official cases.
    existing = OUTPUT_DIR / "data" / problem_id
    if all(matches_hash(existing / name, digest) for name, digest in hashes.items()):
        print(f"  Reusing verified input/output: {problem_id}", flush=True)
        case_source = existing
    else:
        print(f"  Generating official cases: {problem_id}", flush=True)
        subprocess.run([sys.executable, "generate.py", f"{path}/info.toml"], cwd=upstream, check=True)
        case_source = folder
    dest.mkdir()
    for ext in ("in", "out"):
        (dest / ext).mkdir()
    for name, digest in hashes.items():
        if case_source == folder and not matches_hash(folder / name, digest):
            raise ValueError(f"SHA-256 mismatch for {path}/{name}")
        link_or_copy(case_source / name, dest / name)

    prefix = f"problems/data/{problem_id}"
    checker = {}
    if sha256(folder / "checker.cpp") != TOKEN_CHECKER_HASH:
        print(f"  Compiling the official checker to WebAssembly: {problem_id}", flush=True)
        subprocess.run(
            ["node", Path(__file__).with_name("compile-checker.mjs"), folder / "checker.cpp",
             upstream / "common/testlib.h", dest / "checker.wasm"],
            check=True,
        )
        hashes["checker.wasm"] = sha256(dest / "checker.wasm")
        checker["checkerPath"] = f"{prefix}/checker.wasm"

    write_json(dest / "problem.json", {
        "id": problem_id,
        "title": info["title"].strip(),
        "timeLimitMs": round(info["timelimit"] * 1000),
        "officialCaseCount": len(names),
        **checker,
        **read_statement(folder, info, selection.get("output", {})),
        "url": f"https://judge.yosupo.jp/problem/{problem_id}",
        "sourceUrl": f"{REPOSITORY}/tree/{revision}/{path}",
        "cases": [{"name": n, "inputPath": f"{prefix}/in/{n}.in", "outputPath": f"{prefix}/out/{n}.out"} for n in names],
    })
    hashes["problem.json"] = sha256(dest / "problem.json")
    write_json(dest / "checksums.json", hashes)


def publish_problem(entry: Path, dest: Path) -> dict:
    metadata = json.loads((entry / "problem.json").read_text())
    dest.mkdir(parents=True)
    for ext in ("in", "out"):
        shutil.copytree(entry / ext, dest / ext, copy_function=link_or_copy)
    if "checkerPath" in metadata:
        link_or_copy(entry / "checker.wasm", dest / "checker.wasm")
    starter_dir = ROOT / "library" / metadata["id"]
    starters = sorted(p.name for p in starter_dir.glob("*") if p.is_file())
    if starters:
        (dest / "starters").mkdir()
        for filename in starters:
            shutil.copyfile(starter_dir / filename, dest / "starters" / filename)
    write_json(dest / "problem.json", {**metadata, "starters": starters})
    return {key: metadata[key] for key in ("id", "title", "timeLimitMs", "officialCaseCount")}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, help="Use an already downloaded upstream tar.gz")
    args = parser.parse_args()
    manifest = json.loads((ROOT / "catalog.json").read_text(encoding="utf-8"))
    revision = manifest["revision"]
    # These inputs affect all prepared problems. Category titles, ordering and
    # starter code only affect publication and are deliberately outside the key.
    build_key = [revision, manifest["archiveSha256"], *(
        sha256(ROOT / name) for name in (
            "scripts/import_problems.py", "scripts/compile-checker.mjs", "scripts/render-statement.mjs", "pnpm-lock.yaml",
        )
    )]
    total = sum(len(c["problems"]) for c in manifest["categories"])
    prepared = reused = 0
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".casebench-import-", dir=ROOT) as tmp:
        work = Path(tmp)
        archive = source_archive(manifest, args.archive, work)
        upstream = work / f"library-checker-problems-{revision}"
        stage = work / "problems"
        stage.mkdir()
        categories = []
        with tarfile.open(archive, "r:gz") as source:
            license_file = source.extractfile(f"{upstream.name}/LICENSE")
            (stage / "LICENSE.txt").write_bytes(license_file.read())
            for category in manifest["categories"]:
                summaries = []
                for spec in category["problems"]:
                    path = f"{category['id']}/{spec['id']}"
                    key = hashlib.sha256(json.dumps([build_key, path, spec], sort_keys=True).encode()).hexdigest()
                    entry = CACHE_DIR / key
                    print(f"[{prepared + reused + 1}/{total}] {path}", flush=True)
                    if cache_valid(entry):
                        reused += 1
                    else:
                        if not upstream.exists():
                            source.extractall(work, filter="data")
                        fresh = work / "entry"
                        prepare_problem(upstream, path, spec, fresh, revision)
                        replace_directory(fresh, entry, work / f"invalid-{key}")
                        prepared += 1
                    summaries.append(publish_problem(entry, stage / "data" / spec["id"]))
                categories.append({**category, "problems": summaries})

        write_json(stage / "catalog.json", {"revision": revision, "categories": categories})
        for name in ("NOTICE.txt", "TESTLIB-LICENSE.txt"):
            shutil.copyfile(ROOT / "vendor" / "library-checker" / name, stage / name)
        OUTPUT_DIR.parent.mkdir(parents=True, exist_ok=True)
        replace_directory(stage, OUTPUT_DIR, work / "previous")
    print(f"Synced {total} problems: {reused} cached, {prepared} prepared.")


if __name__ == "__main__":
    main()
