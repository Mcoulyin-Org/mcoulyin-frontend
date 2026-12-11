"""Rebuild check-contract.docx from check-contract.md (needs python-docx, MIT).

    python samples/build_docx.py
"""

import re
from pathlib import Path

from docx import Document
from docx.shared import Pt

HERE = Path(__file__).resolve().parent


def build(source: Path, target: Path) -> None:
    doc = Document()
    for line in source.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        heading = re.match(r"(#+)\s+(.*)", line)
        run = doc.add_paragraph().add_run(heading.group(2) if heading else line)
        run.bold = bool(heading)
        run.font.size = Pt(14 if heading and len(heading.group(1)) == 1 else 12 if heading else 11)
    doc.save(target)


if __name__ == "__main__":
    build(HERE / "check-contract.md", HERE / "check-contract.docx")
