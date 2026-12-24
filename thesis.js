(() => {
'use strict';
const el=id=>document.getElementById(id), value=id=>el(id).value.trim();
const lines=s=>s.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
const escape=s=>String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const blocks=el('blocks'),builder=el('builder'),images=new WeakMap();
const labels={text:'Абзац',table:'Таблица',image:'Рисунок',math:'Формула'};
function add(kind,title=labels[kind]){
 const box=document.createElement('div');box.className='block';box.dataset.kind=kind;
 const extra={
 text:'<textarea rows="5" aria-label="'+title+'"></textarea>',
 math:'<label>Линейная запись<input placeholder="R = U / I"></label><p class="guide">В Word это поле можно изменить в редакторе формул.</p>',
 image:'<label>Изображение PNG или JPEG до 5 МБ<input type="file" accept="image/png,image/jpeg"></label><p class="guide">Используйте надписи 11 пт. Проверьте размер после вставки.</p><label>Подпись рисунка<input class="caption"></label>',
 table:'<label>Название таблицы<input class="caption"></label><label>Данные таблицы<textarea rows="4" placeholder="Материал | Толщина, мкм&#10;Образец 1 | 12"></textarea></label><p class="guide">Разделите столбцы знаком | или вставьте ячейки из Excel.</p>'
 };
 box.innerHTML='<div class="blockbar"><strong>'+title+'</strong><button type="button" aria-label="Выше">↑</button><button type="button" aria-label="Ниже">↓</button><button type="button" aria-label="Удалить блок">×</button></div>'+extra[kind];
 const [up,down,remove]=box.querySelectorAll('button');
 up.onclick=()=>{if(box.previousElementSibling)blocks.insertBefore(box,box.previousElementSibling);refresh()};
 down.onclick=()=>{if(box.nextElementSibling)blocks.insertBefore(box.nextElementSibling,box);refresh()};
 remove.onclick=()=>{if([...box.querySelectorAll('textarea,input')].some(x=>x.value)&&!confirm('Удалить заполненный блок?'))return;box.remove();refresh()};
 if(kind==='image'){
  const field=box.querySelector('input');
  field.onchange=async()=>{
   const f=field.files[0];images.delete(box);refresh();if(!f)return;
   try {
    if(f.size>5*1024*1024||!['image/png','image/jpeg'].includes(f.type))throw Error();
    const data=new Uint8Array(await f.arrayBuffer()),img=new Image();img.src=URL.createObjectURL(f);
    try{await img.decode()}finally{URL.revokeObjectURL(img.src)}
    if(field.files[0]!==f)return;
    const scale=Math.min(5760000/img.width,6480000/img.height,9525);
    images.set(box,{src:URL.createObjectURL(f),data,ext:f.type==='image/png'?'png':'jpeg',w:Math.round(img.width*scale),h:Math.round(img.height*scale)});refresh()
   } catch{field.value='';alert('Не удалось вставить файл. Выберите PNG или JPEG до 5 МБ.')}
  }
 }
 blocks.append(box);return box;
}
for(const label of ['Введение и цель','Материалы и методы','Результаты и обсуждение','Выводы'])add('text',label);
el('insert').onclick=e=>{if(e.target.dataset.add){add(e.target.dataset.add).querySelector('input,textarea').focus();refresh()}};
function authors(str){
 return lines(str).map(name=>{
  const m=name.match(/^(.*?)[ ]*(\d+(?:\s*,\s*\d+)*)$/);
  return m?{name:m[1].trim(),org:m[2]}:{name,org:''}
 });
}
function model(){
 const doc=[],ru=value('language')==='ru',speaker=Number(value('speaker'));
 const para=(kind,runs)=>doc.push({kind,runs:typeof runs==='string'?[{s:runs}]:runs});
 for(const suffix of ru?['','En']:['En']){
  if(value('title'+suffix))para('title',value('title'+suffix));
  const names=authors(value('authors'+suffix)),orgs=lines(value('org'+suffix));
  if(names.length)para('authors',names.flatMap((a,i)=>[{s:i?', ':'',b:true},{s:a.name,b:true,u:i===speaker},{s:a.org||((orgs.length===1&&names.some(n=>n.org))?'1':''),sup:true,b:true}]));
  orgs.forEach((o,i)=>para(i===orgs.length-1?'org':'address',[{s:orgs.length>1||names.some(n=>n.org)?String(i+1):'',sup:true,i:true},{s:o,i:true}]));
 }
 if(value('email'))para('email',[{s:'e-mail: ',i:true},{s:value('email'),u:true,i:true}]);
 let table=0,figure=0;
 for(const box of blocks.children){
  const kind=box.dataset.kind,content=box.querySelector('textarea,input').value.trim(),cap=box.querySelector('.caption')?.value.trim();
  const caption=(title,n)=>para('caption',[{s:title+' '+n,b:true},{s:cap?'. '+cap:''}]);
  if(kind==='text')lines(content).forEach(s=>para('body',s));
  if(kind==='math'&&content)para('math',content);
  if(kind==='image'&&images.has(box)){doc.push({kind,img:images.get(box)});caption(ru?'Рисунок':'Figure',++figure)}
  if(kind==='table'){
   const rows=lines(box.querySelector('textarea').value).map(row=>row.split(/\t|\|/).map(v=>v.trim()));
   if(!rows.length)continue;
   const n=Math.max(...rows.map(r=>r.length));
   caption(ru?'Таблица':'Table',++table);doc.push({kind,n,rows:rows.map(r=>r.concat(Array(n-r.length).fill('')))});
  }
 }
 if(value('thanks'))lines(value('thanks')).forEach(s=>para('thanks',[{s,i:true}]));
 const refs=lines(value('refs'));
 if(refs.length)para('heading',[{s:ru?'Литература':'References',b:true}]);
 refs.forEach((s,i)=>para('ref','['+(i+1)+'] '+s.replace(/^\[\d+\]\s*/,'')));
 return doc;
}
const gap=k=>['title','authors','org','email','caption'].includes(k);
function preview(doc){
 return doc.map(({kind,img,runs,rows})=>{
  if(img)return '<img alt="Рисунок" src="'+img.src+'" style="width:'+img.w/57600+'%">';
  if(rows)return '<table>'+rows.map(row=>'<tr>'+row.map(c=>'<td>'+escape(c)+'</td>').join('')+'</tr>').join('')+'</table>';
  return '<p class="'+kind+(gap(kind)?' gap':'')+'">'+runs.map(r=>{
   let t=escape(r.s);
   for(const tag of ['sup','b','i','u'])if(r[tag])t='<'+tag+'>'+t+'</'+tag+'>';
   return t;
  }).join('')+'</p>';
 }).join('');
}
function refresh(){
 const ru=value('language')==='ru';el('russian').hidden=!ru;
 const people=authors(value(ru?'authors':'authorsEn')),idx=el('speaker').selectedIndex;
 el('speaker').replaceChildren(...(people.length?people.map(a=>a.name):['Первый автор']).map((s,i)=>new Option(s,String(i))));
 el('speaker').selectedIndex=Math.max(0,Math.min(idx,people.length-1));
 const doc=model();el('paper').innerHTML=preview(doc)||'<p class="title gap">Название доклада</p><p class="gap"><b><u>А.А. Автор</u></b></p><p class="gap"><i>Организация и адрес</i></p><p class="body">Здесь появится текст тезисов.</p>';
 const count=doc.length?el('paper').textContent.trim().length:0;
 el('count').textContent='А4 · Times New Roman · 12 пт · Знаков с пробелами: '+count;
 el('status').textContent='';
}
builder.oninput=refresh;
function word(doc){
 const {strToU8,zipSync}=window.fflate,files={},rel=[];
 const office='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const types='http://schemas.openxmlformats.org/package/2006',decl='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const write=(name,text)=>files[name]=strToU8(decl+text);
 const rels=arr=>'<Relationships xmlns="'+types+'/relationships">'+arr.join('')+'</Relationships>';
 write('[Content_Types].xml','<Types xmlns="'+types+'/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
 write('_rels/.rels',rels(['<Relationship Id="rId1" Type="'+office+'/officeDocument" Target="word/document.xml"/>']));
 function run(r,sz=24){
  return '<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>'+(r.b?'<w:b/>':'')+(r.i?'<w:i/>':'')+'<w:sz w:val="'+sz+'"/>'+(r.u?'<w:u w:val="single"/>':'')+(r.sup?'<w:vertAlign w:val="superscript"/>':'')+'</w:rPr><w:t xml:space="preserve">'+escape(r.s)+'</w:t></w:r>';
 }
 function picture(img){
  const id=rel.length+1,name='media/figure'+id+'.'+img.ext,size=' cx="'+img.w+'" cy="'+img.h+'"';
  rel.push('<Relationship Id="rId'+id+'" Type="'+office+'/image" Target="'+name+'"/>');files['word/'+name]=img.data;
  return '<w:r><w:drawing><wp:inline><wp:extent'+size+'/><wp:docPr id="'+id+'" name="Figure '+id+'"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="'+id+'" name="figure"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId'+id+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext'+size+'/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
 }
 function para({kind,runs,rows,n,img}){
  if(rows){
   const width=Math.floor(9070/n);
   return '<w:tbl><w:tblPr><w:tblW w:w="9070" w:type="dxa"/><w:tblBorders>'+['top','left','bottom','right','insideH','insideV'].map(s=>'<w:'+s+' w:val="single" w:sz="4"/>').join('')+'</w:tblBorders></w:tblPr><w:tblGrid>'+('<w:gridCol w:w="'+width+'"/>').repeat(n)+'</w:tblGrid>'+rows.map((r,i)=>'<w:tr>'+r.map(s=>'<w:tc><w:tcPr><w:tcW w:w="'+width+'" w:type="dxa"/></w:tcPr>'+para({kind:'cell',runs:[{s,b:!i}]})+'</w:tc>').join('')+'</w:tr>').join('')+'</w:tbl>';
  }
  const align=kind==='ref'?'left':['body','thanks'].includes(kind)?'both':'center';
  const content=img?picture(img):kind==='math'?'<m:oMath><m:r><m:t>'+escape(runs[0].s)+'</m:t></m:r></m:oMath>':runs.map(r=>run(r,kind==='title'?28:24)).join('');
  return '<w:p><w:pPr>'+(['image','heading'].includes(kind)?'<w:keepNext/>':'')+'<w:spacing w:before="'+(['heading','thanks','image'].includes(kind)?240:0)+'" w:after="'+(gap(kind)?240:0)+'" w:line="240" w:lineRule="auto"/>'+(kind==='body'?'<w:ind w:firstLine="425"/>':'')+'<w:jc w:val="'+align+'"/></w:pPr>'+content+'</w:p>';
 }
 write('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="'+office+'" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>'+doc.map(para).join('')+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1701" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>');
 write('word/_rels/document.xml.rels',rels(rel));
 return new Blob([zipSync(files)],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
builder.onsubmit=e=>{
 e.preventDefault();
 const status=el('status'),doc=model();
 if(!doc.length){el('title'+(value('language')==='ru'?'':'En')).focus();return}
 if([...blocks.querySelectorAll('[type=file]')].some(f=>f.files.length&&!images.has(f.closest('.block')))){alert('Подождите, пока загрузится рисунок.');return}
 try{
  const name=value('surname').replace(/[^A-Za-z-]/g,'')||authors(value('authorsEn'))[Number(value('speaker'))]?.name.split(/[. ]/).pop().replace(/[^a-zA-Z-]/g,'')||'Author';
  const a=document.createElement('a');a.href=URL.createObjectURL(word(doc));a.download=name+'_PrintFlexElect2026.docx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  status.textContent='Файл подготовлен. '+(value('language')==='ru'&&['titleEn','authorsEn','orgEn'].some(k=>!value(k))?'Перед отправкой дополните английскую шапку.':'Проверьте имя файла и объём работы.');
 }catch{alert('Не удалось собрать документ. Проверьте, что загружена библиотека fflate, или воспользуйтесь пустым шаблоном.')}
};
refresh();
})();
