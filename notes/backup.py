"""Free backup for the Field Notes page. It needs no Claude and no payment.

It sleeps while Claude is working. Every Claude run writes today's date in notes/status.json.
If that date is more than WAIT_DAYS old, this program wakes up and collects papers and news by itself.
When Claude starts again, the date becomes new and this program goes back to sleep.
GitHub starts it every day (see .github/workflows/backup.yml).

Steps
1. Decide: sleep or work
2. Find new papers in Crossref with keywords
3. Find news headlines in free news feeds with keywords
4. Save them in the file of this week, and close weeks that have ended

Try it without saving anything: python3 notes/backup.py --test
"""
import collections
import datetime as dt
import email.utils
import html
import json
import pathlib
import re
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
import zoneinfo

# ---------------------------------------------------------------- SETTINGS YOU CAN CHANGE

MODE = 'auto'          # 'auto' = work only when Claude has stopped, 'on' = always work, 'off' = never work
WAIT_DAYS = 7          # how many days without Claude before the backup starts
LOOK_BACK_DAYS = 10    # how far back to look for papers and news
PAPERS_A_DAY = 4
NEWS_A_DAY = 4

# Journals: name and ISSN
JOURNALS = {
    'Geophysical Research Letters': '1944-8007', 'JGR: Atmospheres': '2169-8996',
    'Atmospheric Chemistry and Physics': '1680-7324', 'Communications Earth & Environment': '2662-4435',
    'Environmental Research Letters': '1748-9326', 'npj Climate and Atmospheric Science': '2397-3722',
    "Earth's Future": '2328-4277', 'Aeolian Research': '1875-9637', 'Atmospheric Environment': '1352-2310',
    'Geoscientific Model Development': '1991-9603', 'Weather and Climate Extremes': '2212-0947',
    'Journal of Climate': '1520-0442', 'Agricultural and Forest Meteorology': '0168-1923',
    'Journal of Hydrometeorology': '1525-7541', 'Remote Sensing of Environment': '0034-4257',
    'Earth System Science Data': '1866-3516', 'GeoHealth': '2471-1403', 'Nature Geoscience': '1752-0908',
    'Nature Climate Change': '1758-6798', 'Nature Communications': '2041-1723', 'Science Advances': '2375-2548',
    'Proceedings of the National Academy of Sciences': '1091-6490',
}

# A paper is kept if its title has one of these words. Write them in small letters.
# A word also matches longer words: 'fallow' finds 'fallowed' and 'fallowing'.
PAPER_WORDS = {
    'Fallow & cropland change': ['fallow', 'idle land', 'abandoned crop', 'cropland abandon', 'cropland', 'irrigation',
                                 'crop yield', 'yield gap', 'agricultural land'],
    'Dust & aerosol': ['dust', 'wind erosion', 'aeolian', 'sandstorm', 'aerosol optical depth', 'coarse particle'],
    'Heat extremes': ['heatwave', 'heat wave', 'heat extreme', 'extreme heat', 'humid heat', 'moist heat', 'heat stress',
                      'hot extreme', 'compound heat', 'drought', 'hot-dry', 'hot temperature extreme', 'temperature extreme'],
    'Land–atmosphere & LST': ['land surface temperature', 'land-atmosphere', 'land–atmosphere', 'land‐atmosphere',
                              'soil moisture', 'evapotranspiration', 'surface energy'],
    'Mapping & remote sensing': ['crop mapping', 'cropland mapping', 'crop type', 'satellite embedding', 'foundation model'],
    'Exposure & health': ['farmworker', 'farm worker', 'valley fever', 'coccidioid', 'heat exposure', 'heatwave exposure',
                          'heat-related'],
    'Modeling (WRF-Chem/E3SM)': ['wrf-chem', 'e3sm'],
}
# A paper with one of these words in the title is left out.
PAPER_SKIP = ['marine heat', 'sea surface', 'ocean', 'glacier', 'ice sheet', 'holocene', 'paleo', 'palaeo', 'martian',
              'correction to', 'correction:', 'author correction', 'corrigendum', 'erratum', 'retraction', 'reply to', 'comment on', 'cosmic', 'interstellar']

# News feeds: name shown on the page and address
FEEDS = {
    'BBC': 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml',
    'The Guardian': 'https://www.theguardian.com/environment/climate-crisis/rss',
    'The Guardian, extreme weather': 'https://www.theguardian.com/world/extreme-weather/rss',
    'UN News': 'https://news.un.org/feed/subscribe/en/news/topic/climate-change/feed/rss.xml',
    'NPR': 'https://feeds.npr.org/1167/rss.xml',
    'Al Jazeera': 'https://www.aljazeera.com/xml/rss/all.xml',
    'France 24': 'https://www.france24.com/en/environment/rss',
    'DW': 'https://rss.dw.com/rdf/rss-en-environment',
    'NASA Earth Observatory': 'https://earthobservatory.nasa.gov/feeds/earth-observatory.rss',
    'NASA': 'https://www.nasa.gov/earth/feed/',
    'WMO': 'https://wmo.int/rss.xml',
    'NSIDC': 'https://nsidc.org/rss.xml',
}
# The first topic with a matching whole word or phrase in the headline is used. No match, no news.
NEWS_WORDS = {
    'Data centers': ['data center', 'data centers', 'data centre', 'data centres'],
    'El Niño and La Niña': ['el niño', 'el nino', 'la niña', 'la nina'],
    'Air quality and dust': ['air quality', 'air pollution', 'smog', 'dust storm', 'dust storms', 'sandstorm', 'wildfire smoke', 'pm2.5'],
    'Ocean and ice': ['sea ice', 'sea level', 'sea levels', 'glacier', 'glaciers', 'ice sheet', 'ocean temperature',
                      'ocean temperatures', 'amoc', 'ocean heat', 'antarctic ice', 'arctic ice', 'marine heatwave'],
    'Heat and cold': ['heatwave', 'heatwaves', 'heat wave', 'heat waves', 'extreme heat', 'record heat', 'heat dome', 'cold wave',
                      'cold snap', 'hottest', 'record temperatures', 'record temperature', 'urban heat'],
    'Storms and floods': ['flood', 'floods', 'flooding', 'cyclone', 'hurricane', 'typhoon', 'monsoon', 'tornado', 'tornadoes',
                          'winter storm', 'snowstorm', 'blizzard', 'landslide', 'landslides', 'storm', 'storms'],
    'Drought, crops and water': ['drought', 'droughts', 'crop', 'crops', 'harvest', 'groundwater', 'water shortage', 'farmland'],
    'Climate record': ['global temperature', 'global temperatures', 'global warming', 'carbon dioxide', 'greenhouse gas',
                       'greenhouse gases', 'warmest year', '1.5c'],
    'Cities and people': ['climate refugees', 'displaced by', 'climate migration'],
}
NEWS_SKIP = ['opinion', 'editorial', 'quiz', 'podcast', 'video', 'in pictures', 'live', 'watch', 'letters', 'cartoon', 'review',
             'briefing', 'trump', 'election', 'minister', 'lawsuit', 'protest']

# ---------------------------------------------------------------- THE PROGRAM

FOLDER = pathlib.Path(__file__).parent
READ_ORDER = ['must', 'skim', 'figures', 'abstract', 'methods', 'data', 'background']


def download(url):
    request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (compatible; https://mkibria-1997.github.io)'})
    with urllib.request.urlopen(request, timeout=60) as answer:
        return answer.read()


def clean(text):
    """Remove HTML tags and extra spaces."""
    text = html.unescape(re.sub(r'<[^>]+>', '', html.unescape(text or '')))
    return re.sub(r'\s+', ' ', text).strip()


def should_work(today):
    """Step 1. True only if Claude has not worked for more than WAIT_DAYS."""
    if MODE != 'auto':
        print('MODE is', MODE)
        return MODE == 'on'
    status = FOLDER / 'status.json'
    if not status.exists():
        print('notes/status.json is missing, so I sleep. Set MODE to on if you want me to work.')
        return False
    last = dt.date.fromisoformat(json.loads(status.read_text())['last_claude_run'])
    days = (today - last).days
    print(f'Last Claude run: {last}, {days} days ago. I start after {WAIT_DAYS} days.')
    return days > WAIT_DAYS


def paper_topics(title):
    title = title.lower()
    if any(word in title for word in PAPER_SKIP):
        return []
    return [topic for topic, words in PAPER_WORDS.items() if any(word in title for word in words)]


def reading_suggestion(title, topics):
    """Simple rules from the title only."""
    title = title.lower()
    farm = any(word in title for word in ['fallow', 'abandoned crop', 'cropland abandon', 'cropland', 'farmland', 'agricultur'])
    if 'fallow' in title or 'farmworker' in title or (farm and 'dust' in title):
        return 'must'
    if 'dataset' in title or 'data set' in title:
        return 'data'
    if 'review' in title or 'synthesis' in title:
        return 'background'
    if any(word in title for word in ['algorithm', 'framework', 'deep learning', 'machine learning', 'retrieval', 'parameteriz', 'v1.', 'v2.']):
        return 'methods'
    if len(topics) > 1 or 'united states' in title or 'california' in title:
        return 'skim'
    return 'abstract'


def find_papers(today, known):
    """Step 2. Ask Crossref for new papers in each journal and keep those that match the words above."""
    since = today - dt.timedelta(days=LOOK_BACK_DAYS)
    query = 'fallow cropland irrigation dust heatwave drought land surface temperature soil moisture evapotranspiration'
    found = []
    for journal, issn in JOURNALS.items():
        address = 'https://api.crossref.org/works?' + urllib.parse.urlencode({
            'query.bibliographic': query, 'filter': f'issn:{issn},from-created-date:{since},type:journal-article',
            'rows': 100, 'select': 'DOI,title,author,published'})
        try:
            items = json.loads(download(address))['message']['items']
        except Exception as error:                 # one journal must not stop the others
            print('PROBLEM', journal, repr(error))
            continue
        kept = 0
        for item in items:
            title = clean((item.get('title') or [''])[0])
            doi = item['DOI'].lower()
            topics = paper_topics(title)
            authors = item.get('author') or []
            if not topics or not authors or doi in known:
                continue
            name = authors[0].get('family') or authors[0].get('name') or ''
            date = [part for part in item.get('published', {}).get('date-parts', [[None]])[0] if part]
            if not name or not date:
                continue
            found.append({'title': title, 'doi': doi, 'author': name + (' et al.' if len(authors) > 1 else ''),
                          'journal': journal, 'published': '-'.join(f'{part:02d}' for part in date), 'topics': topics,
                          'read': reading_suggestion(title, topics), 'found': '', 'title_only': True,
                          'added': today.isoformat(), 'auto': True})
            known.add(doi)
            kept += 1
        print(f'{journal}: {len(items)} new papers, {kept} match')
        time.sleep(1)                              # be polite to Crossref
    # Best first: must read, then more topics, then the order above
    found.sort(key=lambda paper: (READ_ORDER.index(paper['read']), -len(paper['topics'])))
    return found[:PAPERS_A_DAY]


def news_topic(headline):
    text = headline.lower().replace('’', "'")
    if any(re.search(rf'\b{re.escape(word)}\b', text) for word in NEWS_SKIP):
        return None
    for topic, words in NEWS_WORDS.items():
        if any(re.search(rf'(?<!\w){re.escape(word)}(?!\w)', text) for word in words):
            return topic
    return None


def important_words(headline):
    return {word for word in re.findall(r'\w+', headline.lower()) if len(word) > 4}


def same_story(headline, others):
    """True if another headline shares at least half of its important words."""
    words = important_words(headline)
    return any(len(words & important_words(other)) >= max(2, len(words) / 2) for other in others)


def tag(element):
    return element.tag.split('}')[-1]


def find_news(today, known_links, headlines):
    """Step 3. Read each feed and keep recent headlines that match the words above."""
    since = today - dt.timedelta(days=min(LOOK_BACK_DAYS, 3))
    found = []
    for source, address in FEEDS.items():
        try:
            entries = [e for e in ET.fromstring(download(address).strip()).iter() if tag(e) in ('item', 'entry')]
        except Exception as error:
            print('PROBLEM', source, repr(error))
            continue
        kept = 0
        for entry in entries:
            parts = {tag(child): child for child in entry}
            headline = clean(parts['title'].text) if 'title' in parts else ''
            link = ''
            if 'link' in parts:
                link = (parts['link'].text or parts['link'].get('href') or '').strip().split('?')[0]
            when = next((parts[key].text for key in ('pubDate', 'date', 'published', 'updated') if key in parts), None)
            topic = news_topic(headline)
            if not topic or not when or not link.startswith('https://') or link in known_links:
                continue
            try:
                date = dt.datetime.fromisoformat(when.strip().replace('Z', '+00:00')).date()
            except ValueError:
                date = email.utils.parsedate_to_datetime(when.strip()).date()
            date = min(date, today)
            if date < since or same_story(headline, headlines):
                continue
            found.append({'date': date.isoformat(), 'topic': topic, 'place': '', 'headline': headline, 'text': '',
                          'source': source.split(',')[0], 'url': link, 'auto': True})
            headlines.append(headline)
            kept += 1
        print(f'{source}: {len(entries)} headlines, {kept} match')
    # Different topics first, so that one big story does not fill the day
    found.sort(key=lambda item: item['date'], reverse=True)
    chosen = []
    for item in found:
        if item['topic'] not in [other['topic'] for other in chosen]:
            chosen.append(item)
    chosen += [item for item in found if item not in chosen]
    return chosen[:NEWS_A_DAY]


def save(path, week):
    week['papers'].sort(key=lambda paper: READ_ORDER.index(paper['read']))
    week['news'].sort(key=lambda item: item['date'], reverse=True)
    path.write_text(json.dumps(week, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


def close(week):
    """A finished week gets a plain count. You can write a better summary in the file yourself."""
    counts = collections.Counter(item['topic'] for item in week['news'])
    text = f"{len(week['papers'])} papers and {len(week['news'])} news items were collected this week."
    must = [paper['title'] for paper in week['papers'] if paper['read'] == 'must']
    if must:
        text += f' The paper to read first is “{must[0]}”.'
    if counts:
        most_common_topic = counts.most_common(1)[0][0]
        text += f' The most common news topic was “{most_common_topic}”.'
    week['closed'] = True
    week['brief'] = week['brief'] or text


def main():
    test = '--test' in sys.argv
    today = dt.datetime.now(zoneinfo.ZoneInfo('America/Los_Angeles')).date()

    # Step 1. Sleep or work
    if not should_work(today) and not test:
        print('Nothing to do. Claude is taking care of the notes.')
        return

    # Read what is already saved, so that nothing is added twice
    weeks = {path: json.loads(path.read_text(encoding='utf-8')) for path in sorted(FOLDER.glob('20*.json'))}
    known = {paper['doi'] for week in weeks.values() for paper in week['papers']}
    links = {item['url'] for week in weeks.values() for item in week['news']}
    headlines = [item['headline'] for week in list(weeks.values())[-2:] for item in week['news']]
    print(f'Already saved: {len(known)} papers and {len(links)} news links')

    # Steps 2 and 3
    papers = find_papers(today, known)
    news = find_news(today, links, headlines)
    for paper in papers:
        print('PAPER', paper['read'], '|', paper['title'][:110], '|', paper['journal'], '|', paper['published'])
    for item in news:
        print('NEWS', item['topic'], '|', item['headline'], '|', item['source'], '|', item['date'])
    if test:
        print('This was a test. Nothing was saved.')
        return

    # Step 4. The file of this week is named by its Friday
    friday = today + dt.timedelta(days=(4 - today.weekday()) % 7)
    path = FOLDER / f'{friday}.json'
    this_week = weeks.setdefault(path, {'week_ending': friday.isoformat(), 'closed': False, 'brief': '', 'papers': [], 'news': []})
    this_week['papers'] += papers
    this_week['news'] += news
    for other, week in weeks.items():
        ended = dt.date.fromisoformat(week['week_ending']) < today or (other == path and today == friday)
        if ended and not week['closed']:
            close(week)
            save(other, week)
    save(path, this_week)
    print(f'Saved {len(papers)} papers and {len(news)} news items in {path.name}')


if __name__ == '__main__':
    main()
