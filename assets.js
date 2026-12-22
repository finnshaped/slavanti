const assetKey = 'slavanti-assets-v1'
const kinds = ['Laptop','Desktop','Server','Network device','Printer','Mobile','Monitor','Software','Service','Other']
const stages = ['In use','In stock','In repair','Retired']
const initial = [
 ['LT-021','Laptop','ThinkPad T14','Sam Lee','London'],
 ['VPN-01','Network device','VPN gateway','Network team','London'],
 ['MAIL-01','Server','Mail relay','Ed Trout','Dublin'],
 ['FIN-APP','Software','Finance portal','Bryce Morris','Cloud'],
 ['MON-043','Monitor','Dell U2723QE','Mia Chen','London','In repair'],
 ['AP-007','Network device','Wireless access point','Network team','Dublin'],
 ['PR-002','Printer','Office LaserJet','IT support','London'],
 ['LT-022','Laptop','MacBook Air','','London','In stock'],
 ['DT-035','Desktop','OptiPlex 7010','','Dublin','Retired']
]
let assets = JSON.parse(localStorage.getItem(assetKey)) || initial.map(([tag,kind,name,person,location,stage='In use'],i)=>({
 id:'CI-'+(1001+i),tag,kind,name,person,location,stage,serial:'DEMO-'+(810+i)
}))
const sampleLinks = {1042:'CI-1002',1040:'CI-1003',1039:'CI-1004',1037:'CI-1005',1036:'CI-1006',1031:'CI-1007'}
for(const t of tickets) t.ci ??= sampleLinks[t.id] || ''
const linked = id=>tickets.filter(t=>t.ci===id)
function assetLink(t){
 const a=assets.find(x=>x.id===t.ci)
 return a?'<button class="ciLink" onclick="assetForm(assets.find(x=>x.id===\''+a.id+'\'))">'+esc(a.tag)+'</button>':'—'
}
function assetPicker(t){
 return '<label class="full">Affected CI asset<select name="ci"><option value="">None</option>'+
 assets.map(a=>'<option value="'+a.id+'" '+(a.id===t.ci?'selected':'')+'>'+esc([a.tag,a.name,a.stage].join(' · '))+'</option>').join('')+'</select></label>'
}
let query='',kindFilter='',stageFilter=''
function inventory(){
 title.textContent='Configuration items'
 app.innerHTML=`<div class="row">
 <button class="primary" onclick="assetForm()">＋ New CI</button>
 <input type="search" aria-label="Search assets" placeholder="Search assets, users, serials" value="${esc(query)}" oninput="query=this.value;assetRows()">
 <select aria-label="CI type" onchange="kindFilter=this.selectedIndex?this.value:'';assetRows()">${opts(['All types',...kinds],kindFilter)}</select>
 <select aria-label="Lifecycle" onchange="stageFilter=this.selectedIndex?this.value:'';assetRows()">${opts(['All statuses',...stages],stageFilter)}</select>
 <button onclick="query=kindFilter=stageFilter='';inventory()">Clear filters</button>
 </div><article id="register"></article>`
 assetRows()
}
function assetRows(){
 const matches=assets.filter(a=>(!kindFilter||kindFilter===a.kind)&&(!stageFilter||stageFilter===a.stage)&&
 Object.values(a).join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 const box=document.getElementById('register')
 box.innerHTML='<h3>Asset register · '+matches.length+' of '+assets.length+'</h3>'+
 table(['CI number','Asset tag','Name','Type','Status','Assigned to','Location','Serial number','Tickets'],
 matches.map(a=>['<button>'+a.id+'</button>',esc(a.tag),esc(a.name),esc(a.kind),
 '<span style="background:'+['#d8f3e8','#e2edf9','#ffe8c7','#e8eaef'][stages.indexOf(a.stage)]+';color:#273d46">'+a.stage+'</span>',
 ...[a.person,a.location,a.serial].map(v=>esc(v||'—')),linked(a.id).length]))+
 (matches.length?'':'<h3>No matching assets</h3>')
 box.querySelectorAll('tbody tr').forEach((r,i)=>{r.dataset.id=matches[i].id;r.onclick=()=>assetForm(matches[i])})
}
function assetForm(a={}){
 const history=linked(a.id)
 editor.innerHTML='<h1 class="full">'+(a.id||'New configuration item')+'</h1>'+
 [['tag','Asset tag *'],['name','Name *'],['kind','Type',kinds],['stage','Lifecycle status',stages],
 ['person','Assigned to'],['location','Location'],['serial','Serial number'],['model','Manufacturer / model'],
 ['purchased','Purchase date'],['warranty','Warranty expires'],['ip','IP address'],['host','Hostname']]
 .map(([n,l,values])=>'<label>'+l+(values?'<select name="'+n+'">'+opts(values,a[n])+'</select>':
 '<input name="'+n+'" type="'+(l.includes('date')||n==='warranty'?'date':'text')+'" '+(l.includes('*')?'required':'')+' value="'+esc(a[n]||'')+'">')+'</label>').join('')+
 '<label class="full">Notes<textarea name="memo">'+esc(a.memo||'')+'</textarea></label>'+
 '<button type="button" onclick="modal.close()">Cancel</button><button class="primary">Save CI</button>'+
 (a.id?'<div class="full"><h3>Linked tickets ('+history.length+')<button type="button" id="createLinked" style="font-size:14px">＋ New ticket</button></h3>'+
 history.map(t=>'<button type="button" class="related" style="width:100%;text-align:left">#'+t.id+' · '+esc(t.subject)+' · '+esc(t.status)+'</button>').join('')+'</div>':'')
 function openTicket(t){
  if([...editor.elements].some(el=>el.name&&el.value!==(a[el.name]||''))&&!confirm('Discard unsaved CI changes?'))return
  modal.close()
  edit(t)
 }
 if(a.id){
  editor.querySelector('#createLinked').onclick=()=>openTicket({ci:a.id,requester:a.person})
  editor.querySelectorAll('.related').forEach((b,i)=>b.onclick=()=>openTicket(history[i]))
 }
 editor.onsubmit=e=>{
  e.preventDefault()
  const record=Object.fromEntries([...new FormData(editor)].map(([k,v])=>[k,v.trim()]))
  if(!record.name||!record.tag)return alert('Enter an asset tag and name.')
  for(const field of ['tag','serial']){
   if(record[field]&&assets.some(x=>x.id!==a.id&&x[field]?.toLowerCase()===record[field].toLowerCase()))
    return alert('That '+(field==='tag'?'asset tag':'serial number')+' is already in use.')
  }
  if(record.warranty&&record.purchased>record.warranty)return alert('Warranty expiry must be on or after purchase.')
  record.id=a.id||'CI-'+(1001+assets.length)
  const next=[record,...assets.filter(x=>x.id!==record.id)]
  try{localStorage.setItem(assetKey,JSON.stringify(next))}catch{return alert('Unable to save. Check browser storage.')}
  assets=next
  modal.close()
  if(!a.id)query=kindFilter=stageFilter=''
  render()
 }
 modal.showModal()
 modal.scrollTop=0
}
if(location.hash==='#assets')go('CI assets')
else render()
