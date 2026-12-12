let selectedMatching = null;

function enhanceChoices() {
  if (state.part !== 1) return;
  const group = DATA.groups.find(g => g.first === 14);
  const bank = document.createElement('section');
  bank.className = 'matching-bank';
  bank.setAttribute('aria-label', 'Варианты для абзацев A–G');
  bank.innerHTML = '<h2>Варианты 14–19</h2><p>Перетащите карточку над нужным абзацем. Или нажмите на карточку, затем на место над абзацем.</p><div class="matching-cards"></div><div class="matching-status" role="status" aria-live="polite"></div>';
  if (!state.finished) $('#questions').prepend(bank);
  document.querySelectorAll('#passage [data-paragraph]').forEach((paragraph, i) => {
    const zone = document.createElement('section');
    zone.className = 'paragraph-drop';
    zone.dataset.letter = String.fromCharCode(65+i);
    zone.setAttribute('aria-label', 'Ответы над абзацем '+zone.dataset.letter);
    paragraph.before(zone);
  });
  function assign(number, letter) {
    if (state.finished || !group.questions.some(q => q.number === number)) return;
    state.answers[number] = letter;
    const radio = document.querySelector(`[name="q${number}"][value="${letter}"]`);
    if (radio) radio.checked = true;
    selectedMatching = null;
    update();
    refresh();
    const status = bank.querySelector('.matching-status');
    status.textContent = 'Ответ '+number+' → абзац '+letter;
  }
  function refresh() {
    bank.querySelector('.matching-cards').innerHTML = group.questions.map(q => `<button class="matching-card ${state.answers[q.number]?'assigned':''}" data-matching="${q.number}" draggable="true" aria-pressed="${selectedMatching===q.number}"><b>${q.number}</b><span>${esc(q.text)}</span>${state.answers[q.number]?`<small>Абзац ${esc(state.answers[q.number])}</small>`:''}</button>`).join('');
    bank.querySelectorAll('[data-matching]').forEach(card => {
      const n = Number(card.dataset.matching);
      card.onclick = () => {
        selectedMatching = selectedMatching === n ? null : n;
        refresh();
        bank.querySelector('.matching-status').textContent = selectedMatching ? 'Выбран вариант '+n+'. Нажмите на место над абзацем.' : '';
      };
      card.ondragstart = event => {
        selectedMatching = n;
        event.dataTransfer.setData('text/plain', 'reading-matching:'+n);
        event.dataTransfer.effectAllowed = 'move';
      };
      card.ondragend = () => document.querySelectorAll('.paragraph-drop').forEach(z=>z.classList.remove('over'));
    });
    document.querySelectorAll('.paragraph-drop').forEach(zone => {
      const letter = zone.dataset.letter;
      const assigned = group.questions.filter(q => state.answers[q.number] === letter);
      zone.innerHTML = `<div class="paragraph-drop-title">Абзац ${letter}</div>${!state.finished?`<button class="paragraph-target" ${selectedMatching?'':'aria-disabled="true"'}>Поставить вариант сюда${selectedMatching?' · '+selectedMatching:''}</button>`:''}<div class="paragraph-assigned">${assigned.map(q=>`<div class="placed-card"><b>${q.number}</b><span>${esc(q.text)}</span>${!state.finished?`<button data-remove="${q.number}" aria-label="Убрать ответ ${q.number}">×</button>`:''}</div>`).join('')}</div>`;
      if (state.finished) return;
      zone.querySelector('.paragraph-target').onclick = () => {
        if (selectedMatching) assign(selectedMatching, letter);
        else toast('Сначала выберите карточку 14–19.');
      };
      zone.ondragover = event => {event.preventDefault();zone.classList.add('over');event.dataTransfer.dropEffect='move';};
      zone.ondragleave = event => {if(!zone.contains(event.relatedTarget))zone.classList.remove('over');};
      zone.ondrop = event => {
        event.preventDefault();zone.classList.remove('over');
        const value = event.dataTransfer.getData('text/plain');
        if (/^reading-matching:\d+$/.test(value)) assign(Number(value.split(':')[1]),letter);
      };
      zone.querySelectorAll('[data-remove]').forEach(button => button.onclick = () => {
        const n = button.dataset.remove;
        delete state.answers[n];
        document.querySelectorAll(`[name="q${n}"]`).forEach(r=>r.checked=false);
        update();refresh();
      });
    });
  }
  group.questions.forEach(q => document.querySelectorAll(`[name="q${q.number}"]`).forEach(radio=>radio.addEventListener('input',refresh)));
  const pane = $('#passage');
  pane.ondragover = event => {
    if (!selectedMatching || state.finished) return;
    event.preventDefault();
    const rect = pane.getBoundingClientRect();
    if(event.clientY < rect.top+65) pane.scrollTop-=14;
    if(event.clientY > rect.bottom-65) pane.scrollTop+=14;
  };
  refresh();
}
