(function(){
  const conf = window.__SOC_CONFIG__ || {};
  const API_BASE=conf.apiBaseUrl||`${location.protocol}//${location.host}`;
  const state={user:readUser(),token:localStorage.getItem('token')||'',perPage:8};

  function readUser(){ try{return JSON.parse(localStorage.getItem('user')||'null')}catch{return null} }
  function setUser(u){ localStorage.setItem('user',JSON.stringify(u)); state.user=u; }
  function clearSession(){ localStorage.removeItem('token');localStorage.removeItem('user');state.user=null;state.token=''; }
  function requireAuth(){ if(!localStorage.getItem('token')) location.href='/login.html'; }
  function requireRole(roles){ const u=state.user; if(!u||!roles.includes(u.role)){ showToast('Access denied for your role','error'); location.href='/index.html'; return false;} return true; }
  function roleLanding(role){
    if(!role) return '/index.html';
    if(role==='Administrator') return '/users/list.html';
    if(role==='Manager') return '/incidents/list.html';
    if(role==='Analyst' || role==='Security Analyst') return '/alerts/list.html';
    return '/index.html';
  }
  function authHeaders(){ const t=localStorage.getItem('token'); return t?{Authorization:t}:{ }; }
  function getErrorMessage(data,fallback){
    if(!data) return fallback;
    if(Array.isArray(data.errors)&&data.errors.length){
      return data.errors.map(err=>err&& (err.message||err.msg||err.error||String(err))).filter(Boolean).join(', ')||fallback;
    }
    if(data.errors&&typeof data.errors==='string') return data.errors;
    return data.message||data.error||fallback;
  }
  async function request(path,opt={}){ const headers=Object.assign({'Content-Type':'application/json'},authHeaders(),opt.headers||{}); const res=await fetch(API_BASE+path,Object.assign({},opt,{headers})); let data=null; try{data=await res.json()}catch{} if(res.status===401){ const reason=getErrorMessage(data,'Unauthorized'); clearSession(); location.href='/login.html'; throw new Error(reason); } if(!res.ok) throw new Error(getErrorMessage(data,`HTTP ${res.status}`)); return data; }

  async function login(user_name,password){ const data=await request('/auth/login',{method:'POST',body:JSON.stringify({user_name,password})}); localStorage.setItem('token',data.token); state.token=data.token; const payload=parseJwt(data.token)||{}; setUser({user_id:payload.user_id,role:payload.role}); return Object.assign({},data,{redirectTo:roleLanding(payload.role)}); }
  function logout(){ clearSession(); location.href='/login.html'; }

  function parseJwt(token){ try{const b=token.split('.')[1]; return JSON.parse(atob(b.replace(/-/g,'+').replace(/_/g,'/')));}catch{return null;} }
  function esc(s){ return String(s??'').replace(/[&<>'"/]/g, m=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;","/":"&#x2F;"}[m])); }
  function showToast(msg,type='info'){ const wrap=document.getElementById('toastWrap')||(()=>{const d=document.createElement('div');d.id='toastWrap';d.className='toast-wrap';document.body.appendChild(d);return d;})(); const t=document.createElement('div'); t.className='toast '+type; t.textContent=msg; wrap.appendChild(t); setTimeout(()=>t.remove(),3000); }
  function paginate(items,page,perPage){ const total=Math.max(1,Math.ceil(items.length/perPage)); const p=Math.min(total,Math.max(1,page)); const start=(p-1)*perPage; return {page:p,total,items:items.slice(start,start+perPage)}; }
  function setActiveNav(){ const p=location.pathname.split('/').slice(-2).join('/'); document.querySelectorAll('[data-nav]').forEach(a=>{ if(p.endsWith(a.getAttribute('data-nav'))) a.classList.add('active'); }); }
  function applyRoleNav(){ const u=state.user; document.querySelectorAll('[data-role]').forEach(el=>{ const roles=el.getAttribute('data-role').split(',').map(s=>s.trim()); if(!u||!roles.includes(u.role)) el.classList.add('hidden'); }); }

  const api={
    login,
    getAlerts:()=>request('/api/v1/alerts').then(r=>r.data||[]),
    getAlertById:(id)=>request('/api/v1/alerts/'+id).then(r=>r.data||null),
    createAlert:(payload)=>request('/api/v1/alerts',{method:'POST',body:JSON.stringify(payload)}),
    convertAlert:(id)=>request('/api/v1/alerts/'+id+'/convert',{method:'POST'}),
    linkAlertIncident:(alert_id,incident_id)=>request('/api/v1/alerts/assign',{method:'PUT',body:JSON.stringify({alert_id,incident_id})}),
    updateAlertStatus:(id,status)=>request('/api/v1/alerts/'+id+'/status',{method:'PUT',body:JSON.stringify({status})}).then(r=>r.data||null),

    getIncidents:()=>request('/api/v1/incidents').then(r=>r.data||[]),
    getIncident:(id)=>request('/api/v1/incidents/'+id).then(r=>r.data||null),
    updateIncidentStatus:(id,status)=>request('/api/v1/incidents/'+id+'/status',{method:'PUT',body:JSON.stringify({status})}).then(r=>r.data||null),
    assignAnalyst:(incident_id,analyst_id)=>request('/api/assign',{method:'POST',body:JSON.stringify({incident_id,analyst_id})}),

    getAssets:()=>request('/assets').then(r=>r||[]),
    createAsset:(payload)=>request('/assets',{method:'POST',body:JSON.stringify(payload)}),
    linkAssetIncident:(incident_id,asset_id)=>request('/assets/link-incident',{method:'POST',body:JSON.stringify({incident_id,asset_id})}),
    getAssetsByIncident:(incidentId)=>request('/assets/incident/'+incidentId).then(r=>r||[]),

    getResponses:()=>request('/responses').then(r=>r||[]),
    getResponsesByIncident:(incidentId)=>request('/responses/incident/'+incidentId).then(r=>r||[]),
    createResponse:(payload)=>request('/responses',{method:'POST',body:JSON.stringify(payload)}),

    getUsers:()=>request('/users').then(r=>r||[]),
    createUser:(payload)=>request('/users',{method:'POST',body:JSON.stringify(payload)}),
    updateUser:(id,payload)=>request('/users/'+id,{method:'PUT',body:JSON.stringify(payload)}),
    deleteUser:(id)=>request('/users/'+id,{method:'DELETE'}),
    getAnalysts:()=>request('/analysts').then(r=>r||[]),
  };

  window.SOC={state,api,esc,showToast,logout,requireAuth,requireRole,roleLanding,paginate,setActiveNav,applyRoleNav};
})();
