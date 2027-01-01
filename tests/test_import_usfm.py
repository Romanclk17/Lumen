import tempfile, unittest
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from import_usfm import parse_usfm, clean_inline

class ImportTests(unittest.TestCase):
    def test_basic_usfm(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"GEN.usfm"
            p.write_text("\\id GEN\n\\c 1\n\\p\n\\v 1 En el principio crió Dios los cielos y la tierra.\n\\v 2 Y la tierra estaba desordenada.\n",encoding="utf-8")
            bid, chapters=parse_usfm(p)
            self.assertEqual(bid,"GEN")
            self.assertEqual(chapters[1][0]["text"],"En el principio crió Dios los cielos y la tierra.")
            self.assertEqual(chapters[1][1]["verse"],"2")
    def test_inline_markers(self):
        self.assertEqual(clean_inline("Dijo \\add Dios\\add* y hubo luz."),"Dijo Dios y hubo luz.")

    def test_nested_markers(self):
        self.assertEqual(clean_inline("La gloria \\+w de su vestido\\+w* son."),"La gloria de su vestido son.")

if __name__ == "__main__":
    unittest.main()
