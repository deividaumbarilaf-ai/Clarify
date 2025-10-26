const USERS_KEY = 'clarify_users_v1';
const SESSION_KEY = 'clarify_current_user';
const NEWS_KEY = 'clarify_news_auth_v1';
const btnLogin = document.getElementById('btnLogin');
const btnRegister = document.getElementById('btnRegister');
const btnPublish = document.getElementById('btnPublish');
const authArea = document.getElementById('authArea');

const modalRegister = document.getElementById('modalRegister');
const modalLogin = document.getElementById('modalLogin');
const modalPublish = document.getElementById('modalPublish');
const modalView = document.getElementById('modalView');

const registerForm = document.getElementById('registerForm');
const loginForm = document.getElementById('loginForm');
const publishForm = document.getElementById('publishForm');

const newsListEl = document.getElementById('newsList');
const summaryTbody = document.querySelector('#summaryTable tbody');

const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const clearSearchBtn = document.getElementById('clearSearch');
const chips = document.querySelectorAll('.chip');

const viewTitle = document.getElementById('viewTitle');
const viewMeta = document.getElementById('viewMeta');
const viewImage = document.getElementById('viewImage');
const viewBody = document.getElementById('viewBody');
const viewEdit = document.getElementById('viewEdit');
const viewDelete = document.getElementById('viewDelete');

document.getElementById('year').textContent = new Date().getFullYear();

function uid(prefix='id'){ return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2,6); }
function loadUsers(){ try { return JSON.parse(localStorage.getItem(USERS_KEY))||[] } catch { return [] } }
function saveUsers(arr){ localStorage.setItem(USERS_KEY, JSON.stringify(arr)); }
function saveSession(user){ localStorage.setItem(SESSION_KEY, JSON.stringify(user)); }
function loadSession(){ try { return JSON.parse(localStorage.getItem(SESSION_KEY))||null } catch { return null } }
function clearSession(){ localStorage.removeItem(SESSION_KEY); }
function loadNews(){ try { return JSON.parse(localStorage.getItem(NEWS_KEY))?.map(n=>({...n,createdAt:n.createdAt}))||[] } catch { return [] } }
function saveNews(arr){ localStorage.setItem(NEWS_KEY, JSON.stringify(arr)); }

function escapeHtml(s=''){ return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;') }

function generatePlaceholder(category, title){
  const colorMap = { 'Tecnología':'#0b6efd','Ciencia':'#10b981','Cultura':'#f59e0b','Deportes':'#ef4444','Mundo':'#7c3aed','default':'#94a3b8' };
  const bg = colorMap[category] || colorMap.default;
  const text = (title||'Noticia').slice(0,40).replaceAll('"','');
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='700'>
    <rect width='100%' height='100%' fill='${bg}'/>
    <text x='40' y='120' font-family='Arial, Helvetica, sans-serif' font-size='48' fill='white'>${escapeHtml(text)}</text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function timeAgo(ts){
  const s = Math.floor((Date.now()-ts)/1000);
  if(s<60) return `${s}s`;
  const m = Math.floor(s/60); if(m<60) return `${m}m`;
  const h = Math.floor(m/60); if(h<24) return `${h}h`;
  const d = Math.floor(h/24); if(d<30) return `${d}d`;
  const mo = Math.floor(d/30); if(mo<12) return `${mo}mo`;
  return `${Math.floor(mo/12)}y`;
}

function ensureSeed(){
  const arr = loadNews();
  if(arr.length) return;
  const seed = [
    { id:'n1', title:'La IA en la educación transforma aulas', category:'Tecnología', content:'La inteligencia artificial ayuda a personalizar el aprendizaje...','image':'','createdAt':Date.now()-1000*60*60*6 },
    { id:'n2', title:'Descubren exoplaneta con posible agua', category:'Ciencia', content:'Un equipo internacional anuncia un exoplaneta en la zona habitable...', image:'', createdAt:Date.now()-1000*60*60*24 },
    { id:'n3', title:'Festival cultural local impulsa jóvenes', category:'Cultura', content:'La feria cultural reunió trabajo de estudiantes y artistas locales.', image:'', createdAt:Date.now()-1000*60*60*48 },
    { id:'n4', title:'Equipo escolar gana torneo regional', category:'Deportes', content:'El equipo se clasificó tras una victoria 3-1 en semifinales.', image:'', createdAt:Date.now()-1000*60*60*72 }
  ];
  seed.forEach(s=> { if(!s.image) s.image = generatePlaceholder(s.category, s.title); });
  saveNews(seed);
}

function renderAll(list){
  
  newsListEl.innerHTML = '';
  if(!list.length){ newsListEl.innerHTML = '<p class="muted">No hay noticias para mostrar.</p>'; summaryTbody.innerHTML=''; return; }
  list.forEach(n=>{
    const card = document.createElement('article'); card.className='news-card'; card.tabIndex=0;
    const img = n.image || generatePlaceholder(n.category,n.title);
    const time = timeAgo(n.createdAt);
    card.innerHTML = `
      <div class="news-media"><img src="${img}" alt="${escapeHtml(n.title)}"></div>
      <div class="news-body">
        <div class="news-title"><span>${escapeHtml(n.title)}</span> <span class="time-pill">${time}</span></div>
        <div class="news-meta">${escapeHtml(n.category)} • ${new Date(n.createdAt).toLocaleDateString()}</div>
        <div class="news-text">${escapeHtml(n.content.slice(0,160))}${n.content.length>160?'…':''}</div>
        <div class="news-actions"><button class="btn view-btn" data-id="${n.id}">Leer</button></div>
      </div>
    `;
    newsListEl.appendChild(card);
  });

  summaryTbody.innerHTML = '';
  list.forEach(n=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${escapeHtml(n.title)}</td><td>${escapeHtml(n.category)}</td><td>${new Date(n.createdAt).toLocaleString()}</td>
      <td>
        <button class="btn small view-row" data-id="${n.id}">Ver</button>
        <button class="btn small edit-row" data-id="${n.id}">Editar</button>
        <button class="btn small outline delete-row" data-id="${n.id}">Eliminar</button>
      </td>`;
    summaryTbody.appendChild(tr);
  });
}

let currentCategory = 'all';
let currentQuery = '';

function getFiltered(){
  let arr = loadNews();
  if(currentCategory!=='all') arr = arr.filter(x=> x.category === currentCategory);
  if(currentQuery.trim()){ const q = currentQuery.trim().toLowerCase(); arr = arr.filter(x=> x.title.toLowerCase().includes(q) || x.content.toLowerCase().includes(q)); }
  arr.sort((a,b)=> b.createdAt - a.createdAt);
  return arr;
}

function applyUI(){
  
  updateAuthUI();

  btnRegister.addEventListener('click', ()=> openModal(modalRegister));
  btnLogin.addEventListener('click', ()=> openModal(modalLogin));
  document.querySelectorAll('.modal-close').forEach(b=> b.addEventListener('click', ()=> closeModal(b.closest('.modal'))));

  btnPublish.addEventListener('click', ()=> {
    const user = loadSession();
    if(!user){ alert('Debes iniciar sesión para publicar'); openModal(modalLogin); return; }
   
    publishForm.reset(); document.getElementById('pubId')?.remove(); openModal(modalPublish);
  });

  registerForm.addEventListener('submit', (e)=> {
    e.preventDefault();
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim().toLowerCase();
    const pass = document.getElementById('regPass').value;
    if(!name || !email || !pass){ alert('Completa todos los campos'); return; }
    if(pass.length < 6){ alert('La contraseña debe tener al menos 6 caracteres'); return; }
    const users = loadUsers();
    if(users.find(u=> u.email === email)){ alert('Ya existe una cuenta con este correo'); return; }
    const newUser = { id: uid('u'), name, email, password: pass }; // demo: plain password (no hashing)
    users.push(newUser); saveUsers(users); saveSession({ id:newUser.id, name:newUser.name, email:newUser.email });
    closeModal(modalRegister); updateAuthUI(); alert('Registrado e iniciado sesión');
  });

  loginForm.addEventListener('submit', (e)=> {
    e.preventDefault();
    const email = document.getElementById('logEmail').value.trim().toLowerCase();
    const pass = document.getElementById('logPass').value;
    const users = loadUsers();
    const user = users.find(u=> u.email === email && u.password === pass);
    if(!user){ alert('Credenciales incorrectas'); return; }
    saveSession({ id:user.id, name:user.name, email:user.email });
    closeModal(modalLogin); updateAuthUI(); alert('Inicio de sesión correcto');
  });

  document.getElementById('openRegisterFromLogin').addEventListener('click', ()=> { closeModal(modalLogin); openModal(modalRegister); });

  publishForm.addEventListener('submit', (e)=> {
    e.preventDefault();
    const idField = document.getElementById('pubId');
    const id = idField ? idField.value : '';
    const title = document.getElementById('pubTitle').value.trim();
    const category = document.getElementById('pubCategory').value;
    let image = document.getElementById('pubImage').value.trim();
    const content = document.getElementById('pubContent').value.trim();
    if(!title || !category || !content){ alert('Completa título, categoría y contenido'); return; }
    if(!image) image = generatePlaceholder(category, title);
    let arr = loadNews();
    if(id){
      const idx = arr.findIndex(x=> x.id === id);
      if(idx>=0){ arr[idx].title = title; arr[idx].category = category; arr[idx].image = image; arr[idx].content = content; arr[idx].createdAt = Date.now(); }
    } else {
      const user = loadSession(); if(!user){ alert('Debes iniciar sesión'); closeModal(modalPublish); return; }
      arr.push({ id: uid('n'), title, category, content, image, createdAt: Date.now(), authorId: user.id, authorName: user.name });
    }
    saveNews(arr); closeModal(modalPublish); updateAll(); alert('Noticia guardada');
  });

  document.body.addEventListener('click', (e)=> {
    const id = e.target.dataset?.id;
    if(e.target.matches('.view-btn') || e.target.matches('.view-row')) openViewById(id);
    if(e.target.matches('.edit-row')) { startEdit(id); }
    if(e.target.matches('.delete-row')) { deleteById(id); }
  });

  viewEdit.addEventListener('click', ()=> {
    const id = modalView.dataset.id;
    closeModal(modalView);
    startEdit(id);
  });
  viewDelete.addEventListener('click', ()=> {
    const id = modalView.dataset.id;
    deleteById(id);
    closeModal(modalView);
  });

  document.querySelectorAll('.chip').forEach(c=>{
    c.addEventListener('click', ()=> {
      document.querySelectorAll('.chip').forEach(x=>x.classList.remove('active'));
      c.classList.add('active');
      currentCategory = c.dataset.category;
      updateAll();
    });
  });

  searchBtn.addEventListener('click', ()=> { currentQuery = searchInput.value; updateAll(); });
  clearSearchBtn.addEventListener('click', ()=> { searchInput.value=''; currentQuery=''; updateAll(); });
  searchInput.addEventListener('keyup', (e)=> { if(e.key==='Enter'){ currentQuery = searchInput.value; updateAll(); } });

  document.getElementById('seeHeadlines').addEventListener('click', ()=> { document.querySelector('.chip.active').click(); window.scrollTo({ top: document.getElementById('featured').offsetTop-80, behavior:'smooth'}); });
}

function openModal(mod){ mod.setAttribute('aria-hidden','false'); mod.style.display='flex'; }
function closeModal(mod){ mod.setAttribute('aria-hidden','true'); mod.style.display='none'; }

function updateAuthUI(){
  const session = loadSession();
  if(session){
    authArea.innerHTML = `<span class="muted" style="margin-right:8px">Hola, <strong>${escapeHtml(session.name)}</strong></span>
      <button id="btnLogout" class="btn outline">Cerrar sesión</button>`;
    document.getElementById('btnLogout').addEventListener('click', ()=> { clearSession(); updateAuthUI(); alert('Has cerrado sesión'); });
    btnPublish.style.display = 'inline-block';
  } else {
    authArea.innerHTML = `<button id="btnLogin" class="btn outline">Iniciar sesión</button>
      <button id="btnRegister" class="btn">Registrarse</button>`;
    
    document.getElementById('btnLogin').addEventListener('click', ()=> openModal(modalLogin));
    document.getElementById('btnRegister').addEventListener('click', ()=> openModal(modalRegister));
    btnPublish.style.display = 'none';
  }
}

function startEdit(id){
  const arr = loadNews();
  const n = arr.find(x=> x.id === id);
  if(!n){ alert('Noticia no encontrada'); return; }
  const session = loadSession();
  
  if(!session){ alert('Debes iniciar sesión para editar'); openModal(modalLogin); return; }
  
  document.getElementById('pubId')?.remove();
  const input = document.createElement('input'); input.type='hidden'; input.id='pubId'; input.value = n.id;
  publishForm.prepend(input);
  document.getElementById('pubTitle').value = n.title;
  document.getElementById('pubCategory').value = n.category;
  document.getElementById('pubImage').value = n.image || '';
  document.getElementById('pubContent').value = n.content;
  openModal(modalPublish);
  window.location.hash = '#nuevanoticia';
}

function deleteById(id){
  if(!confirm('¿Eliminar esta noticia?')) return;
  let arr = loadNews();
  arr = arr.filter(x=> x.id !== id);
  saveNews(arr);
  updateAll();
  alert('Noticia eliminada');
}

function openViewById(id){
  const arr = loadNews();
  const n = arr.find(x=> x.id === id);
  if(!n) return;
  modalView.dataset.id = n.id;
  viewTitle.textContent = n.title;
  viewMeta.textContent = `${n.category} • ${new Date(n.createdAt).toLocaleString()}`;
  if(n.image){ viewImage.src = n.image; viewImage.style.display='block'; viewImage.alt = n.title; } else viewImage.style.display='none';
  viewBody.textContent = n.content;
  openModal(modalView);
}

function updateAll(){
  const list = getFiltered();
  renderAll(list);
}

function getFiltered(){
  let arr = loadNews();
  if(currentCategory !== 'all') arr = arr.filter(x=> x.category === currentCategory);
  if(currentQuery.trim()){
    const q = currentQuery.trim().toLowerCase();
    arr = arr.filter(x=> x.title.toLowerCase().includes(q) || x.content.toLowerCase().includes(q));
  }
  arr.sort((a,b)=> b.createdAt - a.createdAt);
  return arr;
}

function init(){
  ensureSeed();
  applyUI();
  updateAuthUI();
  updateAll();
}

document.addEventListener('DOMContentLoaded', init);

const formNoticia = document.getElementById('formNoticia');
const contenedor = document.getElementById('contenedor');

formNoticia.addEventListener('submit', e => {
  e.preventDefault();
  const titulo = document.getElementById('tituloNoticia').value;
  const descripcion = document.getElementById('descripcionNoticia').value;
  const imagen = document.getElementById('imagenNoticia').value || 'img/default.jpg';

  const card = document.createElement('div');
  card.classList.add('card');
  card.innerHTML = `
    <img src="${imagen}" alt="${titulo}">
    <h3>${titulo}</h3>
    <p>${descripcion}</p>
  `;
  contenedor.appendChild(card);
  formNoticia.reset();
  alert('✅ ¡Noticia añadida correctamente!');
});

const formRegistro = document.getElementById('formRegistro');
formRegistro.addEventListener('submit', e => {
  e.preventDefault();
  const nombre = document.getElementById('nombre').value;
  const correo = document.getElementById('correo').value;
  alert(`🎉 Bienvenido ${nombre}! Tu cuenta con el correo ${correo} ha sido registrada.`);
  formRegistro.reset();
});
