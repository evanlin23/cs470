"""Aggregate the student study for the final report, without any participant-level data.

Reads the private outputs of import_answers.py and writes results/study_summary.json,
which holds only counts, means and test results: no participant IDs, no free text,
no per-person answers. The paper's study numbers are checked against this file.

    python prototype/study/summarize_study.py --quick /private/quick_sessions.json \
        --full /private/sessions.json --out prototype/results/study_summary.json
"""
import argparse
from collections import Counter
import importlib.util
import json
from pathlib import Path
import statistics

STUDY = Path(__file__).resolve().parent
AREAS = {'A5087114395': 'computing', 'A5067579128': 'nutrition', 'A5053142246': 'public health',
         'A5074295593': 'crops and bioenergy', 'A5045551635': 'materials'}


def load(name):
    spec = importlib.util.spec_from_file_location(name, STUDY/f'{name}.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def area(session):
    return AREAS.get(session['seed_id'].rsplit('/', 1)[-1], 'other')


def strip(result):
    """Drop participant identities from an analyzer result."""
    result = dict(result)
    result['excluded'] = [entry['reason'] for entry in result.get('excluded', [])]
    result.pop('background', None)
    return result


def summarize(quick, full, keys, features):
    q, f = load('analyze_quick'), load('analyze_study')
    out = {'note': 'Aggregates only. Participant answers stay outside the repository.'}
    out['one_minute'] = {
        'n': len(quick), 'by_build': dict(Counter(s['build_id'] for s in quick)),
        'levels': dict(Counter((s.get('background') or {}).get('level') for s in quick)),
        'areas': dict(Counter(area(s) for s in quick)),
        'knew_anyone': sum(any(r['knew'] for r in s['ratings']) for s in quick),
        'opened_optional_app': sum(bool(s.get('app')) for s in quick),
        'analysis': strip(q.analyze(quick, keys, features)),
    }
    fast = [s for s in quick if (s.get('seconds') or 0) < 20]
    out['one_minute']['sensitivity_without_under_20_seconds'] = {
        'removed': len(fast), 'analysis': strip(q.analyze([s for s in quick if s not in fast], keys, features))}
    long_result = f.analyze(full, keys)
    included = {s['participant_id'] for s in full}
    long_result.update(f.self_guided_summary(full, included))
    long_result['topic_overlap_check'] = f.topic_overlap_check(full, keys, features, included)
    out['long'] = {
        'n': len(full), 'by_build': dict(Counter(s['build_id'] for s in full)),
        'levels': dict(Counter((s.get('background') or {}).get('level') for s in full)),
        'areas': dict(Counter(area(s) for s in full)),
        'sus_scores': sorted(f.sus_score(s['sus']) for s in full),
        'analysis': strip(long_result),
    }
    out['card_raters_total'] = len(quick) + len(full)
    return out


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--quick', required=True)
    parser.add_argument('--full', required=True)
    parser.add_argument('--keys', default=str(STUDY/'truth_keys.json'))
    parser.add_argument('--card-features', default=str(STUDY/'card_features.json'))
    parser.add_argument('--out', default=str(STUDY.parent/'results'/'study_summary.json'))
    args = parser.parse_args()
    read = lambda path: json.loads(Path(path).read_text())
    summary = summarize(read(args.quick), read(args.full), read(args.keys), read(args.card_features))
    text = json.dumps(summary, indent=2, allow_nan=False)
    for session in read(args.quick) + read(args.full):
        if session['participant_id'] in text:
            raise SystemExit('Refusing to write: a participant ID would appear in the summary')
    Path(args.out).write_text(text + '\n')
    print(f'Wrote {args.out}')


if __name__ == '__main__':
    main()
