'use strict';
const icon=n=>'<i aria-hidden="true" class="fas fa-'+({close:'xmark',right:'arrow-right',mail:'envelope'}[n]||n)+'"></i>';
const page=(title,body)=>'<h2>'+title+'</h2>'+body;
const link=(url,title,key='arrow-right')=>'<a class="action-link" href="'+esc(url)+'">'+title+' '+icon(key)+'</a>';
const archive={7:'https://disk.yandex.ru/d/QoXJKDtMRDhX9A'};
const esc = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const press=()=>page('Аккредитация СМИ',`<div class="split"><div><h2>Запрос в оргкомитет</h2><p>Конференция 2026 года завершилась. Здесь можно узнать об аккредитации на следующую конференцию или запросить материалы для публикации.</p>
 <form id="pressForm" autocomplete="off"><label>Имя и фамилия<input name="person" required maxlength="100"></label><label>Редакция<input name="media" required maxlength="120"></label><label>Электронная почта<input name="email" type="email" required maxlength="120"></label><label>Тема обращения<select name="subject"><option>Аккредитация СМИ</option><option>Материалы для публикации</option><option>Запрос на интервью</option></select></label>
 <button class="btn">Подготовить письмо ${icon('mail')}</button><div id="letter" aria-live="polite"></div></form></div><aside><h3>Пресс-контакт</h3><p>PrintFlexElect@mipt.ru</p><p>После проверки текста откройте письмо в почтовой программе или скопируйте его. Подтвердить аккредитацию может только оргкомитет.</p>${link(archive[7],'Фотографии для обзора')}</aside></div>`);
let draft=null;
const files=new Map();
const docTypes=[['Тезисы','.doc,.docx,.pdf'],['Подтверждение оплаты','.pdf,.jpg,.jpeg,.png'],['Экспертное заключение','.pdf,.jpg,.jpeg,.png']];
const notice=`<p class="note"><b>Демоверсия.</b> Конференция 2026 года завершилась. Используйте тестовые данные. Черновик доступен, пока вы на странице регистрации. При обновлении страницы или переходе в другой раздел он удаляется. Данные и файлы не отправляются в оргкомитет.</p>`;
const spinInput=(v='')=>`<label>SPIN-код РИНЦ<input name="spin" value="${esc(v)}" placeholder="1234-5678" maxlength="9" pattern="[0-9]{4}-[0-9]{4}" title="Четыре цифры, дефис и четыре цифры"></label>`;
const author=(name='',spin='')=>`<div class="author"><label>ФИО соавтора<input required name="coauthor" maxlength="120" value="${esc(name)}"></label>${spinInput(spin)}<button type="button" class="remove" aria-label="Удалить соавтора">${icon('close')}</button></div>`;
function registration(){
 const d=draft||{};
 return `<h2>Анкета участника</h2>${notice}
 <form id="registration" autocomplete="off">
 <div class="pair"><label>Фамилия, имя, отчество<input name="person" required maxlength="120" value="${esc(d.person)}"></label>
 <label>Электронная почта<input type="email" name="email" required maxlength="120" value="${esc(d.email)}"></label>
 <label>Организация<input name="org" required maxlength="180" value="${esc(d.org)}"></label>${spinInput(d.spin?.[0])}
 <label>Формат участия<select name="type">${['Устный доклад','Стендовый доклад','Слушатель','Дистанционное участие'].map(v=>`<option ${d.type===v?'selected':''}>${v}</option>`).join('')}</select></label>
 <label>Название доклада<input name="title" maxlength="350" value="${esc(d.title)}"></label></div>
 <p>Для публикации в РИНЦ укажите SPIN-коды авторов, если они есть. <a href="https://elibrary.ru/projects/science_index/author_tutorial.asp" target="_blank" rel="noopener">Как получить код</a></p>
 <div id="authors">${(d.coauthor||[]).map((name,i)=>author(name,d.spin[i+1])).join('')}</div>
 <button type="button" class="textlink" id="add">+ Добавить соавтора</button>
 <div class="actions"><button class="btn">Сохранить черновик ${icon('right')}</button></div></form>`;
}
function account(){
 const summary=draft?`<h3>${esc(draft.person)}</h3><p>${esc(draft.org)} · ${esc(draft.type)}</p><p>${esc(draft.title)}</p>`:'<p>Создайте черновик анкеты, чтобы собрать данные об авторах и документы в один архив.</p>';
 return page('Личный кабинет',notice+`<div class="split"><div><h2>Мои документы</h2><p>До 10 МБ на файл. Поддерживаемые форматы указаны под названием.</p>
 ${docTypes.map(([label,ext],i)=>`<div class="doc"><div><b>${label}</b><small>${files.has(i)?esc(files.get(i).name):ext.replaceAll(',',', ')}</small></div>
 <label class="choose">${files.has(i)?'Заменить':'Выбрать'}<input aria-label="${label}" type="file" accept="${ext}" data-file="${i}"></label>
 ${files.has(i)?`<button aria-label="Убрать файл" data-drop="${i}">${icon('close')}</button>`:''}</div>`).join('')}
 <p id="status" role="status"></p>
 <button class="btn" id="saveZip" ${!draft&&!files.size?'disabled':''}>Скачать архив ZIP ${icon('download')}</button></div>
 <aside><h2>Анкета</h2>${summary}${link('?subpage=participant',draft?'Изменить анкету':'Заполнить анкету','right')}
 ${draft||files.size?'<button id="clear" class="textlink">Очистить черновик и файлы</button>':''}</aside></div>`);
}
async function saveZip(){
 const button=$('#saveZip'),status=$('#status');
 button.disabled=true;
 try {
  const bag={};
  if(draft){
   const d=draft;
   const rows=[d.person,d.email,d.org,d.type,d.title,'Авторы и SPIN-коды',...[d.person,...d.coauthor].map((v,i)=>v+' — '+(d.spin[i]||'не указан'))];
   bag['Анкета.txt']=fflate.strToU8(rows.join('\r\n'));
  }
  for(const [i,f] of [...files])bag[docTypes[i][0]+'/'+f.name.replace(/[/\\]/g,'_')]=new Uint8Array(await f.arrayBuffer());
  const zip=fflate.zipSync(bag,{level:0});
  const a=document.createElement('a');a.download='PrintFlexElect.zip';
  a.href=URL.createObjectURL(new Blob([zip],{type:'application/zip'}));a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  status.textContent='Архив подготовлен для скачивания. Файлы остались на вашем устройстве.';
 } catch {status.textContent='Не удалось создать архив. Выберите файлы ещё раз.'}
 finally{button.disabled=false}
}
const main=$('main');
function refresh(keepForm=false){
 if($("#draft") && !keepForm)$('#draft').innerHTML=registration();
 if($('#cabinet'))$('#cabinet').innerHTML=account();
}
refresh();
if($('#pressBox'))$('#pressBox').innerHTML=press();
main.addEventListener('click',e=>{
 const anchor=e.target.closest('a[href="?subpage=participant"]');
 if(anchor?.closest('#cabinet')){e.preventDefault();switchTab('participant');return}
 const b=e.target.closest('button');
 if(!b)return;
 if(b.id==='add'){
  $('#authors').insertAdjacentHTML('beforeend',author());$('#authors .author:last-child input').focus();
 }
 if(b.classList.contains('remove'))b.closest('.author').remove();
 if(b.dataset.drop!==undefined){files.delete(+b.dataset.drop);refresh(true)}
 if(b.id==='clear'&&confirm('Удалить анкету и выбранные файлы из черновика?')){draft=null;files.clear();refresh()}
 if(b.id==='saveZip')saveZip();
});
main.addEventListener('change',e=>{
 const i=Number(e.target.dataset.file),f=e.target.files?.[0];if(!f||isNaN(i))return;
 if(f.size>10485760||f.size===0||!docTypes[i][1].split(',').some(ext=>f.name.toLowerCase().endsWith(ext))){
  $('#status').textContent='Проверьте формат и размер файла. Допустимый размер — от 1 байта до 10 МБ.';e.target.value='';return;
 }
 files.set(i,f);refresh(true);
});
main.addEventListener('submit',e=>{
 e.preventDefault();
 const f=new FormData(e.target),v=Object.fromEntries(f);
 if(e.target.id==='registration'){
  draft={...v,spin:f.getAll('spin'),coauthor:f.getAll('coauthor')};
  refresh();switchTab('account');
 }else if(e.target.id==='pressForm'){
  const body=`Добрый день!\n\nМеня зовут ${v.person}, редакция «${v.media}».\n${({'Аккредитация СМИ':'Подскажите, пожалуйста, условия аккредитации СМИ на следующую конференцию.','Материалы для публикации':'Прошу предоставить материалы конференции для публикации в нашем издании.','Запрос на интервью':'Подскажите, пожалуйста, с кем можно согласовать интервью о конференции.'})[v.subject]}\n\nДля связи — ${v.email}`;
  $('#letter').innerHTML=`<h3>Текст письма</h3><p class="letter">${esc(body)}</p>${link('mailto:PrintFlexElect@mipt.ru?subject='+encodeURIComponent(v.subject)+'&body='+encodeURIComponent(body),'Открыть в почтовой программе','mail')}`;
  $('#letter').scrollIntoView({block:'nearest'});
 }
});
main.addEventListener('input',e=>{if(e.target.closest('#pressForm'))$('#letter').replaceChildren()});
