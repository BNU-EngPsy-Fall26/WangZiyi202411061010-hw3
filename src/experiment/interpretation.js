// Compact positional tables retain trial-level evidence without repeating field names.
function interpretationMessage(a) {
  const round = x => x == null || !Number.isFinite(x) ? null : Number(x.toFixed(1));
  const cellRows = a.cells.map(c => [c.mode,c.angle,c.total,c.valid,c.correct,...[c.accuracy,c.mean_rt,c.median_rt,c.sd_rt,c.min_rt,c.max_rt].map(round)]);
  const costRows = a.costs.map(c => [c.angle,...[c.mean_cost,c.median_cost,c.accuracy_difference].map(round)]);
  const blockRows = a.blocks.map(b => [b.block,b.mode,...[b.early,b.late,b.change].map(round)]);
  const modeRows = a.modes.map(m => [m.mode,m.valid,m.correct,...[m.mean_rt,m.median_rt,m.accuracy].map(round)]);
  const trialRows = a.formal.map(t => [t.trial_id,t.block,t.map_mode,t.heading_angle,t.correct_response,t.response,t.accuracy,t.rt_ms,t.valid,t.invalid_reason || '']);
  const table = (header,rows) => header+'\n'+rows.map(row=>JSON.stringify(row)).join('\n');
  return [
    '这是一次单人FORT教学实验。north=北向上，heading=航向上，RT单位ms，正确率及差值单位%/百分点，null为缺失。以下各表每行按表头字段顺序排列；统计量由程序计算，保留一位小数，逐试次RT保留原始精度。仅有效正确试次用于RT统计。',
    '页面已由程序显示数值、方向、理论对照和慢反应敏感性。不要重新计算或复述任何RT、差值、百分比、原始试次数值；只解释方向与可能机制。135减180成本为正表示差值回落，负表示差值增大；北向上135减180RT同理，两者必须区分。使用中文地图名称。输出短Markdown：## 主要认知机制（1–2段，关键机制加粗）；## 值得检验的解释（用表格：观察模式 | 可能机制 | 如何区分，最多3行）；## 设计启示（短段）；## 下一步验证（1–2条具体方案）。根据实际数据选择解释，明确观察与假设；正确率天花板不能排除权衡；模式与区块顺序混淆；不作显著性、因果或能力诊断；末尾给课程出处。',
    table('条件：mode,angle,total,valid,correct,accuracy,meanRT,medianRT,SD,minRT,maxRT',cellRows),
    table('成本（north-heading）：angle,meanCost,medianCost,accuracyDiff',costRows),
    table('模式：mode,valid,correct,meanRT,medianRT,accuracy',modeRows),
    table('区块：block,mode,前10试次正确RT均值,后10试次正确RT均值,后-前',blockRows),
    table('总体：meanRT,medianRT,accuracy,大角度平均成本,135减45成本,135减180成本,北向上135减180RT,0度成本,无效数,过早数,页面切换数',[[a.mean_rt,a.median_rt,a.accuracy,a.large_cost,a.rise135,a.drop180,a.northDrop,a.baseline,a.invalid,a.anticipation,a.visibility].map(round)]),
    table('正式试次：id,block,mode,angle,正确按键,实际按键,正误(1/0),RT,有效(1/0),无效原因',trialRows)
  ].join('\n\n');
}
function checkInterpretationLength(message) {
  // Guard both code-point and UTF-8 byte limits conservatively.
  if (message.length > 7900 || new TextEncoder().encode(message).length > 7900) {
    throw new Error('实验数据超过解读接口的长度限制，请先导出 CSV');
  }
}
$('interpret').onclick=async()=>{
  if(!report||!confirm('将本次无姓名的试次数据发送给 AI 进行解读？对话会被记录。'))return;
  $('interpret').disabled=true;
  $('interpretAI').hidden=false;
  $('interpretOutput').textContent='正在分析…';
  try {
    const ticket=window.usabilityTicket?.('T2');const currentReport=report;const content=interpretationMessage(report);
    checkInterpretationLength(content);
    const r=await askAgent([{role:'user',content}],{session:newSession()});
    $('interpretOutput').innerHTML=renderReply(r.reply);if(currentReport===report)window.usabilityEvidence?.('T2',r,ticket,report.formal.length);
  } catch(e) {
    $('interpretOutput').textContent=e.message+'。可重试。';
  } finally {
    $('interpret').disabled=false;
  }
};

// Evidence panel is entirely deterministic; the model never supplies its numbers or labels.
function renderInterpretationEvidence(a){
 const out=$('interpretEvidence');if(!out||!a)return;
 const c=(mode,angle)=>a.cells.find(x=>x.mode===mode&&x.angle===angle);
 const cost=angle=>a.costs.find(x=>x.angle===angle)?.mean_cost??null;
 const deltaNorth=subtract(c('north',180).mean_rt,c('north',135).mean_rt);
 const deltaCost=subtract(cost(180),cost(135));
 const deltaMedian=subtract(c('north',180).median_rt,c('north',135).median_rt);
 const angleLarge=a.costs.filter(x=>x.angle>=90&&x.mean_cost!=null);
 const positives=angleLarge.filter(x=>x.mean_cost>0).length;
 const ms=x=>x==null?'—':signed(x)+' ms';
 const direction=(x,up,down)=>x==null?'数据不足':x>0?up:x<0?down:'无变化';
 const strip=(label,val,sub)=>`<div class="evidence-stat"><small>${label}</small><b>${val}</b><p>${sub}</p></div>`;
 const row=(name,obs,meaning)=>`<tr><td>${name}</td><td>${obs}</td><td>${meaning}</td></tr>`;
 const validModes=a.modes.filter(m=>m.accuracy!=null);
 const allCorrect=a.valid.length>0&&a.correct.length===a.valid.length;
 const baseline=a.baseline;
 let h='<div class="evidence-strip">'+strip('大角度：北向上更慢',`${positives} / ${angleLarge.length}`,`90°、135°、180° 的可比较条件`)+strip('北向上自身 135° → 180°',ms(deltaNorth),direction(deltaNorth,'反应时上升','反应时回落'))+strip('额外成本 135° → 180°',ms(deltaCost),direction(deltaCost,'成本增大','成本回落'))+'</div>';
 h+='<h4>理论与观察</h4><div class="table-wrap evidence-table"><table><thead><tr><th>理论关注点</th><th>实际观察</th><th>如何理解</th></tr></thead><tbody>';
 h+=row('较大角度的转换代价',angleLarge.length?`${positives}/${angleLarge.length} 个条件北向上更慢`:'—',angleLarge.length===3&&positives===3?'与额外转换代价的方向预测一致。':angleLarge.length?'比较各角度方向；结果不宜概括为统一趋势。':'缺少可比较的正确试次。');
 h+=row('180° 的替代策略',`北向上均值 ${ms(deltaNorth)}；中位数 ${ms(deltaMedian)}`,deltaNorth==null?'数据不足。':deltaNorth<0?'均值回落与替代策略预测相符；结合中位数和原始试次判断。':deltaNorth>0?'均值未回落；不能据此认定采用了替代策略。':'均值无变化。');
 h+=row('0° 对齐基线',ms(baseline),direction(baseline,'北向上较慢，检查区块及试次差异。','航向上较慢，检查区块及试次差异。'));
 h+=row('速度与准确率',validModes.map(m=>`${modeName(m.mode)} ${fmt(m.accuracy)}%`).join('；')||'—',allCorrect?'有效试次均正确，准确率存在天花板，无法从错误差异检验权衡。':'需结合正确率及反应时共同描述。');
 h+='</tbody></table></div>';
 // Compare the largest mean/median gaps, without calling any trial a statistical outlier.
 const sensitive=a.cells.filter(x=>x.correct>=2&&x.mean_rt!=null&&x.median_rt!=null).sort((x,y)=>Math.abs(y.mean_rt-y.median_rt)-Math.abs(x.mean_rt-x.median_rt));
 if(sensitive.length){h+='<h4>单次慢反应敏感性</h4><div class="evidence-detail">';for(const cell of sensitive.slice(0,2)){
  const trials=a.formal.filter(t=>t.valid&&t.accuracy&&t.map_mode===cell.mode&&t.heading_angle===cell.angle);let maxIndex=0;trials.forEach((t,i)=>{if(t.rt_ms>trials[maxIndex].rt_ms)maxIndex=i;});const slow=trials[maxIndex],without=mean(trials.filter((_,i)=>i!==maxIndex).map(t=>t.rt_ms));
  h+=`<article><h5>${modeName(cell.mode)} · ${cell.angle}°</h5><div class="evidence-big">${fmt(slow.rt_ms)} <small>ms</small></div><p>最慢正确试次（正式试次 ${a.formal.indexOf(slow)+1}）</p><p class="evidence-values">${trials.map(t=>fmt(t.rt_ms)).join(' · ')} ms</p><p>均值 <strong>${fmt(cell.mean_rt)}</strong>，中位数 <strong>${fmt(cell.median_rt)}</strong> ms</p><p>仅作敏感性比较：去掉最慢一次后均值为 <strong>${fmt(without)} ms</strong>。</p></article>`;
 }h+='</div><p class="fine">按均值与中位数的绝对差排序。敏感性比较不改变正式统计，也不等同于异常值判定。</p>';}
 const blockText=a.blocks.filter(b=>b.mode).map(b=>`${modeName(b.mode)} ${ms(b.change)}`).join('；');if(blockText)h+=`<aside class="md-callout md-observation"><span class="md-callout-label">区块内变化 · 后半段 − 前半段</span><div>${blockText}。模式与区块顺序在单次实验中混淆。</div></aside>`;
 out.innerHTML=h;
}
