# BridgeFinder final report

`latex/main.tex` is the CS 470 final report in ACM format (`acmart`, `sigconf`). It is due Wednesday, December 9, 2026, at 5:00 pm. It should run 10 to 12 pages plus references.

## Build

From `final/latex`:

```bash
pdflatex main.tex
bibtex main
pdflatex main.tex
pdflatex main.tex
```

The folder is self-contained (`main.tex`, `references.bib`, `figures/`). `bridgefinder-final-overleaf.zip` holds exactly those files: in Overleaf, choose New Project, then Upload Project, and compile with pdfLaTeX. The preamble avoids redefining sections or line spacing, which newer acmart versions on Overleaf reject, and every figure has a `\Description`.

## Before submitting

1. Every number in the paper is final. The study section is checked against `prototype/results/study_summary.json`, which holds aggregates only. To regenerate it from the private answers, run:
   ```bash
   python prototype/study/import_answers.py replies/*.txt --out /private/folder
   python prototype/study/summarize_study.py --quick /private/folder/quick_sessions.json --full /private/folder/sessions.json
   ```
   Never commit participant answers.
2. Check the AI Use and Contributions sections. They are your own statements.
3. Run the tests from the repository root:
   ```bash
   python -m unittest discover -s prototype/tests -v
   ```
   `test_final_consistency.py` fails if any number in the paper's tables, figures or quoted comparisons drifts from `prototype/results/final_analysis.json` or `final_example.json`.

## Where the numbers come from

| Paper section | Result file | Script |
|---|---|---|
| Training-graph table, Sections 3.4 and 3.5 | `results/network_stats.json`, `results/backtest_results_scaled.json` | `network_stats.py`, `backtest.py` |
| Community table, Section 3.2 | `results/final_analysis.json` → `communities` | `final_analysis.py --part communities` |
| Historical results table, Section 6.1 | `results/final_analysis.json` → `ranking` | `final_analysis.py --part ranking` |
| Validation figure, Section 6.2 | `results/final_analysis.json` → `validation` | `final_analysis.py --part validate` |
| Worked-example table, Section 6.1 | `results/final_example.json` | `final_example.py` |
| Student study table and Section 6.3 | `results/study_summary.json` | `study/summarize_study.py` |

Every result file has a manifest with hashes of the dataset and the code that produced it. `final_analysis.py` never changes the deployed model, app or study cards. Running all its parts takes about 20 minutes on four cores.

## Style

The style rules carry over from the midterm (`midterm/review/rewrite-guide.md`):
- plain "we"-led prose, with no colons, semicolons or em dashes in authored text
- P@10 is the headline historical metric
- never invent participant details
- keep "approved of the app" for round 2
