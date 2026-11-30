// Runs inside the embedded app after app.js. It records what the participant
// does (screens, choices, opened people, drafts) and posts each event to the
// study page. Typed draft text is never recorded.
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const clean = (value, max = 120) => String(value || '').trim().replace(/\s+/g, ' ').slice(0, max);
  const post = (type, detail = {}) => {
    try { parent.postMessage({bf: 'bridgefinder-app-event', type, detail}, '*'); } catch { /* not embedded */ }
  };
  const screens = {screenSeeds: 'researchers', screenMap: 'network', screenRecs: 'suggestions'};
  let lastScreen = null, lastCard = '', draftOpen = false, lastWheel = 0;

  function checkScreen() {
    for (const [id, name] of Object.entries(screens)) {
      const node = byId(id);
      if (!node || node.hidden || name === lastScreen) continue;
      lastScreen = name;
      if (name === 'network') {
        post('screen', {screen: name, seed: clean(byId('screenMap').dataset.seed)});
        post('card_list', {seed: clean(byId('screenMap').dataset.seed), count: document.querySelectorAll('#suggestionList .suggestion').length});
      } else post('screen', {screen: name});
      if (name !== 'suggestions') lastCard = '';
    }
  }
  function checkCard() {
    const card = byId('personCard');
    if (!card || byId('screenRecs').hidden || !card.dataset.candidateId) return;
    const key = `${card.dataset.seed}@${card.dataset.candidateId}`;
    if (key === lastCard) return;
    lastCard = key;
    const route = [...card.querySelectorAll('.chain .who')].map(step => clean(step.textContent, 80));
    post('card_opened', {seed: clean(card.dataset.seed), candidate: clean(card.querySelector('h1') && card.querySelector('h1').textContent), route});
  }
  function checkDraft() {
    const modal = byId('introModal');
    if (modal.open && !draftOpen) post('draft_opened', {kind: modal.dataset.kind || null, candidate: clean(byId('personCard').querySelector('h1') && byId('personCard').querySelector('h1').textContent)});
    if (!modal.open && draftOpen) post('draft_closed');
    draftOpen = modal.open;
  }
  const observer = new MutationObserver(() => { checkScreen(); checkCard(); checkDraft(); });
  for (const id of Object.keys(screens)) observer.observe(byId(id), {attributes: true, attributeFilter: ['hidden']});
  observer.observe(byId('personCard'), {childList: true});
  observer.observe(byId('introModal'), {attributes: true, attributeFilter: ['open']});

  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const hit = selector => target.closest(selector);
    if (hit('.select-seed-btn')) post('researcher_chosen', {seed: clean(hit('.select-seed-btn').getAttribute('aria-label')).replace(/^Choose /, '')});
    else if (hit('.suggestion')) post('suggestion_from_list', {candidate: clean(hit('.suggestion').querySelector('.person-name').textContent, 80)});
    else if (hit('.map-node')) {
      const node = hit('.map-node');
      const role = ['known', 'suggested', 'introducer'].find(name => node.classList.contains(name)) || 'unknown';
      post('map_person_clicked', {name: clean(node.dataset.name, 60), role});
    }
    else if (hit('.map-link')) post('map_line_clicked');
    else if (hit('.step')) post('nav_tab', {screen: hit('.step').dataset.screen});
    else if (hit('#backToAll')) post('all_suggestions');
    else if (hit('#changeSeed')) post('change_researcher');
    else if (hit('#prevPerson, #nextPerson')) post(hit('#prevPerson') ? 'previous_person' : 'next_person');
    else if (hit('#copyDraft')) post('draft_copied');
    else if (hit('#downloadDraft')) post('draft_downloaded');
    else if (hit('.ranking-details summary')) post('ranking_explanation_toggled', {candidate: clean(byId('personCard').querySelector('h1') && byId('personCard').querySelector('h1').textContent)});
    else if (hit('.profile-source')) post('openalex_profile_opened');
    else if (hit('#zoomIn, #zoomOut, #resetZoom')) post('map_zoom_button', {button: hit('button').id});
    else if (hit('#emptySearch .text-button')) post('search_cleared');
  }, true);
  byId('topoMapSvg').addEventListener('wheel', () => {
    if (Date.now() - lastWheel > 3000) { lastWheel = Date.now(); post('map_scroll_zoom'); }
  }, {passive: true});
  let searchTimer = null;
  byId('seedSearchInput').addEventListener('input', event => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      const query = event.target.value.trim();
      if (query) post('search', {query: clean(query, 60), results: document.querySelectorAll('#seedList .person-row').length});
    }, 1200);
  });
  byId('topicFilter').addEventListener('change', event => post('filter', {filter: 'topicFilter', value: clean(event.target.selectedOptions[0] && event.target.selectedOptions[0].textContent, 60)}));
  post('app_loaded');
  checkScreen();
})();
