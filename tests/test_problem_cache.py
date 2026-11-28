import hashlib
import io
import json
import shutil
import sys
import tarfile
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

from scripts import import_problems as sync


class ProblemCacheTest(unittest.TestCase):
    def test_catalog_growth_and_starter_edits_reuse_verified_problems(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            cache = root / "cache"
            output = root / "public/problems"
            upstream = root / "library-checker-problems-fixture"
            upstream.mkdir()
            (upstream / "LICENSE").write_text("license")
            # Tiny standalone generator so the test runs without the upstream download or g++.
            (upstream / "generate.py").write_text(
                "from pathlib import Path\nimport sys\n"
                "problem = Path(sys.argv[1]).parent\n"
                "for ext in ('in', 'out'):\n"
                "    (problem / ext).mkdir()\n"
                "    (problem / ext / ('example_00.' + ext)).write_bytes(b'1')\n"
            )
            for name in ("first", "second"):
                folder = upstream / "sample" / name
                folder.mkdir(parents=True)
                (folder / "info.toml").write_text(
                    f'title="{name}"\ntimelimit=1\n[[tests]]\nname="example.in"\nnumber=1\n'
                )
                (folder / "checker.cpp").write_bytes(b"token checker")
                sync.write_json(folder / "hash.json", {
                    f"example_00.{ext}": hashlib.sha256(b"1").hexdigest() for ext in ("in", "out")
                })
            archive = root / "fixture.tar.gz"
            with tarfile.open(archive, "w:gz") as f:
                f.add(upstream, arcname=upstream.name)
            shutil.copytree(sync.ROOT / "scripts", root / "scripts", ignore=shutil.ignore_patterns("__pycache__"))
            shutil.copyfile(sync.ROOT / "pnpm-lock.yaml", root / "pnpm-lock.yaml")
            shutil.copytree(sync.ROOT / "vendor/library-checker", root / "vendor/library-checker")
            library = root / "library/first"
            library.mkdir(parents=True)
            (library / "main.cpp").write_text("old")
            (library / "main.py").write_text("old")
            specs = [{"id": "first"}]
            manifest = {
                "revision": "fixture", "archiveSha256": sync.sha256(archive),
                "categories": [{"id": "sample", "problems": specs}],
            }

            def run(*args):
                sync.write_json(root / "catalog.json", manifest)
                with patch.object(sys, "argv", ["sync", *args]), redirect_stdout(io.StringIO()) as log:
                    sync.main()
                return log.getvalue()

            with patch.multiple(sync, ROOT=root, CACHE_DIR=cache, OUTPUT_DIR=output,
                                TOKEN_CHECKER_HASH=hashlib.sha256(b"token checker").hexdigest()), \
                 patch.object(sync, "read_statement", return_value={}):
                self.assertIn("0 cached, 1 prepared", run("--archive", str(archive)))
                shutil.rmtree(output)  # Fresh checkout with only the CI cache restored.
                specs.append({"id": "second"})
                (library / "main.cpp").write_text("new")
                (library / "main.py").unlink()
                log = run()
                self.assertIn("1 cached, 1 prepared", log)
                self.assertIn("Generating official cases: second", log)
                self.assertNotIn("Generating official cases: first", log)
                dest = output / "data/first"
                self.assertEqual((dest / "starters/main.cpp").read_text(), "new")
                self.assertEqual(json.loads((dest / "problem.json").read_text())["starters"], ["main.cpp"])
                self.assertFalse((dest / "starters/main.py").exists())
                with patch.object(sync.subprocess, "run", side_effect=AssertionError("unexpected rebuild")):
                    self.assertIn("2 cached, 0 prepared", run())
                (dest / "in/example_00.in").write_bytes(b"damaged")
                entry = next(p.parent for p in cache.glob("*/problem.json") if json.loads(p.read_text())["id"] == "first")
                (entry / "in/example_00.in").write_bytes(b"damaged")
                self.assertIn("1 cached, 1 prepared", run())
                self.assertEqual((dest / "in/example_00.in").read_bytes(), b"1")
