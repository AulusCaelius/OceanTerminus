"""Summarize source bytes from the Git index, independently of GitHub's cached chart."""
from collections import defaultdict
from pathlib import Path
from subprocess import check_output

root = Path(__file__).resolve().parents[1]
languages = {'.ts': 'TypeScript', '.mjs': 'JavaScript', '.py': 'Python',
             '.cpp': 'C++', '.glsl': 'GLSL', '.html': 'HTML', '.css': 'CSS',
             '.sh': 'Shell', '.command': 'Shell'}
groups = defaultdict(list)
entries = check_output(['git', 'ls-files', '--stage', '-z'], cwd=root)
for entry in entries.split(b'\0'):
    if not entry:
        continue
    info, name = entry.split(b'\t', 1)
    filename = name.decode()
    lang = languages.get(Path(filename).suffix)
    if not lang or filename == 'realtime/src/world/houses.ts':
        continue
    oid = info.split()[1].decode()
    groups[lang].append(oid)
oids = [oid for group in groups.values() for oid in group]
sizes = check_output(['git', 'cat-file', '--batch-check=%(objectname) %(objectsize)'],
                     input=''.join(oid + '\n' for oid in oids).encode(), cwd=root)
lookup = dict(line.split() for line in sizes.decode().splitlines())
counts = {lang: sum(int(lookup[oid]) for oid in group) for lang, group in groups.items()}
print('| Language | Files | Bytes | Share |')
print('|---|---:|---:|---:|')
for lang in sorted(counts, key=counts.get, reverse=True):
    size = counts[lang]
    print(f'| {lang} | {len(groups[lang])} | {size:,} | {size/sum(counts.values()):.1%} |')
