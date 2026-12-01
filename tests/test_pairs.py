import json
from pathlib import Path
import subprocess
import unittest


PROJECT = Path(__file__).resolve().parents[1]


class CandidatePathsTestCase(unittest.TestCase):
    root = PROJECT / "example-project"

    def file(self, *parts):
        return str(self.root.joinpath(*parts))

    def candidates(self, file_path, workspace_root=None):
        request = {"filePath": str(file_path), "workspaceRoot": workspace_root}
        result = subprocess.run(
            ["node", str(PROJECT / "test" / "pairs_bridge.js")],
            input=json.dumps(request, ensure_ascii=False),
            capture_output=True,
            text=True,
            encoding="utf-8",
            check=True,
            timeout=10,
            cwd=PROJECT,
        )
        return json.loads(result.stdout)

    def test_source_finds_headers(self):
        self.assertEqual(self.candidates(self.file("main.cpp")), [
            self.file("main.h"), self.file("main.hpp"),
            self.file("main.hh"), self.file("main.hxx"),
        ])

    def test_header_finds_sources(self):
        self.assertEqual(self.candidates(self.file("main.hpp")), [
            self.file("main.cpp"), self.file("main.cc"),
            self.file("main.cxx"), self.file("main.c"),
        ])

    def test_nested_src_mirrors_to_include(self):
        self.assertEqual(
            self.candidates(self.file("src", "math", "vector.cpp"), str(self.root)),
            [self.file("src", "math", "vector.h"),
             self.file("src", "math", "vector.hpp"),
             self.file("src", "math", "vector.hh"),
             self.file("src", "math", "vector.hxx"),
             self.file("include", "math", "vector.h"),
             self.file("include", "math", "vector.hpp"),
             self.file("include", "math", "vector.hh"),
             self.file("include", "math", "vector.hxx")],
        )

    def test_include_mirrors_to_src(self):
        self.assertEqual(
            self.candidates(self.file("include", "math", "vector.hxx"), str(self.root)),
            [self.file("include", "math", "vector.cpp"),
             self.file("include", "math", "vector.cc"),
             self.file("include", "math", "vector.cxx"),
             self.file("include", "math", "vector.c"),
             self.file("src", "math", "vector.cpp"),
             self.file("src", "math", "vector.cc"),
             self.file("src", "math", "vector.cxx"),
             self.file("src", "math", "vector.c")],
        )

    def test_unsupported_types_have_no_candidates(self):
        for name in ["main.py", "README.md", "main", ".gitignore"]:
            with self.subTest(name=name):
                self.assertEqual(self.candidates(self.file(name), str(self.root)), [])

    def test_uppercase_source_extension(self):
        self.assertEqual(self.candidates(self.file("MAIN.CPP")), [
            self.file("MAIN.h"), self.file("MAIN.hpp"),
            self.file("MAIN.hh"), self.file("MAIN.hxx"),
        ])

    def test_multiple_dots_in_name(self):
        self.assertEqual(self.candidates(self.file("data.reader.cpp")), [
            self.file("data.reader.h"), self.file("data.reader.hpp"),
            self.file("data.reader.hh"), self.file("data.reader.hxx"),
        ])

    def test_spaces_and_cyrillic_in_path(self):
        root = PROJECT / "Пример проекта"
        self.assertEqual(
            self.candidates(root / "src" / "число.cpp", str(root)),
            [str(root / folder / name)
             for folder in ["src", "include"]
             for name in ["число.h", "число.hpp", "число.hh", "число.hxx"]],
        )

    def test_file_outside_workspace_has_only_local_candidates(self):
        source = PROJECT / "other" / "src" / "main.cpp"
        self.assertEqual(self.candidates(source, str(self.root)), [
            str(source.with_suffix(".h")), str(source.with_suffix(".hpp")),
            str(source.with_suffix(".hh")), str(source.with_suffix(".hxx")),
        ])

    def test_src_inside_vendor_is_not_root_src(self):
        self.assertEqual(
            self.candidates(self.file("vendor", "src", "main.cpp"), str(self.root)),
            [self.file("vendor", "src", "main.h"),
             self.file("vendor", "src", "main.hpp"),
             self.file("vendor", "src", "main.hh"),
             self.file("vendor", "src", "main.hxx")],
        )

    def test_no_workspace_uses_local_folder(self):
        self.assertEqual(self.candidates(self.file("src", "main.cpp")), [
            self.file("src", "main.h"), self.file("src", "main.hpp"),
            self.file("src", "main.hh"), self.file("src", "main.hxx"),
        ])

    def test_all_source_extensions(self):
        for suffix in [".c", ".cc", ".cpp", ".cxx"]:
            with self.subTest(suffix=suffix):
                self.assertEqual(self.candidates(self.file("sample" + suffix)), [
                    self.file("sample.h"), self.file("sample.hpp"),
                    self.file("sample.hh"), self.file("sample.hxx"),
                ])

    def test_all_header_extensions(self):
        for suffix in [".h", ".hh", ".hpp", ".hxx"]:
            with self.subTest(suffix=suffix):
                self.assertEqual(self.candidates(self.file("sample" + suffix)), [
                    self.file("sample.cpp"), self.file("sample.cc"),
                    self.file("sample.cxx"), self.file("sample.c"),
                ])


if __name__ == "__main__":
    unittest.main()
