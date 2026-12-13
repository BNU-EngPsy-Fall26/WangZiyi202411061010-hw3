// Render a safe, restricted Markdown dialect; never insert model HTML directly.
function mdEscape(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function mdInline(s){return String(s).split(/(`[^`\n]+`|\\\([^\n]+?\\\)|\$[^$\n]+\$)/g).map((p,i)=>i%2?`<code class="${p.startsWith('`')?'':'math-inline'}">${mdEscape(p.startsWith('`')||p.startsWith('$')?p.slice(1,-1):p.slice(2,-2))}</code>`:mdEscape(p).replace(/\*\*(.+?)\*\*|__(.+?)__/g,(_,a,b)=>'<strong>'+ (a??b)+'</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>').replace(/~~(.+?)~~/g,'<del>$1</del>')).join('');}
const mdList=/^(\s*)(?:(\d+)(?:[.)]\s+|、\s*)|([-*+])\s+)(.*)$/;
const mdNumberHeading=/^\d+[.)、]\s*\*\*([^*]+)\*\*\s*[:：]?$/;
const mdLabelNames='核心结论|核心发现|结论|一句话记忆|一句话总结|典型例子|例子|示例|举例|应用示例|常见误区|注意|观察|可能机制|机制解释|解释|设计启示|下一步验证';
function mdLabeled(s){
 const match=s.match(new RegExp('^(\\*\\*)?('+mdLabelNames+')(\\*\\*)?[:：](\\*\\*)?\\s*(.+)$'));
 if(!match)return null;
 let body=match[5];
 // A bold label and a bold sentence have different closing positions.
 if(match[1]&&!match[3]&&!match[4]&&body.includes('**'))body='**'+body;
 // A plain label may precede a separately bolded body; restore that opening marker.
 if(!match[1]&&!match[3]&&match[4]&&body.includes('**'))body='**'+body;
 return [match[0],match[2],body];
}
function mdDefinition(s){return s.match(/^\*\*([^*]+?)[:：]\*\*\s*(.+)$/)||s.match(/^\*\*([^*]+?)\*\*\s*[:：]\s*(.+)$/);}
function mdCallout(label,body){const kind=/结论|核心发现/.test(label)?'lead':/记忆|总结/.test(label)?'memory':/例|举例/.test(label)?'example':/误区|注意/.test(label)?'caution':/机制|解释/.test(label)?'mechanism':/观察/.test(label)?'observation':'note';return `<aside class="md-callout md-${kind}"><span class="md-callout-label">${mdEscape(label)}</span><div>${mdInline(body)}</div></aside>`;}
function renderReply(input){
 const lines=String(input??'').replace(/\r/g,'').split('\n').map(x=>x.replace(/^\t/g,'    '));let i=0,html='',sectionNumber=0;
 const tableCells=l=>l.trim().replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(x=>x.trim().replace(/\\\|/g,'|'));
 const source=l=>/^\*{0,2}(?:【出处】|出处[:：])/.test(l);
 const tableStart=j=>lines[j]?.includes('|')&&/^\s*\|?\s*:?-{3,}/.test(lines[j+1]||'');
 const isBlock=j=>{const l=(lines[j]||'').trim();return !l||/^```|^#{1,6}\s|^>|^---+$|^\\\[|^\$\$/.test(l)||source(l)||mdList.test(lines[j]||'')||/^\*\*[^*]+\*\*[:：]?$/.test(l)||mdLabeled(l)||tableStart(j);};
 function listAt(start){const first=lines[start].match(mdList),indent=first[1].length,ordered=!!first[2],items=[];let j=start;
  while(j<lines.length){const m=lines[j].match(mdList);if(!m||m[1].length!==indent||!!m[2]!==ordered||(indent===0&&mdNumberHeading.test(lines[j].trim())))break;
   const item={number:m[2]?Number(m[2]):null,text:m[4],extra:''};j++;
   while(j<lines.length){let next=j;while(next<lines.length&&!lines[next].trim())next++;if(next===lines.length){j=next;break;}
    const n=lines[next].match(mdList);if(n&&n[1].length>indent){const sub=listAt(next);if(sub.end===next)break;item.extra+=sub.html;j=sub.end;continue;}
    if(!n&&lines[next].match(/^\s*/)[0].length>indent){item.extra+='<p>'+mdInline(lines[next].trim())+'</p>';j=next+1;continue;}
    if(n&&n[1].length===indent&&!!n[2]===ordered&&!(indent===0&&mdNumberHeading.test(lines[next].trim())))j=next;break;
   }items.push(item);
  }
  if(!items.length)return {html:'',end:start};
  if(!ordered&&items.length>=2&&items.every(x=>mdDefinition(x.text)&&!x.extra)){return {html:'<dl class="md-definitions">'+items.map(x=>{const d=mdDefinition(x.text);return '<div><dt>'+mdInline(d[1])+'</dt><dd>'+mdInline(d[2])+'</dd></div>';}).join('')+'</dl>',end:j};}
  const tag=ordered?'ol':'ul';let expected=items[0].number||1;
  const content=items.map((x,k)=>{let val='';if(ordered){if(x.number!==1&&x.number!==expected){expected=x.number;val=` value="${expected}"`;}else if(k===0&&expected!==1){val=` value="${expected}"`;}expected++;}return `<li${val}>${mdInline(x.text)}${x.extra}</li>`;}).join('');
  return {html:`<${tag}${ordered?` start="${items[0].number||1}"`:''}>${content}</${tag}>`,end:j};
 }
 while(i<lines.length){let l=lines[i].trim();if(!l){i++;continue;}
  if(l.startsWith('```')){let buf=[];i++;while(i<lines.length&&!lines[i].trim().startsWith('```'))buf.push(lines[i++]);if(i<lines.length)i++;html+='<pre><code>'+mdEscape(buf.join('\n'))+'</code></pre>';continue;}
  if(/^\\\[.*\\\]$|^\$\$.+\$\$$/.test(l)){html+='<div class="math-block">'+mdEscape(l.slice(2,-2))+'</div>';i++;continue;}
  if(/^\\\[|^\$\$$/.test(l)){let buf=[l.replace(/^\\\[|^\$\$$/,'')];i++;while(i<lines.length&&!/\\\]|^\$\$$/.test(lines[i]))buf.push(lines[i++]);if(i<lines.length)buf.push(lines[i++].replace(/\\\]|\$\$/g,''));html+='<div class="math-block">'+mdEscape(buf.join(' '))+'</div>';continue;}
  if(tableStart(i)){let h=tableCells(l);i+=2;html+='<div class="table-wrap md-table"><table><thead><tr>'+h.map(x=>'<th>'+mdInline(x)+'</th>').join('')+'</tr></thead><tbody>';while(i<lines.length&&lines[i].includes('|')&&lines[i].trim())html+='<tr>'+tableCells(lines[i++]).map(x=>'<td>'+mdInline(x)+'</td>').join('')+'</tr>';html+='</tbody></table></div>';continue;}
  if(source(l)){html+='<aside class="reply-source">'+mdInline(l)+'</aside>';i++;continue;}
  const numbered=l.match(mdNumberHeading);if(numbered){sectionNumber++;html+=`<h5 class="md-number-heading"><span>${String(sectionNumber).padStart(2,'0')}</span>${mdInline(numbered[1])}</h5>`;i++;continue;}
  const heading=l.match(/^(#{1,6})\s+(.+)$/);if(heading){const level=Math.min(6,heading[1].length+2);if(level<=4)sectionNumber=0;html+=`<h${level} class="md-heading">${mdInline(heading[2])}</h${level}>`;i++;continue;}
  const labeled=mdLabeled(l);if(labeled){html+=mdCallout(labeled[1],labeled[2]);i++;continue;}
  if(/^\*\*[^*]+\*\*[:：]?$/.test(l)){sectionNumber=0;html+='<h4 class="md-heading">'+mdInline(l.replace(/[:：]$/,''))+'</h4>';i++;continue;}
  if(mdList.test(lines[i])){const parsed=listAt(i);if(parsed.end>i){html+=parsed.html;i=parsed.end;continue;}}
  if(l.startsWith('>')){const quote=[];while(i<lines.length&&lines[i].trim().startsWith('>'))quote.push(mdInline(lines[i++].trim().replace(/^>\s*/,'')));html+='<blockquote>'+quote.join('<br>')+'</blockquote>';continue;}
  if(/^---+$/.test(l)){html+='<hr>';i++;continue;}
  const para=[l];i++;while(i<lines.length&&!isBlock(i))para.push(lines[i++].trim());html+='<p>'+mdInline(para.join(' '))+'</p>';
 }return html;
}
window.renderReply=renderReply;
