'use strict';
const $=q=>document.querySelector(q);
const all=q=>[...document.querySelectorAll(q)];
const nav=$('#nav'),hamb=$('#hamb'),panels=all('main .subpage'),tabs=all('main a[data-subpage]');
const current=()=>new URLSearchParams(location.search).get('subpage');
const file=location.pathname.split('/').pop()||'index.html';
const find=$('#find'),results=$('#results');
function closeMenus(except){
 for(const el of all('nav details'))if(el!==except)el.open=false;
}
function toggleNav(on){
 nav.classList.toggle('open',on);
 hamb.setAttribute('aria-expanded',String(on));
 hamb.firstElementChild.className='fas '+(on?'fa-xmark':'fa-bars');
 if(!on)closeMenus();
}
hamb.onclick=()=>toggleNav(!nav.classList.contains('open'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const prev=$('nav details[open] summary');if(nav.classList.contains('open'))hamb.focus();else prev?.focus();toggleNav(false)}});
document.addEventListener('click',e=>{
 if(!e.target.closest('header'))toggleNav(false);
 else closeMenus(e.target.closest('details'));
});
document.addEventListener('focusin',e=>{if(!e.target.closest('nav details'))closeMenus()});
function displayTab(){
 if(!panels.length)return;
 const active=panels.find(p=>p.id===current())||panels.find(p=>p.classList.contains('active'))||panels[0];
 for(const p of panels)p.hidden=p!==active;
 for(const a of tabs){
  const on=a.dataset.subpage===active.id;
  a.classList.toggle('active',on);
  if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 }
 if(find){find.value='';results.hidden=true}
}
function switchTab(id){
 history.pushState(null,'','?subpage='+encodeURIComponent(id));
 displayTab();toggleNav(false);
 const sectionPicker=$('[data-section-picker] select');
 const menu=sectionPicker?.offsetWidth?sectionPicker:$('main .submenu');
 if(menu && menu.getBoundingClientRect().top<0)menu.scrollIntoView();
}
for(const a of all('a[href]')){
 if(a.pathname.split('/').pop()!==file||a.origin!==location.origin)continue;
 if(nav.contains(a)) (a.closest('details')?.querySelector('summary')||a).classList.add('current');
 const id=new URL(a.href).searchParams.get('subpage');
 if(id && panels.some(p=>p.id===id))a.addEventListener('click',e=>{
  if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
  e.preventDefault();switchTab(id);
 });
}
window.addEventListener('popstate',displayTab);
displayTab();
for(const el of all('.click-to-copy[data-copy]')){
 el.title='Скопировать';
 if(el.tagName!=='BUTTON'){
  el.tabIndex=0;
  el.setAttribute('role','button');
  el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click()}};
 }
 el.onclick=async()=>{
  try{await navigator.clipboard.writeText(el.dataset.copy);el.classList.add('copied');setTimeout(()=>el.classList.remove('copied'),1700)}
  catch{window.prompt('Скопируйте контакт',el.dataset.copy)}
 };
}
if(find){
 const norm=s=>s.toLowerCase().replaceAll('ё','е').replace(/\s+/g,' ').trim();
 const entries=all('main .speaker-card,main tr').map(row=>({row,text:norm(row.textContent),id:row.closest('.subpage').id}));
 find.oninput=()=>{
  const q=norm(find.value);
  if(!q){displayTab();return}
  panels.forEach(p=>p.hidden=true);results.hidden=false;results.replaceChildren();
  const matches=entries.filter(item=>item.text.includes(q));
  const msg=document.createElement('p');msg.textContent=matches.length?'Найдено совпадений: '+matches.length:'Ничего не найдено. Попробуйте другую фамилию или тему.';results.append(msg);
  for(const tab of tabs){
   const rows=matches.filter(item=>item.id===tab.dataset.subpage);
   if(!rows.length)continue;
   const box=document.createElement('div');box.className='results-card';results.append(box);
   const button=document.createElement('button');button.textContent=tab.textContent.trim()+' →';button.className='textlink';button.onclick=()=>switchTab(tab.dataset.subpage);box.append(button);
   const grid=document.createElement(rows[0].row.tagName==='TR'?'table':'div');grid.className=grid.tagName==='TABLE'?rows[0].row.closest('table').className:'speakers-grid';box.append(grid);
   for(const {row} of rows)grid.append(row.cloneNode(true));
  }
 };
}
for(const img of all('img[data-original]')){
 const source=new Image();
 source.referrerPolicy='no-referrer';
 source.onload=()=>{img.referrerPolicy='no-referrer';img.src=source.src};
 source.src=img.dataset.original;
}

const materialChoices=all('.material-switch button');
for(const choice of materialChoices)choice.addEventListener('click',()=>{
 for(const item of materialChoices){
  item.setAttribute('aria-pressed',String(item===choice));
  document.getElementById(item.getAttribute('aria-controls')).hidden=item!==choice;
 }
});

// На узких экранах боковое меню заменяется списком разделов.
const orgMenu=$('.org-layout .submenu');
if(orgMenu){
 const selector=document.createElement('select');
 selector.setAttribute('aria-label',orgMenu.parentElement.dataset.sectionPicker);
 for(const link of tabs)selector.add(new Option(link.textContent.trim(),link.dataset.subpage));
 orgMenu.before(selector);
 const showCurrent=()=>{selector.value=tabs.find(link=>link.classList.contains('active')).dataset.subpage};
 showCurrent();
 selector.onchange=()=>switchTab(selector.value);
 window.addEventListener('popstate',showCurrent);
 orgMenu.addEventListener('click',showCurrent);
}
const memberSearch=$('#member-search');
if(memberSearch){
 const normalize=s=>s.toLowerCase().replaceAll('ё','е').trim();
 const roster=all('.roster li');
 memberSearch.oninput=()=>{
  const query=normalize(memberSearch.value);
  for(const li of roster)li.hidden=!normalize(li.querySelector('strong').textContent).includes(query);
  $('#roster-empty').hidden=roster.some(li=>!li.hidden);
 };
}
