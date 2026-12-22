'use strict';
// Each contiguous run is an actual HTML list. Depth is independent of DOM
// nesting, so even the first item or a whole list can move right repeatedly.
const listBlock='ol,ul,[data-list-indent]';
// Native ol types survive editing, clipboard HTML and saved notes. The type
// on a run is its own starting point, including runs starting with b. or i.
const orderCycle=['1','a','i'];
function rotateOrder(type,steps){
 return orderCycle[(orderCycle.indexOf(type)+steps%3+3)%3]
}
function orderOf(list,depth=depthOf(list)){
 return orderCycle.includes(list.type)?list.type:rotateOrder('1',depth)
}
function orderLabel(n,type){
 if(n<1||type==='1')return String(n);
 let label='';
 if(type==='a'){
   while(n>0){n--;label=String.fromCharCode(97+n%26)+label;n=Math.floor(n/26)}
   return label
 }
 if(type!=='i'||n>3999)return String(n);
 for(const [value,glyph] of [[1000,'m'],[900,'cm'],[500,'d'],[400,'cd'],[100,'c'],[90,'xc'],[50,'l'],[40,'xl'],[10,'x'],[9,'ix'],[5,'v'],[4,'iv'],[1,'i']]){
   while(n>=value){label+=glyph;n-=value}
 }
 return label
}
function orderedToken(marker){
 if(/^\d+$/.test(marker))return {type:'1',number:Number(marker)};
 // A single letter starts an alphabetic run, except for the Roman opener i.
 if(marker.length===1&&marker!=='i')return {type:'a',number:marker.charCodeAt(0)-96};
 const digits={i:1,v:5,x:10,l:50,c:100,d:500,m:1000};
 let n=0;
 for(let j=0;j<marker.length;j++){
   const v=digits[marker[j]];
   if(!v)return null;
   n+=v<digits[marker[j+1]]?-v:v
 }
 return orderLabel(n,'i')===marker?{type:'i',number:n}:null
}
const taskSelector='ul[data-todo] > li';
function listKind(node){
 return node?.matches('ul[data-todo]')?'todo':node?.localName
}
function showTask(li,done){
 li.setAttribute('role','checkbox');
 li.setAttribute('aria-checked',String(done));
 li.toggleAttribute('data-done',done)
}
function rowPrefix(row){
 let marker='';
 if(row.kind==='ol')marker=orderLabel(row.number,row.type)+'. ';
 if(row.kind==='ul')marker='• ';
 if(row.kind==='todo')marker=row.done?'[x] ':'[ ] ';
 return '\t'.repeat(row.depth)+marker
}
function measureOrder(list){
 const type=orderOf(list);
 if(!orderCycle.includes(list.type))list.type=type;
 // Keep only enough room for the widest marker in a run. Native outside
 // markers keep wrapped text aligned and stay out of the editable text.
 let number=list.start,units=0;
 for(const li of list.children){
   if(li.hasAttribute('value'))number=li.value;
   const label=orderLabel(number++,type);
   let width=0;
   for(const c of label)width+=c==='i'||c==='l'?0.55:c==='m'||c==='w'?1.55:1;
   units=Math.max(units,width)
 }
 list.style.setProperty('--marker-width',Math.max(0.55,units)+'ch')
}
function depthOf(n){
 const depth=Number(n.dataset.depth);
 return Number.isSafeInteger(depth)&&depth>=0?depth:n.hasAttribute('data-list-indent')?1:0
}
function placeList(n,d){
 if(d||n.hasAttribute('data-list-indent'))n.dataset.depth=d;
 else delete n.dataset.depth;
 n.style.marginInlineStart=d?d*2+'em':'';
 if(!n.style.length)n.removeAttribute('style')
}
function layoutLists(root){
 for(const li of root.querySelectorAll(taskSelector))showTask(li,li.hasAttribute('data-done'));
 for(const n of root.querySelectorAll('ol[data-depth],ul[data-depth],[data-list-indent]'))placeList(n,depthOf(n));
 // A parent sequence continues after its children, including after native Enter.
 for(const n of root.querySelectorAll('ol[data-continue]')){
   const depth=depthOf(n);
   for(let p=n.previousSibling;p?.nodeType===1&&p.matches(listBlock);p=p.previousSibling){
     if(depthOf(p)>depth)continue;
     if(p.matches('ol')&&depthOf(p)===depth&&orderOf(p)===orderOf(n))n.start=p.start+p.children.length;
     break
   }
 }
 for(const ol of root.querySelectorAll('ol'))measureOrder(ol)
}
function itemBounds(node){
 if(node instanceof Range)return node.cloneRange();
 const r=new Range();r.selectNodeContents(node);
 const nested=node.nodeType===1&&node.querySelector(':scope > ol,:scope > ul');
 if(nested)r.setEndBefore(nested);
 return r
}
function listRows(nodes){
 const rows=[];
 function read(n,level=0){
   if(n.nodeType===1&&n.matches('div,p,blockquote')&&n.querySelector('ol,ul')){
     readBlocks(n.childNodes,level+depthOf(n));return
   }
   if(n.nodeType===1&&n.matches('ol,ul')){
     let number=n.start;
     const depth=level+depthOf(n);
     for(const li of n.children){
       if(!li.matches('li')){if(li.matches('ol,ul'))read(li,depth+1);continue}
       if(li.hasAttribute('value'))number=li.value;
       const restart=li.hasAttribute('value')||(li===n.firstElementChild&&n.hasAttribute('data-restart'));
       rows.push({node:li,kind:listKind(n),done:li.hasAttribute('data-done'),depth,restart,type:n.matches('ol')?orderOf(n,depth):null,number:n.matches('ol')?number++:null});
       for(const child of li.children)if(child.matches('ul,ol'))read(child,depth+1)
     }
   }else rows.push({node:n,kind:null,depth:n.nodeType===1?depthOf(n):0})
 }
 function readBlocks(nodes,level=0){
   let run;
   for(const n of nodes){
     if(n.nodeType===1&&n.matches(blocks+',ol,ul,figure')){
       run=null;read(n,level)
     }else{
       // A bare first paragraph can consist of several adjacent styled runs.
       if(!run){
         run=new Range();run.setStartBefore(n);
         rows.push({node:run,kind:null,depth:level})
       }
       run.setEndAfter(n);
       if(n.nodeName==='BR')run=null
     }
   }
 }
 readBlocks(nodes);
 return rows
}
function rowSlot(rows,node,offset,last){
 // Resolve an endpoint in text, a styled span, or a gap between blocks.
 const order=last?[...rows.keys()].reverse():rows.keys();
 for(const i of order){
   const b=itemBounds(rows[i].node),cmp=b.comparePoint(node,offset);
   if(last?cmp>0:cmp<0)return [i,last?b.toString().length:0];
   if(!cmp){
     const a=b.cloneRange();a.setEnd(node,offset);
     const pos=a.toString().length,len=b.toString().length;
     if(last&&pos===0&&len&&i>0)return [i-1,itemBounds(rows[i-1].node).toString().length];
     return [i,pos]
   }
 }
 return null
}
function listRegion(r,allowPlain=false){
 if(!r)return;
 const root=ed(),anchor=r.startContainer.nodeType===3?r.startContainer.parentNode:r.startContainer;
 if(!allowPlain&&r.collapsed&&!anchor.closest(listBlock))return;
 let parent=root;
 const group=anchor.closest(listBlock);
 if(group&&group!==root&&group.parentNode!==root&&group.parentNode.contains(r.endContainer)){
   let outer=group;
   while(outer.parentNode.closest('ol,ul'))outer=outer.parentNode.closest('ol,ul');
   parent=outer.parentNode
 }
 const nodes=Array.from(parent.childNodes);
 let a=nodes.findIndex(n=>r.intersectsNode(n)),b=nodes.findLastIndex(n=>r.intersectsNode(n));
 if(a<0)return;
 const isList=n=>n?.nodeType===1&&(n.matches(listBlock)||n.querySelector('ol,ul'));
 if(!allowPlain&&!nodes.slice(a,b+1).some(isList))return;
 while(isList(nodes[a-1]))a--;
 while(isList(nodes[b+1]))b++;
 const scope=nodes.slice(a,b+1);
 if(scope.some(n=>n.nodeType===1&&(n.matches('figure')||n.querySelector('figure'))))return;
 const rows=listRows(scope);
 const start=rowSlot(rows,r.startContainer,r.startOffset,false);
 const end=r.collapsed?start:rowSlot(rows,r.endContainer,r.endOffset,true);
 if(!start||!end||end[0]<start[0])return;
 return {rows,start,end,scope,original:[start,end]}
}
function rowContents(row,from=0,to=Infinity){
 const r=itemBounds(row.node);
 if(from||Number.isFinite(to)){
   if(Number.isFinite(to))r.setEnd(...itemPoint(row.node,to));
   r.setStart(...itemPoint(row.node,from))
 }
 const frag=r.cloneContents();
 if(row.node.nodeType===1&&row.node.matches('b,i,strong,s,strike,u,em,a,font,span')){
   const wrap=row.node.cloneNode(false);wrap.append(frag);frag.append(wrap)
 }
 return frag
}
function itemPoint(node,offset){
 if(node instanceof Range){
   for(let i=node.startOffset;i<node.endOffset;i++){
     const n=node.startContainer.childNodes[i];
     if(n.textContent.length>=offset)return itemPoint(n,offset);
     offset-=n.textContent.length
   }
   return [node.endContainer,node.endOffset]
 }
 if(node.nodeType===3)return [node,Math.min(offset,node.length)];
 const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);let n,last;
 while(n=walker.nextNode()){
   if(offset<=n.length)return [n,offset];
   offset-=n.length;last=n
 }
 return last?[last,last.length]:[node,0]
}
function buildRows(rows,copy=false){
 const box=el('div'),counters=new Map();
 let list=null;
 for(const row of rows){
   const {kind,depth}=row;
   for(const k of counters.keys())if(k>depth)counters.delete(k);
   let block;
   if(kind){
     // An explicit marker starts its own sequence even at the same depth.
     const restart=kind==='ol'&&row.restart;
     const prev=counters.get(depth);
     const continuing=kind==='ol'&&!restart&&!!prev&&(!copy||prev.type===row.type);
     const type=continuing?prev.type:row.type??rotateOrder('1',depth);
     const number=copy?row.number:continuing?prev.number:row.number??1;
     if(restart||!list||listKind(list)!==kind||depthOf(list)!==depth||
        (copy&&kind==='ol'&&list.start+list.children.length!==number)){
       list=el(kind==='todo'?'ul':kind);
       if(kind==='todo')list.dataset.todo='';
       placeList(list,depth);box.append(list);
       if(kind==='ol'){
         list.type=type;list.start=number;
         if(restart||(copy&&continuing&&number!==prev.number))list.dataset.restart='';
         if(continuing&&(!copy||number===prev.number))list.dataset.continue=''
       }
     }
     if(kind==='ol')counters.set(depth,{number:number+1,type});
     else counters.delete(depth);
     block=el('li');
     if(kind==='todo')showTask(block,!!row.done);
     list.append(block)
   }else{
     counters.delete(depth);list=null;
     const node=row.node;
     block=node.nodeType===1&&node.matches('div,p,h1,h2,h3,blockquote,pre')?node.cloneNode(false):el('div');
     if(depth||row.unlisted||node.hasAttribute?.('data-list-indent')){
       block.dataset.listIndent='';placeList(block,depth)
     }
     box.append(block)
   }
   block.append(row.content||rowContents(row));
   if(!block.textContent&&!block.querySelector('br'))block.append(el('br'))
 }
 for(const ol of box.querySelectorAll('ol'))measureOrder(ol);
 return box
}
function selectRows(rows,start,end){
 if(!rows[start[0]]||!rows[end[0]])return;
 const r=new Range();
 r.setStart(...itemPoint(rows[start[0]].node,start[1]));
 r.setEnd(...itemPoint(rows[end[0]].node,end[1]));setSelection(r)
}
// Give Chromium two inline boundaries to prevent insertHTML from merging
// with adjacent lists. One replacement produces a single native undo entry.
const undoEdges=new WeakMap();
const listRedo=new WeakMap();
function finishListUndo(editor,action){
 const pending=listRedo.get(editor)||[];
 if(action==='historyRedo'){
   const next=pending.at(-1);
   if(next?.inserted.every(n=>editor.contains(n))){
     pending.pop();selectRows(listRows(next.inserted),...next.selection)
   }
   return
 }
 const edges=editor.querySelectorAll('[data-list-edge]');
 const previous=undoEdges.get(edges[0]);
 for(const shim of edges)shim.remove();
 if(previous&&previous.scope.every(n=>editor.contains(n))){
   pending.push(previous);listRedo.set(editor,pending);
   selectRows(listRows(previous.scope),...previous.original)
 }
}
function replaceRows(region){
 const {scope,rows,start,end}=region;
 const box=buildRows(rows);
 const left=el('span',null,'\u200b'),right=left.cloneNode(true);
 left.dataset.listEdge='';right.dataset.listEdge='';
 const first=scope[0],last=scope.at(-1),parent=first.parentNode;
 const before=first.previousSibling,after=last.nextSibling;

 const t=current;
 t.indenting=true;
 try{
   first.before(left);last.after(right);
   const r=new Range();r.setStart(left,0);r.setEnd(right,1);setSelection(r);
   if(!document.execCommand('insertHTML',false,box.innerHTML))return false;
   const inserted=[];
   for(let n=before?before.nextSibling:parent.firstChild;n&&n!==after;n=n.nextSibling)inserted.push(n);
   listRedo.delete(parent.closest('.editor'));
   undoEdges.set(left,{scope,original:region.original,inserted,selection:[start,end]});
   selectRows(listRows(inserted),start,end);
   return true
 }finally{
   left.remove();right.remove();t.indenting=false;changed(t)
 }
}
function editList(r,action,kind,token){
 const region=listRegion(r,action==='type'&&kind==='todo');
 if(!region)return false;
 const {rows,start,end}=region,first=start[0],last=end[0];
 const row=rows[first];
 if(action==='toggle'){
   const tasks=rows.slice(first,last+1).filter(x=>x.kind==='todo');
   if(!tasks.length)return false;
   const done=tasks.some(x=>!x.done);
   for(const task of tasks)task.done=done
 }else if(action==='splitTask'){
   if(row.kind!=='todo'||first!==last)return false;
   // The existing task keeps its state, even when Enter inserts a line before it.
   const continued={...row,content:rowContents(row,end[1]),done:!start[1]&&row.done};
   row.content=rowContents(row,0,start[1]);row.done=!!start[1]&&row.done;
   rows.splice(first+1,0,continued);
   region.start=region.end=[first+1,0]
 }else if(action==='indent'||action==='outdent'){
   const delta=action==='indent'?1:-1;
   let stop=last,base=row.depth;
   for(let i=first+1;i<=last;i++)base=Math.min(base,rows[i].depth);
   while(stop+1<rows.length&&rows[stop+1].depth>base)stop++;
   if(delta<0&&!base)return true;
   for(let i=first;i<=stop;i++){
     if(delta>0&&!rows[i].restart&&i===first&&i&&rows[i-1].depth===rows[i].depth&&rows[i-1].kind)rows[i].number=1;
     if(rows[i].kind==='ol')rows[i].type=rotateOrder(rows[i].type,delta);
     rows[i].depth+=delta
   }
 }else if(action==='remove'){
   if(row.kind){
     if(row.kind==='ol'){
       for(let i=first+1;i<rows.length;i++){
         if(rows[i].depth>row.depth)continue;
         if(rows[i].kind==='ol'&&!rows[i].restart&&rows[i].depth===row.depth)rows[i].number=row.number;
         break
       }
     }
     row.kind=null;row.unlisted=true
   }
   else if(row.depth)row.depth--;
   else return false;
   region.start=region.end=[first,0]
 }else if(action==='type'){
   // Reapplying a toolbar style is a no-op. Typed markers can still restart numbering.
   if(!token&&rows.slice(first,last+1).every(x=>x.kind===kind))return true;
   for(let i=first;i<=last;i++){
     const x=rows[i];
     if(x.kind!==kind){x.number=1;x.type=rotateOrder('1',x.depth);x.restart=false;x.done=false}
     x.kind=kind
   }
   if(token){
     row.content=rowContents(row,start[1]);
     row.restart=kind==='ol';
     row.done=!!token.done;
     row.number=token.number??null;row.type=token.type??null;
     region.start=region.end=[first,0]
   }
 }
 return replaceRows(region)
}
function listEnter(e){
 const r=getRange(),li=listAtStart(r);
 const task=r&&lineBlock(r)?.closest(taskSelector);
 if(e.cancelable&&task&&task.textContent&&!task.querySelector('figure,ol,ul')&&editList(r,'splitTask')){
   e.preventDefault();return true
 }
 if(!li||li.textContent||li.querySelector('figure,ol,ul'))return false;
 const handled=editList(r,depthOf(li.parentNode)?'outdent':'remove');
 if(handled)e.preventDefault();
 return handled
}
// The marker lives in the item's gutter rather than in the editable text.
function taskAt(e){
 const li=e.target.closest(taskSelector);
 if(!li||e.button!==0)return;
 const box=li.getBoundingClientRect(),size=parseFloat(getComputedStyle(li).fontSize);
 if(e.clientX>=box.left&&e.clientX<box.left+size*1.35&&
    e.clientY>=box.top&&e.clientY<box.top+size*1.45)return li
}
function toggleTask(li){
 const r=getRange();
 if(r?.collapsed&&li.contains(r.startContainer))return editList(r,'toggle');
 const point=new Range();point.setStart(li,0);point.collapse(true);
 return editList(point,'toggle')
}
function changeList(kind){
 focusEditor(current.range);
 if(editList(getRange(),'type',kind))return;
 if(kind==='todo'){
   if(!ed().textContent&&!ed().querySelector('figure'))document.execCommand('insertHTML',false,'<ul data-todo><li><br></li></ul>');
   return
 }
 const command=kind==='ol'?'insertOrderedList':'insertUnorderedList';
 if(!document.queryCommandState(command))fmt(command)
}
function copyList(e){
 const r=getRange();
 if(!r||r.collapsed||!e.clipboardData)return;
 const region=listRegion(r);
 if(!region)return;
 const {rows,start,end}=region;
 const selected=rows.slice(start[0],end[0]+1);
 if(!selected.some(x=>x.kind)||selected.length===1&&start[1])return;
 const lines=[];
 for(const [i,row] of selected.entries()){
   const from=i?0:start[1],to=i===selected.length-1?end[1]:Infinity;
   row.content=rowContents(row,from,to);
   const plain=row.content.cloneNode(true);
   for(const br of plain.querySelectorAll('br'))br.replaceWith('\n');
   const text=plain.textContent.replace(/\n$/,'');
   lines.push((from?'':rowPrefix(row))+text);
   if(from)row.kind=null
 }
 const box=buildRows(selected,true);
 box.dataset.rustnoteList='1';
 e.clipboardData.setData('text/plain',lines.join('\n'));
 e.clipboardData.setData('text/html',box.outerHTML);
 e.preventDefault();
 if(e.type==='cut')document.execCommand('delete')
}
function pasteList(c){
 const html=c.getData('text/html');
 if(!/<(?:ol|ul)\b/i.test(html))return false;
 const frag=sanitized(html);
 if(!frag.querySelector('li')||frag.querySelector('figure'))return false;
 let root=frag;
 while(root.children.length===1&&root.firstElementChild.matches('div,span')&&
       [...root.childNodes].every(n=>n.nodeType===1||!n.textContent.trim()))root=root.firstElementChild;
 const nodes=[...root.childNodes].filter(n=>n.nodeType===1||n.textContent.trim());
 if(!nodes.some(n=>n.nodeType===1&&n.matches('ol,ul')))return false;
 const box=buildRows(listRows(nodes),true);
 // Keep list semantics, use the local font and size.
 for(const n of box.querySelectorAll('font'))n.replaceWith(...n.childNodes);
 const r=getRange();
 if(!r)return false;
 const block=lineBlock(r);
 if(block?.closest('li')){
   const region=listRegion(r);
   if(region&&region.start[0]===region.end[0]&&!region.rows[region.start[0]].node.textContent){
     const rows=listRows([...box.childNodes]),idx=region.start[0];
     const offset=region.rows[idx].depth-rows[0].depth;
     for(const row of rows){
       const depth=Math.max(0,row.depth+offset);
       if(row.kind==='ol')row.type=rotateOrder(row.type,depth-row.depth);
       row.depth=depth
     }
     region.rows.splice(idx,1,...rows);
     region.start=region.end=[idx+rows.length-1,rows.at(-1).node.textContent.length];
     return replaceRows(region)
   }
 }
 return document.execCommand('insertHTML',false,box.innerHTML)
}
