# Demo samples

One ready-to-use input per main feature, so the demo never depends on inputs made up on the spot.
All three share one theme (auto-entrepreneurs and micro-importation), so the demo tells one
story. Every name, number and company in them is fictional.

| Feature | Input | Expected result |
|---|---|---|
| Ask a question (FR) | [`question-fr.txt`](question-fr.txt), Question mode | 1 800 000 DA per trip, at most 2 trips a month, citing **Décret exécutif n° 25-170, art. 2**. Clicking the citation opens the passage and page 7 of gazette F2025040. |
| Ask a question (AR) | [`question-ar.txt`](question-ar.txt), after switching to ع | The same answer in Arabic, citing **المرسوم التنفيذي رقم 25-170، المادة 2**. |
| Check a document | [`check-contract.docx`](check-contract.docx), attached with no instruction | **1 finding**: art. 3's 3 000 000 DA per trip is non-compliant (cap: 1 800 000 DA, **DEX 25-170, art. 2**), with a proposed correction. About 8 other requirements are listed as met. |
| Draft from a brief | [`draft-brief.txt`](draft-brief.txt), Draft mode | A service contract with an auto-entrepreneur, citing **Loi n° 22-23** (arts. 3, 7, 9, 10, 11, 13) and **Loi n° 22-24, art. 51**, with `[…]` placeholders for the facts the brief doesn't give. |

`check-contract.md` is the source of `check-contract.docx`: edit the `.md`, then run
`python samples/build_docx.py` (needs python-docx, e.g. the back-end's environment). Its only planted issue is in art. 3. Everything else matches DEX 25-170.

Last run against the back-end on 2026-12-11. The checker and the drafter call a model, so the
wording changes from run to run, but the findings and the articles cited should stay the same.
A check or a draft takes up to about 15 model calls on the shared quota, so don't loop them.
