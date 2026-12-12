// Embedded in the standalone test. Uses the exact question version in the source PDF.
function normalizeAnswer(value) {
  return String(value || '').normalize('NFKC').trim()
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '').trim()
    .replace(/\s+/g, ' ').toLowerCase();
}

function estimateBand(score) {
  const boundaries = [[39,9],[37,8.5],[35,8],[33,7.5],[30,7],[27,6.5],
    [23,6],[19,5.5],[15,5],[13,4.5],[10,4],[8,3.5],[6,3],[4,2.5]];
  const match = boundaries.find(([minimum]) => score >= minimum);
  return match ? match[1].toFixed(1) : '< 2.5';
}

function gradeAnswers(answers) {
  const usedPairLetters = new Set();
  const rows = MARKING.answers.map((key, i) => {
    const number = i + 1;
    const answer = String(answers[number] || '');
    const normalized = normalizeAnswer(answer);
    const maxWords = number >= 8 && number <= 13 ? 1 : number >= 22 && number <= 26 ? 2 : null;
    const wordCount = normalized ? normalized.split(' ').length : 0;
    let correct;
    if (number === 20 || number === 21) {
      correct = ['a', 'd'].includes(normalized) && !usedPairLetters.has(normalized);
      if (correct) usedPairLetters.add(normalized);
    } else {
      correct = (MARKING.alternatives[number] || [key]).some(v => normalizeAnswer(v) === normalized);
    }
    if (maxWords !== null && wordCount > maxWords) correct = false;
    return {number, answer, correct: !!correct,
      expected: number === 20 || number === 21 ? 'A + D (either order)' : (MARKING.alternatives[number] || [key]).join(' / '),
      explanation: MARKING.explanations[i], wordLimitExceeded: maxWords !== null && wordCount > maxWords};
  });
  const score = rows.filter(r => r.correct).length;
  return {rows, score, total:40, band:estimateBand(score),
    answered:rows.filter(r => r.answer.trim()).length,
    parts:DATA.passages.map(p => ({title:p.title,
      score:rows.filter(r => r.number >= p.first && r.number <= p.last && r.correct).length,
      total:p.last-p.first+1}))};
}

function resultReport() {
  return {...gradeAnswers(state.answers), name:state.name || 'Student',
    completedAt:state.completedAt || new Date().toISOString(),
    elapsed:Math.max(0, Math.min(3600, 3600-state.remaining)), keyRevision:MARKING.revision};
}

function formatElapsed(seconds) {
  return Math.floor(seconds/60) + ' min ' + seconds%60 + ' sec';
}

function formatCompleted(iso) {
  return new Date(iso).toLocaleString('ru-RU', {year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',timeZoneName:'short'});
}

function resultFilename(extension) {
  return 'IELTS-Reading-Result-' + (state.name || 'Student').replace(/[^\p{L}\p{N}_-]/gu,'_').slice(0,80) + '.' + extension;
}

function sourceNotesHTML() {
  return '<p class="small">Source credit: @ieltswithkhmdv</p>';
}

function showResult() {
  const report = resultReport();
  $('#finish-card').classList.add('result-card');
  $('#finish-card').innerHTML = `<div class="eyebrow">${state.expired?'TIME IS UP':'ATTEMPT COMPLETE'} / READING RESULT</div>
    <h1>Your result / Результат</h1>
    <p class="result-person"><strong>${esc(report.name)}</strong><br>${esc(formatCompleted(report.completedAt))} · ${esc(formatElapsed(report.elapsed))}</p>
    <div class="score-grid"><div class="score-tile"><b>${report.score}<small> / 40</small></b><span>Correct answers / Верных</span></div><div class="score-tile"><b>${esc(report.band)}</b><span>Estimated IELTS band</span></div></div>
    <div class="part-scores">${report.parts.map((p,i)=>`<span>Part ${i+1}<strong>${p.score} / ${p.total}</strong></span>`).join('')}</div>
    <p class="small result-caption">Отвечено: ${report.answered}/40 · Без ответа: ${40-report.answered}</p>
    <div class="export-actions"><button class="primary" id="download-image">Скачать результат картинкой (.png)</button><button id="download">Скачать ответы и проверку (.txt)</button></div>
    <h2 class="review-title">Answer review / Проверка ответов</h2>
    <div class="answer-review">${report.rows.map(r=>`<details class="review-row ${r.correct?'correct':'incorrect'}"><summary><span class="result-mark" aria-label="${r.correct?'Correct':'Incorrect'}">${r.correct?'✓':'×'}</span><b>${r.number}</b><span class="review-answer">${esc(r.answer||'— нет ответа —')}</span><span class="review-expected">${r.correct?'Верно':'Правильный ответ: '+esc(r.expected)}</span></summary><p>${esc(r.explanation)}${r.wordLimitExceeded?' Превышено допустимое число слов.':''}</p></details>`).join('')}</div>
    ${sourceNotesHTML()}<button class="secondary" id="close-result">Вернуться к текстам / Review test</button>`;
  $('#finish-modal').classList.remove('hidden');
  $('#download').onclick = download;
  $('#download-image').onclick = async () => {
    const button = $('#download-image');
    button.disabled=true; button.textContent='Создаём картинку…';
    try {await downloadResultImage(report);toast('Картинка сохранена.');}
    catch(error){toast('Не удалось скачать картинку. Сохраните текстовый отчёт или сделайте скриншот.');}
    finally {button.disabled=false;button.textContent='Скачать результат картинкой (.png)';}
  };
  $('#close-result').onclick=()=>$('#finish-modal').classList.add('hidden');
}

function download() {
  const r=resultReport();
  const text=['IELTS ACADEMIC READING — MOCK TEST RESULT',
    'Source: READING MOCK TEST.pdf / @ieltswithkhmdv',
    'Name: '+r.name, 'Completed: '+formatCompleted(r.completedAt),
    'Time used: '+formatElapsed(r.elapsed), 'Correct: '+r.score+'/40',
    'Estimated IELTS Academic band: '+r.band, 'Answered: '+r.answered+'/40',
    'Practice result. Band conversion is approximate.',
    ...r.parts.map((p,i)=>'Part '+(i+1)+': '+p.score+'/'+p.total+' — '+p.title), '',
    ...r.rows.flatMap(row=>[
      row.number+'. '+(row.answer||'[unanswered]')+' | '+(row.correct?'CORRECT':'INCORRECT')+' | Правильный ответ: '+row.expected,
      '   '+row.explanation]), '', 'Версия ответов: '+r.keyRevision,
    'Источники правильных ответов:',...MARKING.sources.map(s=>s.title+': '+s.url)].join('\r\n');
  downloadBlob(new Blob(['\ufeff'+text],{type:'text/plain;charset=utf-8'}),resultFilename('txt'));
}
