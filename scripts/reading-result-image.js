/* Embedded in the standalone test: no network access or external dependencies. */
async function downloadResultImage(report) {
  const canvas = document.createElement('canvas');
  canvas.width = 1400;
  canvas.height = 2000;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser cannot create a result image. Please download the text report instead.');

  const colors = {
    ink: '#203b3a', muted: '#637773', green: '#166c58', red: '#a43e32',
    line: '#dce4df', background: '#f3f6f3', pale: '#e9f3ed'
  };
  let shortened = false;
  const text = (value, x, y, font = '22px Arial', color = colors.ink) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(String(value), x, y);
  };
  const fit = (value, width, font) => {
    ctx.font = font;
    const original = String(value).replace(/\s+/g, ' ').trim();
    if (ctx.measureText(original).width <= width) return original;
    shortened = true;
    const chars = Array.from(original);
    while (chars.length && ctx.measureText(chars.join('') + '…').width > width) chars.pop();
    return chars.join('') + '…';
  };
  const box = (x, y, w, h, fill, radius = 12) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const line = (x1, y1, x2, y2) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = colors.line; ctx.lineWidth = 1; ctx.stroke();
  };
  const marker = (x, y, correct) => {
    ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fillStyle = correct ? '#e0efe5' : '#f9e7e3'; ctx.fill();
    ctx.beginPath(); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.strokeStyle = correct ? colors.green : colors.red;
    if (correct) {
      ctx.moveTo(x - 6, y); ctx.lineTo(x - 1, y + 5); ctx.lineTo(x + 7, y - 5);
    } else {
      ctx.moveTo(x - 5, y - 5); ctx.lineTo(x + 5, y + 5);
      ctx.moveTo(x + 5, y - 5); ctx.lineTo(x - 5, y + 5);
    }
    ctx.stroke();
  };

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  box(36, 36, 1328, 1928, '#ffffff', 22);
  text('IELTS ACADEMIC READING / PRACTICE RESULT', 76, 91, 'bold 17px Arial', colors.green);
  text('Reading Mock Test', 76, 151, 'bold 48px Arial');
  text(fit(report.name || 'Student / Ученик', 1248, 'bold 29px Arial'), 76, 204, 'bold 29px Arial');
  const date = new Date(report.completedAt);
  const dateLabel = Number.isNaN(date.getTime()) ? '' : date.toLocaleString('ru-RU');
  const elapsed = Math.max(0, Math.floor(Number(report.elapsed) || 0));
  text(`${dateLabel}   ·   Time: ${Math.floor(elapsed / 60)} min ${String(elapsed % 60).padStart(2, '0')} sec   ·   Answered: ${report.answered}/${report.total}`, 76, 243, '20px Arial', colors.muted);

  box(76, 271, 1248, 154, colors.pale);
  text(`${report.score} / ${report.total}`, 106, 351, 'bold 62px Arial', colors.green);
  text('Correct answers / Правильных ответов', 109, 391, '20px Arial', colors.muted);
  line(747, 298, 747, 399);
  text(String(report.band), 787, 350, 'bold 56px Arial', colors.green);
  text('Estimated Academic band', 787, 390, '20px Arial', colors.muted);

  report.parts.forEach((part, i) => {
    const x = 76 + i * 424;
    box(x, 451, 400, 91, colors.background);
    text(`PART ${i + 1}`, x + 18, 477, 'bold 14px Arial', colors.green);
    text(fit(part.title, 275, '18px Arial'), x + 18, 512, '18px Arial');
    text(`${part.score}/${part.total}`, x + 305, 514, 'bold 27px Arial');
  });
  text('Answer review / Проверка ответов', 76, 590, 'bold 28px Arial');

  const rows = Array.from({ length: report.total }, (_, i) => report.rows.find(row => Number(row.number) === i + 1) || {
    number: i + 1, answer: '', expected: '—', correct: false
  });
  rows.forEach((row, index) => {
    const col = index < 20 ? 0 : 1;
    const position = index % 20;
    const x = 76 + col * 636;
    const y = 649 + position * 59;
    if (position % 2 === 0) box(x, y, 612, 59, '#f7f9f7', 0);
    text(String(row.number).padStart(2, '0'), x + 12, y + 27, 'bold 19px Arial', colors.muted);
    const answer = row.answer && String(row.answer).trim() ? row.answer : '— unanswered';
    text(fit(answer, 490, 'bold 22px Arial'), x + 53, y + 27, 'bold 22px Arial', row.correct ? colors.green : colors.red);
    text(fit('Правильный ответ: ' + row.expected, 490, '17px Arial'), x + 53, y + 49, '17px Arial', colors.muted);
    marker(x + 583, y + 28, row.correct);
    line(x, y + 59, x + 612, y + 59);
  });

  text('Учебный результат. Band приблизительный.', 76, 1917, '20px Arial', colors.muted);
  text('Source credit: @ieltswithkhmdv', 76, 1948, '17px Arial', colors.muted);
  if (shortened) text('Full answers: .txt report.', 76, 1850, '17px Arial', colors.muted);

  const blob = await new Promise((resolve, reject) => canvas.toBlob(value => {
    if (value) resolve(value);
    else reject(new Error('Could not create the PNG. Please download the text report instead.'));
  }, 'image/png'));
  const name = String(report.name || 'Student').replace(/[^\p{L}\p{N}_-]/gu, '_').slice(0, 80);
  downloadBlob(blob, `IELTS-Reading-Result-${name}.png`);
}
