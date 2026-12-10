'use strict';
const icons={book:'M3 4.5c3.3-.9 6.1-.3 9 1.5 2.9-1.8 5.7-2.4 9-1.5v14c-3.6-.8-6.4-.2-9 1.5-2.6-1.7-5.4-2.3-9-1.5z M12 6v14',pen:'M4 20l4.6-1 11.8-11.8a2 2 0 0 0-3.6-3.6L5 15.4z M14.5 6l3.6 3.6 M4 21h16',books:'M3 4h4v16H3z M9 4h4v16H9z M15 5l3.5-1 3.8 15.5-3.6 1z',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',users:'M16 20v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M17 4a3.5 3.5 0 0 1 0 6.5 M20 20v-2a4 4 0 0 0-2.5-3.7',device:'M3 4h18v13H3z M7 21h10 M12 17v4',school:'M3 21V10h5 M16 10h5v11H3 M8 21V7l4-4 4 4v14 M10.5 21v-5h3v5 M12 9v2',download:'M12 3v12 M7 11l5 5 5-5 M4 15v5h16v-5',menu:'M3 6h18 M3 12h18 M3 18h18',x:'M6 6l12 12 M18 6L6 18',left:'M14 5l-7 7 7 7',right:'M10 5l7 7-7 7',list:'M8 5h12 M8 12h12 M8 19h12 M3 5h.4 M3 12h.4 M3 19h.4',note:'M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h6',info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 11v6 M12 7v.3',copy:'M8 8h12v13H8z M5 16H3V3h12v2',check:'M4 12l5 5L20 6',trash:'M4 6h16 M9 6V3h6v3 M6 6l1 14h10l1-14 M10 10v6 M14 10v6',more:'M6 9l6 6 6-6',refresh:'M20 8a8 8 0 1 0 .5 7 M20 3v5h-5',plus:'M12 4v16 M4 12h16'};
function icon(name){return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>'}
const $=id=>document.getElementById(id), esc=xml;
const LV=['잘함','보통','노력요함'], titles={write:'교과 기록 작성',activity:'창체 특기사항',bank:'예시문 자료실',progress:'학급 입력 현황',student:'학생별 기록 현황'},descs={activity:'학생이 참여한 활동을 고르고, 실제로 관찰한 모습에 맞는 문장을 기록하세요.',write:'평가 수준을 누른 뒤, 학생에게 맞는 예시문을 골라 적용하세요.',bank:'평가 기준과 문장 예시를 함께 살펴보고, 관찰한 모습에 맞는 표현을 찾아보세요.',progress:'학생 이름을 누르면 학기별 특기사항을, 과목의 숫자를 누르면 평가 입력 화면을 엽니다.',student:'학기를 고른 뒤 교과와 창체 영역별 특기사항을 확인하고 필요한 문단을 복사하세요.'};
const WORKBOOK_EXAMPLES_PER_LEVEL=12;
const KEY='geohak.grade4.records.2026.v1',byId=Object.fromEntries(ITEMS.map(x=>[x.id,x]));
function emptyState(){return {version:1,className:'4학년 3반',students:Array.from({length:19},(_,i)=>({id:i+1,name:''})),records:{},edits:{}}}
function validState(d){
 if(!d||d.version!==1||typeof d.className!=='string'||!Array.isArray(d.students)||!d.students.length||d.students.length>200)return false;
 const ids=new Set();
 for(const st of d.students){if(!Number.isSafeInteger(st.id)||st.id<1||st.id>9999||ids.has(st.id)||typeof st.name!=='string')return false;ids.add(st.id)}
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 if(!obj(d.records)||!obj(d.edits))return false;
 for(const [who,rs] of Object.entries(d.records)){if(!ids.has(Number(who))||!obj(rs))return false;for(const [id,r] of Object.entries(rs)){if(!Object.hasOwn(byId,id)||!obj(r)||!(r.level===null||[0,1,2].includes(r.level))||!Number.isSafeInteger(r.pick)||r.pick<0||(r.level!==null&&r.sentence===undefined&&(!LEGACY_SENTENCES[id]?.[r.level]||r.pick>=LEGACY_SENTENCES[id][r.level].length))||typeof r.note!=='string'||!['append','replace','private'].includes(r.mode))return false;if(r.sentence!==undefined&&typeof r.sentence!=='string')return false;if(r.level!==null&&!byId[id].sentences[r.level])return false}}
 for(const [who,es] of Object.entries(d.edits)){if(!ids.has(Number(who))||!obj(es))return false;for(const [key,e] of Object.entries(es))if(!ITEMS.some(it=>it.term+'-'+it.subject===key)||!obj(e)||typeof e.text!=='string'||typeof e.source!=='string')return false}
 return true;
}
function readRecords(raw){
 const d=JSON.parse(raw);
 if(!validState(d))throw Error('교과기록실 백업 형식을 확인해 주세요.');
 for(const records of Object.values(d.records)){
  for(const [id,r] of Object.entries(records)){
   if(r.level!==null&&r.sentence===undefined)r.sentence=LEGACY_SENTENCES[id][r.level][r.pick];
  }
 }
 recoverPendingChoices(d);
 return d;
}
function recordLine(r){
 if(!r)return '';
 const note=r.note.trim(),sentence=r.level===null?'':r.sentence;
 if(r.mode==='replace'&&note)return note;
 return [sentence,r.mode==='append'?note:''].filter(Boolean).join(' ');
}
function appendLine(text,addition){
 if(!addition||text.includes(addition))return text;
 return text?text+(/\s$/.test(text)?'':' ')+addition:addition;
}
function recoverPendingChoices(state){
 // Older versions kept the original automatic draft in source. Recover additions
 // only when removing the new items exactly reconstructs that saved draft.
 for(const [id,edits] of Object.entries(state.edits)){
  for(const [scope,saved] of Object.entries(edits)){
   if(saved.choiceSync===1||saved.cleared||!saved.text)continue;
   const records=state.records[id]||{};
   const entries=ITEMS.filter(it=>it.term+'-'+it.subject===scope)
    .map(it=>({record:records[it.id],text:recordLine(records[it.id])})).filter(e=>e.text);
   const draft=entries.map(e=>e.text).join(' ');
   if(draft===saved.source)continue;
   const previous=entries.filter(e=>saved.source.includes(e.text));
   if(previous.map(e=>e.text).join(' ')!==saved.source)continue;
   const added=entries.filter(e=>!previous.includes(e));
   if(!added.length||added.some(e=>e.record.level===null||(e.record.mode==='replace'&&e.record.note.trim())))continue;
   for(const e of added)saved.text=appendLine(saved.text,e.text);
   saved.source=draft;
   saved.choiceSync=1;
  }
 }
}
let data=emptyState(), storageIssue='', safeToSave=true, persisted=null;
try{const raw=localStorage.getItem(KEY);persisted=raw;if(raw)data=readRecords(raw)}catch(e){storageIssue='기존 기록을 읽지 못했습니다. 복구용 백업을 불러오거나 다른 브라우저에서 열어 주세요.';safeToSave=false}
let term=1,subject='국어',sid=data.students[0].id,page='write',expanded=new Set(),bankId=ITEMS[0].id,bankLv=0,chooser=null,rosterDraft=null,toastTimer;
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2600)}
function showStorage(){let w=$('storageWarn');if(!storageIssue){w?.remove();return}if(!w){w=document.createElement('div');w.id='storageWarn';w.className='lockwarn';w.setAttribute('role','alert');document.querySelector('main').prepend(w)}w.textContent=storageIssue}
function save(){
 if(!safeToSave){showStorage();return}
 try{if(localStorage.getItem(KEY)!==persisted){safeToSave=false;storageIssue='다른 탭에서 기록이 바뀌었습니다. 현재 내용을 백업한 뒤 새로고침해 주세요.';showStorage();return}
 const next=JSON.stringify(data);localStorage.setItem(KEY,next);persisted=next;storageIssue=''}catch{storageIssue='이 브라우저에서 자동 저장을 완료하지 못했습니다. 학급 명단 관리에서 기록을 백업해 주세요.'}showStorage();
}
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue!==persisted){safeToSave=false;storageIssue='다른 탭에서 기록이 변경되었습니다. 계속 입력하려면 현재 내용을 백업한 뒤 새로고침해 주세요.';showStorage()}});
const activityAreas=['자율·자치활동','진로활동'];
const isActivity=s=>activityAreas.includes(s);
const termsSubjects=t=>[...new Set(ITEMS.filter(x=>x.term===t).map(x=>x.subject))];
const itemsFor=(t=term,s=subject)=>ITEMS.filter(x=>x.term===t&&x.subject===s);
const studentLabel=st=>st.id+'번'+(st.name?' '+st.name:' 학생');
const student=()=>data.students.find(x=>x.id===sid);
const labelSubject=s=>s==='영화'?'영화(학교자율시간)':s;
const exportSubjectLabel=s=>isActivity(s)?'창체 · '+s:labelSubject(s);
const recordStatus=(it,r)=>it.kind==='activity'?(r.level!==null||lineFromNote(r)?'기록함':'미기록'):(r.level===null?'미입력':LV[r.level]);
const lineFromNote=r=>r.mode!=='private'&&Boolean(r.note.trim());
const eff=(id,it)=>data.records[id]?.[it.id]||{level:null,pick:0,note:'',mode:'append'};
function record(it){data.records[sid]??={};return data.records[sid][it.id]??={level:null,pick:0,note:'',mode:'append'}}
const chosen=r=>r.level===null?'':r.sentence;
function currentBankIndex(it,level,r){
 return r.level===level?it.sentences[level].indexOf(r.sentence):-1;
}
function line(id,it){return recordLine(eff(id,it))}
const auto=(id,t,s)=>itemsFor(t,s).map(it=>line(id,it)).filter(Boolean).join(' ');
const edit=(id,t,s)=>data.edits[id]?.[t+'-'+s];
const finalText=(id,t,s)=>edit(id,t,s)?.text??auto(id,t,s);
function tally(id,its){return its.filter(it=>{const r=eff(id,it);return r.level!==null||(it.kind==='activity'&&lineFromNote(r))}).length}
function least(it,lv){const counts=Array(it.sentences[lv].length).fill(0);for(const st of data.students){if(st.id===sid)continue;const index=currentBankIndex(it,lv,eff(st.id,it));if(index>=0)counts[index]++}const min=Math.min(...counts);const shift=(data.students.findIndex(x=>x.id===sid)*5+itemsFor(it.term,it.subject).indexOf(it)*3)%counts.length;for(let j=0;j<counts.length;j++){let k=(shift+j)%counts.length;if(counts[k]===min)return k}}
function levelBtns(it,r){return '<div class="levels" aria-label="'+esc(it.short)+' 성취수준">'+LV.map((x,i)=>'<button class="lev'+i+(r.level===i?' active':'')+'" aria-pressed="'+(r.level===i)+'" data-level="'+i+'" data-id="'+it.id+'">'+x+'</button>').join('')+'</div>'}
function changeScope(){const available=termsSubjects(term);if(page==='activity'&&!isActivity(subject))subject=activityAreas[0];if(page==='write'&&isActivity(subject))subject='국어';if(!available.includes(subject))subject=page==='activity'?activityAreas[0]:'국어';if(!itemsFor().some(it=>it.id===bankId))bankId=itemsFor()[0].id;expanded.clear();render()}
function subjectButtons(subjects){
 return subjects.map(s=>'<button data-sub="'+esc(s)+'" aria-pressed="'+(s===subject)+'" class="'+(s===subject?'active':'')+'">'+esc(labelSubject(s))+'</button>').join('');
}
function subjectFilters(){
 const subjects=termsSubjects(term);
 if(page==='activity')return '<div class="chips" aria-label="창체 영역">'+subjectButtons(activityAreas)+'</div>';
 if(page!=='write'&&page!=='bank')return '';
 const chips='<div class="chips" aria-label="교과">'+subjectButtons(subjects.filter(s=>!isActivity(s)))+'</div>';
 return chips+(page==='bank'?'<div class="chips activity-chips" aria-label="창체"><strong>창체</strong>'+subjectButtons(activityAreas)+'</div>':'');
}
function render(){
 document.querySelectorAll('nav [data-page]').forEach(b=>{b.classList.toggle('active',b.dataset.page===page);if(b.dataset.page===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 $('pageTitle').textContent=$('breadcrumb').textContent=titles[page];$('intro').textContent=descs[page];showStorage();
 const i=data.students.findIndex(x=>x.id===sid);
 $('filters').innerHTML='<div class="scope"><div class="scopeleft"><div class="segment" aria-label="학기">'+[1,2].map(t=>'<button data-term="'+t+'" aria-pressed="'+(term===t)+'" class="'+(term===t?'active':'')+'">'+t+'학기</button>').join('')+'</div></div>'+
 ((page==='write'||page==='activity'||page==='student')?'<div class="studentbar"><label for="student">학생</label><button class="chev" data-action="prev" aria-label="이전 학생" '+(i===0?'disabled':'')+'>'+icon('left')+'</button><select id="student">'+data.students.map(st=>'<option value="'+st.id+'" '+(st.id===sid?'selected':'')+'>'+esc(studentLabel(st))+'</option>').join('')+'</select><button class="chev" data-action="next" aria-label="다음 학생" '+(i===data.students.length-1?'disabled':'')+'>'+icon('right')+'</button></div>':page==='bank'?'<button class="button outline" data-action="bankexport">'+icon('download')+'예시문 엑셀</button>':'<span class="small">'+esc(data.className)+' · '+data.students.length+'명</span>')+'</div>'+
 subjectFilters();
 if(page==='activity')activityView();else if(page==='write')writeView();else if(page==='bank')bankView();else if(page==='student')studentView();else progressView();
}
function editorView(){if(isActivity(subject))activityView();else writeView()}
function activityView(){
 const items=itemsFor();
 const rows=items.map(it=>{
  const r=eff(sid,it),open=expanded.has(it.id),has=r.level!==null;
  return '<article class="evaluation"><div class="evalmain"><div><h3>'+esc(it.short)+'</h3><p class="small activity-meta">'+(has?'예시문 적용됨 · ':'')+'예시문 '+it.sentences[0].length+'개</p></div>'+
   '<div class="rowactions"><button class="button outline" data-level="0" data-id="'+it.id+'">'+(has?'예시문 변경':'예시문 선택')+'</button>'+
   '<button class="mini" data-expand="'+it.id+'" aria-expanded="'+open+'">'+icon('pen')+(open?'접기':'관찰 기록')+'</button></div></div>'+
   (open?detail(it,r):'')+'</article>';
 }).join('');
 $('view').innerHTML='<div class="columns"><section class="panel"><div class="paneltop"><div class="headrow"><h2><span class="headingicon">'+icon('list')+'</span>'+esc(subject)+'</h2></div><p class="subtitle">'+(term===1?'1학기 일반 활동 예시':'2학기 첨부 자료의 활동 예시')+' · 학생이 참여한 활동을 선택하세요.</p></div><div class="rows">'+rows+'</div></section>'+
  '<aside class="panel preview"><div class="paneltop"><h2><span class="headingicon">'+icon('note')+'</span>영역별 특기사항</h2><p class="subtitle">'+esc(studentLabel(student()))+' · '+term+'학기 '+esc(subject)+'</p></div><div class="previewwrap" id="previewBody"></div></aside></div>';
 previewBody();
}
function writeView(){const items=itemsFor(),n=tally(sid,items);$('view').innerHTML='<div class="columns"><section class="panel"><div class="paneltop"><div class="headrow"><h2><span class="headingicon">'+icon('list')+'</span>'+subject+' 평가 항목</h2><span class="count">'+n+' / '+items.length+' 입력</span></div><div class="progressline"><span style="width:'+n/items.length*100+'%"></span></div><button class="mini batchbtn" data-action="batch" '+(n===items.length?'disabled':'')+'>'+icon('list')+'미입력 항목 이어서 선택</button></div><div class="rows">'+items.map(it=>{
 const r=eff(sid,it),open=expanded.has(it.id);
 return '<article class="evaluation"><div class="evalmain"><div><div class="metarow"><span class="areatag">'+esc(it.area)+'</span><span class="unit">'+esc(it.unit)+'</span></div><h3>'+esc(it.short)+'</h3></div><div class="rowactions">'+levelBtns(it,r)+'<button class="mini" data-expand="'+it.id+'" aria-expanded="'+open+'">'+icon(r.note?'pen':'more')+(open?'접기':(r.note?'관찰 기록 있음':'문장·관찰'))+'</button></div></div>'+(open?detail(it,r):'')+'</article>';
 }).join('')+'</div></section><aside class="panel preview"><div class="paneltop"><div class="headrow"><h2><span class="headingicon">'+icon('note')+'</span>과목별 종합 문단</h2></div><p class="subtitle">'+esc(studentLabel(student()))+' · '+term+'학기 '+subject+'</p></div><div class="previewwrap" id="previewBody"></div></aside></div>';previewBody()}
function detail(it,r){const activity=it.kind==='activity';return '<div class="details">'+(r.level===null?'<p class="small">'+(activity?'교사가 관찰한 말이나 행동을 직접 기록할 수 있습니다.':'수준을 선택하면 이 평가의 예시문이 표시됩니다.')+'</p>':'<p>'+esc(chosen(r))+'</p><div class="inline"><button class="mini" data-choose="'+it.id+'">'+icon('books')+'예시문 '+it.sentences[r.level].length+'개 보기</button><button class="mini" data-clear="'+it.id+'">'+(activity?'예시문 해제':'수준 해제')+'</button></div>')+'<label class="observed">교사 관찰 기록<textarea rows="2" maxlength="12000" data-note="'+it.id+'" placeholder="수업에서 확인한 학생의 말, 행동, 결과물을 기록하세요.">'+esc(r.note)+'</textarea></label><div class="inline"><label class="small" for="mode'+it.id+'">문단 반영</label><select id="mode'+it.id+'" data-mode="'+it.id+'">'+[['append','예시문에 덧붙이기'],['replace','관찰 기록으로 대체'],['private','참고 메모로만 보관']].map(([v,s])=>'<option value="'+v+'" '+(r.mode===v?'selected':'')+'>'+s+'</option>').join('')+'</select></div><details class="reference"><summary>'+(activity?'활동 자료 보기':'평가 근거 보기')+'</summary>'+reference(it,r.level??0)+'</details></div>'}
function reference(it,lv){if(it.kind==='activity')return '<p><b>활동</b> '+esc(it.short)+'</p><p><b>자료</b> '+it.term+'학기 · '+esc(it.source)+'</p>';return '<p><b>평가 요소</b> '+esc(it.title)+'</p><p><b>성취기준</b> '+esc(it.standard)+'</p><p><b>'+LV[lv]+' 기준</b> '+esc(it.rubric[lv])+'</p><p><b>자료</b> '+it.term+'학기 '+esc(it.source)+' · '+esc(it.when)+'</p>'}
function previewBody(){
 const text=finalText(sid,term,subject);
 const saved=edit(sid,term,subject);
 const draft=auto(sid,term,subject);
 const cleared=saved?.cleared===true;
 const stale=saved&&!cleared&&saved.source!==draft;
 const emptyMessage=cleared?'종합 문단을 삭제했습니다.':'예시문을 확인하고 ‘적용’을 누르면 이곳에 문장이 모입니다. 교사 관찰 기록도 함께 반영할 수 있습니다.';
 const restore=cleared&&draft?'<button class="button outline rebuild" data-action="rebuild">'+icon('refresh')+''+(isActivity(subject)?'활동':'평가')+' 기록으로 다시 작성</button>':'';
 const content=text?'<div class="notetext">'+esc(text)+'</div>':'<p class="empty">'+emptyMessage+'</p>'+restore+'<div class="ghostlines"><b></b><b></b><b></b></div>';
 $('previewBody').innerHTML='<div class="notepaper"><div class="paperhead">'+icon('pen')+(isActivity(subject)?esc(subject)+' 특기사항':'성취수준 및 특기사항')+'</div>'+content+'</div>'+
 (stale?'<div class="feedback">직접 수정한 뒤 평가 기록이 바뀌었습니다. ‘문단 수정’에서 새 초안과 비교해 주세요.</div>':'')+
 '<div class="previewtools"><span class="small">'+Array.from(text).length+'자'+(saved&&!cleared?' · 직접 수정':'')+'</span><div class="previewactions">'+
 '<button class="button outline" data-action="edit">문단 수정</button>'+
 '<button class="button outline" data-action="copy" '+(!text?'disabled':'')+'>'+icon('copy')+'복사</button>'+
 '<button class="button remove-paragraph" data-action="delete-paragraph" '+(!text?'disabled':'')+'>'+icon('trash')+'삭제</button></div></div>'+
 '<p class="hint">'+icon('info')+'<span>각 영역의 기록을 살펴보고 학생에게 실제로 관찰된 표현을 남겨 주세요.</span></p>';
}
function listChoices(it,lv,apply){
 const selectedIndex=apply?currentBankIndex(it,lv,eff(sid,it)):-1;
 const indices=it.sentences[lv].map((_,index)=>index),added=it.addedCounts?.[lv]||0;
 const groups=added?[indices.slice(0,added),indices.slice(added)]:[indices];
 const saved=apply&&edit(sid,term,subject);
 const r=apply&&eff(sid,it);
 const usesNote=apply&&r.mode==='replace'&&Boolean(r.note.trim());
 if(apply){
  const first=selectedIndex>=0?selectedIndex:least(it,lv);
  const group=groups.find(entries=>entries.includes(first));
  group.splice(group.indexOf(first),1);
  group.splice(!added&&it.kind!=='activity'&&first>=WORKBOOK_EXAMPLES_PER_LEVEL?WORKBOOK_EXAMPLES_PER_LEVEL:0,0,first);
 }
 const renderRow=index=>{
  const sentence=it.sentences[lv][index];
  const wasPicked=selectedIndex===index;
  const selected=wasPicked&&(!saved||usesNote||saved.text.includes(sentence));
  const button=apply
   ? '<button type="button" class="apply-choice" data-pick="'+index+'" aria-pressed="'+Boolean(selected)+'">'+(selected?icon('check')+'선택됨':wasPicked?'다시 적용':'적용')+'</button>'
   : '<button data-copyitem="'+it.id+'" data-index="'+index+'">복사</button>';
  return '<li class="'+(selected?'selected':'')+'"><small class="candno">'+String(index+1).padStart(2,'0')+'</small><span>'+esc(sentence)+'</span>'+button+'</li>';
 };
 return groups.map((entries,i)=>entries.length?(added?'<h3 class="source-heading">'+(i?'기존 예시문':'2학기 추가 자료')+' <span>'+entries.length+'개</span></h3>':'')+'<ol class="candlist'+(apply?' choose-list':'')+'">'+entries.map(renderRow).join('')+'</ol>':'').join('');
}
function confirmParagraphDeletion(){
 if(!finalText(sid,term,subject))return;
 const scope=esc(studentLabel(student()))+' · '+term+'학기 '+esc(subject);
 modal('종합 문단 삭제','<p><strong>'+scope+'</strong>의 종합 문단을 삭제할까요?</p>'+
 '<p class="small delete-scope">'+(isActivity(subject)?'이 영역의 선택 문장과 관찰 기록':'이 과목의 평가 수준과 관찰 기록')+'은 보관합니다.</p>'+
 '<div class="footeract"><button class="button outline" data-action="close">취소</button>'+
 '<button class="button confirm-delete" data-action="confirm-delete">문단 삭제</button></div>');
}
function storeParagraph(value){
 const text=value.trim(),source=auto(sid,term,subject),key=term+'-'+subject;
 data.edits[sid]??={};
 if(!text)data.edits[sid][key]={text:'',source:'',cleared:true};
 else if(text===source)delete data.edits[sid][key];
 else data.edits[sid][key]={text,source,choiceSync:1};
}
function resumeClearedDraft(){
 if(edit(sid,term,subject)?.cleared)delete data.edits[sid][term+'-'+subject];
}
function bankView(){const it=byId[bankId];if(it.kind==='activity'){
 $('view').innerHTML='<div class="banklayout"><section class="panel"><div class="paneltop"><h2>'+esc(subject)+'</h2></div><div class="bankitems">'+itemsFor().map(t=>'<button class="'+(t.id===bankId?'active':'')+'" data-bank="'+t.id+'">'+esc(t.short)+'</button>').join('')+'</div></section><section class="panel"><div class="paneltop"><div class="headrow"><h2>'+esc(it.short)+'</h2><span class="count">예시문 '+it.sentences[0].length+'개</span></div><p class="subtitle">'+esc(it.source)+'</p></div><div class="bankbody">'+listChoices(it,0,false)+'</div></section></div>';return}
 $('view').innerHTML='<div class="banklayout"><section class="panel"><div class="paneltop"><h2 style="font-size:1.05rem">'+subject+' 평가 항목</h2></div><div class="bankitems">'+itemsFor().map(t=>'<button class="'+(t.id===bankId?'active':'')+'" data-bank="'+t.id+'"><small>'+esc(t.area)+'</small>'+esc(t.short)+'</button>').join('')+'</div></section><section class="panel"><div class="paneltop"><div class="headrow"><h2>'+esc(it.short)+'</h2><span class="count">'+LV[bankLv]+' 예시문 '+it.sentences[bankLv].length+'개</span></div><p class="subtitle">'+esc(it.unit)+' · '+esc(it.area)+'</p></div><div class="bankbody"><div class="levels">'+LV.map((s,i)=>'<button class="lev'+i+(i===bankLv?' active':'')+'" data-banklv="'+i+'" aria-pressed="'+(i===bankLv)+'">'+s+'</button>').join('')+'</div><div class="rubric"><strong>'+LV[bankLv]+' 평가 기준</strong>'+esc(it.rubric[bankLv])+'</div><details class="reference"><summary>평가 요소와 성취기준</summary>'+reference(it,bankLv)+'</details>'+listChoices(it,bankLv,false)+'</div></section></div>'}
function progressView(){const subs=termsSubjects(term);$('view').innerHTML='<section class="panel"><div class="paneltop"><div class="headrow"><h2><span class="headingicon">'+icon('grid')+'</span>'+term+'학기 학생별 입력 현황</h2><span class="count">'+ITEMS.filter(it=>it.term===term).length+'개 평가·활동</span></div><p class="subtitle">학생 이름은 특기사항 모아보기, 숫자는 입력한 항목 수 / 전체 항목 수입니다. 창체에서는 참여한 활동만 작성합니다.</p></div><div class="tablewrap"><table class="gridtable"><thead><tr><th>학생</th>'+subs.map(s=>'<th>'+esc(exportSubjectLabel(s))+'</th>').join('')+'</tr></thead><tbody>'+data.students.map(st=>'<tr><th scope="row"><button type="button" class="student-link" data-profile="'+st.id+'" aria-label="'+esc(studentLabel(st))+' 특기사항 보기">'+esc(studentLabel(st))+'</button></th>'+subs.map(s=>{const its=itemsFor(term,s),n=tally(st.id,its);return '<td><button class="tablelink '+(n===its.length?'full':n?'some':'')+'" data-student="'+st.id+'" data-goto="'+s+'" aria-label="'+esc(studentLabel(st))+' '+s+' '+n+'개 입력">'+n+' / '+its.length+'</button></td>'}).join('')+'</tr>').join('')+'</tbody></table></div></section>'}
function studentView(){
 const subjects=termsSubjects(term);
 const displayName=studentLabel(student());
 let written=0;
 const rows=subjects.map(s=>{
  const text=finalText(sid,term,s);
  const hasText=Boolean(text.trim());
  if(hasText)written++;
  const name=labelSubject(s);
  const target=esc(displayName+' '+term+'학기 '+name);
  const note=edit(sid,term,s)?.cleared?'종합 문단을 삭제했습니다.':'작성된 특기사항이 없습니다.';
  return '<article class="subject-record" aria-label="'+esc(name)+' 특기사항">'+
   '<div class="subject-record-head"><h3>'+esc(name)+'</h3><div class="subject-actions">'+
   '<button type="button" class="mini" data-student="'+sid+'" data-goto="'+esc(s)+'" aria-label="'+target+' 기록 작성 화면 열기">'+(hasText?'기록 열기':'기록 작성')+'</button>'+
   '<button type="button" class="button outline subject-copy" data-copy-subject="'+esc(s)+'" aria-label="'+target+' 특기사항 복사"'+(hasText?'':' disabled')+'>'+icon('copy')+'복사</button>'+
   '</div></div><p class="'+(hasText?'subject-paragraph':'subject-empty')+'">'+esc(hasText?text:note)+'</p></article>';
 });
 $('view').innerHTML='<section class="panel student-records"><div class="paneltop">'+
  '<div class="headrow"><h2>'+esc(displayName)+' · '+term+'학기 특기사항</h2>'+
  '<button type="button" class="mini" data-page="progress">학급 목록</button></div>'+
  '<p class="subtitle">작성한 교과·창체 영역 '+written+' / '+subjects.length+'개</p></div>'+
  rows.slice(0,subjects.findIndex(isActivity)).join('')+
  '<h3 class="activity-section">창의적 체험활동</h3>'+rows.slice(subjects.findIndex(isActivity)).join('')+'</section>';
}
function modal(title,body){$('dialogTitle').textContent=title;$('dialogBody').innerHTML=body;if(!$('dialog').open)$('dialog').showModal();$('dialog').scrollTop=0}
function closeDialog(){chooser=null;$('dialog').close()}
$('dialog').addEventListener('cancel',()=>{chooser=null});
function choose(it,level=eff(sid,it).level,remaining=[],total=1){
 if(!it.sentences[level])return;
 chooser={it,level,remaining,total};
 const scope=esc(studentLabel(student()))+' · '+term+'학기 '+esc(subject)+' · '+esc(it.area);
 if(it.kind==='activity'){
  modal(it.short,'<p class="small">'+scope+'</p><p class="activity-prompt">관찰한 모습에 맞는 문장을 확인한 뒤 <strong>적용</strong>을 누르세요.</p>'+listChoices(it,0,true));return;
 }
 const progress=total>1?' · '+(total-remaining.length)+' / '+total+'번째 평가':'';
 const skip=total>1?'<button class="button outline" data-action="skip-choice">이 항목 건너뛰기</button>':'';
 modal(it.short,'<div class="headrow"><p class="small">'+scope+progress+'</p>'+skip+'</div>'+
 '<div class="rubric"><strong>'+LV[level]+' 평가 기준</strong>'+esc(it.rubric[level])+'</div>'+
 '<p class="small">아래 '+it.sentences[level].length+'개 중 관찰한 모습에 맞는 문장의 <strong>적용</strong>을 눌러 주세요.</p>'+
 listChoices(it,level,true));
}
function advanceChoice(){
 const {level,remaining,total}=chooser;
 if(remaining.length){
  choose(remaining[0],level,remaining.slice(1),total);
  return;
 }
 closeDialog();
}
function uniqueLineStart(text,value){
 if(!value)return -1;
 const start=text.indexOf(value);
 if(start<0||text.indexOf(value,start+1)!==-1)return -1;
 const end=start+value.length;
 return (!start||/\s/.test(text[start-1]))&&(end===text.length||/\s/.test(text[end]))?start:-1;
}
function mergeChoice(it,previous,previousSentence,previousDraft){
 const saved=edit(sid,it.term,it.subject);
 if(!saved)return;
 const r=eff(sid,it),next=recordLine(r);
 if(saved.cleared){
  // Explicitly applying one item after deletion starts with that item alone.
  storeParagraph(next);
  return;
 }
 if(!(r.mode==='replace'&&r.note.trim())){
  let oldText=previous,replacement=next;
  let start=uniqueLineStart(saved.text,oldText);
  if(start<0&&previousSentence){
   oldText=previousSentence;replacement=chosen(r);
   start=uniqueLineStart(saved.text,oldText);
  }
  if(start>=0&&oldText!==replacement){
   const before=saved.text.slice(0,start),after=saved.text.slice(start+oldText.length);
   if(before.includes(replacement)||after.includes(replacement)){
    const tail=before.endsWith(' ')&&after.startsWith(' ')?after.slice(1):after;
    saved.text=(before+tail).trim();
   }else saved.text=before+replacement+after;
  }else if(start<0)saved.text=appendLine(saved.text,next);
 }
 if(saved.source===previousDraft)saved.source=auto(sid,it.term,it.subject);
 saved.choiceSync=1;
}
function applyChoice(index){
 if(!chooser)return;
 const {it,level}=chooser;
 if(!Number.isInteger(index)||!it.sentences[level][index])return;
 const r=record(it);
 const previous=recordLine(r),previousSentence=chosen(r),previousDraft=auto(sid,it.term,it.subject);
 r.level=level;
 r.pick=index;
 r.sentence=it.sentences[level][index];
 mergeChoice(it,previous,previousSentence,previousDraft);
 save();
 expanded.add(it.id);
 editorView();
 advanceChoice();
 const message=r.mode==='replace'&&r.note.trim()?'예시문을 저장했습니다. 이 항목은 관찰 기록으로 대체하도록 설정되어 있습니다.':'선택한 예시문을 종합 문단에 반영했습니다.';
 toast(message);
}
function editModal(){const activity=isActivity(subject),t=finalText(sid,term,subject),gen=auto(sid,term,subject);modal('종합 문단 수정','<p class="small">'+esc(studentLabel(student()))+' · '+term+'학기 '+subject+'</p><label class="observed">'+(activity?esc(subject)+' 특기사항':'성취수준 및 특기사항')+'<textarea id="finalField" rows="7" maxlength="32000">'+esc(t)+'</textarea></label><details class="reference"><summary>현재 '+(activity?'활동':'평가')+'로 구성한 초안과 비교</summary><p style="white-space:pre-wrap">'+esc(gen||'입력한 내용이 없습니다.')+'</p><button class="textbtn" data-action="filldraft">이 초안으로 바꾸기</button></details><div class="footeract"><button class="button outline" data-action="close">취소</button><button class="button primary" data-action="savefinal">문단 저장</button></div>')}
async function copyText(t,message='문장을 복사했습니다.'){try{await navigator.clipboard.writeText(t);toast(message)}catch{const a=document.createElement('textarea');a.value=t;($('dialog').open?$('dialogBody'):document.body).append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();if(ok)toast(message);else modal('문장 복사','<p class="small">아래 문장을 선택해 복사하세요.</p><textarea rows="6">'+esc(t)+'</textarea>')}}
function rosterModal(){rosterDraft=structuredClone(data.students);modal('학급 명단 관리','<label class="blocklabel">학급 이름<input type="text" id="classInput" maxlength="40" value="'+esc(data.className)+'"></label><p class="small" style="margin-top:10px">번호만으로 기록할 수 있습니다. 이름을 입력하면 두 학기에 함께 적용됩니다.</p><div id="rosterList" class="rosterlist"></div><button class="button outline" data-action="add">'+icon('plus')+'학생 추가</button><div class="footeract"><button class="button outline" data-action="close">취소</button><button class="button primary" data-action="saveroster">명단 저장</button></div><div class="backupbar"><span class="small">전체 기록 백업</span><button class="textbtn" data-action="backup">JSON 저장</button><button class="textbtn" data-action="import">백업 불러오기</button><input type="file" id="importfile" accept=".json,application/json" hidden></div>');rosterList()}
function rosterList(){$('rosterList').innerHTML=rosterDraft.map(st=>'<div class="rosterrow"><label for="st'+st.id+'">'+st.id+'번</label><input id="st'+st.id+'" data-name="'+st.id+'" type="text" maxlength="40" value="'+esc(st.name)+'" placeholder="이름 (선택)"><button class="iconbtn" data-remove="'+st.id+'" aria-label="'+st.id+'번 명단에서 제외">'+icon('trash')+'</button></div>').join('')}
function exportModal(){modal('기록 내보내기','<p class="small">종합 문단과 평가별 입력 수준, 선택 문장, 교사 관찰 기록을 필요한 범위로 저장합니다.</p><div class="formgrid"><label class="blocklabel">학기<select id="exportTerm"><option value="1">1학기</option><option value="2">2학기</option><option value="both">1·2학기 전체</option></select></label><label class="blocklabel">학생<select id="exportStudents"><option value="all">학급 전체 ('+data.students.length+'명)</option><option value="one">현재 학생 · '+esc(studentLabel(student()))+'</option></select></label></div><label class="blocklabel">교과·창체 영역<select id="exportSub"></select></label><label class="blocklabel" style="margin-top:12px">포함할 내용<select id="exportDepth"><option value="detail">종합 문단과 평가별 입력 내역</option><option value="final">종합 문단만</option></select></label><div class="formatrow">'+[['hwpx','한글 HWPX'],['xlsx','엑셀 XLSX'],['xls','엑셀 XLS']].map(([v,l],i)=>'<label><input type="radio" name="format" value="'+v+'" '+(!i?'checked':'')+'>'+l+'</label>').join('')+'</div><p id="exportHelp" class="small"></p><div id="exportErr" role="alert" class="formerr"></div><div class="footeract"><button class="button outline" data-action="close">닫기</button><button class="button primary" data-action="runexport">'+icon('download')+'다운로드</button></div>');$('exportTerm').value=String(term);exportSubjects();if(page==='activity')$('exportSub').value=subject}
function exportSubjects(){const t=$('exportTerm').value,sub=$('exportSub'),old=sub.value;const names=termsSubjects(t==='both'?2:Number(t));sub.innerHTML='<option value="all">전체 교과·창체</option><option value="courses">교과 전체</option><option value="activities">창체 전체 (자율·자치, 진로)</option>'+names.map(s=>'<option value="'+s+'">'+esc(exportSubjectLabel(s))+'</option>').join('');if(['all','courses','activities',...names].includes(old))sub.value=old;$('exportHelp').textContent=t==='both'?'두 학기의 문단을 과목별로 모으고, 학기별 입력 내역도 함께 담습니다.':'미입력 항목은 파일에 미입력으로 표시합니다.'}
function collect(students,terms,subjects,withDetails=true){
 const summary=[['번호','이름','학기','과목','입력 상태','성취수준 및 특기사항']],detailRows=[['번호','이름','학기','과목','영역','평가 항목','수준','선택 문장','교사 관찰 기록','문단 반영']],annual=[['번호','이름','과목','1학기 특기사항','2학기 특기사항','연간 성취수준 및 특기사항']],paras=[[data.className+'  ·  2026학년도 '+terms.join('·')+'학기',2]];
 students.forEach((st,k)=>{paras.push([studentLabel(st),6,k>0]);for(const s of subjects){const texts=[];const subData=[];for(const t of terms){const its=itemsFor(t,s);if(!its.length)continue;const n=tally(st.id,its),f=finalText(st.id,t,s),e=edit(st.id,t,s);const stat=(isActivity(s)?(f?'작성함':n?'활동 기록 있음':'미기록'):(n===its.length?'입력 완료':n||f?'작성 중':'미입력'))+' ('+n+'/'+its.length+')'+(e?.cleared?' · 문단 삭제':e&&e.source!==auto(st.id,t,s)?' · 수정본 재검토':'');texts[t-1]=f;summary.push([st.id,st.name,t+'학기',exportSubjectLabel(s),stat,f]);subData.push({t,stat,f,its});for(const it of its){const r=eff(st.id,it);detailRows.push([st.id,st.name,t+'학기',exportSubjectLabel(s),it.area,it.title,recordStatus(it,r),chosen(r),r.note,r.note?({append:'덧붙임',replace:'대체',private:'참고 메모'})[r.mode]:''])}}
 if(!subData.length)continue;paras.push([exportSubjectLabel(s),6]);if(terms.length===2){const a=texts.filter(Boolean).join(' ');annual.push([st.id,st.name,exportSubjectLabel(s),texts[0]||'',texts[1]||'',a]);paras.push(['연간 종합  ·  '+(a||'미입력')])}
 for(const {t,stat,f,its} of subData){paras.push([t+'학기  ·  '+stat,2],[f||'종합 문단 미입력']);if(!withDetails)continue;for(const it of its){const r=eff(st.id,it);paras.push(['['+it.area+'] '+it.short+'  ·  '+recordStatus(it,r),2]);if(chosen(r))paras.push(['선택 문장  '+chosen(r)]);if(r.note)paras.push(['관찰 기록 ('+({append:'덧붙임',replace:'대체',private:'참고 메모'})[r.mode]+')  '+r.note])}}paras.push([''])}});
 return {sheets:{...(terms.length===2?{'연간 종합':annual}:{}),'학기별 종합':summary,...(withDetails?{'평가별 입력':detailRows}:{})},paras};
}
function subjectsForExport(terms,scope){
 const subjects=[...new Set(terms.flatMap(termsSubjects))];
 if(scope==='all')return subjects;
 if(scope==='courses')return subjects.filter(s=>!isActivity(s));
 if(scope==='activities')return subjects.filter(isActivity);
 return subjects.filter(s=>s===scope);
}
function runExport(){try{const value=$('exportTerm').value,terms=value==='both'?[1,2]:[Number(value)],scope=$('exportSub').value,subs=subjectsForExport(terms,scope),students=$('exportStudents').value==='all'?data.students:[student()],fmt=document.querySelector('input[name=format]:checked').value,{sheets,paras}=collect(students,terms,subs,$('exportDepth').value==='detail');let bytes=fmt==='hwpx'?hwpx(paras):fmt==='xlsx'?xlsx(sheets):xls(sheets);download(('2026_'+data.className+'_'+(terms.length===2?'1-2':terms[0])+'학기_'+(subs.length===1?subs[0]:scope==='activities'?'창체':scope==='courses'?'전과목':'교과와창체')+'_'+(students.length===1?students[0].id+'번':'학급전체')).replace(/[\\/:*?"<>|]/g,'_')+'.'+fmt,bytes,fmt==='hwpx'?'application/hwp+zip':fmt==='xls'?'application/vnd.ms-excel':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');closeDialog();toast('다운로드를 시작했습니다.')}catch(e){$('exportErr').textContent=e.message}}
function bankWorkbook(){const sheets={};for(const it of ITEMS){sheets[it.subject]??=[['학기','과목','단원','영역','평가 항목','수준','번호','예시문','평가 기준']];it.sentences.forEach((set,l)=>set.forEach((str,i)=>sheets[it.subject].push([it.term+'학기',exportSubjectLabel(it.subject),it.unit,it.area,it.title,it.kind==='activity'?'활동 예시':LV[l],i+1,str,it.rubric?.[l]||''])))}return xlsx(sheets)}
function switchStudent(id){sid=id;expanded.clear();render()}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset,act=d.action;
 if(d.page){page=d.page;$('sidebar').classList.remove('open');changeScope();return}
 if(d.term){term=Number(d.term);changeScope();return}
 if(d.sub){subject=d.sub;changeScope();return}
 if(d.profile){page='student';switchStudent(Number(d.profile));window.scrollTo(0,0);return}
 if(d.copySubject){
  const paragraph=finalText(sid,term,d.copySubject);
  if(paragraph.trim())copyText(paragraph,labelSubject(d.copySubject)+' 특기사항을 복사했습니다.');
  return;
 }
 if(d.goto){sid=Number(d.student);subject=d.goto;page=isActivity(subject)?'activity':'write';changeScope();window.scrollTo(0,0);return}
 if(d.level!==undefined){choose(byId[d.id],Number(d.level));return}
 if(d.bulk!==undefined){
  const pending=itemsFor().filter(it=>eff(sid,it).level===null);
  if(pending.length)choose(pending[0],Number(d.bulk),pending.slice(1),pending.length);
  return;
 }
 if(d.expand){expanded.has(d.expand)?expanded.delete(d.expand):expanded.add(d.expand);editorView();return}
 if(d.clear){const r=record(byId[d.clear]);r.level=null;r.pick=0;delete r.sentence;save();editorView();return}
 if(d.choose){choose(byId[d.choose]);return}
 if(d.pick!==undefined){applyChoice(Number(d.pick));return}
 if(d.bank){bankId=d.bank;bankView();return}if(d.banklv!==undefined){bankLv=Number(d.banklv);bankView();return}
 if(d.copyitem){copyText(byId[d.copyitem].sentences[isActivity(subject)?0:bankLv][Number(d.index)]);return}
 if(d.remove){const id=Number(d.remove);if(rosterDraft.length===1){toast('명단에는 한 명 이상이 필요합니다.');return}if(!confirm(id+'번 학생을 명단에서 제외할까요? 명단을 저장하면 이 학생의 두 학기 기록도 삭제됩니다.'))return;rosterDraft=rosterDraft.filter(s=>s.id!==id);rosterList();return}
 switch(act){
 case 'prev':case 'next':{let i=data.students.findIndex(x=>x.id===sid)+(act==='prev'?-1:1);if(data.students[i])switchStudent(data.students[i].id);break}
 case 'menu':$('sidebar').classList.toggle('open');break;
 case 'edit':editModal();break;
 case 'skip-choice':if(chooser)advanceChoice();break;
 case 'delete-paragraph':confirmParagraphDeletion();break;
 case 'confirm-delete':{
  storeParagraph('');
  save();closeDialog();previewBody();toast('종합 문단을 삭제했습니다.');break;
 }
 case 'rebuild':resumeClearedDraft();save();previewBody();break;
 case 'filldraft':$('finalField').value=auto(sid,term,subject);break;
 case 'savefinal':storeParagraph($('finalField').value);save();closeDialog();editorView();break;
 case 'batch':modal('미입력 항목 이어서 선택','<p class="small">'+esc(studentLabel(student()))+' · '+term+'학기 '+esc(subject)+'의 미입력 평가 '+(itemsFor().length-tally(sid,itemsFor()))+'개를 차례로 확인합니다. 함께 사용할 수준을 고른 뒤, 각 평가에서 원하는 문장을 적용하세요.</p><div class="levels" style="margin-top:14px">'+LV.map((l,i)=>'<button data-bulk="'+i+'">'+l+'</button>').join('')+'</div>');break;
 case 'copy':copyText(finalText(sid,term,subject));break;
 case 'roster':$('sidebar').classList.remove('open');rosterModal();break;
 case 'add':{if(rosterDraft.length>=200){toast('최대 200명까지 입력할 수 있습니다.');break}const used=new Set([...rosterDraft,...data.students].map(s=>s.id));let n=Math.max(...used)+1;if(n>9999){n=1;while(used.has(n))n++}rosterDraft.push({id:n,name:''});rosterList();$('st'+n).focus();break}
 case 'saveroster':{const keep=new Set(rosterDraft.map(s=>s.id));for(const st of data.students)if(!keep.has(st.id)){delete data.records[st.id];delete data.edits[st.id]}data.students=rosterDraft;data.className=$('classInput').value.trim()||'4학년';if(!keep.has(sid))sid=data.students[0].id;save();closeDialog();render();toast('명단을 반영했습니다.');break}
 case 'export':exportModal();break;
 case 'runexport':runExport();break;
 case 'bankexport':download('4학년_전과목_수준별_예시문.xlsx',bankWorkbook(),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');break;
 case 'backup':download('교과기록실_전체백업_'+new Date().toLocaleDateString('sv-SE')+'.json',JSON.stringify(data,null,2),'application/json');break;
 case 'import':$('importfile').click();break;
 case 'close':closeDialog();break;
 }
});
document.addEventListener('input',e=>{const d=e.target.dataset;if(d.note){record(byId[d.note]).note=e.target.value;save();previewBody()}else if(d.name){rosterDraft.find(s=>s.id===Number(d.name)).name=e.target.value}});
document.addEventListener('change',async e=>{const el=e.target;if(el.id==='student')switchStudent(Number(el.value));if(el.dataset.mode){record(byId[el.dataset.mode]).mode=el.value;save();previewBody()}if(el.id==='exportTerm')exportSubjects();if(el.id==='importfile'&&el.files.length){try{const d=readRecords(await el.files[0].text());if(!confirm(d.className+' '+d.students.length+'명의 백업으로 현재 학급 기록을 교체할까요?'))return;data=d;sid=d.students[0].id;safeToSave=true;try{persisted=localStorage.getItem(KEY)}catch{}save();closeDialog();changeScope();toast('백업을 불러왔습니다.')}catch(err){toast(err.message)}finally{el.value=''}}});
document.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=icon(el.dataset.icon)});render();
