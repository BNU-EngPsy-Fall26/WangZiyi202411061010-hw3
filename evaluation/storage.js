const V=CONFIG.VERSION,results={},storeKey='cogspace-eval-'+CONFIG.PROJECT+'-'+V+'-'+JSON.stringify(TESTS);let storageWarning='';
try{Object.assign(results,JSON.parse(localStorage.getItem(storeKey)||'{}'));}catch(e){storageWarning='本地存储不可用，请完成后及时导出。';}
Object.values(results).forEach(r=>{if(r.busy){delete r.busy;r.err='上次运行已中断，请重试。';}});
function persist(){try{localStorage.setItem(storeKey,JSON.stringify(results));return true;}catch(e){storageWarning='无法保存本地进度，请及时导出。';return false;}}
function downloadCSV(name,rows){const q=x=>'"'+String(x??'').replace(/"/g,'""')+'"';const a=document.createElement('a'),u=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
