/* Field Notes page (papers) and Climate News page (news and the planet numbers).
   Both read the weekly files in notes/ and show one week at a time.
   To change a reading suggestion or its meaning, edit READ below.
   To change the text of a paper or a news item, edit the week's file, for example notes/2026-12-25.json. */
{
  const READ = [
    ['must', 'Must read', 'Read the whole paper.'],
    ['skim', 'Skim', 'Read the abstract, the figures, and the conclusion.'],
    ['figures', 'Look at the figures', 'The figures and captions tell most of the story.'],
    ['methods', 'Methods only', 'The method can be useful even if the topic is different.'],
    ['data', 'Get the data', 'The dataset is the main result.'],
    ['abstract', 'Abstract only', 'Good to know that it exists.'],
    ['background', 'Keep for background', 'A review or synthesis to come back to when writing.'],
  ];

  const $ = id => document.getElementById(id);
  const make = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const link = (text, url) => {
    const a = make('a', text);
    if (/^https:\/\//.test(url)) a.href = url;
    a.target = '_blank';                                  // open in a new tab
    a.rel = 'noopener';
    return a;
  };
  // "2026-12-25" -> "25 December 2026", "2027-03" -> "March 2027"
  const say = (iso, options) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString('en-GB',
      options || (d ? { day: 'numeric', month: 'long', year: 'numeric' } : m ? { month: 'long', year: 'numeric' } : { year: 'numeric' }));
  };
  const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

  const newsPage = Boolean($('news-list'));               // otherwise it is the Field Notes page
  let weeks = [], week = null;

  function choices(box, name, options, draw) {
    box.replaceChildren(...options.map(([value, text], i) => {
      const label = make('label'), input = make('input');
      Object.assign(input, { type: 'radio', name, value, checked: i === 0 });
      input.addEventListener('change', () => draw(value));
      label.append(input, make('span', text));
      return label;
    }));
  }

  function drawPapers(only) {
    const box = $('paper-list');
    box.replaceChildren();
    for (const [key, name, meaning] of READ) {
      const papers = week.papers.filter(p => p.read === key);
      if (!papers.length || (only !== 'all' && only !== key)) continue;
      const group = make('section', '', `reading ${key}`), head = make('div'), list = make('ol');
      head.append(make('h3', name), make('p', meaning));
      for (const p of papers) {
        const item = make('li'), title = make('h4'), about = make('p', '', 'about');
        title.append(link(p.title, `https://doi.org/${p.doi}`));
        about.append(`${p.author}, `, make('i', p.journal), `, ${say(p.published)}`);
        if (p.auto) about.append('. Collected automatically, not checked');
        else if (p.title_only) about.append('. Judged from the title only');
        item.append(title);
        if (p.found) item.append(make('p', p.found));
        item.append(about);
        list.append(item);
      }
      group.append(head, list);
      box.append(group);
    }
    if (!box.children.length) box.append(make('p', 'No papers yet this week.'));
  }

  function drawNews(only) {
    const box = $('news-list');
    box.replaceChildren(...week.news.filter(n => only === 'all' || n.topic === only).map(n => {
      const item = make('li'), side = make('div', '', 'side'), main = make('div'), title = make('h3'), from = make('p', '', 'about');
      const when = make('time', say(n.date, { day: 'numeric', month: 'long' }));
      when.dateTime = n.date;
      side.append(when, make('span', n.topic));
      title.append(link(n.headline, n.url));
      from.textContent = `${n.place ? `${n.place}. ` : ''}Source: ${n.source}${n.auto ? '. Collected automatically' : ''}`;
      main.append(title);
      if (n.text) main.append(make('p', n.text));
      main.append(from);
      item.append(side, main);
      return item;
    }));
    if (!box.children.length) box.append(make('li', 'No news saved for this week yet.'));
  }

  async function open(id) {
    const answer = await fetch(`notes/${id}.json`, { cache: 'no-cache' });
    if (!answer.ok) throw new Error(answer.status);
    week = await answer.json();
    $('week').value = id;
    $('older').disabled = weeks.indexOf(id) === weeks.length - 1;
    $('newer').disabled = weeks.indexOf(id) === 0;
    $('other-page').hash = id;                            // the link to the other page opens the same week
    if (newsPage) {
      $('week-title').textContent = week.closed ? 'News of the week' : 'This week so far';
      $('totals').textContent = `${count(week.news.length, 'news item')}.`;
      choices($('news-filter'), 'topic', [['all', 'All'], ...[...new Set(week.news.map(n => n.topic))].sort().map(t => [t, t])], drawNews);
      drawNews('all');
      return;
    }
    $('week-title').textContent = week.closed ? 'The week in brief' : 'This week so far';
    $('brief').textContent = week.brief || 'This week is still open. New papers are added through the week, and the summary comes on Friday.';
    $('totals').textContent = `${count(week.papers.length, 'paper')}.`;
    choices($('paper-filter'), 'read', [['all', 'All'], ...READ.filter(([key]) => week.papers.some(p => p.read === key))], drawPapers);
    drawPapers('all');
  }

  const failed = () => { $(newsPage ? 'totals' : 'brief').textContent = 'The notes could not be loaded. Please reload the page.'; };
  const go = id => { history.replaceState(null, '', `#${id}`); open(id).catch(failed); };
  const fromAddress = () => (weeks.includes(location.hash.slice(1)) ? location.hash.slice(1) : null);

  // The strip at the top of Climate News. notes/planet.py writes notes/numbers.json every day.
  if (newsPage) fetch('notes/numbers.json', { cache: 'no-cache' }).then(r => r.json()).then(numbers => {
    $('number-list').replaceChildren(...numbers.map(n => {
      const box = make('div'), value = make('dd', '', 'value'), from = make('dd', '', 'from');
      value.append(make('b', n.value), ` ${n.unit}`);
      from.append(`${n.when}. `, link(n.source, n.url));
      box.append(make('dt', n.name), value, make('dd', n.compare), from);
      return box;
    }));
    $('numbers').hidden = false;
  }).catch(() => {});                                     // no numbers, no strip

  fetch('notes/index.json', { cache: 'no-cache' }).then(r => r.json()).then(index => {
    weeks = index.weeks;                                  // newest first
    $('week').replaceChildren(...weeks.map(id => new Option(`Week ending ${say(id)}`, id)));
    $('week').addEventListener('change', e => go(e.target.value));
    $('older').addEventListener('click', () => go(weeks[weeks.indexOf(week.week_ending) + 1]));
    $('newer').addEventListener('click', () => go(weeks[weeks.indexOf(week.week_ending) - 1]));
    addEventListener('hashchange', () => fromAddress() && open(fromAddress()).catch(failed));
    return open(fromAddress() || weeks[0]);
  }).catch(failed);
}
