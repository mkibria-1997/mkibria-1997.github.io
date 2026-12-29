"""Gets four numbers about the planet and saves them in notes/numbers.json.

GitHub runs this file every day for free (see .github/workflows/numbers.yml).
Run it yourself from the main folder: python3 notes/planet.py

Steps
1. CO2 in the air at Mauna Loa (NOAA, weekly)
2. Global temperature compared with 1951-1980 (NASA GISTEMP, monthly)
3. Arctic sea ice extent compared with 1981-2010 (NSIDC, daily)
4. Pacific Ocean temperature in the Nino 3.4 region (NOAA, weekly)
5. Save the numbers. If a source does not answer, keep its old number.
"""
import calendar
import csv
import datetime as dt
import json
import pathlib
import re
import urllib.request

OUT = pathlib.Path(__file__).parent / 'numbers.json'
CO2_URL = 'https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_weekly_mlo.csv'
TEMP_URL = 'https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv'
ICE_URL = 'https://noaadata.apps.nsidc.org/NOAA/G02135/north/daily/data/N_seaice_extent_daily_v4.0.csv'
NINO_URL = 'https://www.cpc.ncep.noaa.gov/data/indices/wksst9120.for'


def download(url):
    """Return the text of a web file as a list of lines."""
    request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (mkibria-1997.github.io)'})
    with urllib.request.urlopen(request, timeout=60) as answer:
        return answer.read().decode('utf-8', 'replace').splitlines()


def get_co2(lines):
    # Skip the comment lines, then take the last week that has a value (-999.99 means missing).
    rows = list(csv.DictReader(line for line in lines if not line.startswith('#')))
    good = [row for row in rows if float(row['average']) > 0]
    last = good[-1]
    co2_ppm = float(last['average'])
    year_ago_ppm = float(last['1 year ago'])
    assert 380 < co2_ppm < 600, co2_ppm
    compare = f'{year_ago_ppm:.1f} ppm in the same week a year before' if year_ago_ppm > 0 else 'Weekly average'
    date = dt.date(int(last['year']), int(last['month']), int(last['day']))
    return {'name': 'CO₂ in the air', 'value': f'{co2_ppm:.1f}', 'unit': 'ppm', 'compare': compare,
            'date': date.isoformat(), 'when': f'Week of {date.day} {date:%B %Y}',
            'source': 'NOAA, Mauna Loa', 'url': 'https://gml.noaa.gov/ccgg/trends/'}


def get_temperature(lines):
    # The table has one row per year and one column per month. '***' means not ready yet.
    header = next(i for i, line in enumerate(lines) if line.startswith('Year,'))
    months = list(calendar.month_abbr)[1:]
    found = None
    for row in csv.DictReader(lines[header:]):
        for number, month in enumerate(months, start=1):
            if row[month] and '*' not in row[month]:
                found = (int(row['Year']), number, float(row[month]))
    year, month, anomaly_degC = found
    assert -1 < anomaly_degC < 4, anomaly_degC
    return {'name': 'Global temperature', 'value': f'{anomaly_degC:+.2f}'.replace('-', '−'), 'unit': '°C',
            'compare': f'compared with an average {calendar.month_name[month]} in 1951 to 1980',
            'date': f'{year}-{month:02d}', 'when': f'{calendar.month_name[month]} {year}',
            'source': 'NASA GISTEMP', 'url': 'https://data.giss.nasa.gov/gistemp/'}


def get_sea_ice(lines):
    # Columns: Year, Month, Day, Extent (million square km). The second line holds the units.
    days = []
    for row in csv.reader(lines[2:]):
        days.append((int(row[0]), int(row[1]), int(row[2]), float(row[3])))
    year, month, day, extent = days[-1]
    # Average for the same date in 1981-2010 (every second day only, before 1987).
    normal = [d[3] for d in days if 1981 <= d[0] <= 2010 and d[1] == month and d[2] == day]
    average = sum(normal) / len(normal) if normal else None
    assert 2 < extent < 18, extent
    compare = 'Daily extent'
    if average:
        percent = 100 * (extent - average) / average
        compare = f"{abs(percent):.0f}% {'below' if percent < 0 else 'above'} the 1981 to 2010 average for this date"
    date = dt.date(year, month, day)
    return {'name': 'Arctic sea ice', 'value': f'{extent:.2f}', 'unit': 'million km²', 'compare': compare,
            'date': date.isoformat(), 'when': f'{date.day} {date:%B %Y}',
            'source': 'NSIDC', 'url': 'https://nsidc.org/sea-ice-today'}


def get_nino(lines):
    # A row looks like: 02SEP1981  20.6-0.2  24.7-0.2  28.7 0.0  29.6 0.6
    # Pairs of temperature and difference for Nino 1+2, 3, 3.4 and 4. We need the third pair.
    last = [line for line in lines if re.match(r'\s*\d{2}[A-Z]{3}\d{4}', line)][-1]
    day_text, rest = re.match(r'\s*(\d{2}[A-Z]{3}\d{4})(.*)', last).groups()
    values = [float(v) for v in re.findall(r'-?\d+\.\d', rest)]
    assert len(values) == 8, last
    sst_degC, anomaly_degC = values[4], values[5]
    assert 20 < sst_degC < 35 and -5 < anomaly_degC < 6, last
    date = dt.datetime.strptime(day_text.title(), '%d%b%Y').date()
    return {'name': 'Tropical Pacific Ocean', 'value': f'{anomaly_degC:+.1f}'.replace('-', '−'), 'unit': '°C',
            'compare': 'compared with 1991 to 2020. Above +0.5 points to El Niño, below −0.5 to La Niña',
            'date': date.isoformat(), 'when': f'Week of {date.day} {date:%B %Y}',
            'source': 'NOAA, Niño 3.4 region', 'url': 'https://www.cpc.ncep.noaa.gov/data/indices/'}


if __name__ == '__main__':
    old = {}
    if OUT.exists():
        old = {item['name']: item for item in json.loads(OUT.read_text(encoding='utf-8'))}
    numbers = []
    sources = [('CO₂ in the air', CO2_URL, get_co2), ('Global temperature', TEMP_URL, get_temperature),
               ('Arctic sea ice', ICE_URL, get_sea_ice), ('Tropical Pacific Ocean', NINO_URL, get_nino)]
    for name, url, read in sources:
        try:
            item = read(download(url))
        except Exception as error:          # one broken source must not stop the others
            print('PROBLEM', name, repr(error))
            item = old.get(name)
        if item:
            numbers.append(item)
            print(item['name'], item['value'], item['unit'], '|', item['compare'], '|', item['when'])
    assert numbers, 'no source answered'
    OUT.write_text(json.dumps(numbers, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
