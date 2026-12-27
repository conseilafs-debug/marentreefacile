const q=id=>document.getElementById(id), key='rentree-v1'
let data={classes:[],items:{},extra:[]}
try{data=JSON.parse(localStorage.getItem(key))||data}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{q('status').textContent='Sauvegarde locale indisponible'}}
function draw(imported=new Map()){
let needs=new Map()
q('kids').replaceChildren()
data.classes.forEach((c,i)=>{
let b=document.createElement('button')
b.textContent=c+' ×'
b.ariaLabel='Retirer enfant '+(i+1)+' '+c
b.onclick=()=>{data.classes.splice(i,1);draw()}
q('kids').append(b)
let k=levels.indexOf(c)
let list=k<3?{'Petit sac':1,'Tenue de rechange':1,'Gourde':1}:{'Trousse':1,'Crayon HB':2,'Gomme':1,'Bâton de colle':2,'Règle':1,'Stylo bleu':k<5?1:2,'Crayons de couleur (boîte)':1}
if(k>=5)Object.assign(list,{'Équerre':1,'Surligneurs':2})
if(k>=8)Object.assign(list,{'Agenda':1,'Copies doubles (paquet)':1,'Classeur':1,'Pochettes transparentes (lot)':1})
if(k>=12)list['Classeur']=2
if(k<3)list['Pochette pour le change']=1
if(k>=3)Object.assign(list,{'Ciseaux scolaires':1,'Taille-crayon':1,'Feutres (boîte)':1})
if(k>=6)list['Compas']=1
if(k>=8)Object.assign(list,{'Intercalaires (jeu)':1,'Rapporteur':1,'Pochette à rabats':1})
if(k>=12)list['Copies simples (paquet)']=1
for(let [n,v] of Object.entries(list))needs.set(n,(needs.get(n)||0)+v)
})
data.extra.forEach(n=>{if(!needs.has(n))needs.set(n,1)})
for(let [n,v] of imported){
let current=needs.has(n)?data.items[n]?.count??needs.get(n):0
if(!needs.has(n)){data.extra.push(n);needs.set(n,1)}
data.items[n]={base:needs.get(n),stock:0,price:0,...data.items[n],count:current+v,done:false}
}
q('rows').replaceChildren()
let rows=[]
for(let [n,v] of needs){
let x=data.items[n]??={stock:0,price:0,done:false}
if(x.base!==v){x.base=v;x.count=v;x.done=false}
let tr=q('rows').insertRow()
tr.insertCell().textContent=n
for(let [field,label] of [['count','Besoin'],['stock','Déjà disponible'],['price','Prix unitaire'],['done','Acheté']]){
let el=document.createElement('input')
el.type=field==='done'?'checkbox':'number'
el.min=0;el.step=field==='price'?0.01:1
el.setAttribute('aria-label',label+' '+n)
if(field==='done')el.checked=x.done
else el.value=x[field]
el.oninput=()=>{x[field]=field==='done'?el.checked:Math.max(0,field==='price'?+el.value:Math.floor(+el.value));if(field==='stock'||field==='count'){x.done=false;tr.querySelector('[type=checkbox]').checked=false}calc()}
el.onchange=()=>{if(field!=='done')el.value=x[field]}
tr.insertCell().append(el)
}
rows.push([x,tr.insertCell()])
Array.from(tr.cells).forEach((cell,j)=>cell.dataset.label=['','Besoin','En stock','€/unité','Acheté','Reste'][j])
}
function calc(){
let total=0,left=0,missing=0
for(let [x,cell] of rows){
let num=Math.max(0,x.count-x.stock)
cell.textContent=x.done?0:num
total+=num*x.price
if(!x.done)left+=num*x.price
if(num&&!x.price)missing++
}
let euro=n=>n.toLocaleString('fr-FR',{style:'currency',currency:'EUR'})
q('total').textContent=rows.length?'Budget chiffré '+euro(total)+' · Reste à payer '+euro(left)+' · Lignes sans prix '+missing:'Ajoutez une classe pour commencer.'
save()
}
calc()
}
const levels='PS MS GS CP CE1 CE2 CM1 CM2 6e 5e 4e 3e Seconde Première Terminale'.split(' ')
levels.forEach(c=>q('level').add(new Option(c,c)))
let picked=new URLSearchParams(location.search).get('classe')
q('level').value=levels.includes(picked)?picked:'CP'
q('add').onclick=()=>{data.classes.push(q('level').value);draw()}
q('custom').onsubmit=e=>{e.preventDefault();let n=q('item').value.trim();if(n&&!Object.hasOwn(Object.prototype,n)&&!data.extra.includes(n))data.extra.push(n);q('item').value='';draw()}
q('clear').onclick=()=>{if(confirm('Effacer toute la liste et les prix ?')){data={classes:[],items:{},extra:[]};draw()}}
draw()
function parseList(raw){
let result=new Map()
for(let line of raw.split(/\r?\n/)){
let clean=line.trim().replace(/^[-•*]\s*/,'')
if(!clean)continue
let m=clean.match(/^(\d{1,3})\s+(?:[x×]\s+)?(.+)$/i)
let name=(m?m[2]:clean).trim().replace(/\s+/g,' ')
if(!name||Object.hasOwn(Object.prototype,name)||name.length>100||m&&+m[1]===0)throw Error()
let n=[...Object.keys(data.items),...result.keys()].find(v=>v.toLowerCase()===name.toLowerCase())||name
result.set(n,(result.get(n)||0)+(m?+m[1]:1))
}
return result}
q('generate').onclick=()=>{
let parts
try{parts=parseList(q('bulk').value)}catch{q('feedback').textContent='Vérifiez les lignes (100 caractères maximum, quantité positive).';return}
if(!parts.size){q('feedback').textContent='Ajoutez au moins un article.';return}
draw(parts);q('bulk').value='';q('feedback').textContent=parts.size+' référence(s) ajoutée(s). Vérifiez les quantités ci-dessous.'}
