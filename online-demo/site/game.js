"use strict";

const root=document.querySelector("#game-root");
const storageKey="vm-mirage-lab-v2";
const boards=[{id:"all",name:"三板块分散",desc:"三个板块一起观察"},{id:"主板",name:"主板",desc:"较成熟的上市板块"},{id:"创业板",name:"创业板",desc:"成长企业较集中"},{id:"科创板",name:"科创板",desc:"科技创新企业较集中"}];
const tiers=[{id:"low",name:"低波组",range:"D1—D3",deciles:[1,2,3]},{id:"middle",name:"中间组",range:"D4—D7",deciles:[4,5,6,7]},{id:"high",name:"高波组",range:"D8—D10",deciles:[8,9,10]}];
const people=[{id:"data",initial:"数",name:"数据研究员",desc:"审计费用降低，能看更长历史"},{id:"quant",initial:"模",name:"方法研究员",desc:"回看与压力测试费用降低"},{id:"voice",initial:"述",name:"沟通研究员",desc:"判断正确时信誉加分，失误时少扣分"}];
const missionInfo=[{title:"第一季 · 建立研究规范",desc:"前三个月至少完成 2 次研究行动。",test:h=>h.slice(0,3).filter(x=>x.research).length>=2},{title:"第二季 · 走出单一板块",desc:"前六个月至少研究 2 种板块范围。",test:h=>new Set(h.slice(0,6).map(x=>x.board)).size>=2},{title:"第三季 · 获得同行信任",desc:"九个月结束时，研究信誉达到 55。",test:(h,s)=>s.reputation>=55},{title:"终局 · 留下完整证据",desc:"全年至少完成 7 次研究行动。",test:h=>h.filter(x=>x.research).length>=7}];
const events=[
  {title:"研究所开门日",story:"第一份访客提问来了：低波组究竟是什么意思？",options:[{title:"制作通俗展板",cost:2,rep:2,insight:0},{title:"整理方法档案",cost:2,rep:0,insight:2}]},
  {title:"档案室排起长队",story:"月度记录堆在桌上，团队需要决定先做哪件事。",options:[{title:"检查数据口径",cost:2,rep:0,insight:2},{title:"开放参观讲解",cost:1,rep:1,insight:0}]},
  {title:"第一次季度答辩",story:"评审希望知道：一张好看的走势图，够不够说明问题？",options:[{title:"准备稳健性笔记",cost:2,rep:0,insight:2},{title:"讲清研究局限",cost:1,rep:2,insight:0}]},
  {title:"新的板块来信",story:"有人问，三个板块的低波现象一定一样吗？",options:[{title:"组织跨板块讨论",cost:2,rep:1,insight:1},{title:"完善术语说明",cost:1,rep:1,insight:0}]},
  {title:"图表设计评议",story:"访客看懂了颜色，却没看懂区间。研究所如何改进？",options:[{title:"制作交互说明",cost:2,rep:2,insight:0},{title:"复核区间计算",cost:2,rep:0,insight:2}]},
  {title:"半年开放日",story:"大厅里挤满想听结论的人。团队需要决定展示重点。",options:[{title:"展示研究过程",cost:2,rep:1,insight:1},{title:"开设问答角",cost:1,rep:2,insight:0}]},
  {title:"旧假设受到挑战",story:"一位研究员提出：过去有效的方法，换个时段可能失灵。",options:[{title:"做历史分段回看",cost:2,rep:0,insight:2},{title:"公开征集反例",cost:1,rep:1,insight:1}]},
  {title:"研究笔记遗失一页",story:"团队要重建推导过程，也要保留不确定的部分。",options:[{title:"重建审计记录",cost:2,rep:0,insight:2},{title:"发布勘误说明",cost:1,rep:2,insight:0}]},
  {title:"第三次同行评议",story:"评审要求说明：100 股探索样本能代表多大范围？",options:[{title:"补充样本限制",cost:1,rep:2,insight:0},{title:"整理研究路线图",cost:2,rep:0,insight:2}]},
  {title:"新成员的提案",story:"新研究员想把一份复杂报告改写给普通访客看。",options:[{title:"支持报告改写",cost:2,rep:2,insight:0},{title:"安排方法训练",cost:2,rep:0,insight:2}]},
  {title:"终期展览筹备",story:"年度展览快开始了，展厅只够放下一项重点成果。",options:[{title:"展示误差与反转",cost:2,rep:1,insight:1},{title:"展示研究日志",cost:1,rep:2,insight:0}]},
  {title:"最后一封读者来信",story:"读者想知道：什么是这一年最诚实的研究结论？",options:[{title:"写下方法与限制",cost:1,rep:2,insight:0},{title:"整理全年证据",cost:2,rep:0,insight:2}]}
];
const escapeHtml=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const signed=(value,digits=2)=>(value>=0?"+":"")+value.toFixed(digits);
const avg=values=>values.length?values.reduce((sum,value)=>sum+value,0)/values.length:0;
const month=(year,round)=>`${year}-${String(round+1).padStart(2,"0")}`;
const money=value=>`${value} 点`;
let rows=[],byDate=new Map(),dates=[],save=null,theme=localStorage.getItem("vm-theme")==="light"?"light":"dark";

function setupData(input){
  rows=input.filter(row=>Array.isArray(row)&&row.length>=5&&Number.isFinite(Number(row[3])));
  byDate=new Map();
  for(const row of rows){if(!byDate.has(row[0]))byDate.set(row[0],[]);byDate.get(row[0]).push(row);}
  dates=[...byDate.keys()].sort();
  if(![2023,2024,2025].every(year=>Array.from({length:12},(_,i)=>byDate.has(month(year,i))).every(Boolean)))throw Error("历史月份不完整");
}
function newSave(year){return {version:2,year,round:0,stage:"prepare",budget:10,reputation:50,index:100,insight:0,staff:{data:0,quant:0,voice:0},board:"all",tier:"low",guess:"uncertain",confidence:"calm",research:null,eventChoice:null,history:[]};}
function loadSave(){
  try{const value=JSON.parse(localStorage.getItem(storageKey)||"null");if(!value||value.version!==2||![2023,2024,2025].includes(value.year)||!Number.isInteger(value.round)||value.round<0||value.round>11||!Array.isArray(value.history)||value.history.length>12||!["prepare","reveal","ending"].includes(value.stage))return null;return value;}catch{return null;}
}
function persist(){try{localStorage.setItem(storageKey,JSON.stringify(save));}catch{}}
function chooseTheme(){document.body.className=theme;document.querySelector("#theme-toggle").textContent=theme==="dark"?"切换浅色":"切换深色";}
function relevant(row,board,tier){return (board==="all"||row[1]===board)&&tier.deciles.includes(row[2]);}
function returnAt(date,board,tierId){const tier=tiers.find(item=>item.id===tierId)||tiers[0],group=(byDate.get(date)||[]).filter(row=>relevant(row,board,tier));const weight=group.reduce((v,row)=>v+row[4],0);return weight?group.reduce((v,row)=>v+row[3]*row[4],0)/weight:0;}
function spreadAt(date,board){return returnAt(date,board,"low")-returnAt(date,board,"high");}
function knownMonths(){const current=month(save.year,save.round);return dates.filter(date=>date<current);}
function selectedLabel(){return boards.find(x=>x.id===save.board)?.name||"三板块分散";}
function researchCost(type){return type==="audit"?Math.max(1,2-save.staff.data):Math.max(1,3-save.staff.quant);}
function researchDetails(){
  if(!save.research)return "选择一项研究行动，获得能帮助本月判断的历史线索。也可以保留经费，直接提交判断。";
  const history=knownMonths(),last=history.at(-1),board=save.board;
  if(save.research==="audit"){
    const count=save.staff.data?Math.min(6,history.length):Math.min(3,history.length),recent=history.slice(-count),spreads=recent.map(date=>spreadAt(date,board)*100);
    return `审计完成：${selectedLabel()}最近 ${count} 个月，低波组相对高波组的平均差为 ${signed(avg(spreads))} 个百分点；${spreads.filter(x=>x>0).length} 个月低波领先。样本是分组汇总，不能代表整个市场。`;
  }
  if(save.research==="backtest"){
    const recent=history.slice(-Math.min(save.staff.quant?12:6,history.length)),values=recent.map(date=>returnAt(date,board,save.tier)*100);
    return `历史回看：当前选择的「${tiers.find(x=>x.id===save.tier).name}」在过去 ${recent.length} 个月，月均 ${signed(avg(values))}%，其中 ${values.filter(x=>x>0).length} 个月为正。过去表现不会自动延续。`;
  }
  const recent=history.slice(-12),values=recent.map(date=>spreadAt(date,board)*100),worst=Math.min(...values),best=Math.max(...values);
  return `压力测试：过去 ${recent.length} 个月，低波相对高波的月差曾落在 ${signed(worst)} 到 ${signed(best)} 个百分点之间。历史极值不是未来边界。`;
}
function signal(){
  const history=knownMonths(),last=history.at(-1),recent=history.slice(-3).map(date=>spreadAt(date,save.board)*100),average=avg(recent),lastValue=spreadAt(last,save.board)*100;
  if(Math.abs(lastValue)>5)return {symbol:"◈",title:"最近一个月出现较大分歧",body:`${selectedLabel()}上个月低波减高波为 ${signed(lastValue)} 个百分点。先区分短期跳动与稳定规律。`};
  if(Math.sign(lastValue)!==Math.sign(average)&&Math.abs(average)>.5)return {symbol:"◇",title:"短期方向发生变化",body:`最近三个月月差均值 ${signed(average)}，上个月却是 ${signed(lastValue)} 个百分点。一次反转不足以证明新规律。`};
  return {symbol:"✦",title:"市场信号仍有迷雾",body:`最近三个月月差均值 ${signed(average)} 个百分点。这些线索都来自已发生的月份，下一月结果尚未揭晓。`};
}
function lineChart(valuesA,valuesB,labels){
  const n=Math.max(valuesA.length,2),all=[...valuesA,...valuesB],low=Math.min(...all)-.02,high=Math.max(...all)+.02,plot=(values)=>values.map((value,i)=>`${i?"L":"M"} ${30+i*660/(n-1)} ${135-(value-low)*108/(high-low)}`).join(" ");
  return `<svg class="screen-chart" viewBox="0 0 720 165" role="img" aria-label="${escapeHtml(labels)}"><line class="screen-grid" x1="30" y1="135" x2="690" y2="135"/><line class="screen-grid" x1="30" y1="81" x2="690" y2="81"/><line class="screen-grid" x1="30" y1="27" x2="690" y2="27"/><path class="screen-line" d="${plot(valuesA)}"/><path class="screen-line alt" d="${plot(valuesB)}"/><text class="screen-label" x="30" y="158">${escapeHtml(labels.split(" / ")[0]||"")}</text><text class="screen-label" x="660" y="158">${escapeHtml(labels.split(" / ")[1]||"")}</text></svg>`;
}
function marketScreen(includeCurrent=false){
  const history=knownMonths(),view=includeCurrent?[...history,month(save.year,save.round)]:history,selected=view.slice(-10);let low=1,high=1;const lineA=[],lineB=[];
  for(const date of selected){low*=1+returnAt(date,save.board,"low");high*=1+returnAt(date,save.board,"high");lineA.push(low);lineB.push(high);}
  return `<div class="screen"><div class="screen-header"><span>HISTORICAL SIGNAL / ${escapeHtml(selectedLabel())}</span><span class="screen-badge">${includeCurrent?"本月已揭晓":"仅显示已知月份"}</span></div>${lineChart(lineA,lineB,`${selected.at(0)} / ${selected.at(-1)}`)}<div class="screen-legend"><span><i></i>低波 D1—D3</span><span><i class="gold"></i>高波 D8—D10</span></div></div>`;
}
function progress(){return `<div class="season-progress" role="img" aria-label="第 ${save.round+1} 个月，共 12 个月">${Array.from({length:12},(_,i)=>`<span class="${i<save.round?"done":i===save.round?"current":""}"></span>`).join("")}</div>`;}
function status(){return `<div class="status-row"><div class="status-card"><span>研究经费</span><strong>${money(save.budget)}</strong><small>每月基础补助 +2</small></div><div class="status-card"><span>研究信誉</span><strong>${save.reputation}</strong><small>判断与复盘共同影响</small></div><div class="status-card"><span>虚拟组合指数</span><strong>${save.index.toFixed(1)}</strong><small>起点 100 · 历史样本推演</small></div><div class="status-card"><span>研究积累</span><strong>${save.insight}</strong><small>行动与团队带来的积累</small></div></div>`;}
function mission(){const quarter=Math.floor(save.round/3),info=missionInfo[quarter];return `<div class="mission-card"><span class="eyebrow">QUARTER MISSION</span><h2>${info.title}</h2><p>${info.desc}</p><p class="mission-reward">完成奖励：经费 +3 · 信誉 +2</p></div>`;}
function eventPanel(){const item=events[save.round],selected=save.eventChoice;return `<section class="pane"><span class="eyebrow">STORY EVENT / ${String(save.round+1).padStart(2,"0")}</span><h2>${item.title}</h2><p class="pane-sub">${item.story}</p><div class="research-grid">${item.options.map((option,i)=>`<button class="research-option ${selected===String(i)?"selected":""}" type="button" data-action="event" data-value="${i}" ${selected!==null||save.budget<option.cost?"disabled":""}><strong>${option.title} · 经费 ${option.cost}</strong><span>信誉 +${option.rep} · 研究积累 +${option.insight}</span></button>`).join("")}<button class="research-option ${selected==="skip"?"selected":""}" type="button" data-action="event" data-value="skip" ${selected!==null?"disabled":""}><strong>暂缓处理</strong><span>不消耗经费，也不获得额外积累</span></button></div><p class="unit">本月选定后无法更改；事件属于虚构经营剧情，不影响历史收益。</p></section>`;}
function staffPanel(){return `<section class="pane"><span class="eyebrow">OPERATIONS</span><h2>经营研究所</h2><p class="pane-sub">升级团队会消耗经费，但能力保留到本章节结束。</p><div class="staff-list">${people.map(person=>{const level=save.staff[person.id],cost=4+level*3;return `<div class="staff"><span class="staff-icon">${person.initial}</span><div><strong>${person.name} · Lv.${level}</strong><small>${person.desc}</small></div><button type="button" data-action="upgrade" data-value="${person.id}" ${level>=2||save.budget<cost||save.stage!=="prepare"?"disabled":""}>${level>=2?"已满级":`升级 ${cost}`}</button></div>`}).join("")}</div></section>`;}
function researchPanel(){const actions=[{id:"audit",title:"数据审计",desc:"查看最近几个月的低波与高波差异"},{id:"backtest",title:"历史回看",desc:"核对当前组合在过去月份的表现"},{id:"stress",title:"压力测试",desc:"找出历史差异的较大波动范围"}];return `<section class="pane"><span class="eyebrow">RESEARCH DESK</span><h2>本月研究行动</h2><p class="pane-sub">每个月最多选择一项。研究费用不会改变真实历史结果。</p><div class="research-grid">${actions.map(action=>`<button class="research-option ${save.research===action.id?"selected":""}" type="button" data-action="research" data-value="${action.id}" ${save.research||save.budget<researchCost(action.id)?"disabled":""}><strong>${action.title} · ${researchCost(action.id)} 点</strong><span>${action.desc}</span></button>`).join("")}</div><div class="research-result"><strong>${save.research?"研究备忘录":"小股提示"}</strong><br>${escapeHtml(researchDetails())}</div></section>`;}
function choice(value,selected,label,sub,action){return `<button type="button" class="choice ${selected===value?"selected":""}" data-action="${action}" data-value="${escapeHtml(value)}" aria-pressed="${selected===value}"><strong>${escapeHtml(label)}</strong>${sub?`<small>${escapeHtml(sub)}</small>`:""}</button>`;}
function decisionPanel(){const s=signal();return `<section class="pane"><span class="eyebrow">MARKET CONSOLE</span><h2>分析室 · ${month(save.year,save.round)}</h2><p class="pane-sub">此刻只能看到上个月及更早的记录。先看线索，再制定本月方案。</p>${marketScreen()}<div class="signal"><span>${s.symbol}</span><div><b>${s.title}</b><br>${s.body}</div></div><hr class="rule"><div class="decision-group"><h3>① 选择研究的板块范围</h3><div class="choice-grid">${boards.map(item=>choice(item.id,save.board,item.name,item.desc,"board")).join("")}</div></div><div class="decision-group"><h3>② 选择虚拟组合的波动分组</h3><div class="choice-grid tiers">${tiers.map(item=>choice(item.id,save.tier,item.name,item.range,"tier")).join("")}</div></div><p class="decision-summary">组合指数按所选板块和分组的历史月度汇总收益推演；没有真实持仓，也不模拟交易成本。换板块会同步更新左侧研究备忘录与下方判断对象。</p></section>`;}
function predictionPanel(){const guide=save.research?"线索已经整理好啦。先想想它有什么遗漏，再写下你的判断；承认不确定也是一种研究能力。":"还没研究也可以推进，但别把直觉说成证据。看看经费和任务，决定这轮要不要做功课。";return `<section class="pane"><div class="guide"><span class="guide-avatar" aria-hidden="true">✦</span><div><strong>小股 · 本月提醒</strong><p>${guide}</p></div></div><hr class="rule"><h2>写下你的判断</h2><p class="pane-sub">猜的是所选板块范围内，下个月低波组与高波组谁领先。</p><div class="forecast-options">${choice("low",save.guess,"低波领先","D1—D3","guess")}${choice("high",save.guess,"高波领先","D8—D10","guess")}${choice("uncertain",save.guess,"暂难判断","保留不确定","guess")}</div><h3>把握程度</h3><div class="confidence">${choice("calm",save.confidence,"谨慎","","confidence")}${choice("firm",save.confidence,"较有把握","","confidence")}${choice("bold",save.confidence,"很有把握","","confidence")}</div><button class="primary commit" type="button" data-action="commit" ${save.eventChoice===null?"disabled":""}>${save.eventChoice===null?"先处理本月事件":"提交本月决策 · 揭晓结果"}</button><p class="commit-note">判断正确会增加信誉；自信却判断错误会扣得更多。选择“暂难判断”时，把握程度不计分。</p></section>`;}
function timeline(){return `<section class="timeline"><h2>年度研究日志</h2><div class="timeline-track">${Array.from({length:12},(_,i)=>{const item=save.history[i];return `<div class="timeline-month ${item?"done":i===save.round?"current":""}"><small>${save.year}</small>${String(i+1).padStart(2,"0")} 月${item?`<b class="${item.actualReturn>=0?"positive":"negative"}">${signed(item.actualReturn*100,1)}%</b>`:""}</div>`}).join("")}</div></section>`;}
function renderIntro(){const active=save&&save.stage!=="ending";root.innerHTML=`<div class="intro"><section class="intro-hero"><span class="eyebrow">SINGLE PLAYER / HISTORICAL RESEARCH</span><h1>在迷雾里，<br><em>经营一间研究所。</em></h1><p>经营团队与经费，逐月研究低波现象，建立虚拟组合，写下判断，再用真实历史样本检验它。12 个月后，你留下的是收益曲线，也是研究信誉。</p><div class="hero-steps"><span>经营研究团队</span><span>研究历史线索</span><span>逐月揭晓与复盘</span><span>自动保存进度</span></div></section><div class="intro-side">${active?`<div class="season-card"><span class="eyebrow">CONTINUE</span><h2>继续 ${save.year} 年的研究</h2><p>已进行到第 ${save.round+1} / 12 个月 · 信誉 ${save.reputation}</p><button class="primary" type="button" data-action="continue">继续经营</button></div>`:""}${[2023,2024,2025].map(year=>`<div class="season-card"><span class="season-meta">${year} / 12 个月章节</span><h2>${{2023:"初建研究所",2024:"分歧中的方法",2025:"终局研究答辩"}[year]}</h2><p>使用 ${year} 年的月度探索样本。每一章可独立游玩，先前月份的结果会作为线索。</p><button class="secondary" type="button" data-action="start" data-value="${year}">${active?"开始新章节":"开始本章"}</button></div>`).join("")}<p class="micro">数据：Tushare Pro 的 100 股探索样本汇总。人员、经费、信誉和任务为虚构游戏规则；不提供个股买卖，也不接入实时行情。</p></div></div>`;}
function renderGame(){const current=month(save.year,save.round);root.innerHTML=`<div class="game-head"><div><span class="eyebrow">YEAR ${save.year} · MONTH ${String(save.round+1).padStart(2,"0")}/12</span><h1>研究行动：${current}</h1><p>本月结果尚未揭晓 · 游戏自动保存在这台设备上</p></div><div class="head-actions"><button class="secondary" type="button" data-action="home">章节选择</button></div></div>${progress()}${status()}<div class="lab-grid"><div class="lab-column left">${staffPanel()}${researchPanel()}</div><div class="lab-column"><div>${decisionPanel()}</div></div><div class="lab-column right">${mission()}${eventPanel()}${predictionPanel()}<section class="pane"><span class="eyebrow">THE RULE</span><h2>研究比猜对更重要</h2><p class="pane-sub">判断与结果会分开记录。每季度有一项经营委托，完成后获得额外经费和信誉。</p><p class="unit">当前数据是 100 股探索样本；虚拟组合与游戏分数不能用于实际投资决策。</p></section></div></div>${timeline()}`;}
function grade(){const score=save.reputation+save.insight*2;return score>=95?"首席研究所":score>=73?"可信研究所":score>=55?"成长研究所":"待改进研究所";}
function renderReveal(){const item=save.history.at(-1),repClass=item.repDelta>=0?"positive":"negative",returnClass=item.actualReturn>=0?"positive":"negative",correct=item.guess==="uncertain"?"选择了保留不确定":item.correct?"判断方向吻合":"判断方向相反";root.innerHTML=`<div class="game-head"><div><span class="eyebrow">MONTHLY DEBRIEF / ${item.date}</span><h1>本月档案已解封</h1><p>数据结果属于历史样本；经营得分来自游戏规则。</p></div><button class="secondary" type="button" data-action="home">章节选择</button></div>${progress()}<div class="reveal"><div class="result-banner"><span class="eyebrow">DECISION REVIEW</span><h2>${escapeHtml(correct)}</h2><p>${escapeHtml(selectedLabel())} · ${tiers.find(x=>x.id===item.tier).name} · ${item.research?"完成了研究行动":"本月未做研究行动"}</p></div><div class="result-grid"><div class="status-card"><span>虚拟组合本月变化</span><strong class="${returnClass}">${signed(item.actualReturn*100)}%</strong><small>来自历史汇总数据</small></div><div class="status-card"><span>低波 − 高波月差</span><strong>${signed(item.spread*100)} 点</strong><small>按所选板块范围计算</small></div><div class="status-card"><span>研究信誉变化</span><strong class="${repClass}">${signed(item.repDelta,0)}</strong><small>当前信誉 ${save.reputation}</small></div></div><div class="lab-grid"><section class="pane"><span class="eyebrow">EVIDENCE BOARD</span><h2>把走势放回时间里</h2>${marketScreen(true)}<p class="decision-summary">两条线展示该板块低波与高波分组的历史路径。单月差异不能说明长期规律。</p></section><section class="pane"><span class="eyebrow">WHAT CHANGED</span><h2>研究复盘</h2><div class="result-explain"><p><b>虚拟组合：</b>从 ${item.beforeIndex.toFixed(1)} 到 ${save.index.toFixed(1)}。所选分组的历史月度汇总收益为 ${signed(item.actualReturn*100)}%。</p><p><b>判断：</b>${item.guess==="uncertain"?"你保留了不确定性。":`你判断${item.guess==="low"?"低波":"高波"}领先，把握程度为${{calm:"谨慎",firm:"较有把握",bold:"很有把握"}[item.confidence]}。`}实际低波减高波为 ${signed(item.spread*100)} 个百分点。</p><p><b>经营：</b>${item.research?"研究行动增加了积累，并在信誉结算中体现。":"保留了研究经费，但没有新增研究积累。"}本月基础经费补助 +2。${item.mission?`季度委托${item.mission.success?"完成，额外获得经费 +3、信誉 +2。":"未完成，本季没有额外奖励。"}`:""}</p><p class="muted">历史结果不可提前见到；团队升级和研究行动不会修改历史收益。</p></div></section><section class="pane"><span class="eyebrow">CURRENT LAB</span><h2>研究所状态</h2><p>经费 <b>${money(save.budget)}</b></p><p>信誉 <b>${save.reputation}</b></p><p>研究积累 <b>${save.insight}</b></p><p>虚拟组合指数 <b>${save.index.toFixed(1)}</b></p><div class="result-actions"><button class="primary" type="button" data-action="next">${save.round===11?"查看年度结算":"进入下个月"}</button></div></section></div>${timeline()}</div>`;}
function renderEnding(){const first=save.history[0],last=save.history.at(-1),researchCount=save.history.filter(x=>x.research).length,missionCount=save.history.filter(x=>x.mission?.success).length,indexValues=[100,...save.history.map(x=>x.index)];root.innerHTML=`<div class="ending"><div class="ending-hero"><span class="eyebrow">YEAR ${save.year} / FINAL REPORT</span><h1>${grade()}</h1><p>12 个月过去，研究所留下了 ${researchCount} 次研究行动、${missionCount} 项完成的季度委托，以及每一次写在结果前的判断。</p></div><div class="ending-grid"><div class="ending-card"><span>研究信誉</span><strong>${save.reputation}</strong><small>谨慎表达与正确判断都重要</small></div><div class="ending-card"><span>虚拟组合指数</span><strong>${save.index.toFixed(1)}</strong><small>起点 100 · 仅供游戏复盘</small></div><div class="ending-card"><span>研究积累</span><strong>${save.insight}</strong><small>知识与团队能力的合计</small></div></div><div class="screen"><div class="screen-header"><span>LAB JOURNAL / ${first.date}—${last.date}</span><span class="screen-badge">年度组合路径</span></div>${lineChart(indexValues,indexValues.map(()=>100),"起点 / 年末")}<div class="screen-legend"><span><i></i>虚拟组合指数</span><span><i class="gold"></i>起点 100</span></div></div><div class="pane"><h2>年度复盘</h2><p class="muted">你尝试了 ${new Set(save.history.map(x=>x.board)).size} 种板块范围、${new Set(save.history.map(x=>x.tier)).size} 种波动分组。${save.history.filter(x=>x.guess!=="uncertain").length} 个月写下明确方向，${save.history.filter(x=>x.guess==="uncertain").length} 个月选择保留不确定。</p><p class="muted">这份记录展示的是历史探索样本中的决策过程，不能推断未来 A 股或个股表现。重新游玩其他年份，可以比较相同方法在不同时段的局限。</p></div><div class="button-row"><button class="secondary" type="button" data-action="download">下载研究日志</button><button class="primary" type="button" data-action="home">选择其他章节</button></div></div>`;}
function render(){chooseTheme();if(!rows.length)return;if(!save||showIntro){renderIntro();return;}if(save.stage==="prepare")renderGame();else if(save.stage==="reveal")renderReveal();else renderEnding();}
let showIntro=true;
function start(year){if(save&&save.stage!=="ending"&&!window.confirm("开始新章节会覆盖这台设备上的当前游戏进度。要继续吗？"))return;save=newSave(year);showIntro=false;persist();render();window.scrollTo({top:0,behavior:"smooth"});}
function commit(){
  if(save.eventChoice===null)return;
  const date=month(save.year,save.round),actualReturn=returnAt(date,save.board,save.tier),spread=spreadAt(date,save.board),correct=save.guess==="low"?spread>=0:save.guess==="high"?spread<0:null;
  const confidencePoints={calm:1,firm:3,bold:5}[save.confidence]||1,voice=save.staff.voice;
  let repDelta=save.guess==="uncertain"?(Math.abs(spread*100)<=1.5?2:0):correct?confidencePoints+voice:-confidencePoints+Math.min(voice,1);
  if(save.research){repDelta+=1;save.insight+=2;}else save.insight+=0;
  const beforeIndex=save.index;save.index=Math.max(0,save.index*(1+actualReturn));save.reputation=Math.max(0,Math.min(100,save.reputation+repDelta));save.budget+=2;
  const entry={date,board:save.board,tier:save.tier,guess:save.guess,confidence:save.confidence,research:save.research,eventChoice:save.eventChoice,actualReturn,spread,correct,repDelta,beforeIndex,index:save.index,mission:null};save.history.push(entry);
  if(save.round%3===2){const quarter=Math.floor(save.round/3),success=missionInfo[quarter].test(save.history,save);entry.mission={quarter,success};if(success){save.budget+=3;save.reputation=Math.min(100,save.reputation+2);entry.repDelta+=2;}}
  save.stage="reveal";persist();render();window.scrollTo({top:0,behavior:"smooth"});
}
function downloadLog(){const header="月份,板块范围,波动分组,研究行动,判断,把握程度,虚拟组合月收益,低波减高波月差,月末组合指数,信誉变化";const lines=save.history.map(item=>[item.date,item.board,item.tier,item.research||"无",item.guess,item.confidence,(item.actualReturn*100).toFixed(4),(item.spread*100).toFixed(4),item.index.toFixed(2),item.repDelta].join(","));const blob=new Blob(["\ufeff"+header+"\n"+lines.join("\n")+"\n"],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download=`mirage-lab-${save.year}.csv`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
root.addEventListener("click",event=>{const button=event.target.closest("button[data-action]");if(!button||button.disabled)return;const action=button.dataset.action,value=button.dataset.value;
  if(action==="start"){start(Number(value));return;}
  if(action==="continue"){showIntro=false;render();return;}
  if(action==="home"){showIntro=true;render();window.scrollTo({top:0,behavior:"smooth"});return;}
  if(action==="download"){downloadLog();return;}
  if(!save||save.stage==="ending")return;
  if(action==="next"){if(save.round===11){save.stage="ending";}else{save.round++;save.stage="prepare";save.research=null;save.eventChoice=null;save.guess="uncertain";save.confidence="calm";}persist();render();window.scrollTo({top:0,behavior:"smooth"});return;}
  if(save.stage!=="prepare")return;
  if(action==="upgrade"&&people.some(x=>x.id===value)){const level=save.staff[value],cost=4+level*3;if(level>=2||save.budget<cost)return;save.budget-=cost;save.staff[value]++;save.insight++;}
  else if(action==="research"&&["audit","backtest","stress"].includes(value)){const cost=researchCost(value);if(save.research||save.budget<cost)return;save.budget-=cost;save.research=value;}
  else if(action==="event"&&save.eventChoice===null){if(value==="skip")save.eventChoice="skip";else{const option=events[save.round].options[Number(value)];if(!option||save.budget<option.cost)return;save.budget-=option.cost;save.reputation=Math.min(100,save.reputation+option.rep);save.insight+=option.insight;save.eventChoice=value;}}
  else if(action==="board"&&boards.some(x=>x.id===value))save.board=value;
  else if(action==="tier"&&tiers.some(x=>x.id===value))save.tier=value;
  else if(action==="guess"&&["low","high","uncertain"].includes(value))save.guess=value;
  else if(action==="confidence"&&["calm","firm","bold"].includes(value))save.confidence=value;
  else if(action==="commit"){commit();return;}
  else return;
  persist();render();
});
document.querySelector("#theme-toggle").addEventListener("click",()=>{theme=theme==="dark"?"light":"dark";localStorage.setItem("vm-theme",theme);render();});
chooseTheme();
fetch("/data.json").then(response=>{if(!response.ok)throw Error("数据加载失败");return response.json();}).then(input=>{setupData(input);save=loadSave();render();}).catch(error=>{root.innerHTML=`<div class="empty">研究档案暂时没有加载成功：${escapeHtml(error.message)}。请刷新页面重试。</div>`;});
