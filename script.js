let listaActual=[];
let canalSeleccionado=null;

let favoritos=JSON.parse(localStorage.getItem("favoritos")||"[]");
let fuenteActual="JSON";

/* INDICADOR */
function actualizarFuente(nombre){

fuenteActual=nombre;

let div=document.getElementById("fuenteActiva");
if(!div) return;

div.innerText="📡 Fuente: "+nombre;

if(nombre==="JSON"){
div.style.background="linear-gradient(45deg,#00bcd4,#00ffcc)";
}
else if(nombre==="M3U"){
div.style.background="linear-gradient(45deg,#ff9800,#ffc107)";
}
else{
div.style.background="linear-gradient(45deg,#9c27b0,#e91e63)";
}
}

/* EPG */
const EPG_URL="https://iptv-org.github.io/epg/guides/es.xml";
let epgData={};

function normalizar(txt){
return txt.toLowerCase().replace(/\s+/g,"").replace(/hd|1080p|720p|\*+/g,"");
}

async function cargarEPG(){
try{
const res=await fetch(EPG_URL);
const texto=await res.text();
const xml=new DOMParser().parseFromString(texto,"text/xml");

xml.querySelectorAll("programme").forEach(p=>{
let canal=p.getAttribute("channel");
let titulo=p.querySelector("title")?.textContent;

if(!epgData[canal]) epgData[canal]=[];
epgData[canal].push(titulo);
});
}catch(e){
console.log("EPG error");
}
}

function obtenerEPG(nombre){
let n=normalizar(nombre);

for(let key in epgData){
let k=normalizar(key);
if(n.includes(k)||k.includes(n)){
return epgData[key][0];
}
}
return "";
}

/* JSON */
async function cargarJSON(archivo){

actualizarFuente("JSON");

try{
const res=await fetch(archivo);
const data=await res.json();

let categorias={};
listaActual=[];

let lista=data.hashes || data.canales || data;

lista.forEach(c=>{

let url=c.url || c.id || c.hash;
if(!url) return;

if(!url.startsWith("acestream://")){
url="acestream://"+url;
}

let canal={
nombre:c.nombre||c.title,
grupo:c.grupo||c.group||"Otros",
url,
logo:c.logo||""
};

listaActual.push(canal);

if(!categorias[canal.grupo]) categorias[canal.grupo]=[];
categorias[canal.grupo].push(canal);

});

mostrarCategorias(categorias);

}catch(e){
cargarLista("canales.m3u");
}
}

/* M3U */
async function cargarLista(archivo){

actualizarFuente("M3U");

const res=await fetch(archivo);
const texto=await res.text();

cargarListaDesdeTexto(texto);
}

function cargarListaDesdeTexto(texto){

let categorias={};
listaActual=[];

let lineas=texto.split("\n");

for(let i=0;i<lineas.length;i++){

let linea=lineas[i].trim();

if(linea.startsWith("#EXTINF")){

let nombre=linea.split(",")[1]||"Canal";
let grupo=linea.match(/group-title="([^"]+)"/)?.[1] || "Otros";
let logo=linea.match(/tvg-logo="([^"]+)"/)?.[1] || "";
let url=(lineas[i+1]||"").trim();

if(!url) continue;

if(url.includes("acestream")){
url=url.replace("http://","acestream://")
.replace("https://","acestream://");
}

let canal={nombre,grupo,url,logo};

listaActual.push(canal);

if(!categorias[grupo]) categorias[grupo]=[];
categorias[grupo].push(canal);
}
}

mostrarCategorias(categorias);
}

/* ARCHIVO LOCAL */
document.getElementById("fileInput")?.addEventListener("change",function(e){

let file=e.target.files[0];
if(!file) return;

let reader=new FileReader();

reader.onload=function(evt){

let texto=evt.target.result;

if(file.name.endsWith(".json")){
actualizarFuente("Archivo JSON");
procesarJSONLocal(JSON.parse(texto));
}else{
actualizarFuente("Archivo M3U");
cargarListaDesdeTexto(texto);
}
};

reader.readAsText(file);
});

/* JSON LOCAL */
function procesarJSONLocal(data){

let categorias={};
listaActual=[];

let lista=data.hashes || data.canales || data;

lista.forEach(c=>{

let url=c.url || c.id || c.hash;
if(!url) return;

if(!url.startsWith("acestream://")){
url="acestream://"+url;
}

let canal={
nombre:c.nombre||c.title||"Canal",
grupo:c.grupo||c.group||"Otros",
url,
logo:c.logo||""
};

listaActual.push(canal);

if(!categorias[canal.grupo]) categorias[canal.grupo]=[];
categorias[canal.grupo].push(canal);
});

mostrarCategorias(categorias);
}

/* UI NETFLIX */
function mostrarCategorias(categorias){

const cont=document.getElementById("contenido");
cont.innerHTML="";

for(let cat in categorias){

let fila=document.createElement("div");
fila.className="fila";

let titulo=document.createElement("h3");
titulo.innerText=cat;

let scroll=document.createElement("div");
scroll.className="scroll";

categorias[cat].forEach(canal=>{

let div=document.createElement("div");
div.className="canal";

let fav=favoritos.includes(canal.url)?"⭐ ":"";
let logo=canal.logo || "https://upload.wikimedia.org/wikipedia/commons/6/65/No-Image-Placeholder.svg";
let epg=obtenerEPG(canal.nombre);

div.innerHTML=`
<img src="${logo}">
<div>${fav}${canal.nombre}</div>
<div style="font-size:10px;color:#00ffcc">${epg}</div>
`;

div.onclick=()=>abrirAceStream(canal.url);

scroll.appendChild(div);
});

fila.appendChild(titulo);
fila.appendChild(scroll);
cont.appendChild(fila);
}

actualizarHero();
}

/* HERO */
function actualizarHero(){

if(listaActual.length===0) return;

let canal=listaActual[Math.floor(Math.random()*listaActual.length)];

let hero=document.getElementById("hero");

let fondo=canal.logo || "https://images.unsplash.com/photo-1593359677879-a4bb92f829d1";
let epg=obtenerEPG(canal.nombre);

hero.style.background=`url('${fondo}') center/cover`;

hero.innerHTML=`
<div class="heroContent">
<h2>${canal.nombre}</h2>
<p>${epg}</p>
<button onclick="abrirAceStream('${canal.url}')">▶ Ver ahora</button>
</div>
`;
}

/* ACESTREAM */
function abrirAceStream(url){
if(!url.startsWith("acestream://")){
url="acestream://"+url;
}
window.location.href=url;
}

/* BUSCAR */
function buscarCanal(){

let t=document.getElementById("buscador").value.toLowerCase();

let filtrados=listaActual.filter(c=>
c.nombre.toLowerCase().includes(t)
);

let categorias={};

filtrados.forEach(c=>{
if(!categorias[c.grupo]) categorias[c.grupo]=[];
categorias[c.grupo].push(c);
});

mostrarCategorias(categorias);
}

/* INIT */
cargarEPG();
cargarJSON("canales.json");