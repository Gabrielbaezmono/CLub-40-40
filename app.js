{
/* ====== Configuración ====== */
const SB_URL="https://zexnixfsmaqsoteeotkb.supabase.co";
const SB_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpleG5peGZzbWFxc290ZWVvdGtiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5NTYzOTIsImV4cCI6MjExMjUzMjM5Mn0.qg--UGlzX2GAJZHzttXugpPRdPVF_5q9i9sDfnurjKw";
const sb=supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true}});

const LOGO={grano:"img/grano.webp",sed:"img/sed.webp"},EMB="img/emblema.png";
const NM={grano:"Grano 40/40",sed:"Sed Point"};
const MET=["Efectivo","Tarjeta","Transferencia"];
const EST=["Recibido","En preparación","Listo","Entregado"];
const ROLES={dueno:"Administrador",gerente:"Gerente",caja:"Caja",mesero:"Mesero",cocina:"Cocina",barra:"Barra",pendiente:"Pendiente"};
const TABS={dueno:["personal","caja","ventas","admin","inv","equipo","prn"],gerente:["personal","caja","ventas","admin","inv","equipo","prn"],caja:["personal","caja","prn"],mesero:["personal"],cocina:["personal","prn"],barra:["personal","prn"]};
const TABN={personal:"Servicio",caja:"Caja",ventas:"Ventas",admin:"Menú",inv:"Inventario",equipo:"Equipo",prn:"Impresora"};

const $=s=>document.querySelector(s);
const $$=s=>document.querySelectorAll(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=n=>"$"+Number(n||0).toLocaleString("es-MX",{maximumFractionDigits:2});
const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const ts=x=>typeof x==="number"?x:new Date(x).getTime();
function toast(t){const b=$("#toastBox");b.innerHTML=`<div class="toast">${esc(t)}</div>`;clearTimeout(toast.h);toast.h=setTimeout(()=>b.innerHTML="",2800)}
function ago(t){const m=Math.floor((Date.now()-ts(t))/60000);return m<1?"ahora":m<60?`hace ${m} min`:`hace ${Math.floor(m/60)} h`}
const hora=t=>new Date(t).toLocaleTimeString("es-MX",{hour:"2-digit",minute:"2-digit"});
const fecha=t=>new Date(t).toLocaleDateString("es-MX",{day:"2-digit",month:"short",year:"numeric"});
function dayStart(d=new Date()){const x=new Date(d);x.setHours(0,0,0,0);return x.getTime()}
let MN={0:"Mostrador"};const mn=n=>MN[n]||(n>100?"Cancha "+(n-100):"Mesa "+n);
const errMsg=e=>(e&&(e.message||e.error_description))||"Error de conexión";
function sheet(html,after){$("#layer").innerHTML=`<div class="scrim"><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`;
  $("#layer .scrim").onclick=e=>{if(e.target.classList.contains("scrim")||e.target.closest("[data-close]"))close()};if(after)after()}
function close(){$("#layer").innerHTML=""}
document.addEventListener("keydown",e=>{if(e.key==="Escape")close()});
function show(id){["load","login","pend","mesa","personal","caja","ventas","admin","inv","equipo","prn"].forEach(v=>$("#v-"+v).classList.toggle("hide",v!==id));$("#dock").classList.toggle("hide",id!=="mesa")}

/* ====== Menú (compartido) ====== */
let menu={cats:[],items:[]};
async function loadMenu(){
  const [c,p]=await Promise.all([sb.from("categorias").select("*").order("orden"),sb.from("productos").select("*").order("orden")]);
  if(c.error||p.error)throw c.error||p.error;
  menu={cats:c.data,items:p.data.map(i=>({...i,desc:i.descr,var:i.variantes||[]}))};
}
function priceText(it){if(it.var&&it.var.length){const ps=it.var.map(v=>v.p).filter(p=>p!=null&&p!=="");if(!ps.length)return null;const mn=Math.min(...ps),mx=Math.max(...ps);return mn===mx?fmt(mn):`${fmt(mn)} – ${fmt(mx)}`}return it.precio==null?null:fmt(it.precio)}
const canOrder=it=>it.disp&&priceText(it)!==null;
function thumb(it,cls="thumb"){return it.img&&/^https:\/\//.test(it.img)?`<img class="${cls}" src="${esc(it.img)}" alt="" loading="lazy">`:`<div class="${cls} ph"><img src="${EMB}" alt=""></div>`}
function catsOf(n){const order=menu.cats.filter(c=>c.neg===n).map(c=>c.cat);menu.items.forEach(i=>{if(i.neg===n&&!order.includes(i.cat))order.push(i.cat)});return order}
const noteOf=(n,c)=>(menu.cats.find(x=>x.neg===n&&x.cat===c)||{}).nota||"";

/* ================================================================
   MODO CLIENTE (QR de la mesa: ?m=TOKEN)
   ================================================================ */
const TOKEN=new URLSearchParams(location.search).get("m");
const PREVIEW=new URLSearchParams(location.search).get("v")==="1";
let neg="grano",q="",cart=[],mesaInfo=null;
async function startCliente(){
  cart=ls.get("g40.cart."+TOKEN,[]);
  try{await loadMenu();await refreshMesa()}catch(e){show("load");$("#v-load p").textContent="No pudimos cargar la carta. Revisa tu conexión y vuelve a escanear el QR.";return}
  if(!mesaInfo){show("load");$("#v-load p").textContent="Este código QR ya no es válido. Pide ayuda a tu mesero.";return}
  show("mesa");renderMesa();
  if(PREVIEW){const b=document.createElement("div");b.className="pvbar";b.innerHTML=`<span>Vista de cliente · ${esc(mesaInfo.nombre||mn(mesaInfo.mesa))}</span><a class="btn gold" href="${esc(location.origin+location.pathname)}">← Volver al panel</a>`;document.body.prepend(b)}
  setInterval(refreshMesa,8000);
  sb.channel("menu").on("postgres_changes",{event:"*",schema:"public",table:"productos"},async()=>{await loadMenu();renderCarta()}).subscribe();
}
async function refreshMesa(){const {data,error}=await sb.rpc("mi_mesa",{p_token:TOKEN});if(error)return;mesaInfo=data;if(data){$("#mesaN").textContent=data.nombre||mn(data.mesa);renderTracks()}}
$$(".switch button").forEach(b=>b.onclick=()=>{neg=b.dataset.neg;$$(".switch button").forEach(x=>x.classList.toggle("on",x===b));renderMesa();window.scrollTo({top:0,behavior:"smooth"})});
$("#q").oninput=e=>{q=e.target.value.trim().toLowerCase();renderCarta()};
function renderMesa(){$("#heroImg").src=LOGO[neg];$("#heroImg").alt="Logotipo "+NM[neg];renderTracks();renderCarta();renderDock()}
function setTop(){document.documentElement.style.setProperty("--toph",($("#top").classList.contains("hide")?0:$("#top").offsetHeight)+"px")}
new ResizeObserver(setTop).observe($("#top"));
function renderCarta(){
  const match=i=>!q||(i.nom+" "+i.desc).toLowerCase().includes(q);let html="",chips="";
  catsOf(neg).forEach((c,ix)=>{const its=menu.items.filter(i=>i.neg===neg&&i.cat===c&&match(i));if(!its.length)return;
    chips+=`<button data-s="s${ix}">${esc(c)}</button>`;const n=noteOf(neg,c);
    html+=`<section class="sec" id="s${ix}"><h2>${esc(c)}</h2>${n?`<p class="cn">${esc(n)}</p>`:""}`+its.map(i=>{const pt=priceText(i);
      return `<article class="item${i.disp?"":" sold"}"><div><h3>${esc(i.nom)}</h3>${i.desc?`<p>${esc(i.desc)}</p>`:""}
      <div class="row"><span class="pr price${pt?"":" tbd"}">${pt?esc(pt):"Por definir"}</span>
      ${i.disp?`<button class="add" data-add="${esc(i.id)}" ${canOrder(i)?"":"disabled"}>+ Agregar</button>`:`<span class="muted" style="font-size:13px">Agotado</span>`}</div></div>${thumb(i)}</article>`}).join("")+`</section>`});
  $("#carta").innerHTML=html||`<p class="empty" style="margin:16px">Nada coincide con “${esc(q)}”.</p>`;
  $("#cats").innerHTML=chips;
  $$("#cats button").forEach(b=>b.onclick=()=>{document.getElementById(b.dataset.s).scrollIntoView({behavior:"smooth"});$$("#cats button").forEach(x=>x.classList.toggle("on",x===b))});
  $$("#carta [data-add]").forEach(b=>b.onclick=()=>openAdd(b.dataset.add));
}
function openAdd(id){const it=menu.items.find(i=>i.id===id);if(!it)return;let qty=1;const vs=(it.var||[]).filter(v=>v.p!=null&&v.p!=="");
  sheet(`<button class="x" data-close aria-label="Cerrar">×</button><h2>${esc(it.nom)}</h2>${it.desc?`<p class="muted">${esc(it.desc)}</p>`:""}
  ${vs.length?vs.map((v,k)=>`<label class="opt"><span><input type="radio" name="v" value="${k}" ${k?"":"checked"}> ${esc(v.n)}</span><b class="price" style="color:var(--gold)">${fmt(v.p)}</b></label>`).join(""):`<p class="price" style="color:var(--gold);font-weight:700;font-size:20px">${fmt(it.precio)}</p>`}
  <label class="fld"><span>${it.neg==="sed"?"Nota para la barra":"Nota para la cocina"} (opcional)</span><input id="nota" maxlength="80" placeholder="${it.neg==="sed"?"Ej.: bien fría, sin hielo, sin sal en el vaso":"Ej.: sin cebolla, salsa aparte"}"></label>
  <div class="foot" style="align-items:center"><div class="qty"><button id="qm" aria-label="Menos">−</button><b id="qv">1</b><button id="qp" aria-label="Más">+</button></div><button class="btn gold" id="okAdd">Agregar al pedido</button></div>`);
  $("#qm").onclick=()=>{qty=Math.max(1,qty-1);$("#qv").textContent=qty};$("#qp").onclick=()=>{qty=Math.min(20,qty+1);$("#qv").textContent=qty};
  $("#okAdd").onclick=()=>{let vn="",p=it.precio;if(vs.length){const k=+($("input[name=v]:checked")||{value:0}).value;vn=vs[k].n;p=vs[k].p}
    cart.push({id:it.id,neg:it.neg,nom:it.nom,vn,p:+p,qty,nota:$("#nota").value.trim()});ls.set("g40.cart."+TOKEN,cart);close();renderDock();toast(`${it.nom} agregado`)}}
const cartTotal=()=>cart.reduce((s,c)=>s+c.p*c.qty,0);
function renderDock(){const n=cart.reduce((s,c)=>s+c.qty,0);$("#cartN").textContent=n?`Pedido · ${n}`:"Tu pedido";$("#cartT").textContent=fmt(cartTotal())}
$("#btnCart").onclick=openCart;
function openCart(){
  if(!cart.length){sheet(`<button class="x" data-close>×</button><h2>Tu pedido</h2><p class="muted">Aún no agregas nada. Elige algo de la carta y aparecerá aquí.</p><div class="foot"><button class="btn ghost" data-close>Ver la carta</button></div>`);return}
  sheet(`<button class="x" data-close>×</button><h2>Tu pedido · ${mesaInfo?esc(mesaInfo.nombre||mn(mesaInfo.mesa)):""}</h2>`+cart.map((c,k)=>`<div class="cl"><div><b>${esc(c.nom)}</b><small>${esc([c.vn,NM[c.neg]].filter(Boolean).join(" · "))}${c.nota?" · "+esc(c.nota):""}</small></div>
    <div class="qty"><button data-m="${k}">−</button><b>${c.qty}</b><button data-p="${k}">+</button></div><span class="price">${fmt(c.p*c.qty)}</span></div>`).join("")+
    `<div class="tot"><span>Total</span><span class="price">${fmt(cartTotal())}</span></div><p class="muted" style="font-size:13px">Lo de Grano 40/40 va a cocina y lo de Sed Point a barra.</p>
    <div class="foot"><button class="btn ghost" data-close>Seguir viendo</button><button class="btn gold" id="send">Enviar pedido</button></div>`);
  $$("[data-m]").forEach(b=>b.onclick=()=>{const c=cart[+b.dataset.m];c.qty--;if(c.qty<1)cart.splice(+b.dataset.m,1);ls.set("g40.cart."+TOKEN,cart);renderDock();openCart()});
  $$("[data-p]").forEach(b=>b.onclick=()=>{cart[+b.dataset.p].qty++;ls.set("g40.cart."+TOKEN,cart);renderDock();openCart()});
  $("#send").onclick=async()=>{const b=$("#send");b.disabled=true;b.textContent="Enviando…";
    const {error}=await sb.rpc("crear_pedido",{p_token:TOKEN,p_items:cart.map(c=>({id:c.id,vn:c.vn,qty:c.qty,nota:c.nota}))});
    if(error){b.disabled=false;b.textContent="Enviar pedido";toast(error.message.includes("disponible")?"Algo de tu pedido se agotó. Revisa la carta.":errMsg(error));await loadMenu();renderCarta();return}
    cart=[];ls.set("g40.cart."+TOKEN,cart);close();await refreshMesa();renderMesa();toast("¡Pedido enviado! Síguelo aquí arriba.");window.scrollTo({top:0,behavior:"smooth"})};
}
function renderTracks(){if(!mesaInfo)return;const mine=(mesaInfo.pedidos||[]).filter(o=>o.est<3);
  $("#tracks").innerHTML=mine.map(o=>`<div class="track"><h3>Pedido ${NM[o.neg]} · ${o.items.reduce((s,c)=>s+c.qty,0)} productos</h3><p class="t">${esc(o.items.map(c=>c.qty+"× "+c.nom).join(", "))}</p>
  <div class="steps">${EST.map((e,k)=>`<span class="${k<=o.est?"on":""}">${e}</span>`).join("")}</div></div>`).join("")}
$("#btnCall").onclick=async()=>{if(mesaInfo&&(mesaInfo.llamados||[]).includes("mesero")){toast("Ya avisamos. Tu mesero va en camino.");return}
  const {error}=await sb.rpc("llamar",{p_token:TOKEN,p_tipo:"mesero"});if(error){toast(errMsg(error));return}await refreshMesa();toast("Listo, llamamos a tu mesero")};
$("#btnCuenta").onclick=()=>{const os=(mesaInfo&&mesaInfo.pedidos)||[];const items=os.flatMap(o=>o.items);const tot=items.reduce((a,c)=>a+c.p*c.qty,0);
  sheet(`<button class="x" data-close>×</button><h2>Tu cuenta</h2>`+(items.length?items.map(c=>`<div class="cl"><div><b>${c.qty}× ${esc(c.nom)}</b><small>${esc(c.vn||"")}</small></div><span></span><span class="price">${fmt(c.p*c.qty)}</span></div>`).join(""):`<p class="muted">Todavía no hay consumos en esta mesa.</p>`)+
  `<div class="tot"><span>Total</span><span class="price">${fmt(tot)}</span></div>${items.length?`<p style="font-weight:600;margin:0 0 4px">¿Cómo pagas?</p>
  <label class="opt"><span><input type="radio" name="pay" value="Efectivo" checked> Efectivo</span></label><label class="opt"><span><input type="radio" name="pay" value="Tarjeta"> Tarjeta (terminal a la mesa)</span></label><label class="opt"><span><input type="radio" name="pay" value="Transferencia"> Transferencia</span></label>
  <div class="foot"><button class="btn gold" id="askBill">Pedir la cuenta al mesero</button></div>`:""}`);
  if(items.length)$("#askBill").onclick=async()=>{const p=$("input[name=pay]:checked").value;const {error}=await sb.rpc("llamar",{p_token:TOKEN,p_tipo:"cuenta",p_pago:p});if(error){toast(errMsg(error));return}close();refreshMesa();toast("Listo, te llevamos la cuenta")}};

/* ================================================================
   MODO EQUIPO (sin token: login)
   ================================================================ */
let me=null,orders=[],calls=[],recibos=[],cortes=[],perfiles=[],mesas=[],area="all",aNeg="grano",aq="",vr="hoy",view="personal";
let signup=false;
$("#lToggle").onclick=()=>{signup=!signup;$("#fNom").classList.toggle("hide",!signup);$("#lBtn").textContent=signup?"Crear cuenta":"Entrar";$("#lToggle").textContent=signup?"Ya tengo cuenta":"¿Eres nuevo? Crea tu cuenta";$("#loginMsg").textContent=signup?"Crea tu cuenta; un administrador la autoriza.":"Entra con tu cuenta."};
$("#lEye").onclick=()=>{const i=$("#lPass"),on=i.type==="password";i.type=on?"text":"password";$("#lEye").setAttribute("aria-pressed",on);$("#lEye").setAttribute("aria-label",on?"Ocultar contraseña":"Mostrar contraseña");i.focus()};
$("#fLogin").onsubmit=async e=>{e.preventDefault();const b=$("#lBtn");b.disabled=true;
  const email=$("#lMail").value.trim(),password=$("#lPass").value;
  const r=signup?await sb.auth.signUp({email,password,options:{data:{nombre:$("#lNom").value.trim()},emailRedirectTo:location.origin+location.pathname}}):await sb.auth.signInWithPassword({email,password});
  b.disabled=false;
  if(r.error){toast(r.error.message.includes("Invalid login")?"Correo o contraseña incorrectos":r.error.message.includes("not confirmed")?"Confirma tu correo con el enlace que te llegó":errMsg(r.error));return}
  if(signup&&!r.data.session){const s2=await sb.auth.signInWithPassword({email,password});if(s2.error){$("#loginMsg").textContent="Cuenta creada. Toca “Ya tengo cuenta” y entra con tu correo y contraseña.";return}}
  startEquipo()};
document.addEventListener("click",async e=>{if(e.target.closest("[data-out]")){await sb.auth.signOut();location.reload()}});

async function startEquipo(){
  const {data:{session}}=await sb.auth.getSession();
  if(!session){show("login");return}
  const {data:p}=await sb.from("perfiles").select("*").eq("id",session.user.id).maybeSingle();
  if(!p||p.rol==="pendiente"||!p.activo){show("pend");return}
  me=p;if(p.rol==="cocina")area="grano";if(p.rol==="barra")area="sed";
  $("#top").classList.remove("hide");setTop();
  $("#who").innerHTML=`<b>${esc(p.nombre||p.email)}</b>${ROLES[p.rol]} · <button class="link" data-out style="font-size:12px">Salir</button>`;
  if(p.rol==="dueno"||p.rol==="gerente"){sb.from("mesas").select("num,token,activa").eq("activa",true).order("num").limit(1).then(({data})=>{if(data&&data[0]){const l=document.createElement("a");l.className="link";l.style.fontSize="12px";l.style.marginLeft="6px";l.href=location.origin+location.pathname+"?m="+data[0].token+"&v=1";l.textContent="Ver como cliente";$("#who").appendChild(l)}})}
  const tabs=TABS[p.rol];$("#tabs").innerHTML=tabs.map(t=>`<a href="#${t}" data-v="${t}">${TABN[t]}${t==="personal"?' <span id="badge"></span>':""}</a>`).join("");
  if(p.rol==="cocina"||p.rol==="barra")$("#area").classList.add("hide");
  try{await loadMenu();await loadNames();await loadServicio();if(["dueno","gerente","caja"].includes(p.rol))await loadCaja()}catch(e){toast(errMsg(e))}
  window.addEventListener("hashchange",route);route();prnBar();
  sb.channel("servicio")
    .on("postgres_changes",{event:"*",schema:"public",table:"pedidos"},ev=>{if(ev.eventType==="INSERT"){alertar("pedido",ev.new);autoPrint("pedidos",ev.new)}reload()})
    .on("postgres_changes",{event:"INSERT",schema:"public",table:"recibos"},ev=>{autoPrint("recibos",ev.new)})
    .on("postgres_changes",{event:"*",schema:"public",table:"llamados"},ev=>{if(ev.eventType==="INSERT")alertar("llamado",ev.new);reload()})
    .on("postgres_changes",{event:"*",schema:"public",table:"productos"},async()=>{await loadMenu();if(view==="admin")renderAdmin()})
    .subscribe(st=>{$("#netBox").innerHTML=st==="SUBSCRIBED"?"":(st==="CHANNEL_ERROR"||st==="TIMED_OUT")?'<div class="offline">Sin conexión en vivo. Reintentando…</div>':""});
  setInterval(()=>{if(view==="personal"||view==="caja")render()},30000);
}
let rT=null;function reload(){clearTimeout(rT);rT=setTimeout(async()=>{await loadServicio();if(["dueno","gerente","caja"].includes(me.rol))await loadCaja();render()},250)}
async function loadNames(){const {data}=await sb.from("mesas").select("num,nombre");(data||[]).forEach(m=>MN[m.num]=m.nombre||mn(m.num))}
async function loadServicio(){
  const since=new Date(Date.now()-12*3600e3).toISOString();
  const [o,l]=await Promise.all([sb.from("pedidos").select("*").or(`pagado.eq.false,creado.gte.${since}`).order("creado"),sb.from("llamados").select("*").order("creado")]);
  if(o.error)throw o.error;orders=o.data;calls=l.data||[];badge()}
async function loadCaja(){const {data,error}=await sb.from("recibos").select("*").gte("creado",new Date(dayStart()).toISOString()).order("folio");if(!error)recibos=data}
function route(){close();const tabs=TABS[me.rol];const v=location.hash.slice(1);view=tabs.includes(v)?v:tabs[0];
  show(view);$$("#tabs a").forEach(a=>a.classList.toggle("on",a.dataset.v===view));render()}
async function render(){if(!me)return;if(view==="personal")renderPersonal();else if(view==="caja")renderCaja();else if(view==="ventas")renderVentas();else if(view==="admin")renderAdmin();else if(view==="equipo")renderEquipo();else if(view==="inv")renderInv();else if(view==="prn")renderPrn();badge()}
function badge(){const b=$("#badge");if(!b)return;const n=calls.length+orders.filter(o=>o.est===0&&(area==="all"||o.neg===area)).length;b.innerHTML=n?`<span class="cnt" style="margin-left:6px">${n}</span>`:""}

/* ---- Avisos ---- */
let audioCtx=null;
$("#btnAvisos").onclick=async()=>{try{audioCtx=new (window.AudioContext||window.webkitAudioContext)();ding()}catch(e){}
  if("Notification" in window&&Notification.permission==="default"){try{await Notification.requestPermission()}catch(e){}}
  $("#avisoBox").innerHTML="Avisos activados en este dispositivo. Deja esta pantalla abierta.";ls.set("g40.avisos",1)};
function ding(){try{if(!audioCtx)return;const a=audioCtx,o=a.createOscillator(),g=a.createGain();o.frequency.value=880;g.gain.setValueAtTime(.2,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.6);o.connect(g).connect(a.destination);o.start();o.stop(a.currentTime+.6)}catch(e){}}
function alertar(tipo,row){
  const mine=tipo==="llamado"||area==="all"||row.neg===area;if(!mine)return;
  const txt=tipo==="llamado"?`${mn(row.mesa)} · ${row.tipo==="cuenta"?"pidió la cuenta":"llamó al mesero"}`:`${mn(row.mesa)} · nuevo pedido ${NM[row.neg]}`;
  ding();try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}
  toast(txt);try{if("Notification" in window&&Notification.permission==="granted"&&document.hidden)new Notification("40/40",{body:txt,icon:EMB,tag:row.id})}catch(e){}
}

/* ---- Servicio ---- */
$$("#area button").forEach(b=>b.onclick=()=>{area=b.dataset.a;$$("#area button").forEach(x=>x.classList.toggle("on",x===b));renderPersonal()});
function renderPersonal(){
  if(ls.get("g40.avisos",0)&&!audioCtx)$("#avisoBox").innerHTML='Toca <button class="link" id="btnAvisos2">aquí</button> para reactivar el sonido de los avisos.';
  const b2=$("#btnAvisos2");if(b2)b2.onclick=()=>$("#btnAvisos").onclick?.();
  $("#callN").textContent=calls.length;
  $("#calls").innerHTML=calls.length?calls.map(c=>`<div class="card alert"><div class="hd"><span class="m">${mn(c.mesa)}</span><span class="muted" style="font-size:13px">${ago(c.creado)}</span></div>
    <p style="margin:6px 0 8px;font-weight:600">${c.tipo==="cuenta"?`Pidió la cuenta${c.pago?" · "+esc(c.pago):""} · <span class="price">${fmt(c.total)}</span>`:"Llamó al mesero"}</p>
    <div class="acts">${c.tipo==="cuenta"&&TABS[me.rol].includes("caja")?`<a class="btn gold" href="#caja" style="text-decoration:none">Ir a cobrar</a>`:""}<button class="btn ${c.tipo==="cuenta"&&TABS[me.rol].includes("caja")?"ghost":"gold"}" data-done="${esc(c.id)}">Atendido</button></div></div>`).join(""):`<div class="empty">Sin llamados por ahora.</div>`;
  $$("[data-done]").forEach(b=>b.onclick=async()=>{b.disabled=true;const {error}=await sb.from("llamados").delete().eq("id",b.dataset.done);if(error)toast(errMsg(error));reload()});
  const act=orders.filter(o=>o.est<3&&(area==="all"||o.neg===area));
  $("#ordN").textContent=act.length;
  $("#orders").innerHTML=act.length?act.map(o=>`<div class="card${o.est===0?" alert":""}"><div class="hd"><span class="m">${mn(o.mesa)}</span><span class="pill ${o.neg}">${o.neg==="grano"?"Cocina · Grano":"Barra · Sed Point"}</span><span class="muted" style="font-size:13px">${ago(o.creado)}</span></div>
    <ul>${o.items.map(c=>`<li><b>${c.qty}×</b> ${esc(c.nom)}${c.vn?` <span>· ${esc(c.vn)}</span>`:""}${c.nota?` <span>· “${esc(c.nota)}”</span>`:""}</li>`).join("")}</ul>
    <div class="acts"><span class="pill">${EST[o.est]}</span><button class="btn ghost" data-prc="${esc(o.id)}">🖨 Comanda</button><button class="btn gold" data-adv="${esc(o.id)}" data-e="${o.est}">${o.est===0?"Empezar a preparar":o.est===1?"Marcar listo":"Entregado"}</button></div></div>`).join(""):`<div class="empty">No hay pedidos pendientes${area==="all"?"":" en esta área"}.</div>`;
  $$("[data-prc]").forEach(b=>b.onclick=()=>{const o=orders.find(x=>x.id===b.dataset.prc);if(o)imprimir("comanda",o)});
  $$("[data-adv]").forEach(b=>b.onclick=async()=>{b.disabled=true;const {error}=await sb.from("pedidos").update({est:+b.dataset.e+1}).eq("id",b.dataset.adv);if(error)toast(errMsg(error));reload()});
}

/* ---- Caja ---- */
const subOf=o=>o.items.reduce((a,c)=>a+c.p*c.qty,0);
function openAccounts(){const m=new Map();orders.filter(o=>!o.pagado).forEach(o=>{if(!m.has(o.mesa))m.set(o.mesa,[]);m.get(o.mesa).push(o)});return [...m.entries()].sort((a,b)=>a[0]-b[0])}
const vivos=rs=>rs.filter(x=>!x.cancelado);
function sumBy(all){const rs=vivos(all);const r={sub:0,prop:0,tot:0,n:rs.length,canc:all.length-rs.length,met:{}};MET.forEach(m=>r.met[m]={sub:0,prop:0,n:0});rs.forEach(x=>{const s=+x.sub,p=+x.prop;r.sub+=s;r.prop+=p;r.tot+=s+p;const k=r.met[x.met];if(k){k.sub+=s;k.prop+=p;k.n++}});return r}
function renderCaja(){const kb=$("#btnKick");if(kb){kb.classList.toggle("hide",!(PR.conf.cajon&&prnOk()));kb.onclick=abrirCajon}
  const acc=openAccounts();$("#openN").textContent=acc.length;
  $("#mesasOpen").innerHTML=acc.length?acc.map(([m,os])=>{const req=calls.find(c=>c.mesa===m&&c.tipo==="cuenta");const tot=os.reduce((s,o)=>s+subOf(o),0);const n=os.reduce((s,o)=>s+o.items.reduce((a,c)=>a+c.qty,0),0);
    return `<div class="mcard${req?" req":""}"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b style="font-size:18px">${mn(m)}</b>${req?`<span class="pill">Pidió cuenta${req.pago?" · "+esc(req.pago):""}</span>`:""}</div><span class="big price">${fmt(tot)}</span><span class="muted" style="font-size:13px">${n} productos · abierta ${ago(Math.min(...os.map(o=>ts(o.creado))))}</span><button class="btn gold" data-cobrar="${m}">Cobrar</button></div>`}).join(""):`<div class="empty">No hay cuentas abiertas.</div>`;
  $$("[data-cobrar]").forEach(b=>b.onclick=()=>openCobro(+b.dataset.cobrar));
  const s=sumBy(recibos);
  $("#cajaHoy").innerHTML=`<div class="card"><div style="display:flex;justify-content:space-between"><span class="muted">Ventas</span><b class="price">${fmt(s.sub)}</b></div><div style="display:flex;justify-content:space-between"><span class="muted">Propinas</span><b class="price">${fmt(s.prop)}</b></div><div style="display:flex;justify-content:space-between"><span class="muted">Recibos</span><b>${s.n}</b></div></div>`+
    MET.map(m=>`<div class="bar"><div class="l"><span>${m}</span><b class="price">${fmt(s.met[m].sub+s.met[m].prop)}</b></div><div class="t"><i style="width:${s.tot?((s.met[m].sub+s.met[m].prop)/s.tot*100):0}%"></i></div></div>`).join("")+
    (recibos.length?`<h3 style="font-family:Montserrat;font-size:14px;margin:16px 0 4px">Últimos recibos</h3>`+recibos.slice(-6).reverse().map(r=>`<div class="cl${r.cancelado?" canc":""}" style="cursor:pointer" data-rec="${r.folio}"><div><b>Folio ${r.folio} · ${mn(r.mesa)}</b><small>${hora(r.creado)} · ${esc(r.met)}${+r.prop?` · propina ${fmt(r.prop)}`:""}</small></div><span></span><span class="price">${fmt(r.total)}</span></div>`).join(""):"");
  $$("#cajaHoy [data-rec]").forEach(b=>b.onclick=()=>showTicket(recibos.find(r=>r.folio===+b.dataset.rec)));
}
function openCobro(m){const os=orders.filter(o=>o.mesa===m&&!o.pagado);if(!os.length)return;
  const items=os.flatMap(o=>o.items);const sub=items.reduce((a,c)=>a+c.p*c.qty,0);
  const req=calls.find(c=>c.mesa===m&&c.tipo==="cuenta");let met=req&&MET.includes(req.pago)?req.pago:"Efectivo",pct=0,otra=null;
  sheet(`<button class="x" data-close>×</button><h2>Cobrar · ${mn(m)}</h2>`+items.map(c=>`<div class="cl"><div><b>${c.qty}× ${esc(c.nom)}</b><small>${esc([c.vn,NM[c.neg]].filter(Boolean).join(" · "))}</small></div><span></span><span class="price">${fmt(c.p*c.qty)}</span></div>`).join("")+
  `<div class="tot" style="font-size:16px"><span>Subtotal</span><span class="price">${fmt(sub)}</span></div>
  <p style="font-weight:600;margin:6px 0">Método de pago</p><div class="chips" id="cMet">${MET.map(x=>`<button data-m="${x}" class="${x===met?"on":""}">${x}</button>`).join("")}</div>
  <p style="font-weight:600;margin:14px 0 6px">Propina</p><div class="chips" id="cPct">${[0,10,15,20].map(p=>`<button data-p="${p}" class="${p===0?"on":""}">${p?p+"%":"Sin propina"}</button>`).join("")}<button data-p="o">Otra</button></div>
  <label class="fld hide" id="otraF"><span>Monto de propina</span><input id="otra" inputmode="decimal" placeholder="Ej.: 50"></label>
  <label class="fld" id="recF"><span>Efectivo recibido (para calcular cambio)</span><input id="recib" inputmode="decimal" placeholder="Opcional"></label><p class="muted" id="cambio" style="margin:0"></p>
  <div class="tot"><span>Total a cobrar</span><span class="price" id="cTot"></span></div>
  <div class="foot"><button class="btn gold" id="okCobro">Cobrar</button></div>`);
  const prop=()=>otra!=null?otra:Math.round(sub*pct/100);
  const upd=()=>{const t=sub+prop();$("#cTot").textContent=fmt(t);$("#okCobro").textContent=`Cobrar ${fmt(t)} · ${met}`;$("#recF").classList.toggle("hide",met!=="Efectivo");
    const r=parseFloat(($("#recib").value||"").replace(/[$,]/g,""));$("#cambio").textContent=met==="Efectivo"&&r?(r>=t?`Cambio: ${fmt(r-t)}`:`Faltan ${fmt(t-r)}`):""};
  $$("#cMet button").forEach(b=>b.onclick=()=>{met=b.dataset.m;$$("#cMet button").forEach(x=>x.classList.toggle("on",x===b));upd()});
  $$("#cPct button").forEach(b=>b.onclick=()=>{$$("#cPct button").forEach(x=>x.classList.toggle("on",x===b));if(b.dataset.p==="o"){$("#otraF").classList.remove("hide");otra=parseFloat($("#otra").value)||0;$("#otra").focus()}else{$("#otraF").classList.add("hide");otra=null;pct=+b.dataset.p}upd()});
  $("#otra").oninput=()=>{otra=parseFloat($("#otra").value.replace(/[$,]/g,""))||0;upd()};$("#recib").oninput=upd;upd();
  $("#okCobro").onclick=async()=>{const b=$("#okCobro");b.disabled=true;const {data:folio,error}=await sb.rpc("cobrar",{p_mesa:m,p_met:met,p_prop:prop()});
    if(error){b.disabled=false;toast(errMsg(error));return}
    await loadCaja();await loadServicio();const r=recibos.find(x=>x.folio===folio);render();if(r)showTicket(r);else{close();toast("Cobrado · folio "+folio)}}}
function showTicket(r){if(!r)return;sheet(`<button class="x" data-close>×</button><h2>Recibo</h2>${r.cancelado?`<div class="banner" style="background:var(--warn);color:var(--negro)"><b>Cancelado</b> · ${esc(r.cancelado_motivo||"")}${r.cancelado_at?" · "+fecha(r.cancelado_at)+" "+hora(r.cancelado_at):""}</div>`:""}<div class="tk"><h3>40/40</h3><p style="text-align:center;margin:2px 0 8px;font-size:12px">Grano 40/40 · Sed Point</p>
  <div class="r"><span>Folio ${r.folio}</span><span>${mn(r.mesa)}</span></div><div class="r"><span>${fecha(r.creado)}</span><span>${hora(r.creado)}</span></div><hr>`+
  r.items.map(c=>`<div class="r"><span>${c.qty}× ${esc(c.nom)}${c.vn?" ("+esc(c.vn)+")":""}</span><span class="price">${fmt(c.p*c.qty)}</span></div>`).join("")+
  `<hr><div class="r"><span>Subtotal</span><span class="price">${fmt(r.sub)}</span></div><div class="r"><span>Propina</span><span class="price">${fmt(r.prop)}</span></div><div class="r" style="font-weight:700;font-size:16px"><span>Total</span><span class="price">${fmt(r.total)}</span></div><div class="r"><span>Pago</span><span>${esc(r.met)}</span></div></div>
  <div class="foot">${!r.cancelado&&me&&["dueno","gerente"].includes(me.rol)?`<button class="btn ghost" id="tkCan" style="color:var(--warn)">Cancelar recibo</button>`:""}<button class="btn ghost" id="tkPrint">🖨 Imprimir</button><button class="btn gold" data-close>Listo</button></div>`);$("#tkPrint").onclick=()=>imprimir("ticket",r);const tc=$("#tkCan");if(tc)tc.onclick=()=>cancelarRecibo(r)}
function cancelarRecibo(r){sheet(`<button class="x" data-close>×</button><h2>Cancelar folio ${r.folio}</h2><p class="muted">${mn(r.mesa)} · ${fmt(r.total)} · ${esc(r.met)}. Se resta de las ventas y del corte, el inventario regresa, y el recibo queda visible como cancelado.</p>
  <label class="fld"><span>Motivo (obligatorio)</span><input id="canM" maxlength="200" placeholder="Ej.: cobro de prueba, se cobró dos veces"></label>
  <div class="foot"><button class="btn ghost" data-close>No cancelar</button><button class="btn gold" id="canOk" style="background:var(--warn)">Cancelar recibo</button></div>`);
  $("#canOk").onclick=async()=>{const m=$("#canM").value.trim();if(m.length<3){toast("Escribe el motivo");return}const b=$("#canOk");b.disabled=true;
    const {error}=await sb.rpc("cancelar_recibo",{p_folio:r.folio,p_motivo:m});if(error){b.disabled=false;toast(errMsg(error));return}
    close();toast("Folio "+r.folio+" cancelado");await loadCaja();render()}}

/* ---- Ventas ---- */
$$("#vr button").forEach(b=>b.onclick=()=>{vr=b.dataset.r;$$("#vr button").forEach(x=>x.classList.toggle("on",x===b));renderVentas()});
function rangeOf(r){const h=dayStart(),D=864e5,now=new Date();
  if(r==="hoy")return[h,null,"Hoy"];if(r==="ayer")return[h-D,h,"Ayer"];if(r==="7d")return[h-6*D,null,"Últimos 7 días"];
  if(r==="mes")return[new Date(now.getFullYear(),now.getMonth(),1).getTime(),null,"Este mes"];return[0,null,"Todo"]}
async function fetchRange(){const[a,b]=rangeOf(vr);let qq=sb.from("recibos").select("*").gte("creado",new Date(a).toISOString()).order("folio");if(b)qq=qq.lt("creado",new Date(b).toISOString());
  const [r,c]=await Promise.all([qq.limit(5000),sb.from("cortes").select("*").order("n")]);if(r.error)throw r.error;cortes=c.data||[];return r.data}
async function renderVentas(){let rs;try{rs=await fetchRange()}catch(e){$("#ventasBody").innerHTML=`<div class="empty">${esc(errMsg(e))}</div>`;return}
  const s=sumBy(rs),byNeg={grano:0,sed:0},prod=new Map();
  vivos(rs).forEach(r=>r.items.forEach(c=>{byNeg[c.neg]=(byNeg[c.neg]||0)+c.p*c.qty;const k=c.nom+(c.vn?" · "+c.vn:"");const x=prod.get(k)||{q:0,v:0};x.q+=c.qty;x.v+=c.p*c.qty;prod.set(k,x)}));
  const top=[...prod.entries()].sort((a,b)=>b[1].v-a[1].v).slice(0,10);const mx=top.length?top[0][1].v:1;const negT=byNeg.grano+byNeg.sed||1;
  $("#ventasBody").innerHTML=`<div class="kpis"><div class="kpi"><span>Ventas (sin propina)</span><b class="price">${fmt(s.sub)}</b></div><div class="kpi"><span>Propinas</span><b class="price">${fmt(s.prop)}</b></div><div class="kpi"><span>Recibos${s.canc?` · ${s.canc} cancelado${s.canc>1?"s":""}`:""}</span><b>${s.n}</b></div><div class="kpi"><span>Ticket promedio</span><b class="price">${fmt(s.n?Math.round(s.sub/s.n):0)}</b></div></div>
  <div class="grid2"><section><h2 style="font-size:24px">Por método de pago</h2><table><thead><tr><th>Método</th><th class="n">Recibos</th><th class="n">Ventas</th><th class="n">Propinas</th><th class="n">Total</th></tr></thead><tbody>${MET.map(m=>{const x=s.met[m];return `<tr><td>${m}</td><td class="n">${x.n}</td><td class="n">${fmt(x.sub)}</td><td class="n">${fmt(x.prop)}</td><td class="n"><b>${fmt(x.sub+x.prop)}</b></td></tr>`}).join("")}<tr><td><b>Total</b></td><td class="n"><b>${s.n}</b></td><td class="n"><b>${fmt(s.sub)}</b></td><td class="n"><b>${fmt(s.prop)}</b></td><td class="n"><b>${fmt(s.tot)}</b></td></tr></tbody></table>
    <h2 style="font-size:24px;margin-top:22px">Por negocio</h2>${["grano","sed"].map(n=>`<div class="bar"><div class="l"><span>${NM[n]}</span><b class="price">${fmt(byNeg[n])} <small>${Math.round(byNeg[n]/negT*100)}%</small></b></div><div class="t"><i style="width:${byNeg[n]/negT*100}%"></i></div></div>`).join("")}</section>
  <section><h2 style="font-size:24px">Lo más vendido</h2>${top.length?top.map(([k,x])=>`<div class="bar"><div class="l"><span>${esc(k)} <small>× ${x.q}</small></span><b class="price">${fmt(x.v)}</b></div><div class="t"><i style="width:${x.v/mx*100}%"></i></div></div>`).join(""):`<div class="empty">Sin ventas en este periodo.</div>`}</section></div>
  <section class="vsec"><h2>Recibos <span class="cnt">${rs.length}</span></h2>${rs.length?`<div class="scroll"><table class="stack"><thead><tr><th>Folio</th><th>Fecha</th><th>Mesa</th><th>Método</th><th class="n">Ventas</th><th class="n">Propina</th><th class="n">Total</th></tr></thead><tbody>${rs.slice().reverse().slice(0,300).map(r=>`<tr class="click" data-rec="${r.folio}" ${r.cancelado?'style="opacity:.5;text-decoration:line-through"':""}><td>${r.folio}</td><td>${fecha(r.creado)} ${hora(r.creado)}</td><td>${mn(r.mesa)}</td><td>${esc(r.met)}</td><td class="n">${fmt(r.sub)}</td><td class="n">${fmt(r.prop)}</td><td class="n"><b>${fmt(r.total)}</b></td></tr>`).join("")}</tbody></table></div>`:`<div class="empty">Aún no hay recibos en este periodo.</div>`}</section>
  <section class="vsec"><h2>Cortes de caja <span class="cnt">${cortes.length}</span></h2>${cortes.length?`<div class="scroll"><table class="stack"><thead><tr><th>Corte</th><th>Desde</th><th>Hasta</th><th class="n">Recibos</th><th class="n">Ventas</th><th class="n">Propinas</th><th class="n">Efectivo esperado</th><th class="n">Contado</th><th class="n">Diferencia</th></tr></thead><tbody>${cortes.slice().reverse().map(c=>`<tr><td>${c.n}</td><td>${fecha(c.desde)} ${hora(c.desde)}</td><td>${fecha(c.hasta)} ${hora(c.hasta)}</td><td class="n">${c.recibos}</td><td class="n">${fmt(c.sub)}</td><td class="n">${fmt(c.prop)}</td><td class="n">${fmt(c.ef_esp)}</td><td class="n">${c.ef_cont==null?"—":fmt(c.ef_cont)}</td><td class="n" style="color:${+c.dif<0?"var(--warn)":"inherit"}">${c.ef_cont==null?"—":fmt(c.dif)}</td></tr>`).join("")}</tbody></table></div>`:`<div class="empty">Todavía no hay cortes. Usa “Hacer corte de caja” al cerrar el turno.</div>`}</section>`;
  $$("#ventasBody [data-rec]").forEach(b=>b.onclick=()=>showTicket(rs.find(r=>r.folio===+b.dataset.rec)));
  renderVentas.last={rs,s};
}
async function openCorte(){const c=await sb.from("cortes").select("hasta").order("n",{ascending:false}).limit(1);const last=c.data&&c.data[0]?c.data[0].hasta:null;
  let qq=sb.from("recibos").select("*").order("folio");if(last)qq=qq.gt("creado",last);const {data:rs,error}=await qq.limit(5000);if(error){toast(errMsg(error));return}
  const s=sumBy(rs),desde=last||(rs[0]?rs[0].creado:new Date().toISOString()),ef=s.met.Efectivo,efEsp=ef.sub+ef.prop;
  sheet(`<button class="x" data-close>×</button><h2>Corte de caja</h2><p class="muted">Desde ${fecha(desde)} ${hora(desde)} hasta ahora · ${s.n} recibos</p>`+
  MET.map(m=>`<div class="cl"><div><b>${m}</b><small>${s.met[m].n} recibos · propinas ${fmt(s.met[m].prop)}</small></div><span></span><span class="price">${fmt(s.met[m].sub+s.met[m].prop)}</span></div>`).join("")+
  `<div class="tot"><span>Total</span><span class="price">${fmt(s.tot)}</span></div><div class="tot" style="font-size:16px"><span>Efectivo que debe haber en caja</span><span class="price">${fmt(efEsp)}</span></div>
  <label class="fld"><span>Efectivo contado</span><input id="efc" inputmode="decimal" placeholder="Opcional"></label><p id="dif" class="muted" style="margin:0"></p>
  <div class="foot"><button class="btn ghost" data-close>Cancelar</button><button class="btn gold" id="okCorte" ${s.n?"":"disabled"}>Guardar corte</button></div>`);
  $("#efc").oninput=()=>{const v=parseFloat($("#efc").value.replace(/[$,]/g,""));$("#dif").textContent=isNaN(v)?"":(v-efEsp===0?"Cuadra exacto":`Diferencia: ${fmt(v-efEsp)}`)};
  $("#okCorte").onclick=async()=>{const v=parseFloat($("#efc").value.replace(/[$,]/g,""));const row={desde,hasta:new Date().toISOString(),recibos:s.n,sub:s.sub,prop:s.prop,tot:s.tot,met:Object.fromEntries(MET.map(m=>[m,s.met[m].sub+s.met[m].prop])),ef_esp:efEsp,ef_cont:isNaN(v)?null:v,dif:isNaN(v)?null:v-efEsp,hecho_por:me.id};
    const {data:cr,error:e2}=await sb.from("cortes").insert(row).select().single();if(e2){toast(errMsg(e2));return}close();toast("Corte guardado");if(PR.conf.cortes&&prnOk())prnDo("corte",cr);else sheet(`<button class="x" data-close>×</button><h2>Corte guardado</h2><p class="muted">¿Quieres imprimirlo para firmarlo?</p><div class="foot"><button class="btn ghost" data-close>No</button><button class="btn gold" id="cPr">🖨 Imprimir corte</button></div>`,()=>{$("#cPr").onclick=()=>{imprimir("corte",cr);close()}});render()}}
$("#btnCorte").onclick=openCorte;$("#btnCorte2").onclick=openCorte;
function needX(){if(window.XLSX)return true;toast("La herramienta de Excel aún está cargando. Intenta en unos segundos.");return false}
function saveXlsx(wb,name){XLSX.writeFile(wb,name)}
const stamp=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
$("#btnExpV").onclick=async()=>{if(!needX())return;let rs;try{rs=await fetchRange()}catch(e){toast(errMsg(e));return}const s=sumBy(rs),[,,lab]=rangeOf(vr);const wb=XLSX.utils.book_new();
  const add=(n,rows,w)=>{const ws=XLSX.utils.aoa_to_sheet(rows);if(w)ws["!cols"]=w.map(x=>({wch:x}));XLSX.utils.book_append_sheet(wb,ws,n)};
  add("Resumen",[["Periodo",lab],["Generado",fecha(Date.now())+" "+hora(Date.now())],[],["Ventas (sin propina)",s.sub],["Propinas",s.prop],["Total cobrado",s.tot],["Recibos",s.n],["Ticket promedio",s.n?Math.round(s.sub/s.n):0],[],["Método","Recibos","Ventas","Propinas","Total"],...MET.map(m=>[m,s.met[m].n,s.met[m].sub,s.met[m].prop,s.met[m].sub+s.met[m].prop])],[24,14,12,12,12]);
  add("Recibos",[["Folio","Fecha","Hora","Mesa","Método","Ventas","Propina","Total","Estado","Motivo de cancelación"],...rs.map(r=>[r.folio,fecha(r.creado),hora(r.creado),mn(r.mesa),r.met,r.cancelado?0:+r.sub,r.cancelado?0:+r.prop,r.cancelado?0:+r.total,r.cancelado?"Cancelado":"Pagado",r.cancelado_motivo||""])],[7,14,8,6,14,10,10,10]);
  add("Detalle",[["Folio","Fecha","Negocio","Producto","Variante","Cantidad","Precio","Importe"],...vivos(rs).flatMap(r=>r.items.map(c=>[r.folio,fecha(r.creado),NM[c.neg],c.nom,c.vn||"",c.qty,+c.p,c.p*c.qty]))],[7,14,14,34,14,9,9,10]);
  add("Cortes",[["Corte","Desde","Hasta","Recibos","Efectivo","Tarjeta","Transferencia","Ventas","Propinas","Total","Efectivo esperado","Efectivo contado","Diferencia"],...cortes.map(c=>[c.n,fecha(c.desde)+" "+hora(c.desde),fecha(c.hasta)+" "+hora(c.hasta),c.recibos,+c.met.Efectivo,+c.met.Tarjeta,+c.met.Transferencia,+c.sub,+c.prop,+c.tot,+c.ef_esp,c.ef_cont==null?"":+c.ef_cont,c.dif==null?"":+c.dif])],[7,20,20,9,11,11,13,11,10,11,16,15,11]);
  const dd=new Map(),hh=new Map(),pp=new Map();vivos(rs).forEach(r=>{const d=new Date(r.creado),k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    const a=dd.get(k)||{n:0,s:0,p:0,e:0,t:0,x:0};a.n++;a.s+=+r.sub;a.p+=+r.prop;if(r.met==="Efectivo")a.e+=+r.total;else if(r.met==="Tarjeta")a.t+=+r.total;else a.x+=+r.total;dd.set(k,a);
    const h=d.getHours(),b=hh.get(h)||{n:0,s:0};b.n++;b.s+=+r.sub;hh.set(h,b);
    const u=r.cobro_por||"",c=pp.get(u)||{n:0,p:0};c.n++;c.p+=+r.prop;pp.set(u,c)});
  add("Por día",[["Fecha","Recibos","Ventas","Propinas","Efectivo","Tarjeta","Transferencia","Ticket promedio"],...[...dd.entries()].sort().map(([k,a])=>[k,a.n,a.s,a.p,a.e,a.t,a.x,Math.round(a.s/a.n)])],[12,9,11,10,11,11,13,15]);
  add("Por hora",[["Hora","Recibos","Ventas"],...[...hh.entries()].sort((a,b)=>a[0]-b[0]).map(([h,b])=>[`${String(h).padStart(2,"0")}:00`,b.n,b.s])],[8,9,11]);
  let names={};try{const pf=await sb.from("perfiles").select("id,nombre,email");(pf.data||[]).forEach(p=>names[p.id]=p.nombre||p.email)}catch(e){}
  add("Propinas por quien cobró",[["Cobró","Recibos","Propinas"],...[...pp.entries()].map(([u,c])=>[names[u]||"—",c.n,c.p])],[24,9,10]);
  try{const[a0,b0]=rangeOf(vr);let pq=sb.from("pedidos").select("*").gte("creado",new Date(a0).toISOString()).order("creado");if(b0)pq=pq.lt("creado",new Date(b0).toISOString());const {data:ps}=await pq.limit(10000);
    const mins=(x,y)=>x&&y?Math.round((ts(y)-ts(x))/6000)/10:"";
    add("Tiempos de servicio",[["Fecha","Hora","Lugar","Área","Productos","Espera para empezar (min)","Preparación (min)","Total hasta listo (min)","Hasta entregado (min)","Folio"],...(ps||[]).map(o=>[fecha(o.creado),hora(o.creado),mn(o.mesa),o.neg==="grano"?"Cocina":"Barra",o.items.map(c=>c.qty+"× "+c.nom).join(", "),mins(o.creado,o.preparando),mins(o.preparando,o.listo),mins(o.creado,o.listo),mins(o.creado,o.entregado),o.folio||""])],[12,7,10,8,44,14,12,14,14,7])}catch(e){}
  saveXlsx(wb,`Ventas 40-40 ${lab} ${stamp()}.xlsx`)};

/* ---- Menú (admin) ---- */
$$("#aNeg button").forEach(b=>b.onclick=()=>{aNeg=b.dataset.n;$$("#aNeg button").forEach(x=>x.classList.toggle("on",x===b));renderAdmin()});
$("#aq").oninput=e=>{aq=e.target.value.trim().toLowerCase();renderAdmin()};
function renderAdmin(){
  const all=menu.items.filter(i=>i.neg===aNeg);
  $("#stats").innerHTML=`<span><b>${all.length}</b> productos</span><span><b>${all.filter(i=>priceText(i)===null).length}</b> sin precio</span><span><b>${all.filter(i=>!i.disp).length}</b> agotados</span><span><b>${all.filter(i=>i.img).length}</b> con foto</span>`;
  let h="";catsOf(aNeg).forEach(c=>{const its=all.filter(i=>i.cat===c&&(!aq||(i.nom+" "+i.desc).toLowerCase().includes(aq)));if(!its.length)return;
    h+=`<div class="acat"><h2>${esc(c)}</h2><button data-note="${esc(c)}">${noteOf(aNeg,c)?"Editar nota":"Agregar nota"}</button></div>`+
    its.map(i=>{const pt=priceText(i);return `<div class="arow">${thumb(i)}<div style="cursor:pointer" data-edit="${esc(i.id)}"><b>${esc(i.nom)}</b><small>${esc(i.desc||(i.var.length?i.var.map(v=>v.n).join(" · "):"Sin descripción"))}</small></div>
    <span class="price${pt?"":" muted"}" data-edit="${esc(i.id)}" style="cursor:pointer">${pt?esc(pt):"Por definir"}</span><button class="tog${i.disp?" on":""}" data-tog="${esc(i.id)}" aria-label="Disponible" title="${i.disp?"Disponible":"Agotado"}"></button></div>`}).join("")});
  $("#alist").innerHTML=h||`<div class="empty">No hay productos${aq?" que coincidan":""}.</div>`;
  $$("[data-edit]").forEach(b=>b.onclick=()=>openEdit(b.dataset.edit));
  $$("[data-tog]").forEach(b=>b.onclick=async()=>{const i=menu.items.find(x=>x.id===b.dataset.tog);const {error}=await sb.from("productos").update({disp:!i.disp,actualizado:new Date().toISOString()}).eq("id",i.id);if(error){toast(errMsg(error));return}i.disp=!i.disp;renderAdmin();toast(i.disp?`${i.nom}: disponible`:`${i.nom}: agotado`)});
  $$("[data-note]").forEach(b=>b.onclick=()=>openNote(b.dataset.note));
}
function openNote(c){sheet(`<button class="x" data-close>×</button><h2>${esc(c)}</h2><label class="fld"><span>Nota bajo el título (horario, qué incluye…)</span><textarea id="nt">${esc(noteOf(aNeg,c))}</textarea></label><div class="foot"><button class="btn gold" id="svN">Guardar</button></div>`);
  $("#svN").onclick=async()=>{const {error}=await sb.from("categorias").upsert({neg:aNeg,cat:c,nota:$("#nt").value.trim(),orden:menu.cats.length},{onConflict:"neg,cat"});if(error){toast(errMsg(error));return}await loadMenu();close();renderAdmin()}}
const varToText=v=>v.map(x=>`${x.n} = ${x.p??""}`).join("\n");
function parseVar(t){return String(t||"").split(/[;\n]/).map(s=>s.trim()).filter(Boolean).map(s=>{const m=s.match(/^(.*?)[=:]\s*\$?\s*([\d.,]*)\s*$/);if(!m)return{n:s,p:null};const p=m[2].replace(/,/g,"");return{n:m[1].trim(),p:p===""?null:+p}}).filter(v=>v.n)}
function newId(n,used){let k=1,id;do{id=(n==="grano"?"G":"S")+String(k++).padStart(3,"0")}while(used.has(id));used.add(id);return id}
function shrink(file){return new Promise((res,rej)=>{const r=new FileReader();r.onerror=rej;r.onload=()=>{const im=new Image();im.onerror=rej;im.onload=()=>{const S=640,side=Math.min(im.width,im.height),cw=Math.min(S,side),c=document.createElement("canvas");c.width=c.height=cw;c.getContext("2d").drawImage(im,(im.width-side)/2,(im.height-side)/2,side,side,0,0,cw,cw);c.toBlob(b=>b?res(b):rej(),"image/jpeg",.8)};im.src=r.result};r.readAsDataURL(file)})}
async function ensureCat(n,c){if(!menu.cats.some(x=>x.neg===n&&x.cat===c)){await sb.from("categorias").upsert({neg:n,cat:c,nota:"",orden:menu.cats.length},{onConflict:"neg,cat"})}}
function openEdit(id){const isNew=!id;const src=isNew?{id:"",neg:aNeg,cat:catsOf(aNeg)[0]||"",nom:"",desc:"",precio:null,var:[],disp:true,img:""}:menu.items.find(i=>i.id===id);const it={...src,var:[...(src.var||[])]};let blob=null;
  const allCats=[...new Set(menu.items.map(i=>i.cat).concat(menu.cats.map(c=>c.cat)))];
  sheet(`<button class="x" data-close>×</button><h2>${isNew?"Nuevo producto":"Editar producto"}</h2>
  <div class="imgbox"><span id="eImg">${thumb(it)}</span><div><label class="btn ghost" style="cursor:pointer">Subir foto<input type="file" id="eFile" accept="image/*" class="hide"></label> <button class="btn ghost" id="eDelImg" ${it.img?"":"disabled"}>Quitar</button></div></div>
  <div class="two"><label class="fld"><span>Negocio</span><select id="eNeg"><option value="grano">Grano 40/40</option><option value="sed">Sed Point</option></select></label>
  <label class="fld"><span>Categoría</span><input id="eCat" list="catL" value="${esc(it.cat)}"><datalist id="catL">${allCats.map(c=>`<option value="${esc(c)}">`).join("")}</datalist></label></div>
  <label class="fld"><span>Nombre</span><input id="eNom" value="${esc(it.nom)}" maxlength="80"></label>
  <label class="fld"><span>Descripción</span><textarea id="eDesc" maxlength="200">${esc(it.desc)}</textarea></label>
  <label class="fld"><span>Precio (vacío = Por definir)</span><input id="ePre" inputmode="decimal" value="${it.precio??""}" placeholder="Ej.: 95"></label>
  <label class="fld"><span>Variantes con su precio, una por línea (opcional)</span><textarea id="eVar" placeholder="Huevo = 79&#10;Longaniza = 89&#10;Bistec = 99">${esc(varToText(it.var))}</textarea></label>
  <label class="opt"><span>Disponible</span><input type="checkbox" id="eDisp" ${it.disp?"checked":""}></label>
  <div class="recbox"><p style="font-weight:600;margin:14px 0 2px">Insumos que descuenta del inventario</p><p class="muted" style="font-size:13px;margin:0 0 6px">Cuánto se usa por cada uno vendido. "Siempre" aplica a todas las opciones.</p><div id="recRows"><p class="muted" style="font-size:13px">Cargando…</p></div><button class="link" id="recAdd" type="button">+ Agregar insumo</button></div>
  <div class="foot">${isNew?"":`<button class="btn ghost" id="eDel" style="color:var(--warn)">Eliminar</button>`}<button class="btn gold" id="eSave">Guardar</button></div>`);
  $("#eNeg").value=it.neg;
  let rec=[];const recUI=()=>recRowsUI(rec,parseVar($("#eVar").value));
  (async()=>{await loadInsumos();if(!isNew){const {data}=await sb.from("recetas").select("*").eq("producto_id",it.id);rec=(data||[]).map(r=>({v:r.variante,i:r.insumo_id,c:+r.cantidad}))}recUI()})();
  $("#recAdd").onclick=()=>{recRead(rec);rec.push({v:"",i:null,c:1});recUI()};
  $("#eVar").addEventListener("change",()=>{recRead(rec);recUI()});
  $("#eFile").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{blob=await shrink(f);$("#eImg").innerHTML=`<img class="thumb" src="${URL.createObjectURL(blob)}" alt="">`;$("#eDelImg").disabled=false}catch(err){toast("No pude leer esa imagen")}};
  $("#eDelImg").onclick=()=>{it.img="";blob=null;$("#eImg").innerHTML=thumb(it);$("#eDelImg").disabled=true};
  if(!isNew)$("#eDel").onclick=async()=>{const b=$("#eDel");if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Toca otra vez para eliminar";return}
    const {error}=await sb.from("productos").delete().eq("id",it.id);if(error){toast(errMsg(error));return}await loadMenu();close();renderAdmin();toast("Producto eliminado")};
  $("#eSave").onclick=async()=>{const nom=$("#eNom").value.trim();if(!nom){toast("Ponle nombre al producto");return}const b=$("#eSave");b.disabled=true;b.textContent="Guardando…";
    const pr=$("#ePre").value.replace(/[$,\s]/g,"");
    Object.assign(it,{neg:$("#eNeg").value,cat:$("#eCat").value.trim()||"Sin categoría",nom,desc:$("#eDesc").value.trim(),precio:pr===""||isNaN(+pr)?null:+pr,var:parseVar($("#eVar").value),disp:$("#eDisp").checked});
    if(isNew)it.id=newId(it.neg,new Set(menu.items.map(i=>i.id)));
    if(blob){const path=`${it.id}-${Date.now()}.jpg`;const up=await sb.storage.from("menu").upload(path,blob,{contentType:"image/jpeg",upsert:true});
      if(up.error){b.disabled=false;b.textContent="Guardar";toast("No se pudo subir la foto: "+errMsg(up.error));return}it.img=sb.storage.from("menu").getPublicUrl(path).data.publicUrl}
    await ensureCat(it.neg,it.cat);
    const row={id:it.id,neg:it.neg,cat:it.cat,nom:it.nom,descr:it.desc,precio:it.precio,variantes:it.var,disp:it.disp,img:it.img||"",actualizado:new Date().toISOString()};
    if(isNew)row.orden=menu.items.length;
    const {error}=await sb.from("productos").upsert(row);if(error){b.disabled=false;b.textContent="Guardar";toast(errMsg(error));return}
    recRead(rec);const recOk=rec.filter(r=>r.i&&r.c>0);const seen=new Set();const recRows=recOk.filter(r=>{const k=r.v+"|"+r.i;if(seen.has(k))return false;seen.add(k);return true}).map(r=>({producto_id:it.id,variante:r.v,insumo_id:r.i,cantidad:r.c}));
    const d=await sb.from("recetas").delete().eq("producto_id",it.id);if(d.error)toast("Receta: "+errMsg(d.error));else if(recRows.length){const ri=await sb.from("recetas").insert(recRows);if(ri.error)toast("Receta: "+errMsg(ri.error))}
    await loadMenu();close();aNeg=it.neg;$$("#aNeg button").forEach(x=>x.classList.toggle("on",x.dataset.n===aNeg));renderAdmin();toast("Guardado")};
}
$("#btnNew").onclick=()=>openEdit(null);
const HEAD=["ID","Negocio","Categoría","Producto","Descripción","Precio","Variantes","Disponible"];
$("#btnImp").onclick=()=>{if(needX())$("#fileX").click()};
$("#fileX").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;
  try{const wb=XLSX.read(await f.arrayBuffer(),{type:"array"});const sn=wb.SheetNames.find(n=>/men[uú]/i.test(n))||wb.SheetNames[0];
    const rows=XLSX.utils.sheet_to_json(wb.Sheets[sn],{defval:""});
    const norm=s=>String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").trim();
    const get=(r,k)=>{const key=Object.keys(r).find(x=>norm(x)===norm(k));return key?r[key]:""};
    const old=new Map(menu.items.map(i=>[i.id,i]));const used=new Set();const items=[];
    rows.forEach((r,ix)=>{const nom=String(get(r,"Producto")).trim();if(!nom)return;const n=/sed/i.test(get(r,"Negocio"))?"sed":"grano";let id=String(get(r,"ID")).trim();
      const pr=String(get(r,"Precio")).replace(/[$,\s]/g,"");const d=norm(get(r,"Disponible"));
      const prev=old.get(id)||menu.items.find(i=>i.neg===n&&norm(i.nom)===norm(nom));
      if(!id||used.has(id))id=prev&&!used.has(prev.id)?prev.id:"";if(id)used.add(id);
      items.push({id,neg:n,cat:String(get(r,"Categoría")).trim()||"Sin categoría",nom,descr:String(get(r,"Descripción")).trim(),precio:pr===""||isNaN(+pr)?null:+pr,variantes:parseVar(get(r,"Variantes")),disp:!(d==="no"||d==="0"||d==="agotado"),img:prev?prev.img:"",orden:ix,actualizado:new Date().toISOString()})});
    if(!items.length){toast("No encontré productos. Revisa que la hoja tenga la columna Producto.");return}
    items.forEach(it=>{if(!it.id)it.id=newId(it.neg,used)});
    let cats=[];const cs=wb.SheetNames.find(n=>/categor/i.test(n));
    if(cs)XLSX.utils.sheet_to_json(wb.Sheets[cs],{defval:""}).forEach((r,ix)=>{const c=String(get(r,"Categoría")).trim();if(c)cats.push({neg:/sed/i.test(get(r,"Negocio"))?"sed":"grano",cat:c,nota:String(get(r,"Nota")).trim(),orden:ix})});
    items.forEach(it=>{if(!cats.some(c=>c.neg===it.neg&&c.cat===it.cat)){const o=menu.cats.find(c=>c.neg===it.neg&&c.cat===it.cat);cats.push({neg:it.neg,cat:it.cat,nota:o?o.nota:"",orden:cats.length})}});
    const g=items.filter(i=>i.neg==="grano").length,s=items.length-g,keep=items.filter(i=>i.img).length,del=menu.items.filter(i=>!used.has(i.id)).length;
    sheet(`<button class="x" data-close>×</button><h2>Importar menú</h2><p>Encontré <b>${items.length}</b> productos: ${g} de Grano 40/40 y ${s} de Sed Point.</p><p class="muted">Reemplaza el menú actual en todas las mesas. ${keep} fotos se conservan${del?`; ${del} productos que no vienen en el archivo se eliminan`:""}.</p><div class="foot"><button class="btn ghost" data-close>Cancelar</button><button class="btn gold" id="okI">Reemplazar menú</button></div>`,()=>{
      $("#okI").onclick=async()=>{const b=$("#okI");b.disabled=true;b.textContent="Importando…";
        const ids=items.map(i=>i.id);
        let r=await sb.from("productos").upsert(items);if(r.error){toast(errMsg(r.error));b.disabled=false;return}
        const gone=menu.items.filter(i=>!ids.includes(i.id)).map(i=>i.id);if(gone.length)await sb.from("productos").delete().in("id",gone);
        await sb.from("categorias").delete().gte("id",0);r=await sb.from("categorias").insert(cats.map((c,ix)=>({...c,orden:ix})));if(r.error)toast(errMsg(r.error));
        await loadMenu();close();renderAdmin();toast("Menú importado")}});
  }catch(err){toast("No pude leer el archivo. ¿Es un Excel (.xlsx)?")}};
$("#btnExp").onclick=()=>{if(!needX())return;
  const rows=[HEAD].concat(menu.items.map(i=>[i.id,NM[i.neg],i.cat,i.nom,i.desc,i.precio??"",i.var.map(v=>`${v.n}=${v.p??""}`).join("; "),i.disp?"Sí":"No"]));
  const wb=XLSX.utils.book_new();const ws=XLSX.utils.aoa_to_sheet(rows);ws["!cols"]=[8,14,24,40,52,10,44,11].map(w=>({wch:w}));XLSX.utils.book_append_sheet(wb,ws,"Menú");
  const cs=XLSX.utils.aoa_to_sheet([["Negocio","Categoría","Nota"]].concat(menu.cats.map(c=>[NM[c.neg],c.cat,c.nota])));cs["!cols"]=[{wch:14},{wch:28},{wch:80}];XLSX.utils.book_append_sheet(wb,cs,"Categorías");
  saveXlsx(wb,`Menu 40-40 ${stamp()}.xlsx`)};

/* ---- Inventario ---- */
let insumos=[],recetasAll=[],ivq="",ivf="all";
async function loadInsumos(){const {data,error}=await sb.from("insumos").select("*").order("categoria").order("nombre");if(!error)insumos=(data||[]).map(x=>({...x,stock:+x.stock,minimo:+x.minimo,costo:+x.costo}));return insumos}
const insById=id=>insumos.find(x=>x.id===id);
const num=(n,d=3)=>Number(n||0).toLocaleString("es-MX",{maximumFractionDigits:d});
const bajo=x=>x.activo&&x.stock<=x.minimo;
function recRowsUI(rec,vars){const box=$("#recRows");if(!box)return;
  const vopts=[{n:""}].concat(vars||[]);
  box.innerHTML=(rec.length?rec.map((r,k)=>{const ins=insById(r.i);return `<div class="rrow" data-k="${k}">
    <select class="rv" aria-label="Opción">${vopts.map(v=>`<option value="${esc(v.n)}" ${v.n===r.v?"selected":""}>${v.n?esc(v.n):"Siempre"}</option>`).join("")}</select>
    <input class="ri" list="insL" placeholder="Insumo" value="${esc(ins?ins.nombre:"")}" aria-label="Insumo">
    <input class="rc" inputmode="decimal" value="${r.c??""}" aria-label="Cantidad"><span class="ru muted">${esc(ins?ins.unidad:"")}</span>
    <button class="rx" type="button" aria-label="Quitar">×</button></div>`}).join(""):`<p class="muted" style="font-size:13px">Sin insumos. Este producto no descuenta inventario.</p>`)+
    `<datalist id="insL">${insumos.map(x=>`<option value="${esc(x.nombre)}">`).join("")}</datalist>`;
  box.querySelectorAll(".rx").forEach(b=>b.onclick=()=>{recRead(rec);rec.splice(+b.closest(".rrow").dataset.k,1);recRowsUI(rec,parseVar($("#eVar").value))});
  box.querySelectorAll(".ri").forEach(inp=>inp.onchange=()=>{const x=insumos.find(i=>i.nombre===inp.value.trim());inp.closest(".rrow").querySelector(".ru").textContent=x?x.unidad:"";if(inp.value.trim()&&!x)toast("Ese insumo no existe. Créalo en Inventario.")});
}
function recRead(rec){const rows=$$("#recRows .rrow");if(!rows.length)return;rows.forEach(el=>{const r=rec[+el.dataset.k];if(!r)return;const x=insumos.find(i=>i.nombre===el.querySelector(".ri").value.trim());r.i=x?x.id:null;r.v=el.querySelector(".rv").value;r.c=parseFloat(el.querySelector(".rc").value.replace(",","."))||0})}

$$("#ivF button").forEach(b=>b.onclick=()=>{ivf=b.dataset.f;$$("#ivF button").forEach(x=>x.classList.toggle("on",x===b));renderInv()});
$("#ivq").oninput=e=>{ivq=e.target.value.trim().toLowerCase();renderInv()};
async function renderInv(){
  await loadInsumos();
  const act=insumos.filter(x=>x.activo),low=act.filter(bajo),val=act.reduce((s,x)=>s+Math.max(x.stock,0)*x.costo,0);
  $("#ivStats").innerHTML=`<span><b>${act.length}</b> insumos</span><span><b style="color:${low.length?"var(--warn)":"inherit"}">${low.length}</b> en stock bajo</span><span>Valor del inventario <b class="price">${fmt(val)}</b></span>`;
  let list=insumos.filter(x=>(ivf==="all"&&x.activo)||(ivf==="bajo"&&bajo(x))||(ivf==="inact"&&!x.activo)).filter(x=>!ivq||(x.nombre+" "+x.categoria).toLowerCase().includes(ivq));
  const cats=[...new Set(list.map(x=>x.categoria))];
  $("#ivList").innerHTML=list.length?cats.map(c=>`<div class="acat"><h2>${esc(c)}</h2></div>`+list.filter(x=>x.categoria===c).map(x=>{const pct=x.minimo>0?Math.min(100,x.stock/(x.minimo*3)*100):100;
    return `<div class="irow${bajo(x)?" low":""}" data-ins="${x.id}"><div><b>${esc(x.nombre)}</b><small>${bajo(x)?"Stock bajo · ":""}mínimo ${num(x.minimo)} ${esc(x.unidad)}${x.costo?` · ${fmt(x.costo)}/${esc(x.unidad)}`:""}</small><div class="t"><i style="width:${Math.max(pct,2)}%"></i></div></div>
    <span class="istock">${num(x.stock)} <small>${esc(x.unidad)}</small></span></div>`}).join("")).join(""):`<div class="empty">${ivf==="bajo"?"Ningún insumo en stock bajo.":"No hay insumos"+(ivq?" que coincidan":"")+"."}</div>`;
  $$("#ivList [data-ins]").forEach(b=>b.onclick=()=>openInsumo(+b.dataset.ins));
  renderMovs();
}
async function renderMovs(){const {data}=await sb.from("movimientos").select("*").order("id",{ascending:false}).limit(40);const ms=data||[];
  const TN={entrada:"Entrada",merma:"Merma",ajuste:"Conteo",venta:"Venta",cancelacion:"Cancelación"};
  $("#ivMovs").innerHTML=ms.length?`<div class="scroll"><table class="stack"><thead><tr><th>Fecha</th><th>Insumo</th><th>Tipo</th><th class="n">Cantidad</th><th class="n">Queda</th><th>Nota</th></tr></thead><tbody>${ms.map(m=>{const x=insById(m.insumo_id);return `<tr><td>${fecha(m.creado)} ${hora(m.creado)}</td><td>${esc(x?x.nombre:"—")}</td><td>${TN[m.tipo]}</td><td class="n" style="color:${+m.cantidad<0?"var(--warn)":"var(--ok)"}">${+m.cantidad>0?"+":""}${num(m.cantidad)}</td><td class="n">${num(m.stock_final)}</td><td>${esc(m.nota||(m.folio?"Folio "+m.folio:""))}</td></tr>`}).join("")}</tbody></table></div>`:`<div class="empty">Aún no hay movimientos. Registra tus compras con "Entrada".</div>`}
async function openInsumo(id){const isNew=!id;const x=isNew?{nombre:"",categoria:"General",unidad:"pza",stock:0,minimo:0,costo:0,activo:true}:insById(id);
  let usos=[];if(!isNew){const {data}=await sb.from("recetas").select("producto_id,variante,cantidad").eq("insumo_id",id);usos=data||[]}
  const cats=[...new Set(insumos.map(i=>i.categoria))];
  sheet(`<button class="x" data-close>×</button><h2>${isNew?"Nuevo insumo":esc(x.nombre)}</h2>
  ${isNew?"":`<div class="tot" style="font-size:18px"><span>En existencia</span><span>${num(x.stock)} ${esc(x.unidad)}</span></div>
  <div class="chips" style="margin-bottom:8px"><button data-mv="entrada">+ Entrada (compra)</button><button data-mv="merma">− Merma</button><button data-mv="ajuste">Conteo físico</button></div>`}
  <label class="fld"><span>Nombre</span><input id="iNom" value="${esc(x.nombre)}" maxlength="80"></label>
  <div class="two"><label class="fld"><span>Categoría</span><input id="iCat" list="iCatL" value="${esc(x.categoria)}"><datalist id="iCatL">${cats.map(c=>`<option value="${esc(c)}">`).join("")}</datalist></label>
  <label class="fld"><span>Unidad</span><input id="iUni" list="iUniL" value="${esc(x.unidad)}"><datalist id="iUniL"><option value="pza"><option value="kg"><option value="L"><option value="manojo"><option value="caja"></datalist></label></div>
  <div class="two"><label class="fld"><span>Mínimo (avisa al llegar aquí)</span><input id="iMin" inputmode="decimal" value="${x.minimo}"></label>
  <label class="fld"><span>Costo por unidad</span><input id="iCos" inputmode="decimal" value="${x.costo}"></label></div>
  ${isNew?`<label class="fld"><span>Stock actual</span><input id="iSto" inputmode="decimal" value="0"></label>`:""}
  <label class="opt"><span>Activo</span><input type="checkbox" id="iAct" ${x.activo?"checked":""}></label>
  ${usos.length?`<p style="font-weight:600;margin:14px 0 4px">Se descuenta al vender</p>`+usos.map(u=>{const p=menu.items.find(i=>i.id===u.producto_id);return `<div class="cl"><div><b>${esc(p?p.nom:u.producto_id)}</b><small>${esc(u.variante||"Siempre")}</small></div><span></span><span>${num(u.cantidad,4)} ${esc(x.unidad)}</span></div>`}).join(""):isNew?"":`<p class="muted" style="font-size:13px">Ningún producto lo descuenta todavía. Agrégalo en Menú → producto → "Insumos que descuenta".</p>`}
  <div class="foot">${isNew?"":`<button class="btn ghost" id="iDel" style="color:var(--warn)">Eliminar</button>`}<button class="btn gold" id="iSave">Guardar</button></div>`);
  $$("[data-mv]").forEach(b=>b.onclick=()=>openMov(x,b.dataset.mv));
  if(!isNew)$("#iDel").onclick=async()=>{const b=$("#iDel");if(!b.dataset.sure){b.dataset.sure=1;b.textContent=usos.length?"Se quitará de "+usos.length+" receta(s). ¿Seguro?":"Toca otra vez para eliminar";return}
    const {error}=await sb.from("insumos").delete().eq("id",x.id);if(error){toast(errMsg(error));return}close();renderInv();toast("Insumo eliminado")};
  $("#iSave").onclick=async()=>{const nom=$("#iNom").value.trim();if(!nom){toast("Ponle nombre");return}const n=v=>parseFloat(String(v).replace(",","."))||0;
    const row={nombre:nom,categoria:$("#iCat").value.trim()||"General",unidad:$("#iUni").value.trim()||"pza",minimo:n($("#iMin").value),costo:n($("#iCos").value),activo:$("#iAct").checked,actualizado:new Date().toISOString()};
    let r;if(isNew){row.stock=n($("#iSto").value);r=await sb.from("insumos").insert(row)}else r=await sb.from("insumos").update(row).eq("id",x.id);
    if(r.error){toast(r.error.message.includes("duplicate")?"Ya existe un insumo con ese nombre":errMsg(r.error));return}close();renderInv();toast("Guardado")};
}
function openMov(x,tipo){const T={entrada:["Entrada de "+x.nombre,"Cantidad que llegó","Registrar entrada"],merma:["Merma de "+x.nombre,"Cantidad que se perdió","Registrar merma"],ajuste:["Conteo físico de "+x.nombre,"Cantidad que contaste","Ajustar stock"]}[tipo];
  sheet(`<button class="x" data-close>×</button><h2>${esc(T[0])}</h2><p class="muted">Hoy hay ${num(x.stock)} ${esc(x.unidad)} según la app.</p>
  <label class="fld"><span>${T[1]} (${esc(x.unidad)})</span><input id="mvC" inputmode="decimal" autofocus></label>
  ${tipo==="entrada"?`<label class="fld"><span>Costo total de la compra (opcional)</span><input id="mvP" inputmode="decimal" placeholder="Ej.: 450"></label>`:""}
  <label class="fld"><span>Nota (opcional)</span><input id="mvN" maxlength="200" placeholder="${tipo==="entrada"?"Proveedor, factura…":tipo==="merma"?"Se echó a perder, se cayó…":"Conteo de cierre"}"></label>
  <p class="muted" id="mvPrev" style="margin:0"></p>
  <div class="foot"><button class="btn ghost" data-close>Cancelar</button><button class="btn gold" id="mvOk">${T[2]}</button></div>`);
  const n=v=>parseFloat(String(v||"").replace(",","."));
  $("#mvC").oninput=()=>{const c=n($("#mvC").value);$("#mvPrev").textContent=isNaN(c)?"":`Quedará en ${num(tipo==="entrada"?x.stock+c:tipo==="merma"?x.stock-c:c)} ${x.unidad}`};
  $("#mvOk").onclick=async()=>{const c=n($("#mvC").value);if(isNaN(c)||c<0){toast("Escribe una cantidad");return}const b=$("#mvOk");b.disabled=true;
    const {error}=await sb.rpc("mover_inventario",{p_insumo:x.id,p_tipo:tipo,p_cantidad:c,p_costo:tipo==="entrada"&&!isNaN(n($("#mvP").value))?n($("#mvP").value):null,p_nota:$("#mvN").value.trim()});
    if(error){b.disabled=false;toast(errMsg(error));return}close();await renderInv();toast("Listo")}}
$("#btnNewIns").onclick=()=>openInsumo(null);
$("#btnImpI").onclick=()=>{if(needX())$("#fileI").click()};
$("#fileI").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;
  try{const wb=XLSX.read(await f.arrayBuffer(),{type:"array"});const norm=s=>String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
    const get=(r,...ks)=>{for(const k of ks){const key=Object.keys(r).find(x=>norm(x)===norm(k));if(key)return r[key]}return ""};const n=v=>parseFloat(String(v).replace(",","."));
    const si=wb.SheetNames.find(s=>/insumo/i.test(s))||wb.SheetNames[0],sr=wb.SheetNames.find(s=>/receta/i.test(s));
    const ins=XLSX.utils.sheet_to_json(wb.Sheets[si],{defval:""}).map(r=>({nombre:String(get(r,"Insumo","Nombre")).trim(),categoria:String(get(r,"Categoría","Categoria")).trim()||"General",unidad:String(get(r,"Unidad")).trim()||"pza",stock:n(get(r,"Stock actual","Stock")),minimo:n(get(r,"Mínimo","Minimo"))||0,costo:n(get(r,"Costo por unidad","Costo"))||0})).filter(x=>x.nombre);
    const recs=sr?XLSX.utils.sheet_to_json(wb.Sheets[sr],{defval:""}).map(r=>({p:String(get(r,"ID producto","ID")).trim(),v:String(get(r,"Variante")).trim(),i:String(get(r,"Insumo")).trim(),c:n(get(r,"Cantidad"))})).filter(r=>r.p&&r.i&&r.c>0):[];
    if(!ins.length){toast("No encontré insumos. Revisa la columna Insumo.");return}
    const nuevos=ins.filter(x=>!insumos.some(i=>i.nombre===x.nombre)).length,conStock=ins.filter(x=>!isNaN(x.stock)).length;
    sheet(`<button class="x" data-close>×</button><h2>Importar inventario</h2><p><b>${ins.length}</b> insumos (${nuevos} nuevos) y <b>${recs.length}</b> líneas de recetas.</p>
    <p class="muted">Los insumos que ya existen se actualizan por nombre. ${conStock?"La columna Stock actual reemplaza el stock y queda registrada como conteo.":""} ${recs.length?"Las recetas de los productos incluidos se reemplazan.":""}</p>
    <div class="foot"><button class="btn ghost" data-close>Cancelar</button><button class="btn gold" id="okII">Importar</button></div>`,()=>{
      $("#okII").onclick=async()=>{const b=$("#okII");b.disabled=true;b.textContent="Importando…";
        const up=await sb.from("insumos").upsert(ins.map(({stock,...x})=>({...x,actualizado:new Date().toISOString()})),{onConflict:"nombre"});if(up.error){toast(errMsg(up.error));b.disabled=false;return}
        await loadInsumos();
        for(const x of ins){if(isNaN(x.stock))continue;const cur=insumos.find(i=>i.nombre===x.nombre);if(cur&&cur.stock!==x.stock)await sb.rpc("mover_inventario",{p_insumo:cur.id,p_tipo:"ajuste",p_cantidad:Math.max(x.stock,0),p_costo:null,p_nota:"Importado de Excel"})}
        if(recs.length){const ids=[...new Set(recs.map(r=>r.p))].filter(p=>menu.items.some(i=>i.id===p));await sb.from("recetas").delete().in("producto_id",ids);
          const seen=new Set();const rows=recs.filter(r=>ids.includes(r.p)).map(r=>({producto_id:r.p,variante:r.v,insumo_id:(insumos.find(i=>i.nombre===r.i)||{}).id,cantidad:r.c})).filter(r=>r.insumo_id&&!seen.has(r.producto_id+r.variante+r.insumo_id)&&seen.add(r.producto_id+r.variante+r.insumo_id));
          const ri=await sb.from("recetas").insert(rows);if(ri.error)toast("Recetas: "+errMsg(ri.error))}
        close();renderInv();toast("Inventario importado")}});
  }catch(err){toast("No pude leer el archivo. ¿Es un Excel (.xlsx)?")}};
$("#btnExpI").onclick=async()=>{if(!needX())return;await loadInsumos();
  const [r,m]=await Promise.all([sb.from("recetas").select("*"),sb.from("movimientos").select("*").gte("creado",new Date(Date.now()-90*864e5).toISOString()).order("id").limit(20000)]);
  const wb=XLSX.utils.book_new();const add=(n,rows,w)=>{const ws=XLSX.utils.aoa_to_sheet(rows);if(w)ws["!cols"]=w.map(x=>({wch:x}));XLSX.utils.book_append_sheet(wb,ws,n)};
  add("Insumos",[["Insumo","Categoría","Unidad","Stock actual","Mínimo","Costo por unidad","Valor en stock","Estado"],...insumos.map(x=>[x.nombre,x.categoria,x.unidad,x.stock,x.minimo,x.costo,Math.round(Math.max(x.stock,0)*x.costo*100)/100,!x.activo?"Inactivo":bajo(x)?"Stock bajo":"OK"])],[42,14,8,12,10,15,14,11]);
  const TN={entrada:"Entrada",merma:"Merma",ajuste:"Conteo físico",venta:"Venta",cancelacion:"Cancelación"};
  add("Recetas",[["ID producto","Producto","Variante","Insumo","Cantidad","Unidad","Costo"],...(r.data||[]).map(x=>{const p=menu.items.find(i=>i.id===x.producto_id),i=insById(x.insumo_id);return [x.producto_id,p?p.nom:"",x.variante,i?i.nombre:"",+x.cantidad,i?i.unidad:"",i?Math.round(i.costo*x.cantidad*100)/100:""]})],[11,40,14,42,10,8,10]);
  add("Costo por producto",[["ID","Producto","Variante","Precio","Costo de insumos","Margen","Margen %"],...menu.items.flatMap(p=>{const rs=(r.data||[]).filter(x=>x.producto_id===p.id);const opts=p.var.length?p.var:[{n:"",p:p.precio}];
    return opts.map(o=>{const c=rs.filter(x=>x.variante===""||x.variante===o.n).reduce((s,x)=>{const i=insById(x.insumo_id);return s+(i?i.costo*x.cantidad:0)},0);const pr=o.p==null?"":+o.p;return [p.id,p.nom,o.n,pr,Math.round(c*100)/100,pr===""?"":Math.round((pr-c)*100)/100,pr?Math.round((pr-c)/pr*1000)/10:""]})})],[8,40,14,9,15,10,10]);
  add("Movimientos (90 días)",[["Fecha","Hora","Insumo","Tipo","Cantidad","Stock después","Costo","Nota","Folio"],...(m.data||[]).map(x=>{const i=insById(x.insumo_id);return [fecha(x.creado),hora(x.creado),i?i.nombre:"",TN[x.tipo],+x.cantidad,+x.stock_final,x.costo==null?"":+x.costo,x.nota,x.folio||""]})],[14,8,42,13,10,13,9,30,8]);
  saveXlsx(wb,`Inventario 40-40 ${stamp()}.xlsx`)};

/* ---- Venta rápida (mostrador) ---- */
function openVentaRapida(){let items=[],met="Efectivo",pct=0,qq="";
  const draw=()=>{const sub=items.reduce((s,c)=>s+c.p*c.qty,0),prop=Math.round(sub*pct/100);
    const res=qq?menu.items.filter(i=>canOrder(i)&&(i.nom+" "+i.cat).toLowerCase().includes(qq)).slice(0,8):[];
    $("#vrRes").innerHTML=res.map(i=>{const vs=(i.var||[]).filter(v=>v.p!=null);return vs.length?vs.map(v=>`<button class="vrp" data-id="${esc(i.id)}" data-vn="${esc(v.n)}"><span>${esc(i.nom)} · ${esc(v.n)}</span><b class="price">${fmt(v.p)}</b></button>`).join(""):`<button class="vrp" data-id="${esc(i.id)}" data-vn=""><span>${esc(i.nom)}</span><b class="price">${fmt(i.precio)}</b></button>`}).join("")||(qq?`<p class="muted" style="font-size:13px">Sin resultados.</p>`:"");
    $("#vrItems").innerHTML=items.length?items.map((c,k)=>`<div class="cl"><div><b>${esc(c.nom)}</b><small>${esc([c.vn,NM[c.neg]].filter(Boolean).join(" · "))}</small></div><div class="qty"><button data-m="${k}">−</button><b>${c.qty}</b><button data-p="${k}">+</button></div><span class="price">${fmt(c.p*c.qty)}</span></div>`).join(""):`<p class="muted" style="font-size:13px">Busca y toca productos para agregarlos.</p>`;
    $("#vrTot").textContent=fmt(sub+prop);$("#vrOk").disabled=!items.length;$("#vrOk").textContent=`Cobrar ${fmt(sub+prop)} · ${met}`;
    $$("#vrRes .vrp").forEach(b=>b.onclick=()=>{const i=menu.items.find(x=>x.id===b.dataset.id),vn=b.dataset.vn,p=vn?i.var.find(v=>v.n===vn).p:i.precio;const ex=items.find(c=>c.id===i.id&&c.vn===vn);if(ex)ex.qty++;else items.push({id:i.id,nom:i.nom,neg:i.neg,vn,p:+p,qty:1});draw()});
    $$("#vrItems [data-m]").forEach(b=>b.onclick=()=>{const c=items[+b.dataset.m];c.qty--;if(c.qty<1)items.splice(+b.dataset.m,1);draw()});
    $$("#vrItems [data-p]").forEach(b=>b.onclick=()=>{items[+b.dataset.p].qty++;draw()})};
  sheet(`<button class="x" data-close>×</button><h2>Venta rápida</h2><p class="muted" style="margin-top:0">Para quien compra en mostrador o barra. Se cobra al momento y lo que lleve preparación llega a cocina o barra.</p>
  <label class="search" style="margin:0"><span class="muted" aria-hidden="true">⌕</span><input id="vrQ" type="search" placeholder="Buscar producto (ej. electrolit, café)" autocomplete="off"></label>
  <div id="vrRes" class="vrres"></div><div id="vrItems" style="margin-top:8px"></div>
  <p style="font-weight:600;margin:12px 0 6px">Método de pago</p><div class="chips" id="vrMet">${MET.map(x=>`<button data-m="${x}" class="${x===met?"on":""}">${x}</button>`).join("")}</div>
  <p style="font-weight:600;margin:12px 0 6px">Propina</p><div class="chips" id="vrPct">${[0,10,15].map(p=>`<button data-p="${p}" class="${p===0?"on":""}">${p?p+"%":"Sin propina"}</button>`).join("")}</div>
  <div class="tot"><span>Total</span><span class="price" id="vrTot">$0</span></div><div class="foot"><button class="btn gold" id="vrOk" disabled>Cobrar</button></div>`);
  $("#vrQ").oninput=e=>{qq=e.target.value.trim().toLowerCase();draw()};
  $$("#vrMet button").forEach(b=>b.onclick=()=>{met=b.dataset.m;$$("#vrMet button").forEach(x=>x.classList.toggle("on",x===b));draw()});
  $$("#vrPct button").forEach(b=>b.onclick=()=>{pct=+b.dataset.p;$$("#vrPct button").forEach(x=>x.classList.toggle("on",x===b));draw()});
  $("#vrOk").onclick=async()=>{const b=$("#vrOk");b.disabled=true;const sub=items.reduce((s,c)=>s+c.p*c.qty,0);
    const {data:folio,error}=await sb.rpc("venta_rapida",{p_items:items.map(c=>({id:c.id,vn:c.vn,qty:c.qty})),p_met:met,p_prop:Math.round(sub*pct/100)});
    if(error){b.disabled=false;toast(errMsg(error));return}await loadCaja();await loadServicio();render();const r=recibos.find(x=>x.folio===folio);if(r)showTicket(r);else{close();toast("Cobrado · folio "+folio)}};
  draw();setTimeout(()=>$("#vrQ").focus(),50)}
$("#btnVR").onclick=openVentaRapida;

/* ---- Impresora térmica Bluetooth (ESC/POS) ---- */
const PR={dev:null,ch:null,conf:ls.get("g40.prn",{grano:false,sed:false,tickets:false,cortes:false,ancho:48,auto:true,copias:1}),done:new Set(ls.get("g40.prn.done",[]))};
const BT_SVC=["000018f0-0000-1000-8000-00805f9b34fb","e7810a71-73ae-499d-8c15-faa9aef0c3f2","49535343-fe7d-4ae5-8fa9-9fafd205e455","0000ff00-0000-1000-8000-00805f9b34fb","0000ffe0-0000-1000-8000-00805f9b34fb","0000fee7-0000-1000-8000-00805f9b34fb","0000ae30-0000-1000-8000-00805f9b34fb"];
const prnOk=()=>!!(PR.ch&&PR.dev&&PR.dev.gatt&&PR.dev.gatt.connected);
const btSupported=()=>!!(navigator.bluetooth&&navigator.bluetooth.requestDevice);
function prnSave(){ls.set("g40.prn",PR.conf)}
function markDone(k){PR.done.add(k);const a=[...PR.done].slice(-400);PR.done=new Set(a);ls.set("g40.prn.done",a)}
async function prnConnect(){
  if(!btSupported()){toast("Este dispositivo no puede conectarse por Bluetooth desde el navegador. Usa Chrome en Android o en computadora.");return false}
  try{const dev=await navigator.bluetooth.requestDevice({acceptAllDevices:true,optionalServices:BT_SVC});
    const srv=await dev.gatt.connect();let ch=null;
    for(const s of await srv.getPrimaryServices()){for(const c of await s.getCharacteristics()){if(c.properties.write||c.properties.writeWithoutResponse){ch=c;break}}if(ch)break}
    if(!ch){toast("Esa impresora no aceptó la conexión. Revisa que sea Bluetooth BLE compatible con ESC/POS.");dev.gatt.disconnect();return false}
    PR.dev=dev;PR.ch=ch;ls.set("g40.prn.name",dev.name||"Impresora");
    dev.addEventListener("gattserverdisconnected",()=>{PR.ch=null;prnBar();if(view==="prn")renderPrn()});
    prnBar();toast("Impresora conectada");return true}
  catch(e){if(e&&e.name!=="NotFoundError")toast("No se pudo conectar: "+(e.message||e));return false}}
function prnBar(){const b=$("#prnBar");if(!b)return;const want=PR.conf.grano||PR.conf.sed||PR.conf.tickets;
  b.innerHTML=want&&!prnOk()&&me?`<div class="offline" style="background:var(--cafe);color:var(--arena)">Impresora desconectada · <button class="link" id="prnRe" style="color:var(--gold)">Conectar</button></div>`:"";
  const r=$("#prnRe");if(r)r.onclick=prnConnect}
/* texto → bytes ESC/POS (sin acentos para máxima compatibilidad) */
const noAcc=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ñ/g,"n").replace(/Ñ/g,"N").replace(/[¿¡]/g,"").replace(/[·•]/g,"-").replace(/[–—]/g,"-").replace(/[“”]/g,'"').replace(/[^\x20-\x7E\n]/g,"");
function Esc(){const out=[];let txt="";const W=PR.conf.ancho||48;const api={
  raw:(...b)=>{out.push(...b);return api},
  text:t=>{const s=noAcc(t);txt+=s;for(const ch of s)out.push(ch.charCodeAt(0));return api},
  ln:(t="")=>{api.text(t);txt+="\n";return api.raw(10)},
  center:()=>api.raw(27,97,1),left:()=>api.raw(27,97,0),
  bold:on=>api.raw(27,69,on?1:0),big:on=>api.raw(29,33,on?17:0),tall:on=>api.raw(29,33,on?1:0),
  hr:()=>api.ln("-".repeat(W)),
  row:(a,b)=>{a=noAcc(a);b=noAcc(b);const sp=W-b.length-1;const lines=[];while(a.length>sp){let k=a.lastIndexOf(" ",sp);if(k<=0)k=sp;lines.push(a.slice(0,k));a=a.slice(k).trim()}
    lines.forEach(l=>api.ln(l));return api.ln(a+" ".repeat(Math.max(1,W-a.length-b.length))+b)},
  wrap:(t,ind="")=>{let a=noAcc(t);const w=W-ind.length;while(a.length>w){let k=a.lastIndexOf(" ",w);if(k<=0)k=w;api.ln(ind+a.slice(0,k));a=a.slice(k).trim()}return api.ln(ind+a)},
  cut:()=>api.raw(10,10,10,29,86,66,0),
  bytes:()=>new Uint8Array([27,64,...out]),plain:()=>txt};return api}
const KICK=new Uint8Array([27,112,0,25,250]);
async function abrirCajon(){if(!prnOk()){toast("Conecta la impresora para abrir el cajón");return}try{await prnSend(KICK);toast("Cajón abierto")}catch(e){toast("No se pudo abrir el cajón")}}
async function prnSend(bytes){if(!prnOk())throw new Error("Impresora no conectada");const ch=PR.ch,n=180;
  for(let i=0;i<bytes.length;i+=n){const part=bytes.slice(i,i+n);if(ch.properties.writeWithoutResponse&&ch.writeValueWithoutResponse){await ch.writeValueWithoutResponse(part);await new Promise(r=>setTimeout(r,25))}else await ch.writeValue(part)}}
const fh=t=>`${fecha(t)} ${hora(t)}`;
function comandaBytes(o){const e=Esc();
  e.center().big(true).ln(o.neg==="grano"?"COCINA":"BARRA").big(false).bold(true).tall(true).ln(mn(o.mesa)).tall(false).bold(false).ln(fh(o.creado)).left().hr();
  o.items.forEach(c=>{e.bold(true).tall(true).wrap(`${c.qty} x ${c.nom}`).tall(false).bold(false);if(c.vn)e.wrap(`- ${c.vn}`,"   ");if(c.nota)e.bold(true).wrap(`* ${c.nota}`,"   ").bold(false)});
  e.hr();if(o.folio)e.ln("Pagado · folio "+o.folio);return e.cut()}
function ticketBytes(r){const e=Esc();
  e.center().big(true).ln("40/40").big(false).ln("Grano 40/40 · Sed Point").ln("Club de padel").hr().left()
   .row(`Folio ${r.folio}`,mn(r.mesa)).row(fecha(r.creado),hora(r.creado)).hr();
  r.items.forEach(c=>e.row(`${c.qty} ${c.nom}${c.vn?" ("+c.vn+")":""}`,fmt(c.p*c.qty)));
  e.hr().row("Subtotal",fmt(r.sub)).row("Propina",fmt(r.prop)).bold(true).tall(true).row("TOTAL",fmt(r.total)).tall(false).bold(false).row("Pago",r.met)
   .hr().center().ln("Gracias por su visita").ln("Nota de venta · no es comprobante fiscal");return e.cut()}
function corteBytes(c,s){const e=Esc();
  e.center().big(true).ln("CORTE DE CAJA").big(false).ln(`Corte ${c.n||""}`).left().hr().row("Desde",fh(c.desde)).row("Hasta",fh(c.hasta)).row("Recibos",String(c.recibos)).hr();
  MET.forEach(m=>e.row(m,fmt(c.met[m]||0)));
  e.hr().row("Ventas",fmt(c.sub)).row("Propinas",fmt(c.prop)).bold(true).row("TOTAL",fmt(c.tot)).bold(false).hr().row("Efectivo esperado",fmt(c.ef_esp)).row("Efectivo contado",c.ef_cont==null?"-":fmt(c.ef_cont)).row("Diferencia",c.dif==null?"-":fmt(c.dif))
   .ln().ln().ln("Firma: ______________________");return e.cut()}
async function prnDo(kind,obj,key){const copies=Math.max(1,PR.conf.copias||1);
  try{let b=(kind==="comanda"?comandaBytes(obj):kind==="ticket"?ticketBytes(obj):corteBytes(obj)).bytes();if(kind==="ticket"&&obj.met==="Efectivo"&&PR.conf.cajon)await prnSend(KICK);for(let i=0;i<(kind==="ticket"?copies:1);i++)await prnSend(b);if(key)markDone(key);return true}
  catch(err){toast("No se pudo imprimir: "+(err.message||err));return false}}
/* Impresión manual: con impresora conectada en este equipo, directo; si no, la del sistema */
async function imprimir(kind,obj){if(prnOk())return prnDo(kind,obj);sysPrint(kind,obj)}
function sysPrint(kind,obj){const w=PR.conf.ancho===32?"58mm":"80mm";const pre=(kind==="comanda"?comandaBytes(obj):kind==="ticket"?ticketBytes(obj):corteBytes(obj)).plain();
  const fr=document.createElement("iframe");fr.style.cssText="position:fixed;width:0;height:0;border:0;right:0;bottom:0";document.body.appendChild(fr);
  fr.contentDocument.write(`<pre style="font:12px/1.3 monospace;width:${w};margin:0;white-space:pre-wrap">${esc(pre)}</pre>`);fr.contentDocument.close();
  setTimeout(()=>{try{fr.contentWindow.print()}catch(e){toast("No se pudo abrir la impresión")}setTimeout(()=>fr.remove(),2000)},150)}
/* Estación automática: imprime comandas al llegar y tickets al cobrar */
function autoPrint(table,row){if(!PR.conf.auto||!prnOk())return;
  if(table==="pedidos"&&PR.conf[row.neg]&&!PR.done.has("c"+row.id))prnDo("comanda",row,"c"+row.id);
  if(table==="recibos"&&PR.conf.tickets&&!PR.done.has("t"+row.folio))prnDo("ticket",row,"t"+row.folio)}
function renderPrn(){const ok=prnOk(),sup=btSupported(),c=PR.conf;
  $("#prnBody").innerHTML=`
  <div class="card ${ok?"":"alert"}"><div class="hd"><b style="font-size:18px">${ok?"✓ Conectada: "+esc(PR.dev.name||"Impresora"):"Sin impresora conectada"}</b></div>
   ${sup?`<p class="muted" style="margin:6px 0 10px">${ok?"Este dispositivo imprime lo que marques abajo.":"Enciende la impresora, activa el Bluetooth y toca Conectar."}</p>
   <div class="acts"><button class="btn gold" id="pConn">${ok?"Cambiar impresora":"Conectar impresora"}</button>${ok?`<button class="btn ghost" id="pTest">Imprimir prueba</button>${c.cajon?`<button class="btn ghost" id="pKick">Abrir cajón</button>`:""}<button class="btn ghost" id="pOff">Desconectar</button>`:""}</div>`
   :`<p style="margin:8px 0 0">Este navegador no puede usar Bluetooth. Para conectar la impresora usa <b>Chrome en una tablet Android</b> o en la computadora de caja. iPhone y iPad no lo permiten.</p>`}</div>
  <h2 style="font-size:24px;margin:22px 0 6px">¿Qué imprime este dispositivo?</h2>
  <p class="muted" style="margin:0 0 8px;font-size:14px">Marca solo lo que corresponde a esta estación para no imprimir doble. Ejemplo: la tablet de cocina solo Comandas de cocina; la de barra y caja (con cuenta de Caja), Comandas de barra y Tickets.</p>
  ${[["grano","Comandas de cocina (Grano 40/40)"],["sed","Comandas de barra (Sed Point)"],["tickets","Tickets de venta al cobrar"],["cortes","Cortes de caja al guardarlos"]].filter(([k])=>!["tickets","cortes"].includes(k)||["dueno","gerente","caja"].includes(me.rol)).map(([k,l])=>`<label class="opt"><span>${l}</span><input type="checkbox" data-pc="${k}" ${c[k]?"checked":""}></label>`).join("")}${["dueno","gerente","caja"].includes(me.rol)?"":`<p class="muted" style="font-size:13px">Para imprimir tickets y cortes, esta estación debe entrar con una cuenta de Caja, Gerente o Administrador.</p>`}
  ${["dueno","gerente","caja"].includes(me.rol)?`<label class="opt"><span>Abrir cajón de dinero al cobrar en efectivo</span><input type="checkbox" data-pc="cajon" ${c.cajon?"checked":""}></label>`:""}
  <label class="opt"><span>Imprimir automáticamente al llegar</span><input type="checkbox" data-pc="auto" ${c.auto?"checked":""}></label>
  <div class="two"><label class="fld"><span>Ancho del papel</span><select id="pAncho"><option value="48" ${c.ancho===48?"selected":""}>80 mm</option><option value="32" ${c.ancho===32?"selected":""}>58 mm</option></select></label>
  <label class="fld"><span>Copias de cada ticket</span><select id="pCop"><option value="1" ${c.copias===1?"selected":""}>1</option><option value="2" ${c.copias===2?"selected":""}>2 (cliente y caja)</option></select></label></div>
  <p class="muted" style="font-size:13px">Deja esta pantalla abierta en la estación. Si la impresora se apaga o la app se recarga, toca "Conectar" de nuevo.</p>`;
  const pc=$("#pConn");if(pc)pc.onclick=async()=>{await prnConnect();renderPrn()};
  const pt=$("#pTest");if(pt)pt.onclick=()=>prnDo("ticket",{folio:0,mesa:1,creado:new Date().toISOString(),items:[{qty:1,nom:"Prueba de impresion",vn:"",p:0}],sub:0,prop:0,total:0,met:"Prueba"});
  const pk=$("#pKick");if(pk)pk.onclick=abrirCajon;
  const po=$("#pOff");if(po)po.onclick=()=>{try{PR.dev.gatt.disconnect()}catch(e){}PR.ch=null;renderPrn();prnBar()};
  $$("[data-pc]").forEach(i=>i.onchange=()=>{c[i.dataset.pc]=i.checked;prnSave();prnBar()});
  $("#pAncho").onchange=e=>{c.ancho=+e.target.value;prnSave()};$("#pCop").onchange=e=>{c.copias=+e.target.value;prnSave()};
}

/* ---- Equipo y mesas ---- */
async function renderEquipo(){
  const [p,m]=await Promise.all([sb.from("perfiles").select("*").order("creado"),sb.from("mesas").select("*").order("num")]);
  perfiles=p.data||[];mesas=m.data||[];mesas.forEach(x=>MN[x.num]=x.nombre||mn(x.num));
  const pend=perfiles.filter(u=>u.rol==="pendiente");
  $("#users").innerHTML=(pend.length?`<div class="banner">${pend.length} cuenta${pend.length>1?"s esperan":" espera"} autorización. Elige su rol.</div>`:"")+perfiles.map(u=>`<div class="urow"><div><b>${esc(u.nombre||"Sin nombre")}</b><small>${esc(u.email||"")}</small></div>
    <select data-rol="${u.id}" ${u.id===me.id||(me.rol!=="dueno"&&u.rol==="dueno")?"disabled":""}>${Object.entries(ROLES).filter(([k])=>me.rol==="dueno"||k!=="dueno"||u.rol==="dueno").map(([k,v])=>`<option value="${k}" ${u.rol===k?"selected":""}>${v}</option>`).join("")}</select>
    <button class="tog${u.activo?" on":""}" data-act="${u.id}" title="${u.activo?"Activa":"Desactivada"}" aria-label="Cuenta activa" ${u.id===me.id||(me.rol!=="dueno"&&u.rol==="dueno")?"disabled":""}></button></div>`).join("");
  $$("[data-rol]").forEach(s=>s.onchange=async()=>{const {error}=await sb.from("perfiles").update({rol:s.value}).eq("id",s.dataset.rol);toast(error?errMsg(error):"Rol actualizado");renderEquipo()});
  $$("[data-act]").forEach(b=>b.onclick=async()=>{const u=perfiles.find(x=>x.id===b.dataset.act);const {error}=await sb.from("perfiles").update({activo:!u.activo}).eq("id",u.id);toast(error?errMsg(error):(u.activo?"Cuenta desactivada":"Cuenta activada"));renderEquipo()});
  const base=location.origin+location.pathname;
  $("#qrBox").innerHTML=mesas.filter(x=>x.num>0).map(x=>`<div class="qr${x.activa?"":" off"}">${qrSvg(base+"?m="+x.token)}<b>${esc(x.nombre||mn(x.num))}</b><small>Escanea para ver la carta y pedir</small>
    <div class="acts noprint" style="justify-content:center"><a class="link" href="${esc(base+"?m="+x.token+"&v=1")}" style="font-size:12px">Abrir</a><button class="link" style="font-size:12px" data-mren="${x.num}">Renombrar</button><button class="link" style="font-size:12px" data-mact="${x.num}">${x.activa?"Desactivar":"Activar"}</button><button class="link" style="font-size:12px" data-mtok="${x.num}">Nuevo QR</button></div></div>`).join("");
  $$("[data-mact]").forEach(b=>b.onclick=async()=>{const x=mesas.find(m=>m.num===+b.dataset.mact);await sb.from("mesas").update({activa:!x.activa}).eq("num",x.num);renderEquipo()});
  $$("[data-mren]").forEach(b=>b.onclick=()=>{const x=mesas.find(m=>m.num===+b.dataset.mren);sheet(`<button class="x" data-close>×</button><h2>Renombrar</h2><label class="fld"><span>Nombre que verá el cliente</span><input id="mnom" value="${esc(x.nombre||mn(x.num))}" maxlength="30"></label><div class="foot"><button class="btn gold" id="okRen">Guardar</button></div>`);
    $("#okRen").onclick=async()=>{const v=$("#mnom").value.trim();if(!v)return;const {error}=await sb.from("mesas").update({nombre:v}).eq("num",x.num);if(error){toast(errMsg(error));return}MN[x.num]=v;close();renderEquipo()}});
  $$("[data-mtok]").forEach(b=>b.onclick=async()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent="¿Seguro? El QR impreso dejará de servir";return}
    const tok=[...crypto.getRandomValues(new Uint8Array(9))].map(v=>v.toString(16).padStart(2,"0")).join("");await sb.from("mesas").update({token:tok}).eq("num",+b.dataset.mtok);toast("QR nuevo generado; imprímelo");renderEquipo()});
}
function qrSvg(text){if(!window.qrcode)return `<div class="empty">Cargando QR…</div>`;const q=qrcode(0,"M");q.addData(text);q.make();return q.createSvgTag({cellSize:4,margin:2,scalable:true})}
$("#btnPrint").onclick=()=>window.print();
async function addLugar(tipo){const nums=mesas.map(m=>m.num).filter(n=>tipo==="cancha"?n>100:n<=100);const n=nums.length?Math.max(...nums)+1:(tipo==="cancha"?101:1);const nombre=tipo==="cancha"?"Cancha "+(n-100):"Mesa "+n;
  const {error}=await sb.from("mesas").insert({num:n,nombre});toast(error?errMsg(error):nombre+" agregada");MN[n]=nombre;renderEquipo()}
$("#btnAddMesa").onclick=()=>addLugar("mesa");$("#btnAddCancha").onclick=()=>addLugar("cancha");

/* ====== Arranque ====== */
if(TOKEN){startCliente()}else{
  sb.auth.onAuthStateChange((ev)=>{if(ev==="SIGNED_OUT")location.reload()});
  startEquipo();
}
}
