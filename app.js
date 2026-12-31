const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const sample = {
  "Génesis": {testament:"ANTIGUO TESTAMENTO", chapters:1, verses:[
    ["1","En el principio crió Dios los cielos y la tierra."],
    ["2","Y la tierra estaba desordenada y vacía, y las tinieblas estaban sobre la haz del abismo, y el Espíritu de Dios se movía sobre la haz de las aguas."],
    ["3","Y dijo Dios: Sea la luz: y fué la luz."],
    ["4","Y vió Dios que la luz era buena: y apartó Dios la luz de las tinieblas."]
  ]},
  "Salmos": {testament:"ANTIGUO TESTAMENTO", chapters:1, verses:[
    ["1","Bienaventurado el varón que no anduvo en consejo de malos, Ni estuvo en camino de pecadores, Ni en silla de escarnecedores se ha sentado;"],
    ["2","Antes en la ley de Jehová está su delicia, Y en su ley medita de día y de noche."]
  ]},
  "Juan": {testament:"NUEVO TESTAMENTO", chapters:3, verses:[
    ["16","Porque de tal manera amó Dios al mundo, que ha dado á su Hijo unigénito, para que todo aquel que en él cree, no se pierda, mas tenga vida eterna."]
  ]}
};
const bookSelect = $("#book-select");
const chapterSelect = $("#chapter-select");
const books = ["Génesis","Éxodo","Levítico","Números","Deuteronomio","Josué","Jueces","Rut","1 Samuel","2 Samuel","1 Reyes","2 Reyes","1 Crónicas","2 Crónicas","Esdras","Nehemías","Ester","Job","Salmos","Proverbios","Eclesiastés","Cantares","Isaías","Jeremías","Lamentaciones","Ezequiel","Daniel","Oseas","Joel","Amós","Abdías","Jonás","Miqueas","Nahum","Habacuc","Sofonías","Hageo","Zacarías","Malaquías","Mateo","Marcos","Lucas","Juan","Hechos","Romanos","1 Corintios","2 Corintios","Gálatas","Efesios","Filipenses","Colosenses","1 Tesalonicenses","2 Tesalonicenses","1 Timoteo","2 Timoteo","Tito","Filemón","Hebreos","Santiago","1 Pedro","2 Pedro","1 Juan","2 Juan","3 Juan","Judas","Apocalipsis"];
books.forEach(b=>bookSelect.add(new Option(b,b)));
bookSelect.value="Génesis";

function renderChapter(){
  const name=bookSelect.value, chapter=chapterSelect.value;
  const item=sample[name];
  $("#chapter-title").textContent=`${name} ${chapter}`;
  $("#reader-note").textContent=item?`Muestra parcial de ${name}. La base completa RV1909 se integrará como paquete descargable y verificable.`:"Este libro está en el índice de navegación. Su texto se incorporará al paquete completo RV1909.";
  $("#verses").innerHTML=item && chapter==="1" ? item.verses.map(v=>`<p class="verse"><sup>${v[0]}</sup>${v[1]}</p>`).join("") : `<p class="muted">El contenido de este capítulo todavía no está incluido en esta demo.</p>`;
}
bookSelect.addEventListener("change",()=>{chapterSelect.innerHTML="";const max=sample[bookSelect.value]?.chapters||1;for(let i=1;i<=max;i++)chapterSelect.add(new Option(i,i));renderChapter()});
chapterSelect.addEventListener("change",renderChapter);
renderChapter();

function navigate(name){
  $$(".view").forEach(v=>v.classList.toggle("active",v.id===`view-${name}`));
  $$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.nav===name));
  window.scrollTo({top:0,behavior:"smooth"});
}
$$("[data-nav]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.nav)));
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2200)}

const store={
  get(key,fallback){try{return JSON.parse(localStorage.getItem("lumen-"+key))??fallback}catch{return fallback}},
  set(key,value){localStorage.setItem("lumen-"+key,JSON.stringify(value))}
};
function refreshLibrary(){
  const saved=store.get("saved",[]);
  const done=store.get("done",[]);
  $("#saved-count").textContent=saved.length;
  $("#read-count").textContent=done.length;
  $("#saved-list").textContent=saved.length?saved.join(" · "):"Todavía no guardaste pasajes.";
}
$("#save-passage").addEventListener("click",()=>{
  const ref=`${bookSelect.value} ${chapterSelect.value}`;
  const saved=store.get("saved",[]);
  if(!saved.includes(ref))saved.push(ref);
  store.set("saved",saved);refreshLibrary();toast("Pasaje guardado en este dispositivo.");
});
$("#complete-devotional").addEventListener("click",()=>{
  const done=store.get("done",[]);
  if(!done.includes("001"))done.push("001");
  store.set("done",done);refreshLibrary();toast("Devocional marcado como leído.");
});
$("#read-aloud").addEventListener("click",()=>{
  if(!("speechSynthesis" in window)){toast("La lectura en voz alta no está disponible en este navegador.");return}
  const text=$("#verses").innerText;
  if(!text.trim()){toast("No hay texto de muestra en este capítulo.");return}
  speechSynthesis.cancel();
  const utterance=new SpeechSynthesisUtterance(text);
  utterance.lang="es-AR";utterance.rate=.88;
  speechSynthesis.speak(utterance);
});
let fontSize=19;
$("#font-up").addEventListener("click",()=>{fontSize=Math.min(28,fontSize+1);$("#verses").style.fontSize=fontSize+"px"});
$("#font-down").addEventListener("click",()=>{fontSize=Math.max(15,fontSize-1);$("#verses").style.fontSize=fontSize+"px"});
$("#theme-toggle").addEventListener("click",()=>{document.body.classList.toggle("dark");store.set("dark",document.body.classList.contains("dark"))});
if(store.get("dark",false))document.body.classList.add("dark");
refreshLibrary();

const searchable=[
  {term:"principio",ref:"Génesis 1:1",text:"En el principio crió Dios los cielos y la tierra."},
  {term:"dios",ref:"Génesis 1:1",text:"En el principio crió Dios los cielos y la tierra."},
  {term:"luz",ref:"Génesis 1:3",text:"Y dijo Dios: Sea la luz: y fué la luz."},
  {term:"amor",ref:"Juan 3:16",text:"Porque de tal manera amó Dios al mundo…"},
  {term:"juan 3:16",ref:"Juan 3:16",text:"Porque de tal manera amó Dios al mundo…"}
];
function search(){
  const q=$("#study-query").value.trim().toLocaleLowerCase("es");
  const target=$("#search-results");
  if(!q){target.innerHTML='<p class="muted">Escribí una palabra o referencia para buscar.</p>';return}
  const hits=searchable.filter(x=>x.term.includes(q)||x.text.toLocaleLowerCase("es").includes(q)||x.ref.toLocaleLowerCase("es").includes(q));
  target.innerHTML=hits.length?hits.map(h=>`<div class="result-item"><b>${h.ref}</b><p>${h.text}</p></div>`).join(""):'<p class="muted">No hay coincidencias en los datos de muestra. La búsqueda completa se incorporará con el índice bíblico.</p>';
}
$("#search-button").addEventListener("click",search);
$("#study-query").addEventListener("keydown",e=>{if(e.key==="Enter")search()});
$("#open-summary").addEventListener("click",()=>toast("La ficha completa de los 66 libros forma parte de la siguiente etapa."));
$("#today-label").textContent=new Intl.DateTimeFormat("es-AR",{weekday:"long",day:"numeric",month:"long"}).format(new Date()).toLocaleUpperCase("es-AR");

if("serviceWorker" in navigator && location.protocol!=="file:"){
  window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").then(()=>console.log("Lumen: service worker activo")).catch(console.warn));
}
function updateConnection(){
  const online=navigator.onLine;
  $("#connection").innerHTML=`<i style="background:${online?"#4eaa82":"#e58b75"}"></i><span>${online?"Conectado":"Modo sin conexión"}</span>`;
}
window.addEventListener("online",updateConnection);window.addEventListener("offline",updateConnection);updateConnection();
