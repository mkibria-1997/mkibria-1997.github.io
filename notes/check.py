"""Checks the weekly note files and rebuilds notes/index.json.
Run from the main folder of the website: python3 notes/check.py"""
import datetime as dt
import json
import pathlib
import re
import sys

READ = {'must', 'skim', 'figures', 'methods', 'data', 'abstract', 'background'}
PAPER = {'title', 'doi', 'author', 'journal', 'published', 'topics', 'read', 'found', 'title_only', 'added'}
NEWS = {'date', 'topic', 'place', 'headline', 'text', 'source', 'url'}
TOPICS = {'Heat and cold', 'Storms and floods', 'El Niño and La Niña', 'Ocean and ice', 'Air quality and dust',
          'Drought, crops and water', 'Data centers', 'Cities and people', 'Climate record'}

folder = pathlib.Path(__file__).parent
problems, seen, weeks = [], {}, []
for path in sorted(folder.glob('20*.json')):
    week = json.loads(path.read_text(encoding='utf-8'))
    name = path.stem
    weeks.append(name)

    def bad(text):
        problems.append(f'{name}: {text}')

    if week['week_ending'] != name or dt.date.fromisoformat(name).weekday() != 4:
        bad('the file name must be the Friday in week_ending')
    if week['closed'] and not week['brief']:
        bad('a closed week needs a brief')
    for paper in week['papers']:
        if set(paper) - {'auto'} != PAPER:
            bad(f"wrong fields: {paper.get('title')}")
        if paper['read'] not in READ:
            bad(f"unknown reading suggestion: {paper['read']}")
        if paper['doi'] != paper['doi'].lower() or not re.match(r'10\.\d+/\S+$', paper['doi']):
            bad(f"doi looks wrong: {paper['doi']}")
        if paper['doi'] in seen:
            bad(f"{paper['doi']} is already in {seen[paper['doi']]}")
        seen[paper['doi']] = name
    for item in week['news']:
        if set(item) - {'auto'} != NEWS:
            bad(f"wrong fields: {item.get('headline')}")
        if item['topic'] not in TOPICS:
            bad(f"unknown topic: {item['topic']}")
        if not item['url'].startswith('https://'):
            bad(f"link must start with https: {item['url']}")
        dt.date.fromisoformat(item['date'])

if problems:
    sys.exit('\n'.join(problems))
(folder / 'index.json').write_text(json.dumps({'weeks': weeks[::-1]}, indent=1) + '\n', encoding='utf-8')
print(f'OK: {len(weeks)} weeks, {len(seen)} papers')
