// Restore a completed CogSpace experiment from its original CSV export.
function parseTrialCSV(text) {
  const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
  const header=lines.shift().split(',');
  const fields=['trial_id','phase','block','map_mode','heading_angle','target_bearing','correct_response','response','accuracy','rt_ms','valid','invalid_reason'];
  if(header.length!==fields.length||new Set(header).size!==fields.length||fields.some(k=>!header.includes(k)))throw new Error('请选择 CogSpace 导出的原始 fort_trials.csv');
  const rows=lines.map(line=>{
    const values=line.split(',');
    if(values.length!==header.length)throw new Error('CSV 行格式不正确');
    const r=Object.fromEntries(header.map((k,i)=>[k,values[i]]));
    for(const k of ['trial_id','block','heading_angle','target_bearing','accuracy','rt_ms','valid']){
      if(r[k].trim()===''||!Number.isFinite(Number(r[k])))throw new Error('CSV 含无效数值');
      r[k]=Number(r[k]);
    }
    if(!Number.isInteger(r.trial_id)||r.trial_id<1||!['practice','formal'].includes(r.phase)||!MODES.includes(r.map_mode)||!ANGLES.includes(r.heading_angle)||r.target_bearing<0||r.target_bearing>=360||!['L','R'].includes(r.correct_response)||!['L','R'].includes(r.response)||r.accuracy!==Number(r.correct_response===r.response)||![0,1].includes(r.valid)||r.rt_ms<0||!['','visibility','anticipation'].includes(r.invalid_reason)||Boolean(r.valid)!==(r.invalid_reason==='')||(r.valid&&r.rt_ms<100))throw new Error('CSV 含不符合实验格式的记录');
    return r;
  }).sort((a,b)=>a.trial_id-b.trial_id);
  const formal=rows.filter(r=>r.phase==='formal');
  if(rows.length!==44||formal.length!==40||rows.some((r,i)=>r.trial_id!==i+1||(i<4?(r.phase!=='practice'||r.block!==0):(r.phase!=='formal'||r.block!==(i<24?1:2)))))throw new Error('CSV 必须包含完整的 4 次练习和 40 次正式试次');
  if([1,2].some(b=>new Set(formal.filter(r=>r.block===b).map(r=>r.map_mode)).size!==1)||formal[0].map_mode===formal[20].map_mode||MODES.some(m=>ANGLES.some(a=>['L','R'].some(s=>formal.filter(r=>r.map_mode===m&&r.heading_angle===a&&r.correct_response===s).length!==2))))throw new Error('CSV 的正式试次条件不完整');
  return rows;
}
$('importTrial').onclick=()=>$('trialFile').click();
$('trialFile').onchange=async()=>{
  const file=$('trialFile').files[0];if(!file)return;
  try {
    const rows=parseTrialCSV(await file.text());
    data=rows;
    $('labIntro').hidden=true;
    finish(true);
    $('importTrialStatus').textContent='';
  }catch(e){$('importTrialStatus').textContent=e.message;}
  finally{$('trialFile').value='';}
};
