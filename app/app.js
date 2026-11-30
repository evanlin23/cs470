'use strict';

// BridgeFinder app. Three steps: choose a professor you know, see researchers in
// other groups who are linked to them through co-authors, and reach out.
// Publication strings are inserted as text, never markup.
let appData = null;
let selectedSeedId = null;
let candidateId = null;
let activeScreen = 'researchers';
let mapState = null;
let returnFocus = null;
let nodeIndex = new Map();
const byId = id => document.getElementById(id);
const element = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const button = (text, action, className = '') => {
  const node = element('button', className, text);
  node.type = 'button'; node.addEventListener('click', action); return node;
};
const number = value => Number(value).toFixed(2);
const selectedSeed = () => appData.seeds.find(row => row.id === selectedSeedId);
const recommendations = () => appData.recommendations[selectedSeedId] || [];
const selectedCandidate = () => recommendations().find(row => row.id === candidateId);
const personName = id => nodeIndex.get(id)?.name || 'Unknown';
const lastName = name => name.trim().split(/\s+/).at(-1);

// OpenAlex topic names are long and formal ("Advanced Data Storage Technologies").
// Show a shorter, sentence-case label; rankings always use the original topics.
const KEEP_CAPITALS = new Set(['Alzheimer', 'Parkinson', 'Bayesian', 'Markov', 'Gaussian', 'Fourier', 'Monte', 'Carlo', 'Raman',
  'Internet', 'Earth', 'African', 'American', 'Asian', 'Latin', 'Arctic', 'Antarctic', 'Mars', 'Illinois', 'Chinese', 'English', 'Spanish', 'Midwest', 'Great', 'Lakes']);
function sentenceCase(text) {
  return text.split(' ').map((word, i) => {
    const bare = word.replace(/[^A-Za-z]/g, '').replace(/s$/, '');
    if (i === 0 || /[A-Z].*[A-Z]|\d/.test(word) || KEEP_CAPITALS.has(bare) || KEEP_CAPITALS.has(word.replace(/'s$|[^A-Za-z]/g, ''))) return word;
    return word.toLowerCase();
  }).join(' ');
}
function plainTopic(topic) {
  let short = topic.replace(/^Advanced\s+/i, '');
  const trimmed = short.replace(/\s+(Research|Studies|Techniques|Technologies|Applications)$/i, '');
  // Keep the ending when removing it would leave a dangling "and", "of" or similar.
  if (!/\s(and|of|in|for|with|to|on)$/i.test(trimmed)) short = trimmed;
  return sentenceCase(short.charAt(0).toUpperCase() + short.slice(1));
}
const lowerFirst = text => /^[A-Z][A-Z]/.test(text) ? text : text.charAt(0).toLowerCase() + text.slice(1);
function listText(items) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
}
const topicList = (topics, count = 3) => topics.slice(0, count).map(plainTopic).join(' · ');
const sharedTopics = (seed, row) => row.topics.filter(topic => seed.topics.includes(topic));

function validateBundle(data) {
  const strings = values => Array.isArray(values) && values.every(value => typeof value === 'string');
  const profile = row => row && typeof row.id === 'string' && typeof row.name === 'string' &&
    typeof row.community_name === 'string' && strings(row.topics);
  if (!data || !Array.isArray(data.seeds) || !data.seeds.length || !data.seeds.every(profile) ||
      new Set(data.seeds.map(row => row.id)).size !== data.seeds.length ||
      !data.recommendations || !data.graph || !Array.isArray(data.graph.nodes) || !data.graph.nodes.every(profile) ||
      !Array.isArray(data.graph.links)) throw new Error('The research dataset has an invalid format.');
  const nodes = new Map(data.graph.nodes.map(row => [row.id, row]));
  if (nodes.size !== data.graph.nodes.length || !data.seeds.every(row => nodes.has(row.id))) throw new Error('Invalid graph identities.');
  const edges = new Set();
  for (const link of data.graph.links) {
    if (!nodes.has(link.source) || !nodes.has(link.target) || !['intra', 'structural_hole'].includes(link.type)) throw new Error('Invalid map edge.');
    if (link.type === 'intra') { edges.add(JSON.stringify([link.source, link.target])); edges.add(JSON.stringify([link.target, link.source])); }
  }
  for (const seed of data.seeds) {
    const rows = data.recommendations[seed.id];
    if (!Array.isArray(rows) || new Set(rows.map(row => row.candidate_id)).size !== rows.length) throw new Error('Invalid candidate list.');
    for (const [index, row] of rows.entries()) {
      if (!profile(row) || row.candidate_id !== row.id || !nodes.has(row.id) || row.id === seed.id || row.rank !== index + 1 ||
          !(Number.isFinite(row.score) && row.score >= 0 && row.score <= 1.5) ||
          !(Number.isFinite(row.topic_similarity) && row.topic_similarity >= 0 && row.topic_similarity <= 1) ||
          !strings(row.sample_papers) || row.community_id === seed.community_id || edges.has(JSON.stringify([seed.id, row.id]))) throw new Error('Invalid recommendation.');
      if (row.path_ids !== null && (!strings(row.path_ids) || row.path_ids.length < 4 ||
          row.path_ids[0] !== seed.id || row.path_ids.at(-1) !== row.id || new Set(row.path_ids).size !== row.path_ids.length ||
          !row.path_ids.every((id, i, path) => nodes.has(id) && (!i || edges.has(JSON.stringify([path[i - 1], id])))))) throw new Error('Invalid collaboration route.');
    }
  }
  return data;
}

async function loadData() {
  appData = null;
  byId('loadState').hidden = false; byId('loadState').textContent = 'Loading…';
  byId('retryLoad').hidden = true;
  document.querySelectorAll('.screen').forEach(screen => { screen.hidden = true; });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch('data.json', {signal: controller.signal});
    if (!response.ok) throw new Error(`Dataset request failed (${response.status}).`);
    appData = validateBundle(await response.json());
    nodeIndex = new Map(appData.graph.nodes.map(row => [row.id, row]));
    renderFilters();
    byId('loadState').hidden = true;
    restoreLocation();
  } catch {
    byId('loadState').textContent = 'The research network could not load. Check your connection and try again.';
    byId('retryLoad').hidden = false;
  } finally { clearTimeout(timeout); }
}

// ---------- step 1: choose a professor ----------
function renderFilters() {
  const area = byId('topicFilter');
  area.replaceChildren(new Option('All areas', 'all'));
  for (const name of [...new Set(appData.seeds.map(row => row.topic_group || 'Other topics'))].sort()) area.add(new Option(name, name));
}
function renderSeedList() {
  if (!appData) return;
  const query = byId('seedSearchInput').value.trim().toLocaleLowerCase();
  const area = byId('topicFilter').value;
  const rows = appData.seeds.filter(row => (area === 'all' || (row.topic_group || 'Other topics') === area) &&
    [row.name, row.topic_group || '', ...row.topics, ...row.topics.map(plainTopic)].some(text => text.toLocaleLowerCase().includes(query)));
  byId('seedCount').textContent = rows.length === appData.seeds.length ? `${rows.length} researchers` : `${rows.length} of ${appData.seeds.length} researchers`;
  const empty = byId('emptySearch');
  empty.hidden = rows.length > 0;
  if (!rows.length) {
    empty.replaceChildren(document.createTextNode(`No one matches${query ? ` “${byId('seedSearchInput').value.trim()}”` : ''}${area !== 'all' ? ` in ${area}` : ''}. Try a broader word, such as “computing” or “health”. `),
      button('Clear the search', () => { byId('seedSearchInput').value = ''; byId('topicFilter').value = 'all'; renderSeedList(); byId('seedSearchInput').focus(); }, 'text-button'));
  }
  byId('seedList').replaceChildren(...rows.map(row => {
    const item = element('li');
    const choose = button('', () => chooseSeed(row.id), 'person-row select-seed-btn');
    choose.dataset.seedId = row.id;
    choose.setAttribute('aria-label', `Choose ${row.name}`);
    if (row.id === selectedSeedId) choose.classList.add('current');
    const text = element('span', 'person-text');
    text.append(element('span', 'person-name', row.name), element('span', 'person-area', row.topic_group || 'Other topics'),
      element('span', 'person-detail', topicList(row.topics, 2)));
    choose.append(text, element('span', 'choose', 'Choose →'));
    item.append(choose);
    return item;
  }));
}
function chooseSeed(id) { selectedSeedId = id; candidateId = null; showScreen('map'); }

// ---------- step 2: suggestions and map ----------
// Lead with what makes this person distinct, then how they relate to the professor.
function reasonText(seed, row) {
  const shared = sharedTopics(seed, row), own = row.topics.filter(t => !shared.includes(t));
  const lead = topicList(own.length ? own : row.topics, 1);
  const who = lastName(seed.name);
  if (shared.length) return `${lead} · ${shared.length} shared topic${shared.length > 1 ? 's' : ''} with ${who}`;
  if (row.topic_similarity > 0) return `${lead} · related to ${who}'s topics`;
  return `${lead} · different topics, closely linked to ${who}`;
}
function renderOverview() {
  const seed = selectedSeed(), rows = recommendations();
  byId('screenMap').dataset.seed = seed.name;
  byId('mapHeading').textContent = `Researchers outside ${seed.name}'s usual collaborators`;
  byId('mapLede').textContent = `These ${rows.length} researchers are in other research groups at UIUC but work on topics related to ${seed.name}'s. Each is linked to ${seed.name} through two co-authors. Choose one to see who could introduce you.`;
  byId('suggestionList').replaceChildren(...rows.map(row => {
    const item = element('li');
    const open = button('', () => inspect(row.id), 'suggestion mini-rec');
    open.dataset.candidateId = row.id;
    const text = element('span', 'person-text');
    text.append(element('span', 'person-name', row.name), element('span', 'person-detail', reasonText(seed, row)));
    open.append(element('span', 'rank', String(row.rank)), text, element('span', 'choose', '→'));
    open.addEventListener('mouseenter', () => mapState?.highlight(row.id));
    open.addEventListener('focus', () => mapState?.highlight(row.id));
    open.addEventListener('mouseleave', () => mapState?.highlight(null));
    open.addEventListener('blur', () => mapState?.highlight(null));
    item.append(open);
    return item;
  }));
  renderMap();
}

// Push each node off edges it is not part of, so a line never seems to pass through it.
function edgeClearance(links, nodes, clearance, strength) {
  return alpha => {
    for (const link of links) for (const node of nodes) {
      if (node === link.source || node === link.target) continue;
      const ax = link.source.x, ay = link.source.y, dx = link.target.x - ax, dy = link.target.y - ay, length2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((node.x - ax) * dx + (node.y - ay) * dy) / length2));
      const px = node.x - (ax + t * dx), py = node.y - (ay + t * dy), distance = Math.hypot(px, py) || 1e-6, gap = clearance - distance;
      if (gap > 0 && t > 0 && t < 1) { node.vx += px / distance * gap * strength * alpha; node.vy += py / distance * gap * strength * alpha; }
    }
  };
}
function renderMap() {
  byId('mapUnavailable').hidden = typeof window.d3 !== 'undefined';
  if (typeof window.d3 === 'undefined') return;
  const seed = selectedSeed(), rows = recommendations();
  const suggested = new Set(rows.map(row => row.id)), visible = new Set([seed.id]);
  for (const row of rows) { visible.add(row.id); for (const id of row.path_ids || []) visible.add(id); }
  const role = id => id === seed.id ? 'known' : suggested.has(id) ? 'suggested' : 'introducer';
  const nodes = appData.graph.nodes.filter(row => visible.has(row.id)).map(row => ({...row, role: role(row.id)}));
  const links = appData.graph.links.filter(link => visible.has(link.source) && visible.has(link.target) && (link.type === 'intra' || link.seed_id === seed.id)).map(link => ({...link}));
  const frame = byId('topoMapSvg').parentElement;
  const width = Math.max(260, frame.clientWidth), height = frame.clientHeight;
  const svg = d3.select('#topoMapSvg').attr('viewBox', `0 0 ${width} ${height}`); svg.selectAll('*').remove();
  const g = svg.append('g');
  const zoom = d3.zoom().scaleExtent([.2, 5]).on('zoom', event => g.attr('transform', event.transform)); svg.call(zoom);
  d3.forceSimulation(nodes).randomSource(d3.randomLcg(42))
    .force('link', d3.forceLink(links).id(row => row.id).distance(row => row.type === 'structural_hole' ? 155 : 90))
    .force('charge', d3.forceManyBody().strength(-450)).force('center', d3.forceCenter(width / 2, height / 2)).force('collision', d3.forceCollide(34))
    .force('clearance', edgeClearance(links, nodes, 30, 3)).stop().tick(300);
  const routes = new Map(rows.map(row => [row.id, new Set(row.path_ids || [])]));
  const onRoute = (link, ids) => ids.has(link.source.id) && ids.has(link.target.id) &&
    (link.type === 'intra' ? Math.abs([...ids].indexOf(link.source.id) - [...ids].indexOf(link.target.id)) === 1 : true);
  const line = g.append('g').selectAll('line').data(links).join('line')
    .attr('class', row => `map-link ${row.type === 'structural_hole' ? 'dashed' : 'solid'}`).attr('data-kind', row => row.type)
    .on('click', (event, row) => { if (row.type === 'structural_hole') inspect(row.candidate_id); });
  const node = g.append('g').selectAll('g').data(nodes).join('g').attr('class', row => `map-node ${row.role}`)
    .attr('data-person-id', row => row.id).attr('data-name', row => row.name);
  // A larger invisible circle makes small dots easy to click; names are clickable too.
  node.append('circle').attr('class', 'hit').attr('r', 18);
  node.append('circle').attr('class', 'dot').attr('r', row => row.role === 'known' ? 13 : row.role === 'suggested' ? 10 : 7);
  node.append('text').attr('class', 'map-label').attr('dx', row => row.role === 'known' ? 17 : 13).attr('dy', 4).text(row => lastName(row.name));
  node.append('title').text(row => row.role === 'known' ? `${row.name}, the professor you chose` : row.role === 'suggested' ? `${row.name}, suggested. Click to see who could introduce you.` : `${row.name}, a co-author on the way`);
  node.filter(row => row.role === 'suggested').attr('tabindex', 0).attr('role', 'button').attr('aria-label', row => `Open ${row.name}`)
    .on('keydown', (event, row) => { if (['Enter', ' '].includes(event.key)) { event.preventDefault(); inspect(row.id); } });
  node.on('click', (event, row) => {
    if (event.defaultPrevented) return;
    if (row.role === 'suggested') inspect(row.id);
    else if (row.role === 'introducer') showIntroducer(row);
    else { highlight(null); byId('mapHint').textContent = `${row.name} is the professor you chose. Click a suggested person to see who could introduce you.`; }
  });
  function position() {
    line.attr('x1', row => row.source.x).attr('y1', row => row.source.y).attr('x2', row => row.target.x).attr('y2', row => row.target.y);
    node.attr('transform', row => `translate(${row.x},${row.y})`);
  }
  function highlight(id, ids = id ? routes.get(id) : null) {
    svg.classed('focused', Boolean(ids));
    node.classed('on', row => Boolean(ids && ids.has(row.id)));
    line.classed('on', row => Boolean(ids && (row.type === 'structural_hole' ? row.candidate_id === id : onRoute(row, ids))));
  }
  function showIntroducer(row) {
    const through = rows.filter(r => (r.path_ids || []).includes(row.id));
    const ids = new Set([seed.id, ...through.flatMap(r => r.path_ids)]);
    svg.classed('focused', true);
    node.classed('on', r => ids.has(r.id));
    line.classed('on', l => through.some(r => onRoute(l, routes.get(r.id))) || (l.type === 'structural_hole' && through.some(r => r.id === l.candidate_id)));
    byId('mapHint').textContent = `${row.name} is a co-author on the way to ${listText(through.map(r => r.name))}.`;
  }
  // Dragging moves one person without restarting the layout.
  node.call(d3.drag().on('drag', (event, row) => { row.x = event.x; row.y = event.y; position(); }));
  position();
  mapState = {svg, zoom, nodes, width, height, highlight};
  byId('mapHint').textContent = 'Click a suggested person (orange) on the map, or a name in the list.';
  fitMap();
}
function fitMap() {
  if (!mapState || activeScreen !== 'map') return;
  const {svg, zoom, nodes, width, height} = mapState;
  const x0 = d3.min(nodes, row => row.x) - 30, x1 = d3.max(nodes, row => row.x) + 80, y0 = d3.min(nodes, row => row.y) - 30, y1 = d3.max(nodes, row => row.y) + 30;
  const scale = Math.max(.2, Math.min(1.5, (width - 20) / (x1 - x0), (height - 20) / (y1 - y0)));
  svg.call(zoom.transform, d3.zoomIdentity.translate(width / 2, height / 2).scale(scale).translate(-(x0 + x1) / 2, -(y0 + y1) / 2));
}

// ---------- step 3: one person ----------
function inspect(id) { candidateId = id; showScreen('recommendations'); }
function section(title, ...children) {
  const box = element('section', 'person-section');
  box.append(element('h2', '', title), ...children);
  return box;
}
function renderPerson() {
  const seed = selectedSeed(), rows = recommendations(), row = selectedCandidate();
  const index = rows.indexOf(row);
  byId('backToAll').textContent = `← All ${rows.length} suggestions for ${seed.name}`;
  const card = byId('personCard');
  card.dataset.candidateId = row.id;
  card.dataset.seed = seed.name;
  const meta = element('p', 'person-meta', `${row.topic_group || 'Other topics'} · in a different research group from ${seed.name} · `);
  if (/^https:\/\/openalex\.org\/A[0-9]+$/.test(row.id)) {
    const profile = element('a', 'profile-source', 'Publication profile (OpenAlex)');
    profile.href = row.id; profile.target = '_blank'; profile.rel = 'noopener';
    meta.append(profile);
  }
  const heading = element('h1', 'rec-name', row.name);
  heading.id = 'personHeading'; heading.tabIndex = -1;

  const shared = sharedTopics(seed, row), others = row.topics.filter(t => !shared.includes(t));
  const facts = element('dl', 'topic-facts');
  const fact = (label, value) => { if (value) facts.append(element('dt', '', label), element('dd', '', value)); };
  fact(`Shared with ${seed.name}`, topicList(shared));
  fact(shared.length ? 'Other topics' : 'Topics', topicList(others));
  const why = element('p', '', shared.length
    ? `${row.name} works on some of the same topics as ${seed.name}, in a different research group.`
    : `${row.name}'s topics differ from ${seed.name}'s, but many co-author routes link the two, which is why ${row.name} ranks here.`);
  const papers = element('ul', 'paper-list');
  for (const title of row.sample_papers) papers.append(element('li', '', title));
  const whySection = section('Why this person', why, facts);
  if (row.sample_papers.length) whySection.append(element('h3', '', 'Example papers'), papers);

  const route = section('Who could introduce you');
  if (row.path_ids) {
    const chain = element('ol', 'chain');
    row.path_ids.forEach((id, i, path) => {
      const step = element('li', 'path-step-node');
      const role = i === 0 ? 'The professor you chose' : i === path.length - 1 ? `Suggested researcher, co-author of ${lastName(personName(path[i - 1]))}` : `Co-author of ${lastName(personName(path[i - 1]))}`;
      step.append(element('span', 'who', personName(id)), element('span', 'role', role));
      chain.append(step);
    });
    route.append(chain);
    route.append(element('p', 'fine-print', 'Each neighbor in this chain wrote at least one paper together between 2015 and 2019. That does not mean they know each other well or will make an introduction.'));
    const first = personName(row.path_ids[1]);
    const tip = element('p', 'tip');
    tip.append(element('strong', '', 'Easiest first step: '), document.createTextNode(`ask ${seed.name} whether they know ${first}, or how they would reach ${row.name}. Writing to ${row.name} directly about one of their papers also works.`));
    route.append(tip);
  } else route.append(element('p', '', 'No route within three co-authors was found. Writing to them directly is the best option.'));

  const reach = section('Reach out');
  reach.append(element('p', 'fine-print', 'Each button opens a short draft you can edit and copy. Nothing is sent.'));
  const actions = element('div', 'actions');
  if (row.path_ids) actions.append(button(`Draft a note to ${seed.name}`, event => openDraft('intro', event.currentTarget), 'outreach-button'));
  actions.append(button(`Draft an email to ${row.name}`, event => openDraft('direct', event.currentTarget), `outreach-button${row.path_ids ? ' secondary' : ''}`));
  reach.append(actions);

  const details = element('details', 'ranking-details');
  const metrics = element('dl', 'metrics');
  for (const [label, value] of [['Rank', `${row.rank} of ${rows.length}`], ['Topic overlap', number(row.topic_similarity)], ['Three-step routes', String(row.three_hop_paths)], ['Route bonus', number(row.path_bonus)], ['Score', number(row.score)]]) {
    const item = element('div'); item.append(element('dt', '', label), element('dd', '', value)); metrics.append(item);
  }
  details.append(element('summary', '', 'How this suggestion was ranked'),
    element('p', 'fine-print', 'The score adds the topic overlap (shared topics divided by all topics of both people) to a bonus for the number of three-step co-author routes, which stops growing after a few routes. These are network measures, not probabilities.'), metrics);
  card.replaceChildren(heading, meta, whySection, route, reach, details);

  const prev = rows[index - 1], next = rows[index + 1];
  byId('prevPerson').hidden = !prev; byId('nextPerson').hidden = !next;
  if (prev) byId('prevPerson').textContent = `← ${prev.name}`;
  if (next) byId('nextPerson').textContent = `${next.name} →`;
}
function openDraft(kind, trigger) {
  const seed = selectedSeed(), row = selectedCandidate();
  const topic = row.topics.length ? lowerFirst(plainTopic(row.topics[0])) : 'their research';
  const paper = row.sample_papers[0];
  const path = row.path_ids || [];
  returnFocus = trigger;
  byId('copyStatus').textContent = '';
  const modal = byId('introModal');
  modal.dataset.kind = kind;
  if (kind === 'intro') {
    const first = personName(path[1]), second = personName(path[2]);
    byId('draftHeading').textContent = `Note to ${seed.name}`;
    byId('draftNote').textContent = `Ask the professor you know for an introduction or advice. Replace the parts in brackets.`;
    byId('modalEmailText').value = `Subject: A question about ${row.name}'s research\n\nDear Professor ${lastName(seed.name)},\n\nI'm a UIUC student [your year and major], and I enjoyed [your class, or a paper of yours]. I'm interested in ${topic}, and I came across ${row.name}'s work${paper ? `, including "${paper}"` : ''}.\n\nI noticed that you have published with ${first}, who has worked with ${second}, a co-author of ${row.name}. Would you be comfortable introducing me to ${first}, or do you have advice on the best way to reach ${row.name}?\n\nThank you for your time,\n[Your name]`;
  } else {
    byId('draftHeading').textContent = `Email to ${row.name}`;
    byId('draftNote').textContent = `A short, direct email that mentions their work. Replace the parts in brackets.`;
    byId('modalEmailText').value = `Subject: Question about your work on ${topic}\n\nDear Dr. ${lastName(row.name)},\n\nI'm a UIUC student [your year and major] interested in ${topic}. I read ${paper ? `"${paper}"` : 'about your research'} and would like to learn more about your group's work.\n\nWould you be open to a short conversation about your research, and whether there is a way for a student to get involved?\n\nThank you,\n[Your name]`;
  }
  modal.showModal(); byId('modalEmailText').focus();
}
function downloadText(text, filename) {
  const url = URL.createObjectURL(new Blob([text], {type: 'text/plain'})); const link = element('a');
  link.href = url; link.download = filename; document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function copyDraft() {
  try { if (!navigator.clipboard) throw new Error('Clipboard unavailable'); await navigator.clipboard.writeText(byId('modalEmailText').value); byId('copyStatus').textContent = 'Copied.'; }
  catch { const box = byId('modalEmailText'); box.select(); byId('copyStatus').textContent = 'Copying is blocked in this browser. The text is selected, so press Ctrl+C (Cmd+C on a Mac).'; }
}

// ---------- navigation ----------
function syncLocation(replace = false) {
  const url = new URL(location.href);
  url.hash = activeScreen;
  if (selectedSeedId) url.searchParams.set('seed', selectedSeedId); else url.searchParams.delete('seed');
  if (candidateId) url.searchParams.set('candidate', candidateId); else url.searchParams.delete('candidate');
  if (url.href !== location.href) history[replace ? 'replaceState' : 'pushState'](null, '', url);
}
function restoreLocation() {
  if (!appData) return;
  const url = new URL(location.href);
  const seed = url.searchParams.get('seed');
  selectedSeedId = appData.seeds.some(row => row.id === seed) ? seed : null;
  const candidate = url.searchParams.get('candidate');
  candidateId = selectedSeedId && recommendations().some(row => row.id === candidate) ? candidate : null;
  const wanted = url.hash.slice(1);
  showScreen(['researchers', 'map', 'recommendations'].includes(wanted) ? wanted : 'researchers', false);
  syncLocation(true);
}
function showScreen(screen, record = true) {
  if (!appData) return;
  // Never show a researcher the student did not choose.
  if (screen !== 'researchers' && !selectedSeedId) screen = 'researchers';
  if (screen === 'recommendations' && !candidateId) screen = 'map';
  if (screen !== 'recommendations' && screen !== 'map') candidateId = null;
  if (screen === 'map') candidateId = null;
  activeScreen = screen;
  const ids = {researchers: 'screenSeeds', map: 'screenMap', recommendations: 'screenRecs'};
  document.querySelectorAll('.screen').forEach(node => { node.hidden = node.id !== ids[screen]; });
  document.querySelectorAll('.step').forEach(step => {
    const target = step.dataset.screen;
    step.disabled = (target === 'map' && !selectedSeedId) || (target === 'recommendations' && !candidateId);
    if (target === screen) step.setAttribute('aria-current', 'step'); else step.removeAttribute('aria-current');
  });
  if (screen === 'researchers') renderSeedList();
  if (screen === 'map') renderOverview();
  if (screen === 'recommendations') renderPerson();
  if (record) {
    syncLocation();
    window.scrollTo(0, 0);
    const heading = screen === 'recommendations' ? byId('personHeading') : byId('main');
    heading?.focus({preventScroll: true});
  }
}

byId('retryLoad').addEventListener('click', loadData);
byId('seedSearchInput').addEventListener('input', renderSeedList);
byId('topicFilter').addEventListener('change', renderSeedList);
document.querySelectorAll('.step').forEach(step => step.addEventListener('click', () => showScreen(step.dataset.screen)));
byId('changeSeed').addEventListener('click', () => showScreen('researchers'));
byId('backToAll').addEventListener('click', () => showScreen('map'));
byId('prevPerson').addEventListener('click', () => { const rows = recommendations(); inspect(rows[rows.indexOf(selectedCandidate()) - 1].id); });
byId('nextPerson').addEventListener('click', () => { const rows = recommendations(); inspect(rows[rows.indexOf(selectedCandidate()) + 1].id); });
byId('zoomIn').addEventListener('click', () => { if (mapState) mapState.svg.call(mapState.zoom.scaleBy, 1.3); });
byId('zoomOut').addEventListener('click', () => { if (mapState) mapState.svg.call(mapState.zoom.scaleBy, 1 / 1.3); });
byId('resetZoom').addEventListener('click', fitMap);
byId('closeDraft').addEventListener('click', () => byId('introModal').close());
byId('introModal').addEventListener('close', () => returnFocus?.focus());
byId('introModal').addEventListener('click', event => {
  if (event.target !== byId('introModal')) return;
  const box = event.target.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) event.target.close();
});
byId('copyDraft').addEventListener('click', copyDraft);
byId('downloadDraft').addEventListener('click', () => downloadText(byId('modalEmailText').value, 'bridgefinder-draft.txt'));
window.addEventListener('popstate', restoreLocation);
let resizeTimer;
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (appData && activeScreen === 'map') renderMap(); }, 120); });
loadData();
