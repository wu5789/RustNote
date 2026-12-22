'use strict';
const mac=!!window.isRustNoteMac;
if(mac){
 document.documentElement.classList.add('mac');
 window.print=()=>send('print');
 window.macOpen=d=>d.attachment?insertFiles(null,current.range,[d.attachment]):openDocument(d);
}
const $=id=>document.getElementById(id);
function el(tag,cls,text){let n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
const icons={
 painter:'M2.5 2.5h15v6.8a2 2 0 0 1-2 2H12v5a2 2 0 0 1-4 0v-5H4.5a2 2 0 0 1-2-2ZM2.5 8h15M6 2.5V5m3-2.5V4',
 prev:'M14 3Q14 1 12 2L4 9Q3 10 4 11L12 18Q14 19 14 17Z',next:'M6 3Q6 1 8 2L16 9Q17 10 16 11L8 18Q6 19 6 17Z',
 add:'M10 4V16M4 10H16',min:'M3 10H17',max:'M5 3H15Q17 3 17 5V15Q17 17 15 17H5Q3 17 3 15V5Q3 3 5 3Z',close:'M3 3L17 17M3 17L17 3',
 down:'M4 7L10 13L16 7',back:'M9 4L3 10L9 16M3 10H17',
 list:'M7 5H18M7 10H18M7 15H18M2 5h1M2 10h1M2 15h1',
 gear:'M8 2L12 2L12.9 4.7L15 5.8L17.4 5.5L19 8.6L17 10.4L16.9 12L18.4 14L16.3 16.8L13.5 16L12 17L11.5 19H8.5L7.8 16.6L6 15.7L3.5 16.5L1.7 13.5L3.3 11.6V9L1.5 7.5L3.3 4.5L6 5L7.5 4ZM13 10.4A3 3 0 1 1 7 10.4A3 3 0 1 1 13 10.4'
};
function icon(k){return '<svg viewBox="0 0 20 20"><path stroke-width="'+({list:1.55}[k]||1.35)+'" d="'+icons[k]+'"/></svg>'}
for(let k of Object.keys(icons))if($(k))$(k).innerHTML=icon(k);
$('points').innerHTML+=icon('down');$('list').innerHTML+=icon('down');
$('dismiss').innerHTML=icon('close');
document.querySelectorAll('button[title]').forEach(n=>n.setAttribute('aria-label',n.title));
let serial=0,pending=new Map();
function send(cmd,fields={}){window.ipc.postMessage(JSON.stringify({cmd,language:uiLanguage,...fields}))}
function ask(cmd,fields={}){return new Promise((resolve,reject)=>{let id=++serial;pending.set(id,{resolve,reject});send(cmd,{id,...fields})})}
window.receive=({id,result,error})=>{
 const cb=pending.get(id);pending.delete(id);
 if(error){error=tr(error);if(cb)cb.reject(new Error(error));else toast(error)}else cb?.resolve(result)
};
let toastTimer;
function toast(s){clearTimeout(toastTimer);$('toast').textContent=s;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,3200)}
window.onunhandledrejection=e=>toast(e.reason?.message||tr("Action failed"));
function promptBox(title,message,choices,initial,keys=[]){
 const d=$('modal');if(d.open)return Promise.resolve({});
 $('promptTitle').textContent=title;$('message').textContent=message;
 $('options').replaceChildren();$('answer').hidden=initial==null;$('answer').value=initial??'';
 const buttons=choices.map((s,i)=>{
   const key=keys[i];
   const b=el('button',null,key?s+' ('+key+')':s);
   b.value=i;
   if(key)b.setAttribute('aria-keyshortcuts','Alt+'+key);
   $('options').append(b);
   return b
 });
 d.onkeydown=e=>{
   if(e.isComposing)return;
   if(e.altKey&&!e.ctrlKey&&!e.shiftKey&&!e.metaKey){
     const idx=keys.indexOf(e.key.toUpperCase());
     if(idx>=0){
       e.preventDefault();e.stopPropagation();
       if(!e.repeat)buttons[idx].click()
     }
     return
   }
   if(e.altKey||e.ctrlKey||e.shiftKey||e.metaKey)return;
   const i=buttons.indexOf(document.activeElement);
   if(i<0||!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();e.stopPropagation();
   const step=e.key==='ArrowRight'?1:-1;
   buttons[(i+step+buttons.length)%buttons.length].focus()
 };
 d.returnValue='';d.showModal();if(initial!=null)$('answer').select();
 return new Promise(resolve=>{d.onclose=()=>resolve({choice:d.returnValue===''?-1:Number(d.returnValue),text:$('answer').value})})
}
let tabs=[],current,loaded=false,exiting=false,saveTimer,spellTimer,zoom=100,busy=0;
const prefs={language:"en",font:mac?'Helvetica Neue':'Segoe UI',fontStyle:'regular',size:12,paper:'A4',landscape:false,margin:15};
const ed=()=>current?.editor;
const ext=t=>t.path?.split('.').pop().toLowerCase()||'txt';
function firstText(t){
 if(t.deferred!=null)return t.caption;
 const w=document.createTreeWalker(t.editor,NodeFilter.SHOW_TEXT);let n;
 while(n=w.nextNode())if(!n.parentElement.closest('figure')&&n.data.trim())return n.data.slice(0,80);
 return ''
}
const name=t=>t.path?.split(/[\\/]/).pop()||firstText(t).trim().split('\n')[0].slice(0,32)||Object.values(t.media)[0]?.name||(t.markdown?tr("Untitled.md"):tr("Untitled"));
const isRich=t=>!!t.editor.querySelector('[data-list-indent],figure,font[face],b,i,s,strike,strong,u,em,h1,h2,h3,ol,ul,blockquote,a,pre,code');
function sanitized(html){
 const fragment=DOMPurify.sanitize(html,{RETURN_DOM_FRAGMENT:true,ALLOWED_TAGS:['font','b','i','s','strike','strong','u','em','h1','h2','h3','ul','ol','li','pre','code','blockquote','a','div','span','p','br','figure'],ALLOWED_ATTR:['href','data-list-indent','data-todo','data-done','data-depth','data-continue','data-restart','data-mid','start','value','type','face'],ALLOW_DATA_ATTR:false});
 for(const n of fragment.querySelectorAll('[type]'))if(!n.matches('ol')||!orderCycle.includes(n.type))n.removeAttribute('type');
 for(const n of fragment.querySelectorAll('[face]'))if(n.tagName!=='FONT'||!decodePoint(n.getAttribute('face')))n.removeAttribute('face');
 for(const a of fragment.querySelectorAll('a'))if(!/^https?:\/\//i.test(a.getAttribute('href')))a.removeAttribute('href');
 for(const f of fragment.querySelectorAll('figure')){f.replaceChildren();f.contentEditable='false'}
 layoutLists(fragment);return fragment
}
function snapshot(t){
 const c=t.editor.cloneNode(true),media={};
 for(const n of c.querySelectorAll('[data-hang]')){
   n.removeAttribute('data-hang');n.style.removeProperty('--hang');
   if(!n.style.length)n.removeAttribute('style')
 }
 for(const f of c.querySelectorAll('figure')){
   const id=f.dataset.mid;f.replaceChildren();f.removeAttribute("style");f.removeAttribute("class");if(t.media[id])media[id]=t.media[id]
 }
 return {html:c.innerHTML,media}
}
const cached=new WeakMap();
function mediaRef(m){
 let key=cached.get(m);
 if(!key){key=Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('');cached.set(m,key)}
 return {key,name:m.name,page:m.page||1,width:m.width,...(m.stored?{}:{data:m.data})}
}
function draft(t){
 // Preserve unopened notes verbatim, including their attachment references.
 const snap=t.deferred!=null?{html:t.deferred,media:{...t.media}}:snapshot(t);
 for(const id in snap.media)snap.media[id]=mediaRef(snap.media[id]);
 return snap
}
function session(){
 return {prefs,zoom,i:tabs.indexOf(current),tabs:tabs.map(t=>({...draft(t),title:name(t),markdown:t.markdown,path:t.path,dirty:t.dirty,lf:t.lf,bom:t.bom,encoding:t.encoding,scroll:t===current?t.editor.scrollTop:t.scroll,left:t===current?t.editor.scrollLeft:t.left,pos:t.pos,caret:bookmark(t)}))}
}
async function persist(exit=false){
 const state=session();
 const result=await ask('persist',{session:state,exit});
 if(Array.isArray(result)){
   const keys=new Set(result);
   for(const t of tabs)for(const m of Object.values(t.media))m.stored=keys.has(cached.get(m))
 }
}
function schedule(){
 if(!loaded||exiting)return;
 clearTimeout(saveTimer);saveTimer=setTimeout(()=>persist(),800)
}
window.quit=async()=>{
 if(!loaded){send('abort');return}if(exiting)return;
 if(busy)return toast(tr("Wait for the file operation to finish before closing."));
 clearTimeout(saveTimer);exiting=true;
 try{await persist(true)}catch(e){exiting=false;await promptBox(tr("Could not save drafts"),e.message,[tr("Back to note")])}
};
// Treat imported hard lines as paragraphs, without inserting spaces on soft wraps.
function splitParagraphs(editor){
 const n=editor.firstChild;
 if(editor.childNodes.length!==1||n.nodeType!==3||!n.data.includes('\n'))return;
 const lines=document.createDocumentFragment();
 for(const line of n.data.split('\n')){
   const p=el('div',null,line);
   if(!line)p.append(el('br'));
   lines.append(p)
 }
 editor.replaceChildren(lines)
}
const blocks='div,p,h1,h2,h3,blockquote,li,pre';
function prefixRange(block){
 const it=document.createTreeWalker(block,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
 const r=new Range();
 let n,found=false;
 while(n=it.nextNode()){
   if(n.nodeType===1){
     if(n.matches(blocks+',br,figure,ul,ol'))break;
     continue
   }
   if(!n.length)continue;
   const length=n.data.match(/^[ \t\u00a0\u3000]*/)[0].length;
   if(!length)break;
   if(!found)r.setStart(n,0);
   r.setEnd(n,length);found=true;
   if(length<n.length)break
 }
 return found?r:null
}
function lineBlock(r){
 const n=r?.startContainer;
 return (n?.nodeType===1?n:n?.parentElement)?.closest(blocks)
}
function alignParagraphs(editor,local=false){
 if(editor.hidden)return;
 const active=local&&lineBlock(getRange());
 const nodes=active?[active]:[editor,...editor.querySelectorAll(blocks)];
 const changes=[];
 for(const node of nodes){
   const first=node.firstChild;
   if(first?.nodeType===3&&first.length&&!/^[ \t\u00a0\u3000]/.test(first.data)&&!node.hasAttribute('data-hang'))continue;
   if(node.closest('figure'))continue;
   const r=prefixRange(node);
   // Measure the actual tab stops and space glyphs with the current font.
   const width=r?.getBoundingClientRect().width||0;
   if(width||node.hasAttribute('data-hang'))changes.push([node,width])
 }
 for(const [node,width] of changes){
   node.toggleAttribute('data-hang',!!width);
   if(width)node.style.setProperty('--hang',width+'px');
   else node.style.removeProperty('--hang')
 }
}
function continueIndent(e){
 if(!e.cancelable||e.isComposing||e.inputType!=='insertParagraph')return;
 const r=getRange(),block=lineBlock(r);
 if(!r?.collapsed||!block||block.closest('li,figure,h1,h2,h3,pre'))return;
 const prefix=prefixRange(block);
 if(!prefix)return;
 const before=r.cloneRange();before.setStart(block,0);
 const text=before.toString(),indent=prefix.toString();
 if(!text.startsWith(indent)||!text.slice(indent.length).trim()||text.includes('\n'))return;
 if(document.execCommand('insertText',false,'\n'+indent))e.preventDefault()
}
// innerText counts a placeholder <br> inside an empty paragraph as an extra line.
function paragraphText(root){
 const lines=[];let inline='';
 for(const node of root.childNodes){
   if(node.nodeType===3){inline+=node.data;continue}
   if(node.nodeName==='SPAN'){inline+=node.textContent;continue}
   if(node.nodeName!=='DIV'||node.querySelector('div,p,figure,ol,ul,blockquote,pre'))return null;
   if(inline){lines.push(inline);inline=''}
   if(node.querySelector('br')&&node.childNodes.length>1)return null;
   lines.push(node.textContent)
 }
 if(inline)lines.push(inline);
 return lines.join('\n')
}
function addTab(data={},activate=true){
 const editor=el('div','editor');editor.contentEditable='true';editor.setAttribute('role','textbox');editor.setAttribute('aria-multiline','true');editor.setAttribute('aria-label',tr("Note content"));editor.hidden=true;editor.spellcheck=false;
 const t={editor,markdown:!!data.markdown,path:data.path||null,dirty:!!data.dirty,lf:!!data.lf,bom:!!data.bom,encoding:data.encoding||'utf8',media:Object.create(null),scroll:data.scroll||0,left:data.left||0,pos:data.pos||0,caret:data.caret};
 if(data.html!=null){
    for(const [id,m] of Object.entries(data.media||{}))if(/^[a-zA-Z0-9_-]+$/.test(id)&&typeof m?.data==='string'&&/^data:(image\/(png|jpe?g|gif|bmp|webp|svg\+xml|avif|x-icon|vnd.microsoft.icon)|application\/pdf);base64,/i.test(m.data)) t.media[id]={name:String(m.name),data:m.data,page:Number(m.page)||1,width:Number.isInteger(m.width)&&m.width>0&&m.width<=65535?m.width:undefined};
    if(data.restored)for(const [id,m] of Object.entries(t.media)){const key=data.media[id].key;if(key){cached.set(m,key);m.stored=true}}
    if(!activate){
      t.deferred=data.html;
      t.caption=data.title||data.html.slice(0,512).replace(/<[^>]*>/g,'').trim().slice(0,32)
    }else editor.append(sanitized(data.html));
 }else editor.textContent=(data.text||'').replace(/\r\n?/g,'\n');
 splitParagraphs(editor);
 $('sheets').append(editor);tabs.push(t);
 editor.onbeforeinput=e=>{
   if(t.indenting||e.isComposing||e.currentTarget!==ed())return;
   if(e.inputType==='insertParagraph'){if(!listEnter(e))continueIndent(e)}
   else if(e.inputType==='insertText'&&/^[ \u3000]$/.test(e.data))autoList(e);
   else if(e.cancelable&&['deleteContentBackward','deleteContentForward'].includes(e.inputType))removeMarker(e)
 };
 editor.oncompositionend=e=>{
   if(/[ \u3000]$/.test(e.data||''))queueMicrotask(()=>{if(t===current)autoList(e,true)})
 };
 editor.oninput=e=>{
   if(t.indenting)return;
   if(e.inputType==='historyUndo'||e.inputType==='historyRedo'){
     finishListUndo(editor,e.inputType)
   }else listRedo.delete(editor)
   if(e.inputType!=='insertText')layoutLists(editor);
   changed(t,e.inputType==='insertText'&&!e.data?.includes('\n'));
   // Some input methods commit a digit and its delimiter in a single event.
   if(!e.isComposing&&e.inputType==='insertText'&&/^(?:[*0-9a-z]+[.、)]?|\[[ xX]?\]) $/.test((e.data||'').normalize('NFKC'))){
     queueMicrotask(()=>{if(t===current)autoList(e,true)})
   }
 };
 editor.onscroll=()=>{if(!editor.hidden)t.scroll=editor.scrollTop};
 editor.oncopy=editor.oncut=copyList;editor.onpaste=paste;editor.oncontextmenu=contextMenu;
 editor.onmousedown=e=>{if(taskAt(e))e.preventDefault()};
 editor.onclick=e=>{
   const task=taskAt(e);
   if(task){e.preventDefault();toggleTask(task);return}
   const a=e.target.closest('a');if(a){e.preventDefault();toast(a.href)}};
 if(data.attachment){t.media.import=data.attachment;const f=el('figure');f.dataset.mid='import';f.contentEditable='false';editor.append(f,el('br'));t.dirty=true}
 if(activate)select(t);return t
}
function changed(t=current,local=false){
 t.dirty=true;t.version=(t.version||0)+1;
 if(t===current){hydrate(t);alignParagraphs(t.editor,local);updateTab(t);status();checkSoon()}
 schedule()
}
function updateTab(t){
 const label=name(t);t.tab.firstChild.textContent=label;t.tab.title=t.path||label;t.tab.classList.toggle('dirty',t.dirty)
}
// Use pointer capture so native file dropping does not take over a tab drag.
function enableTabDrag(button,t){
 button.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary||e.target.closest('button')||tabs.length<2)return;
   const row=$('tabs'),origin=tabs.indexOf(t),box=button.getBoundingClientRect();
   const grab=e.clientX-box.left,id=e.pointerId;
   let x=e.clientX,move=false,dest=origin,frame=0;
   button.setPointerCapture(id);
   function draw(){
     frame=0;
     const area=row.getBoundingClientRect();
     const edge=x<area.left+18?-12:x>area.right-18?12:0;
     const old=row.scrollLeft;
     if(edge)row.scrollLeft+=edge;
     if(old!==row.scrollLeft)frame=requestAnimationFrame(draw);
     const left=x-grab-area.left+row.scrollLeft;
     dest=Math.max(0,Math.min(tabs.length-1,Math.round(left/box.width)));
     for(const [i,item] of tabs.entries()){
       const offset=i===origin?left-origin*box.width:
         i>=dest&&i<origin?box.width:i>origin&&i<=dest?-box.width:0;
       item.tab.style.transform=offset?'translateX('+offset+'px)':''
     }
   }
   button.onpointermove=ev=>{
     if(ev.pointerId!==id||(!move&&Math.abs(ev.clientX-e.clientX)<5))return;
     move=true;x=ev.clientX;button.classList.add('moving');
     cancelAnimationFrame(frame);draw()
   };
   function finish(ev){
     if(ev.pointerId!==id)return;
     button.onpointermove=button.onpointerup=button.onlostpointercapture=button.onpointercancel=null;
     cancelAnimationFrame(frame);
     if(!move)return;
     button.classList.remove('moving');
     for(const item of tabs)item.tab.style.transform='';
     if(ev.type==='pointerup'&&tabs[origin]===t){
       tabs.splice(origin,1);tabs.splice(dest,0,t);
       select(t)
     }
   }
   button.onpointerup=button.onpointercancel=button.onlostpointercapture=finish
 }
}
function renderTabs(){
 $('tabs').replaceChildren();
 for(const t of tabs){
   const b=t.tab=el('div','tab'+(current===t?' current':''));
   b.append(el('span'));updateTab(t);const x=el('button');x.title=tr("Close tab (Ctrl+W)");x.innerHTML=icon('close');
   x.onclick=e=>{e.stopPropagation();closeTab(t)};b.append(x);enableTabDrag(b,t);b.onclick=()=>select(t);b.onauxclick=e=>{if(e.button===1)closeTab(t)};$('tabs').append(b)
 }
 overflow();current.tab.scrollIntoView({block:'nearest',inline:'nearest'})
}
function overflow(){
 const row=$('tabs'),prev=$('prev'),next=$('next');
 // Account for the actual arrow widths when the title bar gets compact.
 const arrows=prev.hidden?0:prev.offsetWidth+next.offsetWidth;
 const off=row.scrollWidth>row.clientWidth+arrows+1;
 prev.hidden=next.hidden=!off;
 prev.disabled=row.scrollLeft<1;next.disabled=row.scrollLeft+row.clientWidth>=row.scrollWidth-1
}
$('tabs').onscroll=overflow;
window.onresize=()=>{
 overflow();current?.tab.scrollIntoView({block:'nearest',inline:'nearest'})
};
$('tabs').onwheel=e=>{if(!e.ctrlKey)$('tabs').scrollLeft+=e.deltaY||e.deltaX};
function scrollTabs(dir){
 const row=$('tabs');
 row.scrollLeft+=dir*Math.min(row.clientWidth,current.tab.offsetWidth)
}
$('prev').onclick=()=>scrollTabs(-1);$('next').onclick=()=>scrollTabs(1);
function bookmark(t){
 const r=(t===current&&getRange())||t.range;
 if(!r)return t.caret;
 function point(node,offset){
   const path=[];
   while(node&&node!==t.editor){
     if(node.nodeName==='FIGURE')return null;
     path.unshift(Array.prototype.indexOf.call(node.parentNode.childNodes,node));
     node=node.parentNode
   }
   return node?{path,offset}:null
 }
 return [point(r.startContainer,r.startOffset),point(r.endContainer,r.endOffset)]
}
function restoreRange(t){
 if(!Array.isArray(t.caret)||t.caret.length!==2)return null;
 try{
   const r=new Range();
   for(const [i,p] of t.caret.entries()){
     const node=p.path.reduce((n,k)=>n.childNodes[k],t.editor);
     if(!t.editor.contains(node))return null;
     if(i===0)r.setStart(node,p.offset);else r.setEnd(node,p.offset)
   }
   return r
 }catch{return null}
}
function switchTab(step){
 if(tabs.length<2)return;
 select(tabs[(tabs.indexOf(current)+step+tabs.length)%tabs.length])
}
function select(t){
 if(!t)return;
 endPinch();
 if(t.deferred!=null){
   t.editor.append(sanitized(t.deferred));splitParagraphs(t.editor);
   delete t.deferred;delete t.caption
 }
 hideMenu();$('settings').hidden=true;
 if(current&&current!==t){current.scroll=ed().scrollTop;current.left=ed().scrollLeft;ed().hidden=true}
 current=t;ed().hidden=false;renderTabs();hydrate(t);alignParagraphs(ed());ed().focus({preventScroll:true});
 t.range??=restoreRange(t);
 if(t.range&&ed().contains(t.range.startContainer))setSelection(t.range);
 else{
   let walker=document.createTreeWalker(ed(),NodeFilter.SHOW_TEXT),p=t.pos,node;
   while(node=walker.nextNode()){if(node.parentElement.closest('figure'))continue;if(p<=node.length){const r=new Range();r.setStart(node,p);r.collapse(true);setSelection(r);break}p-=node.length}
 }
 ed().scrollTop=t.scroll;ed().scrollLeft=t.left;status();checkSoon();schedule()
}
async function closeTab(t){
 if(t.dirty){
   const {choice}=await promptBox(tr("Save changes?"),name(t),[tr("Save"),tr("Don’t save"),tr("Cancel")],null,['Y','N']);
   if(choice===0){select(t);if(!await save(t)||t.dirty)return}else if(choice!==1)return
 }
 let i=tabs.indexOf(t);if(i<0)return;
 tabs.splice(i,1);t.editor.remove();if(current===t)current=null;
 if(!tabs.length)addTab();else select(current||tabs[Math.min(i,tabs.length-1)])
}
// Look only at the current hard line. Soft wrapping never starts a list.
function atLineEdge(node,backward){
 const boundary='br,div,p,h1,h2,h3,ul,ol,figure,pre,blockquote';
 for(let n=node;n&&n!==ed();n=n.parentNode){
   for(let s=backward?n.previousSibling:n.nextSibling;s;s=backward?s.previousSibling:s.nextSibling){
     if(s.nodeType===1&&s.matches(boundary))return true;
     if(s.textContent)return backward?s.textContent.endsWith('\n'):s.textContent.startsWith('\n')
   }
   if(n.parentElement?.matches(boundary))break
 }
 return true
}
// Record logical lines, not the rows created by soft wrapping. The first
// paragraph can be a bare text node, and formatting can split a line into runs.
function selectedLines(r){
 const lines=[],begin=r.cloneRange(),finish=r.cloneRange();
 begin.collapse(true);finish.collapse(false);
 let line=null;
 const point=(node,i)=>{const a=new Range();a.setStart(node,i);a.collapse(true);return a};
 function add(node,i,j){
   if(!line)line={start:point(node,i)};
   line.end=point(node,j)
 }
 function flush(){
   if(line&&line.start.compareBoundaryPoints(Range.START_TO_START,finish)<0&&
      line.end.compareBoundaryPoints(Range.START_TO_START,begin)>0)lines.push(line);
   line=null
 }
 function scan(node){
   if(node.nodeType===3){
     const text=node.data;
     let i=0;
     for(let j=text.indexOf('\n');j>=0;j=text.indexOf('\n',i)){
       add(node,i,j);flush();i=j+1
     }
     if(i<text.length)add(node,i,text.length);
     return
   }
   if(node.nodeType!==1)return;
   if(node.matches('figure,[contenteditable="false"]')){flush();return}
   if(node.matches('br')){
     if(!line){const offset=Array.prototype.indexOf.call(node.parentNode.childNodes,node);add(node.parentNode,offset,offset)}
     flush();return
   }
   const block=node.matches(blocks+',ol,ul');
   if(block)flush();
   for(const child of node.childNodes)scan(child);
   if(block)flush()
 }
 scan(ed());flush();return lines
}
// Keep a whole plain-text document in one native undo step. Never flatten
// styled runs, lists, embedded files or lines outside the selection.
function indentPlainDocument(lines,back){
 if(lines.length<2||isRich(current)||ed().querySelector('span:not(:empty) > *'))return false;
 const text=paragraphText(ed());
 if(text===null)return false;
 const parts=text.split('\n');
 if(parts.length!==lines.length)return false;
 const result=parts.map(part=>back?part.replace(/^(?:\t|[ \u00a0]{1,4}|\u3000)/,''):'\t'+part);
 if(result.join('\n')===text)return true;
 const wrapper=el('div');
 for(const line of result){
   const block=el('div',null,line);
   if(!line)block.append(el('br'));
   wrapper.append(block)
 }
 // Clear layout-only overrides before replacement so Chromium won't nest
 // the new lines inside a previously indented first paragraph.
 for(const block of [ed(),...ed().querySelectorAll('[data-hang]')]){
   block.removeAttribute('data-hang');block.style.removeProperty('--hang');
   if(!block.style.length)block.removeAttribute('style')
 }
 const all=new Range();all.selectNodeContents(ed());setSelection(all);
 if(!document.execCommand('insertHTML',false,wrapper.innerHTML))return false;
 all.selectNodeContents(ed());setSelection(all);return true
}
function indentSelection(r,back){
 const lines=selectedLines(r);
 if(!lines.length||indentPlainDocument(lines,back))return;
 const t=current;
 // Live ranges track edits in preceding paragraphs. Work backwards to keep
 // every remaining insertion point intact, including inline links and bold.
 t.indenting=true;
 try{
   for(let i=lines.length-1;i>=0;i--){
     const a=lines[i].start.cloneRange();
     if(back){
       const n=a.startContainer,p=a.startOffset;
       const indent=n.nodeType===3&&n.data.slice(p).match(/^(?:\t|[ \u00a0]{1,4}|\u3000)/);
       if(!indent)continue;
       a.setEnd(n,p+indent[0].length)
     }
     setSelection(a);
     if(back)document.execCommand('delete');
     else document.execCommand('insertText',false,'\t')
   }
   const range=lines[0].start.cloneRange(),end=lines.at(-1).end;
   range.setEnd(end.endContainer,end.endOffset);
   setSelection(range)
 }finally{
   t.indenting=false;changed(t)
 }
}
function listAtStart(r){
 if(!r?.collapsed)return null;
 const n=r.startContainer;
 const li=(n.nodeType===3?n.parentElement:n).closest('li');
 if(!li||!ed().contains(li))return null;
 const before=r.cloneRange();before.setStart(li,0);
 if(before.toString()||before.cloneContents().querySelector('br,figure,ol,ul'))return null;
 return li
}
function removeMarker(e){
 const r=getRange();
 if(!r?.collapsed)return false;
 if(!listAtStart(r)){
   const block=lineBlock(r);
   if(!block?.hasAttribute('data-list-indent')||!depthOf(block))return false;
   const before=r.cloneRange();before.setStart(block,0);
   if(before.toString()||before.cloneContents().querySelector('br,figure'))return false
 }
 if(!editList(r,'remove'))return false;
 e.preventDefault();return true
}
function markerBeforeCaret(caret,committed){
 const r=caret.cloneRange(),block=lineBlock(r);
 if(!block||block.closest('pre,code,figure,a'))return;
 // A marker may span multiple text nodes when the user has changed font size.
 let n=r.startContainer,i=r.startOffset,length=0;
 while(n){
   if(n.nodeType===3){
     const start=n.data.lastIndexOf('\n',i-1)+1;
     length+=i-start;
     if(length>48)return;
     r.setStart(n,start);
     if(start)break
   }else if(i>0){
     n=n.childNodes[i-1];
     if(n.nodeType===1&&n.matches(blocks+',ol,ul,br,figure'))break;
     i=n.nodeType===3?n.length:n.childNodes.length;
     continue
   }
   if(n===block)break;
   i=Array.prototype.indexOf.call(n.parentNode.childNodes,n);n=n.parentNode
 }
 const raw=r.toString();
 if(committed&&!/[ \u00a0\u3000]$/.test(raw))return;
 const value=(committed?raw.slice(0,-1):raw).normalize('NFKC');
 const task=/^[ \t]*\[([ xX]?)\]$/.exec(value);
 if(task)return {selection:r,marker:'[]',done:task[1].toLowerCase()==='x'};
 const match=/^[ \t]*(\*|[0-9]{1,9}[.)、]?|[a-z]{1,15}[.)、])[\r]?$/.exec(value);
 if(!match)return;
 const marker=match[1].replace(/[.)、]$/,'');
 if(marker==='*')return {selection:r,marker};
 const order=orderedToken(marker);
 if(order)return {selection:r,marker,...order}
}
function autoList(e,committed=false){
 if(!committed&&(!e.cancelable||e.isComposing))return;
 const caret=getRange();
 if(!caret?.collapsed)return;
 const token=markerBeforeCaret(caret,committed);
 if(!token)return;
 const {selection,marker}=token,ordered=marker!=='*';
 if(marker==='[]'){
   if(editList(caret,'type','todo',token)&&!committed)e.preventDefault();
   return
 }
 if(lineBlock(caret)?.closest('li,[data-list-indent]')){
   if(editList(caret,'type',ordered?'ol':'ul',token)&&!committed)e.preventDefault();
   return
 }
 const node=caret.startContainer,end=caret.startOffset;
 const suffix=node.nodeType===3?(end<node.length?node.data[end]!=='\n':!atLineEdge(node,false)):
    end<node.childNodes.length&&node.childNodes[end].nodeName!=='BR';
 setSelection(selection);
 let ok;
 if(suffix){
   // Keep any existing formatted text after the marker inside the new item.
   ok=document.execCommand(ordered?'insertOrderedList':'insertUnorderedList');
   if(ok){
     if(ordered){
       const anchor=getSelection().anchorNode;
       const list=(anchor.nodeType===1?anchor:anchor.parentElement).closest('ol');
       if(list){list.type=token.type;list.start=token.number;measureOrder(list)}
     }
     document.execCommand('delete')
   }
 }else{
   // Replace the marker in a single undo step. Both values are generated by orderedToken.
   const html=ordered?'<ol type="'+token.type+'" start="'+token.number+'"><li><br></li></ol>':'<ul><li><br></li></ul>';
   ok=document.execCommand('insertHTML',false,html)
 }
 if(ok){if(!committed)e.preventDefault();changed()}
 else setSelection(caret)
}
function getRange(){
 const s=getSelection();if(!s.rangeCount||!ed()?.contains(s.getRangeAt(0).commonAncestorContainer))return null;
 return s.getRangeAt(0).cloneRange()
}
function setSelection(r){const s=getSelection();s.removeAllRanges();s.addRange(r)}
function focusEditor(r){ed().focus();if(r&&ed().contains(r.commonAncestorContainer))setSelection(r)}
function plain(t,markers=false){
 if(!t.editor.querySelector(markers?'figure,ol,ul':'figure'))return paragraphText(t.editor)??t.editor.innerText;
 const c=t.editor.cloneNode(true);
 for(const fig of c.querySelectorAll('figure')){
   // Drop the caret placeholder after a final attachment as well as its controls.
   if(fig.nextSibling?.nodeName==='BR'&&!fig.nextSibling.nextSibling)fig.nextSibling.remove();
   fig.remove()
 }
 if(markers)for(const row of listRows(c.childNodes))if(row.kind)row.node.prepend(rowPrefix(row));
 const text=paragraphText(c);
 if(text!==null)return text;
 c.hidden=false;c.contentEditable='false';c.style.cssText='position:fixed;left:-200vw;visibility:visible;width:100vw';
 $('sheets').append(c);const s=c.innerText;c.remove();return s
}
function status(){
 if(!current)return;
 const t=current,r=getRange();if(r)t.range=r;showSize(pointSize(r||t.range));
 if(t.textVersion!==t.version||t.count==null){t.count=Array.from(plain(t)).length;t.textVersion=t.version}
 if(r){
   let a=r.cloneRange();a.selectNodeContents(ed());a.setEnd(r.startContainer,r.startOffset);
   const p=a.cloneContents();p.querySelectorAll('figure').forEach(f=>f.remove());t.pos=p.textContent.length;
   let before=paragraphText(p);
   if(before===null){
    let c=el('div');c.append(p);c.style.cssText='position:fixed;left:-200vw;white-space:pre';c.append('\u200b');document.body.append(c);before=c.innerText.slice(0,-1);c.remove()
   }
   const lines=before.split('\n');$('position').textContent=tr("Ln ")+lines.length+tr(", Col ")+(Array.from(lines.at(-1)).length+1)
 }
 $('count').textContent=t.count+tr(t.count===1?' character':' characters');$('mode').textContent=ed().querySelector('figure')?tr("Rich note"):isRich(t)?tr("Rich text"):tr("Plain text");
 $('zoom').textContent=zoom+'%';
}
let frame=0;document.onselectionchange=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(getRange())status()})};
function openDocument(d){
 if(!d)return;
 const existing=d.path&&tabs.find(t=>t.path?.toLowerCase()===d.path.toLowerCase());
 if(existing)return select(existing);
 addTab(d)
}
async function openFile(){const d=await ask('open');if(d?.attachment)return insertFiles(null,current.range,[d.attachment]);openDocument(d)}
const isTextPath=t=>!!t.path&&ext(t)!=='rnote';
async function chooseTarget(t,rich,convert=false){
 const target=await ask('saveTarget',{path:t.path,rich,convert,markdown:t.markdown||['md','markdown'].includes(ext(t))});
 if(!target||current!==t)return null;
 if(convert&&!target.rich)throw Error(tr("Save as an .rnote file to add attachments."));
 if(tabs.some(other=>other!==t&&other.path?.toLowerCase()===target.path.toLowerCase())){
   await promptBox(tr("This file is open in another tab"),tr("Choose another file name to avoid overwriting the other note."),[tr("Back")]);return null
 }
 if(target.overwrite){
   const {choice}=await promptBox(tr("Replace existing file?"),target.path,[tr("Replace"),tr("Cancel")]);if(choice!==0)return null
 }
 return target
}
async function save(t=current,as=false,selected=null){
 const hasMedia=!!t.editor.querySelector('figure');
 const rich=isRich(t)||ext(t)==='rnote';
 const pick=!!selected||as||!t.path||rich!==(ext(t)==='rnote');
 const target=selected||(pick?await chooseTarget(t,rich,isTextPath(t)&&hasMedia):{path:t.path,rich});
 if(!target||current!==t)return false;
 const copy=rich&&!target.rich;
 if(copy){
   const msg=plain(t).trim()?tr("Text files omit images, PDFs and formatting."):tr("This note has no text. The text file will be empty.");
   const {choice}=await promptBox(tr("Save a plain text copy?"),msg+tr("\nYour original note will be kept."),[tr("Save TXT"),tr("Cancel")]);
   if(choice!==0)return false
 }
 const version=t.version;
 const encoding=copy||target.rich?'utf8':t.encoding;
 const data=target.rich?JSON.stringify({rustnote:1,...snapshot(t)},(key,value)=>key==='stored'?undefined:value):
   (!copy&&t.bom?'\ufeff':'')+plain(t,true).replace(/\r\n?/g,'\n').replace(/\n/g,t.lf?'\n':'\r\n');
 const path=await ask('save',{rich:target.rich,path:target.path,chosen:pick,encoding,data});
 if(!path)return false;
 if(copy){toast(tr("Text copy saved. Original note kept."));return false}
 t.path=path;t.markdown=['md','markdown'].includes(ext(t));t.dirty=t.version!==version;t.encoding=encoding;
 if(target.rich)t.bom=false;
 updateTab(t);status();schedule();checkSoon();
 toast(tr("Saved"));return true
}
let pdfLib,clipTimer;
function attachResize(t,f,m){
 const grip=el('div','mediaGrip');
 grip.title=tr("Drag to resize. Double-click to reset.");
 grip.setAttribute('role','separator');
 grip.setAttribute('aria-orientation','vertical');
 grip.setAttribute('aria-label',tr("Resize attachment"));
 grip.tabIndex=0;
 f.append(grip);
 const pdf=f.classList.contains('pdf');
 const min=pdf?168:32;
 const available=()=>{
   const style=getComputedStyle(t.editor);
   return Math.max(min,Math.floor(t.editor.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)))
 };
 function draw(width){
   f.classList.toggle('sized',!!width);
   f.style.width=width?width+'px':pdf?'820px':'';
 }
 function commit(width){
   draw(width);
   if(m.width===width)return;
   m.width=width;
   changed(t)
 }
 const clamp=(w,max)=>Math.max(min,Math.min(max,Math.round(w)));
 draw(m.width);
 let drag=null;
 grip.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary||drag)return;
   e.preventDefault();e.stopPropagation();
   const start=f.getBoundingClientRect().width;
   drag={id:e.pointerId,x:e.clientX,start,max:available()};
   grip.setPointerCapture(e.pointerId);
   f.classList.add('resizing')
 };
 grip.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const delta=e.clientX-drag.x;
   if(drag.width===undefined&&Math.abs(delta)<2)return;
   drag.width=clamp(drag.start+delta,drag.max);
   draw(drag.width)
 };
 function finish(e){
   if(!drag||drag.id!==e.pointerId)return;
   const width=drag.width;drag=null;
   f.classList.remove('resizing');
   if(grip.hasPointerCapture(e.pointerId))grip.releasePointerCapture(e.pointerId);
   if(e.type==='pointerup'&&width!==undefined)commit(width);
   else draw(m.width)
 }
 grip.onpointerup=grip.onpointercancel=grip.onlostpointercapture=finish;
 grip.ondblclick=e=>{e.preventDefault();e.stopPropagation();commit(undefined)};
 grip.onkeydown=e=>{
   if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight'&&e.key!=='Home')return;
   e.preventDefault();e.stopPropagation();
   if(e.key==='Home')commit(undefined);
   else commit(clamp(f.getBoundingClientRect().width+(e.key==='ArrowRight'?10:-10),available()))
 }
}
function hydrate(t){
 for(const f of t.editor.querySelectorAll('figure[data-mid]:empty')){
   const m=t.media[f.dataset.mid];f.contentEditable='false';
   if(!m){f.textContent=tr("Cannot display attachment");continue}
   const tools=el('div','tools');f.append(tools);
   const button=(s,fn)=>{const b=el('button',null,s);b.onclick=fn;tools.append(b);return b};
   if(m.data.startsWith('data:application/pdf')){
     f.className='pdf';
     const canvas=el('canvas'),info=el('span',null,m.name),counter=el('span',null,tr("Loading…"));f.append(canvas);tools.append(info);
     let pdf,rendering=false;
     async function page(n){
       if(!pdf||rendering)return;
       rendering=true;canvas.dataset.ready="";
       try{
         n=Math.max(1,Math.min(pdf.numPages,n));
         const p=await pdf.getPage(n);const base=p.getViewport({scale:1});
         const viewport=p.getViewport({scale:Math.min(2.5,1600/base.width,3000/base.height)});
         canvas.width=viewport.width;canvas.height=viewport.height;canvas.style.width='100%';
         await p.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
         canvas.dataset.ready=String(n);m.page=n;counter.textContent=n+' / '+pdf.numPages;left.disabled=n<=1;right.disabled=n>=pdf.numPages;schedule()
       }catch(e){counter.textContent=tr("Cannot display this page")}finally{rendering=false}
     }
     const left=button('‹',()=>page(m.page-1));tools.append(counter);const right=button('›',()=>page(m.page+1));
     left.title=tr("Previous page");right.title=tr("Next page");left.disabled=right.disabled=true;
     (async()=>{
       try{
         if(mac){
            pdf={async getPage(n){
              const reply=await ask('pdfPage',{data:m.data.split(',')[1],page:n});
              pdf.numPages=reply.count;
              const image=new Image();image.src='data:image/png;base64,'+reply.png;await image.decode();
              return {getViewport:()=>({width:image.naturalWidth,height:image.naturalHeight}),render:({canvasContext})=>({promise:Promise.resolve(canvasContext.drawImage(image,0,0))})}
            },numPages:Math.max(1,m.page||1)};
            await page(m.page||1);return
         }
         pdfLib??=await import('./pdf.min.mjs');pdfLib.GlobalWorkerOptions.workerSrc='./pdf.worker.min.mjs';
         const raw=atob(m.data.split(',')[1]),bytes=new Uint8Array(raw.length);
         for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
         pdf=await pdfLib.getDocument({data:bytes,isEvalSupported:false,useSystemFonts:true}).promise;await page(m.page||1)
       }catch(e){console.error(e);counter.textContent=tr("Cannot preview PDF")}
     })()
   }else{
     const img=el('img');img.alt=m.name;img.draggable=false;img.src=m.data;img.onerror=()=>toast(tr("Cannot preview ")+m.name);f.append(img)
   }
   attachResize(t,f,m);
   button('×',()=>{focusEditor();let r=new Range();r.selectNode(f);setSelection(r);document.execCommand('delete');changed(t)}).title=tr("Remove attachment")
 }
}
function readData(f){return new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>no(reader.error);reader.readAsDataURL(f)})}
async function fromFile(f){
 if(f.size>64*1024*1024)throw Error(tr("Each file must be 64 MB or smaller."));
 const types={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',bmp:'image/bmp',webp:'image/webp',svg:'image/svg+xml',avif:'image/avif',ico:'image/x-icon',tiff:'image/tiff',tif:'image/tiff'};
 const type=types[f.name?.split('.').pop().toLowerCase()]||f.type;
 if(!Object.values(types).includes(type))throw Error(tr("Unsupported file format"));
 const data=(await readData(f)).split(',')[1];
 if(type==='image/tiff')return ask('convert',{data});
 return {name:f.name||tr("Image"),data:'data:'+type+';base64,'+data}
}
async function insertFiles(files,r=getRange()||current.range,prepared=null){
 const t=current;busy++;
 try{
   const items=prepared||(files?await Promise.all(Array.from(files).map(fromFile)):await ask('clipboard'));
   if(!items?.length||current!==t)return;
   const convert=isTextPath(t);
   const target=convert?await chooseTarget(t,true,true):null;
   if(convert&&!target)return;
   focusEditor(r);
   let html='';
   for(const m of items){
     const key='m'+Date.now()+'_'+ ++serial;t.media[key]=m;
     html+='<figure contenteditable="false" data-mid="'+key+'"></figure><br>'
   }
   if(!document.execCommand('insertHTML',false,html)){
     const a=getRange()||new Range();if(!getRange()){a.selectNodeContents(ed());a.collapse(false)}
     a.deleteContents();const frag=sanitized(html),last=frag.lastChild;a.insertNode(frag);a.setStartAfter(last);a.collapse(true);setSelection(a)
   }
   changed(t);
   if(convert)await save(t,true,target)
 }finally{busy--}
}
function paste(e){
 clearTimeout(clipTimer);e.preventDefault();
 const c=e.clipboardData;
 if(c.files.length)return insertFiles(c.files);
 if(pasteList(c))return;
 let text=c.getData('text/plain');
 if(!text&&c.getData('text/html')){
   const html=c.getData('text/html');
   const img=new DOMParser().parseFromString(html,'text/html').querySelector('img');
   if(img?.src.startsWith('data:image/')){fetch(img.src).then(r=>r.blob()).then(b=>insertFiles([b]));return}
   // Some applications supply only HTML. Read line breaks, never import font/style declarations.
   const box=el('div');
   box.style.cssText='position:fixed;left:-200vw;white-space:pre-wrap';
   box.append(DOMPurify.sanitize(html,{RETURN_DOM_FRAGMENT:true,ALLOWED_TAGS:['div','p','br','li','h1','h2','h3','pre','blockquote','tr','td','table'],ALLOWED_ATTR:[],ALLOW_DATA_ATTR:false}));
   document.body.append(box);text=box.innerText;box.remove()
 }
 if(text){document.execCommand('insertText',false,text.replace(/\r\n?/g,'\n'));alignParagraphs(ed());return}
 insertFiles(null)
}
window.receiveDrop=async (docs,[x,y])=>{
 if(!loaded||exiting||$('modal').open)return;
 if(!$('settings').hidden)settings();
 const attachments=docs.filter(d=>d.attachment).map(d=>d.attachment);
 if(attachments.length){
   const r=document.caretRangeFromPoint(x/devicePixelRatio,y/devicePixelRatio);
   await insertFiles(null,r&&ed().contains(r.startContainer)?r:current.range,attachments)
 }
 for(const d of docs)if(!d.attachment)openDocument(d)
};
document.ondragover=e=>e.preventDefault();
document.ondrop=e=>{
 e.preventDefault();if(!e.dataTransfer.files.length||!$('settings').hidden)return;
 const r=document.caretRangeFromPoint(e.clientX,e.clientY);if(r&&ed().contains(r.startContainer))focusEditor(r);
 insertFiles(e.dataTransfer.files)
};
function hideMenu(){closeFileMenu();$('menu').hidden=true;$('points').setAttribute('aria-expanded','false')}
function menu(x,y,rows,kind=''){
 closeFileMenu();const m=$('menu');m.className=kind;m.replaceChildren();
 for(const entry of rows){
   if(!entry){m.append(el('hr'));continue}
   const [label,action,hint]=entry,b=el('button',null,label);if(hint)b.append(el('small',null,mac?hint.replace('Ctrl+','⌘').replace('Shift+','⇧').replace('Alt+','⌥'):hint));
   b.disabled=!action;b.onclick=()=>{hideMenu();action?.()};m.append(b)
 }
 m.hidden=false;m.style.top=Math.max(5,Math.min(y,innerHeight-m.offsetHeight-6))+'px';m.style.left=Math.max(5,Math.min(x,innerWidth-m.offsetWidth-6))+'px'
}
document.onpointerdown=e=>{if(!e.target.closest('#menu,#fileMenu,#recentMenu'))hideMenu()};
$('menu').onmousedown=e=>e.preventDefault();
document.querySelector('nav').onmousedown=e=>e.preventDefault();
const fileButton=$('fileMenu'),recentMenu=$('recentMenu'),pageDialog=$('pageSetup');
let recentButton,historyRequest=0;
function closeRecent(){
 historyRequest++;
 recentMenu.hidden=true;
 recentButton?.setAttribute('aria-expanded','false')
}
function closeFileMenu(){
 closeRecent();fileButton.setAttribute('aria-expanded','false')
}
async function saveAll(){
 const start=current;
 for(const t of tabs.filter(t=>t.dirty)){select(t);if(!await save(t))return}
 select(start)
}
function printSettings(){
 const size=['A4','A3','Letter'].includes(prefs.paper)?prefs.paper:'A4';
 const margin=[0,10,15,20,25].includes(prefs.margin)?prefs.margin:15;
 $('printStyle').textContent='@page{size:'+size+' '+(prefs.landscape?'landscape':'portrait')+';margin:'+margin+'mm}'
}
function pageSetup(){
 $('paperSize').value=prefs.paper;$('orientation').value=prefs.landscape?'landscape':'portrait';$('pageMargin').value=prefs.margin;
 pageDialog.returnValue='';pageDialog.showModal()
}
pageDialog.onclose=()=>{
 if(pageDialog.returnValue==='apply'){
   prefs.paper=$('paperSize').value;prefs.landscape=$('orientation').value==='landscape';prefs.margin=Number($('pageMargin').value);
   printSettings();schedule()
 }
 focusEditor(current.range)
};
function fileAction(label,action){
 const button=el('button');button.setAttribute('role','menuitem');
 button.append(el('span',null,label));button.onclick=()=>{hideMenu();focusEditor(current.range);action()};
 return button
}
async function openRecent(path){
 const existing=tabs.find(t=>t.path?.toLowerCase()===path.toLowerCase());
 if(existing)return select(existing);
 try{openDocument(await ask('openRecent',{path}))}
 catch(e){await promptBox(tr("Could not open recent file"),path+'\n'+e.message,[tr("Close")])}
}
async function showRecent(keyboard=false){
 const id=++historyRequest;
 recentButton.setAttribute('aria-expanded','true');
 let paths;
 try{paths=await ask('recent')}catch(e){closeRecent();toast(e.message);return}
 if(id!==historyRequest)return;
 const compact=innerWidth<420;
 recentMenu.replaceChildren();
 if(compact){
   const back=el('button',null,tr("‹  Back to File"));
   back.setAttribute('role','menuitem');
   back.onclick=()=>{closeRecent();recentButton.focus()};
   recentMenu.append(back,el('hr'))
 }
 for(const path of paths){
   const b=fileAction(path.split(/[\\/]/).pop(),()=>openRecent(path));
   b.title=path;b.setAttribute('aria-label',path);recentMenu.append(b)
 }
 if(!paths.length){
   const b=fileAction(tr("No recent files"));b.disabled=true;recentMenu.append(b)
 }else{
   recentMenu.append(el('hr'),fileAction(tr("Clear list"),async()=>{await ask('clearRecent');toast(tr("Recent files cleared"))}))
 }
 const r=recentButton.getBoundingClientRect();
 recentMenu.hidden=false;recentMenu.scrollTop=0;
 recentMenu.style.left=compact?$('menu').style.left:Math.min(r.right-2,innerWidth-recentMenu.offsetWidth-7)+'px';
 recentMenu.style.top=compact?$('menu').style.top:Math.max(6,Math.min(r.top-4,innerHeight-recentMenu.offsetHeight-7))+'px';
 if(keyboard)(recentMenu.querySelector('button[title]')||recentMenu.querySelector('button:enabled'))?.focus()
}
recentMenu.onmousedown=e=>e.preventDefault();
function showFileMenu(keyboard=false){
 if(fileButton.getAttribute('aria-expanded')==='true'){hideMenu();return}
 hideMenu();
 const r=fileButton.getBoundingClientRect();
 const rows=[
   [tr("New tab"),()=>addTab(),'Ctrl+N'],
   [tr("New window"),()=>send('window'),'Ctrl+Shift+N'],
   [tr("New Markdown tab"),()=>addTab({markdown:true})],
   [tr("Open"),openFile,'Ctrl+O'],
   [tr("Recent files"),null],
   [tr("Save"),()=>save(),'Ctrl+S'],
   [tr("Save as"),()=>save(current,true),'Ctrl+Shift+S'],
   [tr("Save all"),saveAll,'Ctrl+Alt+S'],null,
   [tr("Export a copy"),showExports,"›"],
   [tr("Page setup"),pageSetup],
   [tr("Print"),()=>window.print(),'Ctrl+P'],null,
   [tr("Close tab"),()=>closeTab(current),'Ctrl+W'],
   [tr("Close window"),()=>window.quit(),'Ctrl+Shift+W'],
   [tr("Exit"),()=>send('exitAll')]
 ];
 menu(r.left,r.bottom+1,rows,'files');
 const m=$('menu');m.scrollTop=0;m.style.top=(r.bottom+1)+'px';
 m.style.setProperty('--remaining',(innerHeight-r.bottom-8)+'px');
 fileButton.setAttribute('aria-expanded','true');
 recentButton=m.children[4];recentButton.disabled=false;
 recentButton.setAttribute('aria-haspopup','menu');recentButton.setAttribute('aria-controls','recentMenu');
 recentButton.setAttribute('aria-expanded','false');
 recentButton.append(el('i','chevron'));
 recentButton.onclick=()=>showRecent(true);
 for(const b of m.querySelectorAll('button')){
   b.setAttribute('role','menuitem');
   if(innerWidth>=420)b.onpointerenter=()=>b===recentButton?showRecent():closeRecent()
 }
 if(keyboard)m.firstElementChild.focus()
}
fileButton.onclick=()=>showFileMenu();
function fileKeys(e,k){
 if(e.altKey&&!e.ctrlKey&&k==='f'&&$('settings').hidden){e.preventDefault();showFileMenu(true);return true}
 if(fileButton.getAttribute('aria-expanded')!=='true')return false;
 const sub=!recentMenu.hidden;
 const panel=sub?recentMenu:$('menu'),buttons=[...panel.querySelectorAll('button:enabled')];
 const i=buttons.indexOf(document.activeElement);
 if(k==='escape'||k==='arrowleft'){
   if(sub){closeRecent();recentButton.focus()}else{hideMenu();focusEditor(current.range)}
 }else if(k==='arrowright'&&document.activeElement===recentButton)showRecent(true);
 else if(['arrowup','arrowdown','home','end'].includes(k)){
   const j=k==='home'?0:k==='end'?buttons.length-1:k==='arrowdown'?i+1:(i<0?0:i)-1;
   buttons[(j+buttons.length)%buttons.length]?.focus()
 }else if(k==='enter'||k===' '){(buttons[i]||buttons[0])?.click()}
 else if(!['alt','shift','control'].includes(k)){hideMenu();focusEditor(current.range);return false}
 else return false;
 e.preventDefault();return true
}
window.addEventListener('resize',()=>{if(fileButton.getAttribute('aria-expanded')==='true')hideMenu()});
$('menu').addEventListener('scroll',closeRecent);

function dropdown(id,items){$(id).onclick=()=>{const r=$(id).getBoundingClientRect();menu(r.left,r.bottom+2,items())}}
// The native editor keeps the fontName command in its undo history and applies it
// to the next typed characters for a collapsed selection. Use private face tokens
// for sizes only. The real family always comes from the user's preferences.
const sizes=Array.from({length:91},(_,i)=>i+6);
const sizeRules=el('style');
sizeRules.textContent=sizes.map(n=>'.editor font[face="RustNotePt'+n+'"]{font-size:calc('+n+'pt * var(--scale))!important}').join('\n');
document.head.append(sizeRules);
function decodePoint(token){
 const match=/^RustNotePt([0-9]{1,2})$/.exec(token||'');
 return match&&sizes.includes(+match[1])?+match[1]:null
}
function explicitSize(from){
 return decodePoint(from?.closest('font[face]')?.getAttribute('face'))
}
function pointSize(r=getRange()){
 if(!r)return prefs.size;
 if(r.collapsed){
   const next=decodePoint(document.queryCommandValue('fontName'));
   if(next)return next
 }
 let node=r.startContainer;
 if(node.nodeType!==3){
   node=node.childNodes[r.startOffset]||node.lastChild||node;
   while(node.firstChild)node=node.firstChild
 }
 const from=node.nodeType===3?node.parentElement:node;
 const size=explicitSize(from);
 if(size)return size;
 const heading=from.closest('h1,h2,h3');
 return heading?Math.round(parseFloat(getComputedStyle(heading).fontSize)*.75*100/zoom):prefs.size
}
function showSize(n){
 const label=n+' pt';
 if($('ptValue').textContent!==label)$('ptValue').textContent=label
}
function setPoint(n,r=getRange()||current.range){
 if(!r||!ed().contains(r.commonAncestorContainer)||r.cloneContents().querySelector('figure'))return;
 n=Math.max(6,Math.min(96,n));
 if(!getRange()||document.activeElement!==ed())focusEditor(r);
 if(document.execCommand('fontName',false,'RustNotePt'+n)){
   if(!r.collapsed)alignParagraphs(ed());
   showSize(n)
 }
}
$('points').onclick=()=>{
 const box=$('points').getBoundingClientRect(),r=getRange()||current.range;
 const now=pointSize(r);
 menu(box.left,box.bottom+3,sizes.map(n=>[n+' pt',()=>setPoint(n,r),n===now?'✓':'']),'sizes');
 const m=$('menu'),active=m.children[Math.max(0,sizes.indexOf(now))];
 active.classList.add('selected');
 m.scrollTop=active.offsetTop-(m.clientHeight-active.offsetHeight)/2;
 $('points').setAttribute('aria-expanded','true')
};
let painter=null,copiedFormat=null;
const brush=$('painter');
function showBrush(mode){
 painter=mode;
 brush.setAttribute('aria-pressed',String(!!mode));
 brush.classList.toggle('locked',!!mode?.repeat);
 $('sheets').classList.toggle('painting',!!mode);
}
function formatAt(r){
 let node=r.startContainer;
 if(node.nodeType!==3){
   const first=node.childNodes[r.startOffset]||node.lastChild;
   if(first)node=first
 }
 while(node.firstChild)node=node.firstChild;
 const from=node.nodeType===3?node.parentElement:node;
 if(!from||from.closest('figure'))return null;
 const block=from.closest('h1,h2,h3,blockquote');
 const list=from.closest('ol,ul');
 return {
   block:block?.localName||'div',list:listKind(list),pt:explicitSize(from),
   bold:!!from.closest('b,strong'),italic:!!from.closest('i,em'),
   strikeThrough:!!from.closest('strike,s'),underline:!!from.closest('u')
 }
}
brush.onclick=e=>{
 if(e.detail===2&&painter){
   showBrush({...painter,repeat:true});toast(tr("Format Painter locked. Press Esc to stop."));return
 }
 if(painter){showBrush(null);return}
 const r=getRange()||current.range;
 const source=r&&ed().contains(r.startContainer)&&formatAt(r);
 if(!source){toast(tr("Select the source text first."));return}
 showBrush(source);focusEditor(r)
};
function brushTarget(allowWord,style=painter){
 if(!style)return;
 const r=getRange();
 if(!r)return;
 if(r.collapsed){
   if(!allowWord||r.startContainer.nodeType!==3)return;
   const node=r.startContainer,offset=r.startOffset;
   const segments=new Intl.Segmenter('zh-Hant',{granularity:'word'}).segment(node.data);
   const item=segments.containing(Math.min(offset,node.length-1));
   if(!item?.isWordLike)return;
   r.setStart(node,item.index);r.setEnd(node,item.index+item.segment.length);
 }
 if(!r.toString().trim()||r.cloneContents().querySelector('figure'))return;
 const target=formatAt(r);
 if(!target)return;
 setSelection(r);
 const cmd=(op,arg)=>document.execCommand(op,false,arg);
 // Keep existing lists intact even when the selection starts outside the list.
 const inList=target.list||r.cloneContents().querySelector('li,ol,ul');
 if(!inList){
   if(style.list==='todo')editList(r,'type','todo');
   else if(style.list)cmd(style.list==='ol'?'insertOrderedList':'insertUnorderedList');
   else if(style.block!==target.block)cmd('formatBlock',style.block)
 }
 cmd('removeFormat');
 if(style.pt)cmd('fontName','RustNotePt'+style.pt);
 for(const op of ['bold','italic','strikeThrough','underline']){
   if(style[op]&&!document.queryCommandState(op))cmd(op)
 }
 if(!style.repeat)showBrush(null);
 changed();return true
}
$('sheets').addEventListener('mouseup',e=>{
 if(painter&&e.button===0&&!e.target.closest('figure'))brushTarget(true)
});
$('sheets').addEventListener('keyup',e=>{
 if(painter&&!e.isComposing&&(e.key==='Shift'||(e.ctrlKey&&e.key.toLowerCase()==='a')))brushTarget(false)
});
document.querySelector('nav').addEventListener('click',e=>{
 if(painter&&!brush.contains(e.target))showBrush(null)
});
function fmt(op,arg){focusEditor(current.range);document.execCommand(op,false,arg);changed()}

dropdown('list',()=>[[tr("Bulleted list"),()=>changeList('ul')],[tr("Numbered list"),()=>changeList('ol')],[tr("Checklist"),()=>changeList('todo'),tr("[] + Space")]]);
async function link(){
 const r=getRange()||current.range;
 const {choice,text}=await promptBox(tr("Insert link"),tr("URL"),[tr("Insert"),tr("Cancel")],'https://');
 if(choice!==0)return;
 if(!/^https?:\/\/\S+$/i.test(text))return toast(tr("Enter a valid URL."));
 focusEditor(r);
 if(!r||r.collapsed){let a=el('a',null,text);a.href=text;document.execCommand('insertHTML',false,a.outerHTML)}else document.execCommand('createLink',false,text);
 changed()
}
function help(){promptBox(tr("Keyboard shortcuts"),tr("Ctrl+N / T   New tab     Ctrl+Shift+N   New window\nCtrl+O   Open     Ctrl+S   Save     Ctrl+Shift+S   Save as\nCtrl+Alt+S   Save all     Ctrl+P   Print\nCtrl+W   Close tab     Ctrl+Tab   Switch tabs\nCtrl+PgUp / PgDn   Previous / next tab\nTab / Shift+Tab   Indent / outdent\nCtrl+F   Find     Ctrl+H   Replace\nCtrl+B / I / K   Bold / italic / link\nCtrl+Shift+C / V   Copy / apply formatting\nCtrl+> / <   Change font size by 1 pt\n* or a number + Space   Start a list\n[] + Space   Checklist     Ctrl+Enter   Toggle task\nPinch to zoom     Ctrl++ / - / 0   Zoom in / out / reset\nF7   Spelling and pinyin\nAlt+Y / N   Save / discard when closing a tab\n← / →   Select     Enter   Confirm     Esc   Cancel\nAlt+F4   Close and keep tabs"),[tr("Close")])}
const errors={'因該':'應該','以經':'已經','時侯':'時候','錯別自':'錯別字','在接在厲':'再接再厲','再接再勵':'再接再厲','必竟':'畢竟','帳號密馬':'帳號密碼','建意':'建議','拼因':'拼音','辨試':'辨識','既使':'即使','一但':'一旦','究境':'究竟','迫不急待':'迫不及待','名符其實':'名副其實','不徑而走':'不脛而走','默默無文':'默默無聞','一愁莫展':'一籌莫展','美侖美奐':'美輪美奐','不知所錯':'不知所措','無微不致':'無微不至','一如繼往':'一如既往','走頭無路':'走投無路','莫明其妙':'莫名其妙','不加思索':'不假思索','穿流不息':'川流不息','無可奈和':'無可奈何','不屈不饒':'不屈不撓','相形見拙':'相形見絀','津津樂到':'津津樂道','按步就班':'按部就班','不竟而走':'不脛而走','濫竽充術':'濫竽充數','前撲後繼':'前仆後繼','草管人命':'草菅人命','天長地九':'天長地久','廢寢忘時':'廢寢忘食','愚不可急':'愚不可及','自曝自棄':'自暴自棄','言簡意該':'言簡意賅','不言而遇':'不言而喻'};
let issues=[],checkSeq=0;
function checkSoon(){
 clearTimeout(spellTimer);const seq=++checkSeq;issues=[];CSS.highlights?.delete('misspelled');

 spellTimer=setTimeout(async()=>{
   const words=new Map(),bad=[],walker=document.createTreeWalker(ed(),NodeFilter.SHOW_TEXT);
   const pattern=new RegExp("[a-zA-Z]+(?:'[a-zA-Z]+)?|"+Object.keys(errors).join('|'),'g');
   let node;
   while(node=walker.nextNode()){
     if(node.parentElement.closest('figure,code,pre,a'))continue;
     for(const m of node.data.matchAll(pattern)){
       const w=m[0];if(w.length<2||w.length>40||/^[A-Z]+$/.test(w))continue;
       const r=new Range();r.setStart(node,m.index);r.setEnd(node,m.index+w.length);
       if(Object.hasOwn(errors,w))bad.push(r);else{if(!words.has(w))words.set(w,[]);words.get(w).push(r)}
     }
   }
   const keys=[...words.keys()];
   for(let i=0;i<keys.length;i+=1000){
     const miss=await ask('spell',{words:keys.slice(i,i+1000)});if(seq!==checkSeq)return;
     for(const word of miss)bad.push(...words.get(word))
   }
   if(seq!==checkSeq)return;issues=bad;
   if(window.Highlight)CSS.highlights.set('misspelled',new Highlight(...bad.slice(0,4000)))
 },400)
}
function atWord(r){
 if(!r||!r.collapsed)return r;
 const n=r.startContainer,p=r.startOffset;if(n.nodeType!==3)return null;
 const issue=issues.find(a=>a.startContainer===n&&a.startOffset<=p&&a.endOffset>=p);if(issue)return issue.cloneRange();
 for(const m of n.data.matchAll(/[a-zA-Z']+|[\u3400-\u9fff]{1,4}/g))if(m.index<=p&&m.index+m[0].length>=p){
   const a=new Range();a.setStart(n,m.index);a.setEnd(n,m.index+m[0].length);return a
 }
}
async function suggest(range=getRange()||current.range,x,y){

 const r=atWord(range)||issues[0]?.cloneRange(),word=r?.toString().trim();
 if(!word||word.length>40)return toast(tr("Select a word, Chinese phrase or pinyin."));
 const t=current,rect=r.getBoundingClientRect();focusEditor(r);
 const v=await ask('spell',{word});if(t!==current||r.toString().trim()!==word)return;
 const rows=[],used=new Set();
 function offer(s,hint){if(s&&s!==word&&!used.has(s)){used.add(s);rows.push([s,()=>{focusEditor(r);document.execCommand('insertText',false,s)},hint])}}
 if(Object.hasOwn(errors,word))offer(errors[word],tr("Correction"));
 for(const s of v.english)offer(s,tr("Spelling"));
 for(const [s,tone] of v.cn)offer(s,tone);
 if(v.tone)offer(v.tone,tr("Convert to pinyin"));
 if(!rows.length)rows.push([tr("No other suggestions")]);
 menu(x??rect.left,y??rect.bottom,rows)
}
function contextMenu(e){
 e.preventDefault();let r=getRange();if(!r||r.collapsed)r=document.caretRangeFromPoint(e.clientX,e.clientY);
 const a=atWord(r);
 if(a&&issues.some(i=>i.startContainer===a.startContainer&&i.startOffset===a.startOffset))return suggest(a,e.clientX,e.clientY);
 menu(e.clientX,e.clientY,[[ tr("Spelling and pinyin"),()=>suggest(r,e.clientX,e.clientY),'F7'],null,[tr("Cut"),()=>fmt('cut'),'Ctrl+X'],[tr("Copy"),()=>fmt('copy'),'Ctrl+C'],[tr("Select all"),()=>fmt('selectAll'),'Ctrl+A']])
}
function apply(){
 const root=document.documentElement;
 root.style.setProperty('--face',JSON.stringify(prefs.font));root.style.setProperty('--size',prefs.size+'pt');root.style.setProperty('--scale',zoom/100);
 root.style.setProperty('--weight', ['bold','boldItalic'].includes(prefs.fontStyle)?'700':'400');
 root.style.setProperty('--slant', ['italic','boldItalic'].includes(prefs.fontStyle)?'italic':'normal');
 if(current){alignParagraphs(ed());checkSoon();status()}schedule()
}
let fontsReady=false;
async function loadFonts(){
 if(fontsReady)return;
 fontsReady=true;
 const list=$('font'),fragment=document.createDocumentFragment();
 const known=new Set(Array.from(list.options,o=>o.value));
 try{
   for(const f of await ask('fonts')){
     if(!known.has(f)){fragment.append(new Option(f,f));known.add(f)}
   }
   list.append(fragment)
 }catch{fontsReady=false}
}
function settings(){
 hideMenu();$('settings').hidden=!$('settings').hidden;
 if($('settings').hidden)focusEditor(current.range);else {initSettings();loadFonts();$('settings').scrollTop=0}
}
$('gear').onclick=$('back').onclick=settings;
$('fontToggle').onclick=()=>{
 const panel=$('fontFields');
 panel.hidden=!panel.hidden;
 $('fontToggle').setAttribute('aria-expanded',String(!panel.hidden))
};
$('add').onclick=()=>addTab();
$('close').onclick=window.quit;
$('min').onclick=()=>send('min');$('max').onclick=()=>send('max');
$('bar').onmousedown=e=>{if(!e.button&&!e.target.closest('button,.tab'))send('drag')};
$('bar').ondblclick=e=>{if(!e.target.closest('button,.tab'))send('max')};
for(const d of ['n','s','e','w','ne','nw','se','sw']){
 const n=el('div','edge');n.style.cursor=d+'-resize';
 n.style.width=/w|e/.test(d)?(d.length>1?'7px':'4px'):'100%';n.style.height=/n|s/.test(d)?(d.length>1?'7px':'4px'):'100%';
 n.style[d.includes('e')?'right':'left']='0';n.style[d.includes('s')?'bottom':'top']='0';
 n.onmousedown=e=>{if(!e.button)send('resize',{d})};document.body.append(n)
}
function find(replace=false){
 $('findbar').hidden=false;$('replacement').hidden=$('replace').hidden=!replace;
 if(getSelection().toString())$('query').value=getSelection().toString();
 $('query').select()
}
$('findNext').onclick=()=>{const q=$('query').value;if(!q)return;focusEditor(current.range);if(!window.find(q,false,false,true,false,false,false))toast(tr("No matches found"))};
$('replace').onclick=()=>{const r=current.range;if(r&&r.toString()&&r.toString().toLowerCase()===$('query').value.toLowerCase()){focusEditor(r);document.execCommand('insertText',false,$('replacement').value)}$('findNext').click()};
$('query').onkeydown=e=>{if(e.key==='Enter')$('findNext').click()};
$('dismiss').onclick=()=>{$('findbar').hidden=true;focusEditor(current.range)};
const pinchSensitivity=0.5;
const clampZoom=n=>Math.max(30,Math.min(400,n));
let pinch=null,zoomFrame=0,zoomEnd=0;
function endPinch(){
 clearTimeout(zoomEnd);cancelAnimationFrame(zoomFrame);zoomFrame=0;
 if(!pinch)return;
 paintPinch();pinch=null;
 if(current){alignParagraphs(ed());status();schedule()}
}
function scale(d){
 endPinch();zoom=d?clampZoom(zoom+d):100;apply()
}
function paintPinch(){
 zoomFrame=0;
 if(!pinch)return;
 const {range,y,editor}=pinch;
 document.documentElement.style.setProperty('--scale',zoom/100);
 $('zoom').textContent=zoom+'%';
 // Keep the text under the gesture in view as paragraphs rewrap.
 if(range&&editor===ed()&&editor.contains(range.startContainer)){
   const box=range.getBoundingClientRect();
   if(box.height)editor.scrollTop+=box.top-y
 }
}
// Chromium sends precision-touchpad pinch as Ctrl+wheel in logarithmic
// pixel units. Reserve the old 10% steps for a physical Ctrl+wheel.
let ctrlDown=false;
window.addEventListener('keydown',e=>{if(e.key==='Control')ctrlDown=true},true);
window.addEventListener('keyup',e=>{if(e.key==='Control')ctrlDown=e.ctrlKey},true);
window.addEventListener('blur',()=>{ctrlDown=false;endPinch()});
document.addEventListener('wheel',e=>{
 if(!e.ctrlKey)return;
 e.preventDefault();
 if(!loaded||!e.deltaY||!$('settings').hidden||$('modal').open||pageDialog.open)return;
 if(ctrlDown||e.deltaMode!==WheelEvent.DOM_DELTA_PIXEL||Math.abs(e.deltaY)>=80){
   scale(e.deltaY<0?10:-10);return
 }
 const editor=ed();
 if(pinch?.editor!==editor){
   endPinch();
   const point=document.caretRangeFromPoint(e.clientX,e.clientY);
   const range=point&&editor.contains(point.startContainer)&&point.getBoundingClientRect().height?point:null;
   pinch={editor,range,y:range?.getBoundingClientRect().top,value:zoom,initial:zoom}
 }
 pinch.value=clampZoom(pinch.value*Math.exp(-e.deltaY*pinchSensitivity/100));
 // Ignore tiny movements at first contact without losing slow, deliberate pinches.
 const next=Math.abs(pinch.value-pinch.initial)<1.5?pinch.initial:Math.round(pinch.value);
 if(next!==zoom){
   zoom=next;
   if(!zoomFrame)zoomFrame=requestAnimationFrame(paintPinch)
 }
 clearTimeout(zoomEnd);zoomEnd=setTimeout(endPinch,150)
},{capture:true,passive:false});
document.onkeydown=async e=>{
 if(!loaded||e.isComposing||$('modal').open||pageDialog.open)return;
 let k=e.key.toLowerCase();
 if(fileKeys(e,k))return;
 if(k==='escape'){
   if(painter){e.preventDefault();showBrush(null);return}
   if(!$('menu').hidden)hideMenu();else if(!$('settings').hidden)settings();else $('dismiss').click();return
 }
 if(!$('menu').hidden&&$('menu').classList.contains('sizes')&&['arrowdown','arrowup','enter'].includes(k)){
   e.preventDefault();
   const active=$('menu').querySelector('.selected');
   if(k==='enter'){active.click();return}
   const item=k==='arrowdown'?active.nextElementSibling:active.previousElementSibling;
   if(item){active.classList.remove('selected');item.classList.add('selected');item.scrollIntoView({block:'nearest'})}
   return
 }
 const grow=k==='>'||k==='.'||e.code==='Period';
 const shrink=k==='<'||k===','||e.code==='Comma';
 if((e.ctrlKey||mac&&e.metaKey)&&!e.altKey&&(grow||shrink)&&$('settings').hidden&&e.target===ed()){
   e.preventDefault();hideMenu();setPoint(pointSize()+(grow?1:-1));return
 }

 if(!$('settings').hidden)return;
 if(k==='f7'){e.preventDefault();return suggest()}
 if(k==='f3'){e.preventDefault();return $('findNext').click()}
 if(k==='f1'){e.preventDefault();return help()}
 if(!e.ctrlKey&&!(mac&&e.metaKey)){
   if(e.target===ed()&&!e.altKey){
     if(k==='tab'){
       e.preventDefault();
       const r=getRange();
       if(editList(r,e.shiftKey?'outdent':'indent'))return;
       if(r&&!r.collapsed)indentSelection(r,e.shiftKey);
       else if(!e.shiftKey)document.execCommand('insertText',false,'\t');
       else if(lineBlock(r)?.hasAttribute('data-list-indent')){
         lineBlock(r).removeAttribute('data-list-indent');changed()
       }else document.execCommand('outdent')
     }else if((k==='backspace'||k==='delete')&&!e.shiftKey)removeMarker(e);
     else if(k===' '&&!e.shiftKey)autoList(e)
   }
   return
 }
 if(k==='enter'&&!e.shiftKey&&!e.altKey&&e.target===ed()&&editList(getRange(),'toggle')){
   e.preventDefault();return
 }
 if(e.shiftKey&&!e.altKey&&e.target===ed()&&(k==='c'||k==='v')){
   e.preventDefault();hideMenu();showBrush(null);
   if(k==='c'){
     const r=getRange();
     const source=r&&formatAt(r);
     if(!source)return toast(tr("Select the source text first."));
     copiedFormat=source;toast(tr("Formatting copied"))
   }else if(!copiedFormat)toast(tr("Press Ctrl+Shift+C to copy formatting first."));
   else if(!brushTarget(true,copiedFormat))toast(tr("Select text to format."));
   return
 }
 if(k==='v'&&e.target===ed()){clearTimeout(clipTimer);clipTimer=setTimeout(()=>insertFiles(null),170);return}
 const fn={
   n:()=>e.shiftKey?send('window'):addTab(),t:()=>addTab(),o:openFile,s:async()=>{
     if(!e.altKey)return save(current,e.shiftKey);
     return saveAll()
   },
   w:()=>e.shiftKey?window.quit():closeTab(current),p:()=>window.print(),
   f:()=>find(),h:()=>find(true),k:link,b:()=>fmt('bold'),i:()=>fmt('italic'),
   tab:()=>switchTab(e.shiftKey?-1:1),
   pageup:()=>switchTab(-1),pagedown:()=>switchTab(1),
   '+':()=>scale(10),'=':()=>scale(10),'-':()=>scale(-10),'0':()=>scale(0),
   g:async()=>{let {choice,text}=await promptBox(tr("Go to line"),tr("Line number"),[tr("Go"),tr("Cancel")],'1');if(choice!==0)return;focusEditor();let s=getSelection();s.collapse(ed(),0);for(let i=1;i<Math.min(Number(text),100000);i++){let n=s.focusNode,p=s.focusOffset;s.modify('move','forward','line');if(n===s.focusNode&&p===s.focusOffset)break}s.modify('move','backward','lineboundary')},
   '1':()=>select(tabs[0]),'2':()=>select(tabs[1]),'3':()=>select(tabs[2]),'4':()=>select(tabs[3]),'5':()=>select(tabs[4]),'6':()=>select(tabs[5]),'7':()=>select(tabs[6]),'8':()=>select(tabs[7]),'9':()=>select(tabs.at(-1))
 }[k];
 if(typeof fn==='function'){e.preventDefault();hideMenu();await fn()}
};
function setLanguage(value,save=false){
 uiLanguage=prefs.language=['en','zh-Hans','zh-Hant'].includes(value)?value:'en';
 if(save){try{localStorage.setItem('rustnote.language',uiLanguage)}catch{}}
 document.documentElement.lang=uiLanguage;
 $('language').value=uiLanguage;
 translateChrome();
 for(const t of tabs){
   updateTab(t);
   t.editor.setAttribute('aria-label',tr('Note content'));
   t.tab.querySelector('button').title=tr('Close tab (Ctrl+W)');
   for(const node of t.editor.querySelectorAll('figure [title],figure [aria-label]'))translateControl(node);
 }
}
window.addEventListener('storage',e=>{
 if(e.key==='rustnote.language' && e.newValue){setLanguage(e.newValue);apply()}
});
function initSettings(){
 if($('size').options.length)return;
 for(let n=6;n<=96;n++)$('size').add(new Option(n,n));
 for(const f of new Set([prefs.font,'Segoe UI','Microsoft JhengHei UI','Microsoft JhengHei','Consolas','Cascadia Mono']))$('font').add(new Option(f,f));
 for(const id of Object.keys(prefs)){
   const n=$(id);if(!n)continue;
   n.value=prefs[id];
   n.onchange=()=>{prefs[id]=id==='size'?Math.min(96,Math.max(6,Number(n.value)||12)):n.value;if(id==='size')n.value=prefs.size;if(id==='language')setLanguage(n.value,true);apply()}
 }
}
// First frame lays out the editor. The next frame allows composition before
// revealing it. Occluded WebView2 windows may suspend frame callbacks.
function showWhenPainted(){
 send('staged');
 requestAnimationFrame(()=>requestAnimationFrame(()=>send('show')))
}
async function start(){
 const {session:s,max}=await ask('init');document.documentElement.classList.toggle('max',max);
 for(const id of Object.keys(prefs))if(typeof s.prefs?.[id]===typeof prefs[id])prefs[id]=s.prefs[id];
 setLanguage(savedLanguage() || prefs.language);
 if(Number.isFinite(s.zoom))zoom=Math.min(400,Math.max(30,s.zoom));
 printSettings();apply();for(const t of s.tabs)addTab(t,false);if(!tabs.length)addTab({},false);select(tabs[s.i]||tabs[0]);loaded=true;showWhenPainted()
}
start().catch(e=>{showWhenPainted();return promptBox(tr("Could not load notes"),String(e),[tr("Close")]).then(()=>send('abort'))});
