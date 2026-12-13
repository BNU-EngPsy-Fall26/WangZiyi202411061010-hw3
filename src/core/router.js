'use strict';
const $=id=>document.getElementById(id);const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function navigate(){let id=location.hash.slice(1)||'home';if(!['home','learn','discover','lab','design','usability'].includes(id))id='home';if(typeof window.labRunning==='function'&&window.labRunning()&&id!=='lab'){location.hash='lab';return;}document.querySelectorAll('.page').forEach(p=>p.hidden=p.id!==id);document.querySelectorAll('.nav nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+id));window.scrollTo(0,0);}
window.addEventListener('hashchange',navigate);navigate();
