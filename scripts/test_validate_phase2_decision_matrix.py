import tempfile
import unittest
from pathlib import Path

from validate_phase2_decision_matrix import read_decisions, read_matrix


class DecisionMatrixValidatorTests(unittest.TestCase):
    def write_fixture(self, directory: str, name: str, content: str) -> Path:
        path = Path(directory) / name
        path.write_text(content, encoding="utf-8")
        return path

    def test_reads_open_and_closed_decisions(self):
        with tempfile.TemporaryDirectory() as directory:
            path = self.write_fixture(
                directory,
                "DECISION_LOG.md",
                "| ID | Decision | Status | Note |\n"
                "|---|---|---|---|\n"
                "| D-001 | Closed | معتمد | done |\n"
                "| D-002 | Open | مفتوح — يمنع التنفيذ | pending |\n",
            )
            known, opened, errors = read_decisions(path)
            self.assertEqual(known, {"D-001", "D-002"})
            self.assertEqual(opened, {"D-002"})
            self.assertEqual(errors, [])

    def test_rejects_duplicate_decision_ids(self):
        with tempfile.TemporaryDirectory() as directory:
            path = self.write_fixture(
                directory,
                "DECISION_LOG.md",
                "| ID | Decision | Status | Note |\n"
                "|---|---|---|---|\n"
                "| D-001 | First | معتمد | one |\n"
                "| D-001 | Duplicate | مفتوح | two |\n",
            )
            _, _, errors = read_decisions(path)
            self.assertTrue(any("Duplicate decision IDs" in error for error in errors))

    def test_reads_only_blocking_matrix_rows(self):
        with tempfile.TemporaryDirectory() as directory:
            path = self.write_fixture(
                directory,
                "MATRIX.md",
                "# Matrix\n\n"
                "## 2. Blocking decision clusters\n"
                "| Cluster | Open decision IDs | Scope |\n"
                "|---|---|---|\n"
                "| Requests | D-018, D-019 | rules |\n\n"
                "## 3. Dependencies\n"
                "A reference to D-099 here is explanatory only.\n",
            )
            references, errors = read_matrix(path)
            self.assertEqual(references, {"D-018", "D-019"})
            self.assertEqual(errors, [])


if __name__ == "__main__":
    unittest.main()
