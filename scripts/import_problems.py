"""Regenerate Local Judge's problem suites from the pinned Library Checker release.

Run with Python 3.12+, a C++17 compiler, and curl. Pass --archive to work offline.
Selection and source revision come from catalog.json. Starter programs live under library/.
"""

import argparse
import hashlib
import json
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
TOKEN_CHECKER_HASH = "6e9b1ffacf111a87c040efbccb5de2862f897c97d0618ba2dc106cc996c584ba"


def read_statement(folder: Path, info: dict, output_notes: dict) -> dict:
    payload = {"source": (folder / "task.md").read_text(), "params": info.get("params", {}), "outputNotes": output_notes}
    rendered = subprocess.run(
        ["node", Path(__file__).with_name("render-statement.mjs")],
        input=json.dumps(payload), text=True, stdout=subprocess.PIPE, check=True,
    )
    return json.loads(rendered.stdout)


def verified_bytes(path: Path, expected: str) -> bytes:
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != expected:
        raise ValueError(f"SHA-256 mismatch for {path.name}")
    return data


def write_json(path: Path, value: dict) -> None:
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def import_case(folder: Path, name: str, hashes: dict, output_dir: Path) -> dict:
    case = {"name": name}
    for directory, field in (("in", "inputPath"), ("out", "outputPath")):
        filename = f"{name}.{directory}"
        data = verified_bytes(folder / directory / filename, hashes[filename])
        relative = Path("data") / folder.name / directory / filename
        destination = output_dir / relative
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(data)
        case[field] = f"problems/{relative.as_posix()}"
    return case


def import_problem(
    upstream: Path, path: str, selection: dict, output_dir: Path, revision: str
) -> dict:
    folder = upstream / path
    problem_id = folder.name
    checker_source = folder / "checker.cpp"
    checker_hash = hashlib.sha256(checker_source.read_bytes()).hexdigest()
    with (folder / "info.toml").open("rb") as file:
        info = tomllib.load(file)
    names = [
        f"{Path(test['name']).stem}_{index:02d}"
        for test in info["tests"]
        for index in range(test["number"])
    ]
    subprocess.run([sys.executable, "generate.py", f"{path}/info.toml"], cwd=upstream, check=True)
    hashes = json.loads((folder / "hash.json").read_text(encoding="utf-8"))
    cases = [import_case(folder, name, hashes, output_dir) for name in names]
    summary = {
        "id": problem_id,
        "title": info["title"].strip(),
        "timeLimitMs": round(info["timelimit"] * 1000),
        "officialCaseCount": len(cases),
    }
    checker = {}
    if checker_hash != TOKEN_CHECKER_HASH:
        relative = Path("data", problem_id, "checker.wasm")
        subprocess.run(
            ["node", Path(__file__).with_name("compile-checker.mjs"),
             checker_source, upstream / "common/testlib.h", output_dir / relative],
            check=True,
        )
        checker["checkerPath"] = f"problems/{relative.as_posix()}"
    starter_dir = ROOT / "library" / problem_id
    starters = sorted(p.name for p in starter_dir.glob("*") if p.is_file())
    if starters:
        dest = output_dir / "data" / problem_id / "starters"
        dest.mkdir()
        for filename in starters:
            shutil.copyfile(starter_dir / filename, dest / filename)
    write_json(
        output_dir / "data" / problem_id / "problem.json",
        {
            **summary,
            **checker,
            **read_statement(folder, info, selection.get("output", {})),
            "starters": starters,
            "url": f"https://judge.yosupo.jp/problem/{problem_id}",
            "sourceUrl": f"{REPOSITORY}/tree/{revision}/{path}",
            "cases": cases,
        },
    )
    return summary


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, help="Use an already downloaded upstream tar.gz")
    args = parser.parse_args()
    manifest = json.loads((ROOT / "catalog.json").read_text(encoding="utf-8"))
    revision = manifest["revision"]
    with tempfile.TemporaryDirectory(prefix="casebench-import-") as tmp:
        work = Path(tmp)
        archive = args.archive or work / "upstream.tar.gz"
        if args.archive is None:
            url = f"https://codeload.github.com/yosupo06/library-checker-problems/tar.gz/{revision}"
            subprocess.run(
                ["curl", "--fail", "--location", "--retry", "3", "--output", str(archive), url],
                check=True,
            )
        verified_bytes(archive, manifest["archiveSha256"])
        with tarfile.open(archive, "r:gz") as source:
            source.extractall(work, filter="data")
        upstream = work / f"library-checker-problems-{revision}"
        with tempfile.TemporaryDirectory(prefix=".casebench-import-", dir=ROOT) as staging:
            stage = Path(staging) / "problems"
            stage.mkdir()
            categories = []
            for category in manifest["categories"]:
                problems = [
                    import_problem(upstream, f"{category['id']}/{p['id']}", p, stage, revision)
                    for p in category["problems"]
                ]
                categories.append({**category, "problems": problems})
            write_json(stage / "catalog.json", {"revision": revision, "categories": categories})
            shutil.copyfile(upstream / "LICENSE", stage / "LICENSE.txt")
            for name in ("NOTICE.txt", "TESTLIB-LICENSE.txt"):
                shutil.copyfile(ROOT / "vendor" / "library-checker" / name, stage / name)
            # Publish a complete tree, including deletions, only after all checks pass.
            OUTPUT_DIR.parent.mkdir(parents=True, exist_ok=True)
            backup = Path(staging) / "previous"
            if OUTPUT_DIR.exists():
                OUTPUT_DIR.rename(backup)
            try:
                stage.rename(OUTPUT_DIR)
            except OSError:
                if backup.exists():
                    backup.rename(OUTPUT_DIR)
                raise
        print(f"Imported {sum(p['officialCaseCount'] for c in categories for p in c['problems'])} verified cases from {revision}.")


if __name__ == "__main__":
    main()
