const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const DATA = "./data/rv1909/";
const esc = (s) => s.replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

const store = {
  get(key,fallback){try{return JSON.parse(localStorage.getItem("lumen-"+key))??fallback}catch{return fallback}},
  set(key,value){try{localStorage.setItem("lumen-"+key,JSON.stringify(value))}catch{}}
};
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove("show"),2200)}

function navigate(name){
  if(name!=="study" && $("#view-study").classList.contains("active")) resetSearch();
  $$(".view").forEach(v=>v.classList.toggle("active",v.id===`view-${name}`));
  $$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.nav===name));
  stopReading();
  window.scrollTo(0,0);
}
$$("[data-nav]").forEach(b=>b.addEventListener("click",e=>{e.preventDefault();navigate(b.dataset.nav)}));

// ---------- Datos bíblicos ----------
let books = [];               // [id, nombre, capítulos]
const cache = new Map();      // id -> promesa con los capítulos
async function getJSON(file){
  const r = await fetch(DATA+file);
  if(!r.ok) throw new Error(r.status);
  return r.json();
}
function loadBook(id){
  if(!cache.has(id)) cache.set(id, getJSON(id+".json").catch(e=>{cache.delete(id);throw e}));
  return cache.get(id);
}
const bookIndex = (id) => books.findIndex(b=>b[0]===id);
const bookName = (id) => books[bookIndex(id)][1];

// ---------- Lector ----------
const bookSelect = $("#book-select");
const chapterSelect = $("#chapter-select");
let renderToken = 0;

function fillChapters(id, chapter){
  chapterSelect.replaceChildren();
  for(let i=1;i<=books[bookIndex(id)][2];i++) chapterSelect.add(new Option(i,i));
  chapterSelect.value = chapter;
}
async function openPassage(id, chapter=1, verse){
  const token = ++renderToken;
  stopReading();
  bookSelect.value = id;
  fillChapters(id, chapter);
  $("#chapter-title").textContent = `${bookName(id)} ${chapter}`;
  $("#testament-label").textContent = bookIndex(id)<39 ? "ANTIGUO TESTAMENTO" : "NUEVO TESTAMENTO";
  $("#prev-chapter").disabled = bookIndex(id)===0 && chapter===1;
  $("#next-chapter").disabled = bookIndex(id)===books.length-1 && chapter===books[bookIndex(id)][2];
  $("#verses").innerHTML = '<p class="muted">Cargando…</p>';
  try{
    const data = await loadBook(id);
    if(token!==renderToken) return;
    $("#verses").innerHTML = data[chapter-1].map(([n,text])=>`<p class="verse" data-verse="${n}"><sup>${n}</sup><span>${esc(text)}</span></p>`).join("");
    store.set("last",[id,chapter]);
    const target = verse && $(`.verse[data-verse="${verse}"]`);
    if(target){target.classList.add("highlight");target.scrollIntoView({block:"center"})}
  }catch{
    if(token===renderToken) $("#verses").innerHTML = '<p class="muted">No se pudo cargar este libro. Conectate o descargá la Biblia desde Biblioteca.</p>';
  }
}
function goTo(id, chapter, verse){navigate("bible");openPassage(id,chapter,verse)}
function step(delta){
  let i = bookIndex(bookSelect.value), c = Number(chapterSelect.value)+delta;
  if(c<1){if(i===0)return;i--;c=books[i][2]}
  else if(c>books[i][2]){if(i===books.length-1)return;i++;c=1}
  openPassage(books[i][0],c);
  window.scrollTo(0,0);
}
bookSelect.addEventListener("change",()=>openPassage(bookSelect.value,1));
chapterSelect.addEventListener("change",()=>openPassage(bookSelect.value,Number(chapterSelect.value)));
$("#prev-chapter").addEventListener("click",()=>step(-1));
$("#next-chapter").addEventListener("click",()=>step(1));

// ---------- Lectura en voz alta (versículo por versículo, para capítulos largos) ----------
let reading = false;
function stopReading(){
  if(reading){reading=false;speechSynthesis.cancel()}
  $("#read-aloud").textContent="▶";
}
$("#read-aloud").addEventListener("click",()=>{
  if(!("speechSynthesis" in window)){toast("La lectura en voz alta no está disponible en este navegador.");return}
  if(reading){stopReading();return}
  const parts=$$("#verses .verse span");
  if(!parts.length)return;
  speechSynthesis.cancel();
  reading=true;$("#read-aloud").textContent="■";
  parts.forEach((p,i)=>{
    const u=new SpeechSynthesisUtterance(p.textContent);
    u.lang="es-AR";u.rate=.9;
    if(i===parts.length-1)u.onend=stopReading;
    speechSynthesis.speak(u);
  });
});

let fontSize=store.get("font",19);
const applyFont=()=>{$("#verses").style.fontSize=fontSize+"px";store.set("font",fontSize)};
$("#font-up").addEventListener("click",()=>{fontSize=Math.min(28,fontSize+1);applyFont()});
$("#font-down").addEventListener("click",()=>{fontSize=Math.max(15,fontSize-1);applyFont()});
applyFont();

// ---------- Biblioteca ----------
// Los guardados usan el formato "Nombre capítulo", igual que la versión anterior.
function parseRef(q){
  const m=q.trim().match(/^(.+?)\s*(\d+)(?:\s*[:.,]\s*(\d+))?$/);
  const name=norm(m?m[1]:q).replace(/\.$/,"");
  if(!name)return null;
  const plain=b=>norm(b[1]).replace(/^san /,"");
  const wanted=name.replace(/^san /,"").replace(/^salmo$/,"salmos");
  const found=books.find(b=>plain(b)===wanted) || (m && wanted.length>=3 && books.find(b=>plain(b).startsWith(wanted)));
  if(!found)return null;
  const chapter=m?Number(m[2]):1;
  if(chapter<1||chapter>found[2])return null;
  return {id:found[0],chapter,verse:m&&m[3]?Number(m[3]):undefined};
}
function refreshLibrary(){
  const saved=store.get("saved",[]);
  $("#saved-count").textContent=saved.length;
  $("#read-count").textContent=store.get("done",[]).length;
  const list=$("#saved-list");
  if(!saved.length){list.textContent="Todavía no guardaste pasajes.";return}
  list.replaceChildren(...saved.map(ref=>{
    const row=document.createElement("span");row.className="saved-row";
    const open=document.createElement("button");open.className="text-button";open.textContent=ref;
    open.onclick=()=>{const r=parseRef(ref);if(r)goTo(r.id,r.chapter)};
    const del=document.createElement("button");del.className="text-button";del.textContent="✕";del.setAttribute("aria-label","Quitar "+ref);
    del.onclick=()=>{store.set("saved",store.get("saved",[]).filter(x=>x!==ref));refreshLibrary()};
    row.append(open,del);return row;
  }));
}
$("#save-passage").addEventListener("click",()=>{
  if(!books.length)return;
  const ref=`${bookName(bookSelect.value)} ${chapterSelect.value}`;
  const saved=store.get("saved",[]);
  if(!saved.includes(ref))saved.push(ref);
  store.set("saved",saved);refreshLibrary();toast("Pasaje guardado en este dispositivo.");
});
$("#complete-devotional").addEventListener("click",()=>{
  const done=store.get("done",[]);
  if(!done.includes("001"))done.push("001");
  store.set("done",done);refreshLibrary();toast("Devocional marcado como leído.");
});
$("#devotional-passage").addEventListener("click",()=>goTo("PRO",3,5));

// ---------- Búsqueda ----------
// Ignora mayúsculas y tildes (así "amo" encuentra "amó"), pero conserva la ñ.
function norm(s){return s.toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u0302\u0308]/g,"").normalize("NFC").trim()}
const MAX_RESULTS=100;
let searchToken=0;
const searchHint=$("#search-results").innerHTML;
function resetSearch(clearInput=true){
  searchToken++;   // descarta una búsqueda que todavía esté en curso
  if(clearInput)$("#study-query").value="";
  $("#search-results").innerHTML=searchHint;
}
$("#study-query").addEventListener("input",e=>{if(!e.target.value.trim())resetSearch(false)});
async function search(){
  const token=++searchToken;
  const raw=$("#study-query").value.trim(), q=norm(raw), target=$("#search-results");
  const message=t=>{target.innerHTML=`<p class="muted">${t}</p>`};
  if(!q){message("Escribí una palabra o referencia para buscar.");return}
  if(!books.length){message("La Biblia todavía no se cargó.");return}
  const ref=parseRef(raw);
  try{
    const hits=[];let total=0;
    if(ref){
      const data=await loadBook(ref.id);
      for(const [n,text] of data[ref.chapter-1]){
        if(!ref.verse||n===ref.verse){hits.push([ref.id,ref.chapter,n,text]);total++}
      }
    }else{
      if(q.length<3){message("Escribí al menos 3 letras.");return}
      message("Buscando en toda la Biblia…");
      const all=await Promise.all(books.map(b=>loadBook(b[0])));
      const word=new RegExp(`(^|[^a-zñ])${q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}($|[^a-zñ])`);
      all.forEach((chapters,i)=>chapters.forEach((verses,c)=>verses.forEach(([n,text])=>{
        if(word.test(norm(text))){total++;if(hits.length<MAX_RESULTS)hits.push([books[i][0],c+1,n,text])}
      })));
    }
    if(token!==searchToken)return;
    if(!total){message("No hay coincidencias. La búsqueda encuentra palabras completas, con la ortografía de 1909.");return}
    target.innerHTML=`<p class="muted">${total===1?"1 versículo":total+" versículos"}${total>hits.length?` · se muestran los primeros ${hits.length}`:""}</p>`+
      hits.map(([id,c,n,text])=>`<button class="result-item" data-id="${id}" data-c="${c}" data-v="${n}"><b>${bookName(id)} ${c}:${n}</b><p>${esc(text)}</p></button>`).join("");
  }catch{if(token===searchToken)message("No se pudo buscar. Descargá la Biblia desde Biblioteca para buscar sin conexión.")}
}
$("#search-button").addEventListener("click",search);
$("#study-query").addEventListener("keydown",e=>{if(e.key==="Enter")search()});
$("#search-results").addEventListener("click",e=>{
  const b=e.target.closest(".result-item");
  if(b)goTo(b.dataset.id,Number(b.dataset.c),Number(b.dataset.v));
});
$("#open-summary").addEventListener("click",()=>toast("La ficha completa de los 66 libros forma parte de la siguiente etapa."));

// ---------- Tema, fecha y conexión ----------
$("#theme-toggle").addEventListener("click",()=>{document.body.classList.toggle("dark");store.set("dark",document.body.classList.contains("dark"))});
if(store.get("dark",false))document.body.classList.add("dark");
$("#today-label").textContent=new Intl.DateTimeFormat("es-AR",{weekday:"long",day:"numeric",month:"long"}).format(new Date()).toLocaleUpperCase("es-AR");
function updateConnection(){
  const online=navigator.onLine;
  $("#connection").innerHTML=`<i style="background:${online?"#4eaa82":"#e58b75"}"></i><span>${online?"Conectado":"Modo sin conexión"}</span>`;
}
window.addEventListener("online",updateConnection);window.addEventListener("offline",updateConnection);updateConnection();

// ---------- Sin conexión: módulos descargables ----------
// Para sumar un módulo (comentarios, diccionario…), agregalo a esta lista.
// Si cambian sus datos, subí la versión del nombre "cache" para que se vuelva a ofrecer.
const MODULES=[{
  id:"rv1909", title:"Biblia Reina-Valera 1909", size:"unos 4 MB",
  cache:"lumen-data-rv1909-v1",
  files:()=>books.map(b=>DATA+b[0]+".json")   // index.json ya va con la app
}];
const downloading=new Set();
async function missingFiles(mod){
  const cache=await caches.open(mod.cache);
  const found=await Promise.all(mod.files().map(f=>cache.match(f)));
  return mod.files().filter((f,i)=>!found[i]);
}
function moduleRow(mod){
  let row=$(`#module-${mod.id}`);
  if(row)return row;
  row=document.createElement("div");row.id=`module-${mod.id}`;row.className="module";
  row.innerHTML=`<strong>${mod.title}</strong><p class="muted" role="status"></p><button class="primary-button" hidden></button>`;
  row.querySelector("button").onclick=()=>downloadModule(mod);
  $("#modules").append(row);
  return row;
}
function paintModule(mod,text,action){
  const row=moduleRow(mod), button=row.querySelector("button");
  row.querySelector("p").textContent=text;
  button.hidden=!action; button.textContent=action||"";
}
async function checkModules(){
  if(!offlineReady||!books.length)return;
  $("#offline-card").hidden=false;
  for(const mod of MODULES){
    if(downloading.has(mod.id))continue;
    const missing=(await missingFiles(mod)).length, total=mod.files().length;
    if(downloading.has(mod.id))continue;
    if(!missing)paintModule(mod,"✓ Descargada. Disponible sin conexión.");
    else if(missing<total)paintModule(mod,`Descarga incompleta: faltan ${missing} de ${total} archivos.`,"Completar descarga");
    else paintModule(mod,`Sin descargar (${mod.size}).`,"Descargar");
  }
}
async function downloadModule(mod){
  downloading.add(mod.id);
  try{
    navigator.storage?.persist?.();   // pide que el navegador no borre lo descargado
    const cache=await caches.open(mod.cache), pending=await missingFiles(mod);
    for(let i=0;i<pending.length;i++){
      paintModule(mod,`Descargando… ${i+1}/${pending.length}`);
      await cache.add(pending[i]);
    }
    downloading.delete(mod.id);
    await checkModules();
  }catch{
    downloading.delete(mod.id);
    paintModule(mod,"No se pudo completar la descarga. Revisá la conexión.","Reintentar");
  }
}
let offlineReady=false;
try{
  if("serviceWorker" in navigator && location.protocol!=="file:"){
    navigator.serviceWorker.register("./sw.js").catch(()=>{});
    navigator.serviceWorker.ready.then(()=>{offlineReady=true;checkModules()});
  }
}catch{}
$$('[data-nav="library"]').forEach(b=>b.addEventListener("click",checkModules));

// ---------- Portada: una imagen distinta en cada apertura ----------
(async()=>{
  const img=$("#hero-image"), folder="./assets/portadas/";
  const show=(src,alt)=>{img.onload=()=>img.classList.add("loaded");img.alt=alt;img.src=src};
  const fallback=()=>{img.onerror=null;show(folder+"amanecer.svg","Amanecer entre montañas")};
  img.onerror=fallback;
  try{
    const list=await (await fetch(folder+"portadas.json")).json();
    const last=store.get("cover","");
    const options=list.length>1?list.filter(p=>p.archivo!==last):list;
    const pick=options[Math.floor(Math.random()*options.length)];
    store.set("cover",pick.archivo);
    show(folder+encodeURIComponent(pick.archivo),pick.descripcion);
  }catch{fallback()}
})();

// ---------- Inicio ----------
refreshLibrary();
getJSON("index.json").then(list=>{
  books=list;
  books.forEach(([id,name])=>bookSelect.add(new Option(name,id)));
  const [id,chapter]=store.get("last",["GEN",1]);
  openPassage(id,chapter);
  checkModules();
}).catch(()=>{$("#verses").innerHTML='<p class="muted">No se pudo cargar la Biblia. Abrí la app desde un servidor (no con doble clic) y revisá la conexión.</p>'});
