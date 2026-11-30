"use client";

import { useEffect, useMemo, useState } from "react";
import { useAccount } from '@/components/account/AccountProvider';
import ExamPassageReview from './ExamPassageReview';
import { scoreExam, scoreParts } from './exam-score.mjs';
import { buildReviewRows, splitResultRows } from './answer-review.mjs';
import ErrorTags from './ErrorTags';
import { buildFocusStats } from '@/lib/practice-ideas.mjs';
import singleReading from '@/data/single-passage-reading-catalog.json';
import singleListening from '@/data/single-section-listening-catalog.json';
import {trackCompletion} from '@/lib/anonymous-analytics.mjs';

const statusLabels = { correct: '✓ Correct', incorrect: '× Incorrect', partial: '◐ Partially correct', blank: '— Unanswered', pending: '○ Not checked' };

export default function ExamResults({ test, answerKey, explanations, questions, answers, flags, session, answered, onToggleErrorTag }) {
  const { recordAttempt, user, syncMessage } = useAccount();
  const [review, setReview] = useState(null);
  const [partFilter, setPartFilter] = useState('all');
  const [filter, setFilter] = useState('all');
  const rows = useMemo(() => buildReviewRows(test, questions, answers, flags, answerKey), [test, questions, answers, flags, answerKey]);
  const resultRows = useMemo(() => splitResultRows(rows), [rows]);
  const score = useMemo(() => scoreExam(test, questions, answers, answerKey), [test, questions, answers, answerKey]);
  const partScores = useMemo(() => scoreParts(test, questions, answers, answerKey), [test, questions, answers, answerKey]);
  const source = (test.resource === 'reading' ? singleReading : singleListening).find(item => item.id === test.id);
  const focusStats = useMemo(() => buildFocusStats(test, questions, answers, answerKey, source?.passageNumber || source?.sectionNumber), [test, questions, answers, answerKey, source]);
  useEffect(()=>{
    if(!session.finishedAt||!questions.length)return;
    trackCompletion(`${test.id}:${session.startedAt||session.finishedAt}`,{resource:test.resource,mode:session.mode==='training'?'training':'exam',scope:test.parts.length>1?'full':'single',completedAt:session.finishedAt});
  },[session.finishedAt,session.startedAt,session.mode,test.id,test.resource,test.parts.length,questions.length]);
  useEffect(() => {
    if (!questions.length || !session.finishedAt) return;
    recordAttempt({ id: `${test.id}:${session.startedAt || session.finishedAt}`, test_id: test.id, title: test.title.slice(0, 240), resource: test.resource, correct: score.correct, total: score.total, checked: score.checked, band: score.band, finished_at: new Date(session.finishedAt).toISOString(), duration_seconds: Math.min(86400, Math.max(0, Math.floor((session.finishedAt - (session.startedAt || session.finishedAt)) / 1000))), focus_stats: focusStats });
  }, [recordAttempt, session.finishedAt, session.startedAt, test.id, test.title, test.resource, score.correct, score.total, score.checked, score.band, questions.length, focusStats]);
  const visible = resultRows.filter(row => (partFilter === 'all' || String(row.part) === partFilter) && (filter === 'all' || (filter === 'unanswered' ? !row.response.trim() : filter === 'answered' ? Boolean(row.response.trim()) : filter === 'incorrect' ? row.status === 'incorrect' : filter === 'partial' ? row.groupStatus === 'partial' : row.status === filter)));
  const isSingleListening = test.resource === 'listening' && test.parts.length === 1;
  const availableCount = questions.filter(question => answerKey?.answers?.[question.number]?.length).length;
  const duration = session.startedAt && session.finishedAt ? Math.min(3600, Math.max(0, Math.floor((session.finishedAt - session.startedAt) / 1000))) : null;
  if (review) return <ExamPassageReview explanations={explanations} test={test} answers={answers} rows={rows} initialRow={review.row} highlights={session.highlights || []} errorTags={session.errorTags || {}} onToggleErrorTag={onToggleErrorTag} onBack={() => setReview(null)} />;
  return <section className="exam-results" aria-labelledby="results-heading">
    <div className="results-sheet">
      <p className="results-account-status">{user ? syncMessage || 'Result added to your account history.' : 'Guest result saved on this device.'} <a href="/?view=profile">{user ? 'My profile →' : 'Sign in to save future progress →'}</a> · <a href="/?view=mistakes">Mistake tracker →</a></p>
      <header className="results-heading"><span className="results-seal" aria-hidden="true">✓</span><p className="section-kicker">Attempt submitted</p><h2 id="results-heading">Your answers, at a glance.</h2><p>{test.title} · {test.resource === 'reading' ? 'Reading' : 'Listening'}</p></header>
      <section className={`results-score${isSingleListening ? ' results-score-single' : ''}`} aria-label="Test score">
        <div><span>Correct answers</span><strong data-testid="correct-score">{score.correct}<small> / {score.total}</small></strong><span>{score.pending ? `${score.pending} not checked` : `${Math.round(score.correct / score.total * 100)}% correct`}</span></div>
        {!isSingleListening && <div><span>Estimated IELTS Band</span><strong data-testid="estimated-band">{score.band ?? '—'}</strong><span>{test.resource === 'reading' ? 'Academic Reading' : 'Listening'}</span></div>}
        {!isSingleListening && <p>{score.pending ? 'Band is unavailable until all answers can be checked.' : score.total !== 40 ? `This test has ${score.total} questions. The standard band conversion applies to 40-question tests.` : <>Practice estimate; exact band boundaries vary by test version. <a href="https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail" target="_blank" rel="noreferrer">About IELTS scoring ↗</a></>}</p>}
      </section>
      <div className="results-stats"><div><strong>{answered}<small> / {questions.length}</small></strong><span>Answered</span></div><div><strong>{questions.length - answered}</strong><span>Unanswered</span></div><div><strong>{duration === null ? '—' : `${String(Math.floor(duration / 60)).padStart(2, '0')}:${String(duration % 60).padStart(2, '0')}`}</strong><span>Time used</span></div></div>
      {test.parts.length > 1 && <section className="results-parts" aria-labelledby="part-scores-heading">
        <h3 id="part-scores-heading">Score by {test.resource === 'reading' ? 'passage' : 'section'}</h3>
        <p>Select a part to see its answers below.</p>
        <div className="results-part-scores">{partScores.map(part => <button key={part.part} type="button" aria-pressed={partFilter === String(part.part)} onClick={() => setPartFilter(current => current === String(part.part) ? 'all' : String(part.part))}>
          <span>{test.resource === 'reading' ? 'Passage' : 'Part'} {part.part}</span>
          <strong>{part.checked ? part.correct : '—'}<small> / {part.total}</small></strong>
          <span>{part.pending ? `${part.pending} not checked` : `${part.total ? Math.round(part.correct / part.total * 100) : 0}% correct`}</span>
          <progress max={part.total || 1} value={part.correct} aria-label={`${test.resource === 'reading' ? 'Passage' : 'Part'} ${part.part}: ${part.correct} correct out of ${part.total}`} />
        </button>)}</div>
      </section>}
      <p className="results-key-note">{availableCount === questions.length ? 'Compare your saved answers with the answer key below.' : availableCount ? `Answer keys available for ${availableCount} of ${questions.length} questions. Remaining answers are saved but not checked.` : 'Your answers are saved. The answer key for this test is not available yet, so answers are not marked correct or incorrect.'}</p>
      <button className="button results-review-open" onClick={() => setReview({ row: rows[0] })}>Review text & questions ↗</button>
      <div className="results-filters">{isSingleListening ? <strong>Answers</strong> : <nav aria-label="Results parts"><button aria-pressed={partFilter === 'all'} onClick={() => setPartFilter('all')}>All parts</button>{test.parts.map(part => <button key={part.id} aria-pressed={partFilter === String(part.id)} onClick={() => setPartFilter(String(part.id))}>Part {part.id}</button>)}</nav>}<label>Show <select value={filter} onChange={event => setFilter(event.target.value)}><option value="all">All answers</option><option value="answered">Answered</option><option value="unanswered">Unanswered</option><option value="correct">Correct</option><option value="incorrect">Incorrect</option><option value="partial">Partially correct groups</option><option value="pending">Not checked</option></select></label></div>
      <div className="results-table-scroll" tabIndex={0} aria-label="Answer comparison"><table className="results-table"><thead><tr><th scope="col">Question</th><th scope="col">Your answer</th><th scope="col">Correct answer</th><th scope="col">Status</th></tr></thead><tbody>{visible.map(row => <tr key={row.name} className={`result-${row.status}`}><th scope="row"><button className="result-number result-question-link" aria-label={`Review question ${row.numbers} in context`} onClick={() => setReview({ row: row.groupRow || row })}>{row.numbers} ↗</button>{row.flagged && <span title="Flagged" aria-label="Flagged"> ⚑</span>}<small>Part {row.part}</small></th><td className="result-response">{row.choices ? row.choices.map((choice,index)=><span key={index}>{index>0?', ':''}<span className={'review-choice-response '+choice.status}>{choice.response||'No answer'}{choice.status==='correct'?' ✓':choice.status==='incorrect'?' ×':''}</span></span>) : row.response || <span className="result-empty">No answer</span>}{["incorrect","blank"].includes(row.status) && <ErrorTags number={row.numbers} part={row.part} tags={session.errorTags || {}} onToggle={onToggleErrorTag} />}</td><td>{row.display ? <span className="result-key">{row.display}</span> : <span className="result-empty">Not available</span>}</td><td><span className={`result-status ${row.status}`}>{statusLabels[row.status]}{row.total ? ` · ${row.credit}/${row.total}` : ''}</span></td></tr>)}</tbody></table>{visible.length === 0 && <p className="results-empty">No answers match this filter.</p>}</div>
      {answerKey?.sources?.length > 0 && <details className="results-sources"><summary>Answer key sources</summary>{answerKey.sources.map(source => source.url ? <a key={`${source.part}-${source.url}`} href={source.url} target="_blank" rel="noreferrer">Part {source.part} · Engnovate ↗</a> : <p key={`${source.part}-${source.reference}`}>Part {source.part} · {String(source.label || '').replace(/\s*\(2\)(?=\s*\.pdf$)/i, '').replace(/\.pdf$/i, '')}</p>)}</details>}
    </div>
  </section>;
}
