"""Kata's correctXapiResponsesPattern / xapiInteractionComponents built by Kata's rule from a metadata question.
  python patterns-by-rule.py check <metadata dir> <kata raw unit json>   -> rebuild each question, compare with Kata
  python patterns-by-rule.py write <metadata dir>                         -> write both fields after correctAnswers
"""
import json, sys, glob, os
sys.stdout.reconfigure(encoding='utf-8')
F = ('correctXapiResponsesPattern', 'xapiInteractionComponents')
def comp(xs): return [{'id': x, 'description': x} for x in xs]
def build(q):
    t, a, c = q['questionType'], q.get('answers'), q.get('correctAnswers') or []
    if t == 'true-false': return [c[0]], None
    if t in ('choice', 'sequencing'): return ['[,]'.join(c)], {'choices': comp(a)}
    if t == 'matching': return ['[,]'.join(p['source'] + '[.]' + p['target'] for p in c)], {'source': comp(a['source']), 'target': comp(a['target'])}
    # 22.12.26, the two types of intro-func-04 that this tool did not know (rebuilt from Kata's Hebrew record)
    if t == 'numeric': return [str(c[0])], None
    if t == 'performance': return ['[,]'.join(s['stepId'] + '[.]' + s['response'] for s in c)], {'steps': [{'id': s['stepId'], 'description': None} for s in c]}
    raise SystemExit('unknown type ' + t)
def qs(meta):
    for s in meta.get('subContent') or []:
        for q in s.get('questions') or []: yield q
mode, d = sys.argv[1], sys.argv[2]
if mode == 'check':
    K = {}
    for c in json.load(open(sys.argv[3], encoding='utf-8'))['components']:
        for q in qs(c): K[q['questionId'].rstrip('/')] = q
    ok = bad = 0
    for f in sorted(glob.glob(os.path.join(d, '*-0?.json'))):
        for q in qs(json.load(open(f, encoding='utf-8'))):
            k = K[q['questionId'].rstrip('/')]; p, x = build(q)
            same = p == k.get('correctXapiResponsesPattern') and x == k.get('xapiInteractionComponents') and ('xapiInteractionComponents' in k)
            ok += same; bad += not same
            if not same: print('DIFF', q['questionId'][-12:], p, k.get('correctXapiResponsesPattern'))
    print(f'rebuilt {ok}/{ok+bad} byte-identical to Kata')
else:
    n = 0
    for f in sorted(glob.glob(os.path.join(d, '*-0?.json'))):
        raw = open(f, encoding='utf-8', newline='').read(); m = json.loads(raw)
        for s in m.get('subContent') or []:
            out = []
            for q in s.get('questions') or []:
                p, x = build(q); new = {}
                for k, v in q.items():
                    if k in F: continue
                    new[k] = v
                    if k == 'correctAnswers': new[F[0]] = p; new[F[1]] = x
                out.append(new); n += 1
            if 'questions' in s and s['questions']: s['questions'] = out
        txt = json.dumps(m, ensure_ascii=False, indent=2) + ('\n' if raw.endswith('\n') else '')
        open(f, 'w', encoding='utf-8', newline='').write(txt)
    print('questions written', n)
