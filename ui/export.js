'use strict';
// A separate export model keeps user documents, selections and undo history intact.
const NoteExport=(()=>{
const encode=s=>new TextEncoder().encode(s);
const unpack=url=>Uint8Array.from(atob(url.split(',')[1]),ch=>ch.charCodeAt(0));
const xml=s=>String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function formats(t){
 const media=t.editor.querySelector('figure'),pdf=t.editor.querySelector('figure.pdf');
 const options=[['pdf','PDF'],['docx','Word'],['html','HTML'],['png',tr('Long image')]];
 if(!pdf)options.push(['rtf',tr('Rich text')]);
 options.push(media?['zip',tr('Markdown + images')]:['md','Markdown']);
 if(!media)options.push(['txt',tr('Plain text')]);
 options.push(['rnote',tr('Original note')]);
 return options;
}
function picture(f,t,id){
 const m=t.media[f.dataset.mid],src=f.querySelector('canvas,img');
 if(!src||!m||src.tagName==='CANVAS'&&!src.dataset.ready)throw Error(tr('Wait for attachments to load'));
 const w=src.naturalWidth??src.width,h=src.naturalHeight??src.height;
 if(!w||!h)throw Error(tr('Wait for attachments to load'));
 const canvas=document.createElement('canvas'),scale=Math.min(1,3600/Math.max(w,h));
 canvas.width=Math.max(1,w*scale);canvas.height=Math.max(1,h*scale);
 canvas.getContext('2d').drawImage(src,0,0,canvas.width,canvas.height);
 const width=Math.min(m.width||w,720);
 return {id,width,height:Math.max(1,Math.round(width*h/w)),data:canvas.toDataURL(),file:'image'+id+'.png',label:src.dataset.ready?'PDF p. '+src.dataset.ready:'Image '+id}
}
function rows(t){
 const data=[],images=new Map();
 for(const f of t.editor.querySelectorAll('figure'))images.set(f.dataset.mid,picture(f,t,images.size+1));
 const root=document.createElement('div');root.append(sanitized(snapshot(t).html));
 const base={size:prefs.size,b:prefs.fontStyle.includes('bold'),i:/italic/i.test(prefs.fontStyle)};
 for(const row of listRows(root.childNodes)){
  const node=row.node instanceof Range?row.node.cloneContents():row.node;
  const heading=Number(node.nodeName.match(/^H([123])$/)?.[1]||0);
  let line={depth:row.depth,prefix:rowPrefix(row).trimStart(),kind:row.kind,heading,runs:[]};
  const flush=()=>{data.push(line);line={depth:row.depth,prefix:'',runs:[]}};
  function visit(n,style){
   if(n.nodeType===3){line.runs.push({...style,text:n.data});return}
   if(n.nodeType!==1&&n.nodeType!==11)return;
   const tag=n.nodeName;
   if(tag==='FIGURE'){
    if(line.runs.length)flush();
    const image=images.get(n.dataset.mid);
    if(!image)throw Error(tr('Cannot display attachment'));
    data.push({image});return
   }
   if(tag==='BR'){if(n.nextSibling||line.runs.length)flush();return}
   if(n!==node&&/^(UL|OL)$/.test(tag))return;
   const nested=n!==node&&/^(DIV|P|BLOCKQUOTE)$/.test(tag);
   if(nested&&line.runs.length)flush();
   const next={...style};
   if(tag==='B'||tag==='STRONG')next.b=true;
   if(tag==='EM'||tag==='I')next.i=true;
   if(tag==='U')next.u=true;
   if(tag==='S'||tag==='STRIKE')next.s=true;
   if(tag==='A'&&n.href)next.href=n.href;
   if(tag==='FONT')next.size=explicitSize(n)||style.size;
   for(const c of n.childNodes)visit(c,next);
   if(nested&&n.nextSibling)flush()
  }
  const start=data.length;
  visit(node,heading?{...base,b:true,size:base.size*[1,2,1.5,1.2][heading]}:base);
  if(data.length===start||line.runs.length||line.prefix)flush()
 }
 return data
}
function html(data){
 const content=data.map(({image,depth,prefix,runs})=>{
  if(image)return `<img alt="${image.label}" style="display:block;width:${image.width}px;max-width:100%;height:auto;margin:8px 0;break-inside:avoid" src="${image.data}">`;
  const body=runs.map(r=>{
   const style=`font-size:${r.size}pt;font-weight:${r.b?'bold':'normal'};font-style:${r.i?'italic':'normal'};text-decoration:${[r.s?'line-through':'',r.u?'underline':''].join(' ').trim()||'none'}`;
   const text=`<span style="${style}">${xml(r.text)}</span>`;
   return r.href?`<a href="${xml(r.href)}">${text}</a>`:text
  }).join('');
  return `<div style="padding-left:${depth*2}em;min-height:1.55em">${xml(prefix)}${body}</div>`
 }).join('');
 const font=prefs.font.replace(/[^\p{L}\d _-]/gu,'');
 return `<article style="white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55;color:#141414;font-family:'${font}',sans-serif;font-size:${prefs.size}pt">${content}</article>`
}
function markdown(data,zip){
 const files={};
 const text=data.map(({image,kind,heading,prefix,depth,runs})=>{
  if(image){files['images/'+image.file]=unpack(image.data);return `\n![${image.label}](images/${image.file})\n`}
  const marker=kind==='ul'?'- ':kind==='todo'?'- '+prefix:prefix;
  return '    '.repeat(depth)+'#'.repeat(heading||0)+(heading?' ':'')+marker+runs.map(r=>{
   let v=r.text.replace(/([\\*_[\]~<>`])/g,'\\$1');
   if(r.b&&!heading)v='**'+v+'**';
   if(r.i)v='*'+v+'*';
   if(r.s)v='~~'+v+'~~';
   if(r.href)v='['+v+'](<'+r.href.replaceAll('>','%3E')+'>)';
   return v
  }).join('')
 }).join('  \n');
 if(!zip)return encode(text);
 files['note.md']=encode(text);return fflate.zipSync(files,{level:1})
}
function rtf(data){
 const safe=s=>s.replace(/[\\{}]|[^\x20-\x7e]/g,c=>{
  const n=c.charCodeAt(0);
  return n===10?'\\line ':n===9?'\\tab ':n<128?'\\'+c:'\\u'+(n>32767?n-65536:n)+'?'
 });
 const hex=Array.from({length:256},(_,i)=>i.toString(16).padStart(2,'0'));
 const body=data.map(({image,depth,prefix,runs})=>{
  if(image)return `{\\pict\\pngblip\\picwgoal${image.width*15}\\pichgoal${image.height*15} ${Array.from(unpack(image.data),b=>hex[b]).join('')}}`;
  return '\\pard\\li'+depth*480+' '+safe(prefix)+runs.map(r=>'{'+'\\fs'+Math.round(2*r.size)+(r.b?'\\b':'')+(r.i?'\\i':'')+(r.s?'\\strike':'')+(r.u?'\\ul':'')+' '+safe(r.text)+'}').join('')
 }).join('\\par\n');
 return encode('{\\rtf1\\ansi\\uc1{\\fonttbl{\\f0 '+safe(prefs.font.replaceAll(';',''))+';}}\\f0 '+body+'}')
}
function docx(data){
 const files={},rels=[],office='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const pkg='http://schemas.openxmlformats.org/package/2006/';
 const rel=(kind,target,id,mode='')=>`<Relationship Id="r${id}" Type="${office}/${kind}" Target="${xml(target)}" ${mode}/>`;
 const links=s=>`<Relationships xmlns="${pkg}relationships">${s}</Relationships>`;
 files['_rels/.rels']=encode(links(rel('officeDocument','word/document.xml',1)));
 files['[Content_Types].xml']=encode(`<Types xmlns="${pkg}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`);
 const font=xml(prefs.font);
 function run(r){
  const text=xml(r.text).replace(/\n/g,'</w:t><w:br/><w:t xml:space="preserve">').replace(/\t/g,'</w:t><w:tab/><w:t xml:space="preserve">');
  const content=`<w:r><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:eastAsia="${font}"/>${r.b?'<w:b/>':''}${r.i?'<w:i/>':''}${r.s?'<w:strike/>':''}<w:sz w:val="${Math.round(2*r.size)}"/>${r.u||r.href?'<w:u w:val="single"/>':''}</w:rPr><w:t xml:space="preserve">${text}</w:t></w:r>`;
  if(!r.href)return content;
  rels.push(rel('hyperlink',r.href,rels.length+1,'TargetMode="External"'));
  return `<w:hyperlink r:id="r${rels.length}">${content}</w:hyperlink>`
 }
 function drawing(im){
  const path='media/'+im.file;
  files['word/'+path]=unpack(im.data);
  rels.push(rel('image',path,rels.length+1));
  const scale=Math.min(1,600/im.width,840/im.height);
  const dims=`cx="${Math.round(im.width*9525*scale)}" cy="${Math.round(im.height*9525*scale)}"`;
  return `<w:r><w:drawing><wp:inline><wp:extent ${dims}/><wp:docPr id="${rels.length}" name="${im.label}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="${im.file}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="r${rels.length}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${dims}/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`
 }
 const body=data.map(({image,depth,prefix,runs})=>'<w:p>'+(image?drawing(image):`<w:pPr><w:ind w:left="${depth*480}"/></w:pPr>`+run({text:prefix,size:prefs.size})+runs.map(run).join(''))+'</w:p>').join('');
 files['word/_rels/document.xml.rels']=encode(links(rels.join('')));
 files['word/document.xml']=encode(`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${office}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1200" w:right="1200" w:bottom="1200" w:left="1200" w:header="600" w:footer="600" w:gutter="0"/></w:sectPr></w:body></w:document>`);
 return fflate.zipSync(files,{level:1})
}
async function render(data,pdf){
 const sheet=document.createElement('section');sheet.id='exportSheet';sheet.innerHTML=html(data);
 document.body.append(sheet);
 try{
  await Promise.all(Array.from(sheet.querySelectorAll('img'),img=>img.decode()));
  if(pdf)return await ask('export',{format:'pdf'});
  const w=sheet.offsetWidth,h=sheet.offsetHeight;
  if(h>32000)throw Error(tr('Too tall for PNG. Try PDF.'));
  const content=new XMLSerializer().serializeToString(sheet.firstChild);
  const img=new Image();
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject x="32" y="32" width="${w-64}" height="${h-64}">${content}</foreignObject></svg>`);
  await img.decode();
  const c=document.createElement('canvas'),scale=h<=15000?2:1;
  c.width=w*scale;c.height=h*scale;
  const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
  const blob=await new Promise(resolve=>c.toBlob(resolve));
  if(!blob)throw Error(tr('Too tall for PNG. Try PDF.'));
  return new Uint8Array(await blob.arrayBuffer())
 }finally{sheet.remove()}
}
async function bytes(t,format){
 if(format==='rnote')return encode(JSON.stringify({rustnote:1,...snapshot(t)},(k,v)=>k==='stored'?undefined:v));
 if(format==='md'&&!isRich(t)&&(t.markdown||['md','markdown'].includes(ext(t))))return encode(plain(t));
 if(format==='txt')return encode(plain(t,true).replace(/\r?\n/g,'\r\n'));
 const data=rows(t);
 switch(format){
 case 'md':case 'zip':return markdown(data,format==='zip');
 case 'docx':return docx(data);
 case 'rtf':return rtf(data);
 case 'png':return render(data,false);
 case 'html':return encode('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+xml(name(t))+'</title><body style="max-width:760px;margin:auto;padding:2em">'+html(data)+'</body>');
 default:throw Error(tr('Unsupported format'))
 }
}
async function saveCopy(t,format){
 if(busy||t!==current)return;
 busy++;
 try{
  if(format==='txt'&&isRich(t)){
   const result=await promptBox(tr('Save a plain text copy?'),tr('Text files omit images, PDFs and formatting.'),[tr('Save TXT'),tr('Cancel')]);
   if(result.choice!==0)return
  }
  let saved;
  if(format==='pdf')saved=await render(rows(t),true);
  else{
   const data=await bytes(t,format);
   const reader=new FileReader();
   const base64=await new Promise((resolve,reject)=>{
    reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(new Blob([data]))
   });
   saved=await ask('export',{format,bytes:base64})
  }
  if(saved)toast(tr('Copy exported'))
 }catch(err){await promptBox(tr('Export failed'),err.message,[tr('Close')])}
 finally{busy--}
}
return {formats,bytes,rows,saveCopy}
})();
function showExports(){
 const t=current,button=$('fileMenu').getBoundingClientRect();
 const rows=NoteExport.formats(t).map(([format,label])=>[label,()=>NoteExport.saveCopy(t,format),'.'+format]);
 rows.unshift(['‹  '+tr('File'),()=>showFileMenu(true)],null);
 if(t.editor.querySelector('figure.pdf'))rows.push(null,[tr('PDFs use the visible page only')]);
 menu(button.left,button.bottom+1,rows,'exportMenu');
 fileButton.setAttribute('aria-expanded','true');
 $('menu').querySelectorAll('button')[1].focus()
}
