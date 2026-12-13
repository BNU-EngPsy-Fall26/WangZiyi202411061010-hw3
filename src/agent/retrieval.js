function retrieveCards(question){const q=String(question||'').toLowerCase();const score=CARDS.map(c=>({c,n:c.keys.toLowerCase().split(' ').filter(k=>q.includes(k)).length+(q.includes(c.week.toLowerCase())?4:0)}));return score.filter(x=>x.n>0).sort((a,b)=>b.n-a.n).slice(0,3).map(x=>x.c);}
// 保留全课程作为兜底；相关卡片置前，不丢失跨章知识。
function buildSystem(messages=[]){const ranked=retrieveCards(messages.map(m=>m.content).join(' '));const ordered=[...ranked,...CARDS.filter(c=>!ranked.includes(c))];return [AGENT_MD,'# 课程知识卡（相关内容优先）',ordered.map(c=>`${c.week} ${c.title}\n${c.items.join('\n')}\n例：${c.example}\n出处：${c.source}`).join('\n\n'),SKILL].join('\n\n');}
Object.assign(window,{buildSystem,CARDS,TOPICS,retrieveCards});
