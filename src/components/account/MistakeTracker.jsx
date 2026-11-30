'use client';
import {useEffect,useRef,useState} from 'react';
import {useAccount} from './AccountProvider';
import {ERROR_TAGS,cleanErrorTags} from '../content/error-tags.mjs';
import {savedMistakeSessions,readMistakeWork,mistakeKey,updateMistakeWork,mistakeWeeks} from '../../lib/mistake-tracker.mjs';
import {loadMistakeTest,prepareMistakeAttempt,mistakeExplanations} from './mistake-content.mjs';
import ExamPassageReview from '../content/ExamPassageReview';
import '../content/practice-exam.css';
import './mistake-tracker.css';

const names={'Misheard':'Не расслышал','Spelling':'Орфография','Distractor':'Отвлекающий вариант','Time management':'Не хватило времени',Other:'Без причины'};
const date=t=>new Date(t).toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
export default function MistakeTracker(){
 const {user,ready}=useAccount(),owner=user?.id||'guest';
 const [data,setData]=useState(null),[loading,setLoading]=useState(true),[message,setMessage]=useState(''),[retry,setRetry]=useState(0);
 const [skill,setSkill]=useState('all'),[status,setStatus]=useState('open'),[kind,setKind]=useState('incorrect'),[reason,setReason]=useState('all'),[query,setQuery]=useState(''),[limit,setLimit]=useState(30),[review,setReview]=useState(null),[opening,setOpening]=useState(null);
 const workRef=useRef({}),generation=useRef(0);
 useEffect(()=>{if(!ready)return;const controller=new AbortController(),generationId=++generation.current;setData(null);setReview(null);setLoading(true);setMessage('');workRef.current=readMistakeWork(localStorage,owner);
  (async()=>{
   const sessions=savedMistakeSessions(localStorage,owner),content=new Map(),failed=new Set(),attempts=[];
   // Fetch only tests with saved completed sessions. A failed test can be retried.
   for(const id of new Set(sessions.map(s=>s.testId))){try{content.set(id,await loadMistakeTest(id,controller.signal));}catch{if(controller.signal.aborted)return;failed.add(id);}}
   for(const {testId,session} of sessions){const value=content.get(testId);if(!value)continue;try{attempts.push(prepareMistakeAttempt(value.test,value.key,session));}catch{failed.add(testId);}}
   if(controller.signal.aborted)return;
   setData({owner,attempts,work:workRef.current,failed:failed.size});setLoading(false);
  })().catch(()=>{if(!controller.signal.aborted){setMessage('Не удалось загрузить историю. Попробуйте ещё раз.');setLoading(false);}});
  return()=>{controller.abort();if(generation.current===generationId)generation.current++;};
 },[owner,ready,retry]);
 const active=data?.owner===owner?data:null;
 function save(id,patch){
  const work=updateMistakeWork(workRef.current,id,patch);
  try{localStorage.setItem(mistakeKey(owner),JSON.stringify(work));workRef.current=work;setData(d=>d?.owner===owner?{...d,work}:d);setMessage('');}catch{setMessage('Изменения не сохранены: хранилище браузера недоступно или заполнено.');}
 }
 const attempts=(active?.attempts||[]).filter(a=>skill==='all'||a.test.resource===skill);
 const all=attempts.flatMap(a=>a.mistakes.map(m=>({...m,attempt:a,work:active.work[m.id]||{}}))).sort((a,b)=>b.finishedAt-a.finishedAt||a.part-b.part||+a.number-+b.number);
 const answered=all.filter(m=>m.status==='incorrect'),blanks=all.filter(m=>m.status==='blank'),done=all.filter(m=>m.work.resolved).length;
 const tagsFor=m=>m.work.tags??m.tags;
 const reasons=[...ERROR_TAGS,'Other'].map(tag=>({tag,count:answered.filter(m=>tag==='Other'?!tagsFor(m).length:tagsFor(m).includes(tag)).length}));
 const max=Math.max(1,...reasons.map(r=>r.count)),weeks=mistakeWeeks(attempts);
 const visible=all.filter(m=>(kind==='all'||m.status===kind)&&(status==='all'||(status==='done'?m.work.resolved:!m.work.resolved))&&(reason==='all'||(reason==='Other'?!tagsFor(m).length:tagsFor(m).includes(reason)))&&`${m.title} ${m.number} ${m.response} ${m.correct} ${m.work.note||''}`.toLowerCase().includes(query.toLowerCase()));
 useEffect(()=>setLimit(30),[skill,status,kind,reason,query]);
 async function open(m){const request=++generation.current;setOpening(m.id);setMessage('');try{const explanations=await mistakeExplanations(m.testId);if(request===generation.current)setReview({m,explanations});}catch{if(request===generation.current)setMessage('Не удалось открыть разбор. Попробуйте ещё раз.');}finally{if(request===generation.current)setOpening(null);}}
 function toggleTag(m,tag){const tags=tagsFor(m);save(m.id,{tags:tags.includes(tag)?tags.filter(t=>t!==tag):[...tags,tag]});}
 if(review&&active){const {m,explanations}=review;return <div className="practice-exam mistake-review" data-theme="light" style={{'--exam-font-size':'16px'}}><header className="mistake-review-heading"><strong>{m.title} · {m.resource==='reading'?'Reading':'Listening'} · Вопрос {m.number}</strong><button type="button" onClick={()=>setReview(null)}>Закрыть разбор ×</button></header><ExamPassageReview key={m.id} test={m.attempt.test} answers={m.attempt.session.answers} rows={m.attempt.rows} initialRow={m.row} explanations={explanations} highlights={m.attempt.session.highlights||[]} errorTags={{...cleanErrorTags(m.attempt.session.errorTags),...Object.fromEntries(m.attempt.mistakes.map(item=>[`${item.part}:${item.number}`,active.work[item.id]?.tags??item.tags]))}} onBack={()=>setReview(null)} onToggleErrorTag={(key,tag)=>{const item=all.find(item=>item.attempt===m.attempt&&`${item.part}:${item.number}`===key);if(item)toggleTag(item,tag);}}/><div className="mistake-review-bottom"><span>Разберите ответ и вернитесь к тексту или записи.</span><button type="button" onClick={()=>{save(m.id,{resolved:true});setReview(null);}}>Отметить проработанной ✓</button></div></div>;}
 return <div className="view-content mistake-tracker" lang="ru">
  <header className="mt-heading"><div><p className="section-kicker">Учимся на своих попытках</p><h1>Трекер ошибок</h1><p>Найдите причину, разберите вопрос и закрепите результат.</p></div><label>Навык<select aria-label="Навык" value={skill} onChange={e=>setSkill(e.target.value)}><option value="all">Reading + Listening</option><option value="reading">Reading</option><option value="listening">Listening</option></select></label></header>
  {message&&<p role="status" className="mt-notice">{message}</p>}
  {loading||!ready?<p role="status">Собираем ошибки из сохранённых попыток…</p>:<>
   <div className="mt-stats"><section><span>Неверных ответов</span><strong>{answered.length}</strong><small>Во всех сохранённых попытках</small></section><section><span>Пропущено</span><strong>{blanks.length}</strong><small>Отдельно от неверных ответов</small></section><section><span>В работе</span><strong>{all.length-done}</strong><small>Ошибки и пропуски для разбора</small></section><section><span>Проработано</span><strong>{done}</strong><small>Отмечено вами после разбора</small></section></div>
   {!attempts.length&&!active?.failed?<section className="mt-panel mt-empty"><h2>Начните с одной попытки</h2><p>После завершения теста здесь появятся неверные и пропущенные ответы. Правильные ответы и задания без ключа в трекер не попадают.</p><a href="/?view=listening">Открыть Listening →</a><a href="/?view=reading">Открыть Reading →</a></section>:<>
    <div className="mt-charts"><section className="mt-panel"><div className="mt-panel-title"><div><p className="section-kicker">Почему не получилось</p><h2>Причины ошибок</h2></div>{reason!=='all'&&<button type="button" onClick={()=>setReason('all')}>Сбросить</button>}</div><p className="mt-help">Нажмите на столбец, чтобы открыть вопросы. У ошибки может быть несколько причин.</p><div className="mt-reasons" role="group" aria-label="Причины неверных ответов">{reasons.map(({tag,count},i)=><button type="button" key={tag} aria-pressed={reason===tag} onClick={()=>{setReason(reason===tag?'all':tag);setKind('incorrect');setStatus('all');}}><span>{names[tag]}</span><span className={`mt-track mt-colour-${i}`}><i style={{width:`${count/max*100}%`}}/></span><b>{count}</b></button>)}</div></section>
    <section className="mt-panel"><p className="section-kicker">Последние шесть недель</p><h2>Ошибки по неделям</h2><p className="mt-help">Доля неверных ответов среди всех проверенных вопросов. Пропуски считаются отдельно.</p><div className="mt-weeks" role="img" aria-label={weeks.map(w=>`${date(w.start)}: ${w.rate===null?'нет попыток':`${w.rate}% неверных, ${w.blank} пропусков`}`).join('; ')}>{weeks.map(w=><div key={w.start} title={`${date(w.start)}: ${w.incorrect} неверных из ${w.total}, ${w.blank} пропусков · ${w.attempts} попыток`}><span>{w.rate===null?'—':`${w.rate}%`}</span><div className="mt-week-track"><i style={{height:`${w.rate||0}%`}}/></div><small>{date(w.start)}</small></div>)}</div><p className="mt-help">Пустая неделя означает отсутствие данных. Повторные попытки учитываются.</p></section></div>
    <section className="mt-panel mt-list"><div className="mt-panel-title"><div><p className="section-kicker">От наблюдения к практике</p><h2>Вопросы для разбора <small>{visible.length}</small></h2></div></div>
    <div className="mt-filters"><label>Ответ<select value={kind} onChange={e=>setKind(e.target.value)}><option value="incorrect">Неверные</option><option value="blank">Пропущенные</option><option value="all">Все</option></select></label><label>Статус<select value={status} onChange={e=>setStatus(e.target.value)}><option value="open">В работе</option><option value="done">Проработано</option><option value="all">Все статусы</option></select></label><label>Причина<select value={reason} onChange={e=>setReason(e.target.value)}><option value="all">Все причины</option>{[...ERROR_TAGS,'Other'].map(t=><option key={t} value={t}>{names[t]}</option>)}</select></label><label className="mt-search">Поиск<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Тест, ответ или заметка"/></label></div>
    {!visible.length&&<p className="mt-empty">По этим фильтрам ошибок нет. Попробуйте изменить фильтры.</p>}
    <div className="mt-cards">{visible.slice(0,limit).map(m=><article className="mt-error" key={m.id}><div className="mt-error-top"><div><span className="section-kicker">{m.resource} · {date(m.finishedAt)}</span><h3>{m.title} · Part {m.part} · Вопрос {m.number}</h3></div><span className={`mt-badge ${m.work.resolved?'done':''}`}>{m.work.resolved?'Проработано':m.status==='blank'?'Пропущено':'В работе'}</span></div><dl><div><dt>Ваш ответ</dt><dd>{m.response||'Не отвечено'}</dd></div><div><dt>Правильный ответ</dt><dd>{m.correct}</dd></div></dl><div className="mt-tags" role="group" aria-label={`Причины ошибки, вопрос ${m.number}`}>{ERROR_TAGS.map(tag=><button type="button" key={tag} aria-pressed={tagsFor(m).includes(tag)} onClick={()=>toggleTag(m,tag)}>{names[tag]}</button>)}</div><label className="mt-note">Что запомнить<textarea key={`${m.id}:${m.work.updatedAt||0}`} defaultValue={m.work.note||''} maxLength={2000} placeholder="Почему ошиблись и что поможет в следующий раз?" onBlur={e=>{if(e.target.value!==(m.work.note||''))save(m.id,{note:e.target.value});}}/></label><div className="mt-card-actions"><button type="button" className="button" disabled={opening!==null} onClick={()=>open(m)}>{opening===m.id?'Открываем…':'Разобрать в контексте ↗'}</button><button type="button" onClick={()=>save(m.id,{resolved:!m.work.resolved})}>{m.work.resolved?'Вернуть в работу':'Проработано ✓'}</button></div></article>)}</div>
    {visible.length>limit&&<button type="button" className="mt-more" onClick={()=>setLimit(n=>n+30)}>Показать ещё 30</button>}</section>
   </>}
   {active?.failed>0&&<p role="status" className="mt-notice">Не удалось загрузить {active.failed} тест(а). История показана частично. <button type="button" onClick={()=>setRetry(n=>n+1)}>Повторить загрузку</button></p>}
   <p className="mt-footnote">Ответы, заметки и статусы доступны в этом браузере для текущего профиля. «Проработано» — ваша отметка, а не подтверждение повторным тестом. Каждая завершённая попытка учитывается отдельно.</p>
  </>}
 </div>;
}
