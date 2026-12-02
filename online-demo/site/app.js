"use strict";
const $=s=>document.querySelector(s), root=$("#content"), boards=["主板","创业板","科创板"];
const state={raw:[],mode:"real",start:2022,end:2025,boards:[...boards],measure:"60日历史波动率",weight:"等权",tab:"overview",compare:10,roll:12,horizon:3,lookback:24,messages:[],loading:false,theme:localStorage.getItem("vm-theme")==="light"?"light":"dark"};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pp=x=>(x*100).toFixed(2), sign=x=>(x>=0?"+":"")+Number(x).toFixed(2);
const sum=a=>a.reduce((x,y)=>x+y,0), mean=a=>a.length?sum(a)/a.length:0;
const quant=(a,p)=>{if(!a.length)return 0;const x=[...a].sort((m,n)=>m-n),i=(x.length-1)*p,k=Math.floor(i);return x[k]+((x[k+1]??x[k])-x[k])*(i-k)};
const rng=seed=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const noise=(r)=>{let u=Math.max(r(),1e-9),v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
const mkOptions=(values,selected)=>values.map(x=>'<option value="'+esc(x)+'"'+(String(x)===String(selected)?" selected":"")+'>'+esc(x)+'</option>').join("");
function setTheme(){document.body.className=state.theme;$("#dark-theme").classList.toggle("selected",state.theme==="dark");$("#light-theme").classList.toggle("selected",state.theme==="light");}
function setFilterOptions(){
  const real=state.mode==="real",minimum=real?2022:2010;
  state.start=Math.max(minimum,Math.min(state.start,2025));state.end=Math.max(state.start,Math.min(state.end,2025));
  const years=Array.from({length:2026-minimum},(_,i)=>minimum+i);
  $("#start").innerHTML=mkOptions(years,state.start);$("#end").innerHTML=mkOptions(years.filter(y=>y>=state.start),state.end);
  const measures=real?["60日历史波动率"]:["60日历史波动率","20日历史波动率（模拟）","下行波动率（模拟）","特质波动率 IVOL（模拟）"];
  const weights=real?["等权"]:["等权","规模倾斜（模拟）","低波偏重（模拟）"];
  if(!measures.includes(state.measure))state.measure=measures[0];if(!weights.includes(state.weight))state.weight=weights[0];
  $("#measure").innerHTML=mkOptions(measures,state.measure);$("#weight").innerHTML=mkOptions(weights,state.weight);
  $("#filter-note").textContent=real?"真实数据暂只有已计算的 60 日波动率和等权结果；其他口径需要重新处理个股日行情。":"模拟口径通过改变排序演示敏感性，并非从个股日行情重新计算的真实 IVOL 或下行波动率。";
  $("#source-tag").textContent=real?"Tushare Pro · 100 股探索样本":"模拟数据 · 用于学习交互";
  $("#source-caption").textContent=real?"真实样本截至 2025 年 12 月；适合练习检验问题，不代替今天的全市场行情。":"数字由程序固定种子生成，适合试参数、学方法，不能当作真实 A 股结论。";
}
function demoRows(){
  const r=rng(20261118),out=[],months=[];
  for(let y=2010;y<=2025;y++)for(let m=1;m<=12;m++)months.push(y+"-"+String(m).padStart(2,"0"));
  const market=months.map(()=>.004+noise(r)*.045);
  for(const [board,bias] of [["主板",.001],["创业板",-.001],["科创板",0]])for(let d=1;d<=10;d++)months.forEach((date,i)=>{
    if(board==="科创板"&&Number(date.slice(0,4))<2020)return;
    out.push([date,board,d,market[i]*(.7+d*.06)+(6-d)*.0013+bias+noise(r)*(.013+d*.001),1]);
  });
  return out;
}
let simulated=null;
function preparedRows(){
  let rows=(state.mode==="real"?state.raw:(simulated??=demoRows())).filter(r=>Number(r[0].slice(0,4))>=state.start&&Number(r[0].slice(0,4))<=state.end);
  if(state.mode==="demo"&&state.measure!=="60日历史波动率"){
    const scale={"20日历史波动率（模拟）":1.2,"下行波动率（模拟）":2,"特质波动率 IVOL（模拟）":2.8}[state.measure],r=rng(20261125+Math.round(scale*10)),groups=new Map();
    for(const item of rows){const k=item[0]+"|"+item[1];if(!groups.has(k))groups.set(k,[]);groups.get(k).push([...item,item[2]+noise(r)*scale]);}
    rows=[];for(const group of groups.values()){group.sort((a,b)=>a[5]-b[5]);group.forEach((item,i)=>rows.push([item[0],item[1],i+1,item[3],item[4]]));}
  }
  if(state.mode==="demo"&&state.weight!=="等权")rows=rows.map(x=>[x[0],x[1],x[2],x[3]+(state.weight==="规模倾斜（模拟）"?-.0015+x[2]*.0002:.0012-x[2]*.00018),x[4]]);
  return rows;
}
function derive(){
  const all=preparedRows(),rows=all.filter(x=>state.boards.includes(x[1])),groups=new Map();
  for(const x of rows){const key=x[0]+"|"+x[2];let g=groups.get(key);if(!g){g={date:x[0],d:x[2],weighted:0,n:0};groups.set(key,g)}g.weighted+=x[3]*x[4];g.n+=x[4];}
  const monthly=[...groups.values()].map(g=>({...g,ret:g.weighted/g.n})).sort((a,b)=>a.date.localeCompare(b.date)||a.d-b.d),byDate=new Map(),byDecile=Array.from({length:10},()=>[]);
  for(const x of monthly){if(!byDate.has(x.date))byDate.set(x.date,{});byDate.get(x.date)[x.d]=x.ret;byDecile[x.d-1].push(x);}
  for(const group of byDecile){let v=1;for(const x of group){v*=1+x.ret;x.value=v;}}
  const dates=[...byDate.keys()].sort(),spread=dates.filter(d=>byDate.get(d)[1]!=null&&byDate.get(d)[10]!=null).map(date=>({date,value:byDate.get(date)[1]-byDate.get(date)[10]}));
  const annual=new Map();for(const x of spread){const y=x.date.slice(0,4);let v=annual.get(y)||{year:y,value:0,months:0};v.value+=x.value;v.months++;annual.set(y,v);}
  const ranked=byDecile.map((g,i)=>({d:i+1,annual:(Math.pow(1+mean(g.map(x=>x.ret)),12)-1)*100}));
  return {all,rows,monthly,byDate,byDecile,dates,spread,annual:[...annual.values()],ranked};
}
function stats(values){
  const n=values.length,m=mean(values);if(n<2)return {mean:m,t:0,low:0,high:0,n};
  const e=values.map(x=>x-m),maxLag=Math.min(6,n-1);let v=sum(e.map(x=>x*x))/n;
  for(let lag=1;lag<=maxLag;lag++){let c=0;for(let i=lag;i<n;i++)c+=e[i]*e[i-lag];v+=2*(1-lag/(maxLag+1))*c/n;}
  const se=Math.sqrt(Math.max(v,0)/n);return {mean:m,t:se?m/se:0,low:m-1.96*se,high:m+1.96*se,n};
}
function svgLine(series,opts={}){
  const width=720,height=opts.height||260,left=53,right=15,top=18,bottom=33,items=series.flatMap(s=>s.values.map((y,i)=>[i,y])).filter(p=>Number.isFinite(p[1])),n=Math.max(2,...series.map(s=>s.values.length)),vals=items.map(p=>p[1]);
  if(!vals.length)return '<div class="note">目前没有足够的数据画这张图。</div>';
  let low=Math.min(...vals),high=Math.max(...vals);if(high===low){low-=1;high+=1}else{const pad=(high-low)*.1;low-=pad;high+=pad}
  const x=i=>left+i*(width-left-right)/(n-1),y=v=>top+(high-v)*(height-top-bottom)/(high-low);
  let svg='<svg class="chart" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="'+esc(opts.label||"历史走势图")+'">';
  for(let i=0;i<4;i++){const v=low+(high-low)*i/3,Y=y(v);svg+='<line class="chart-grid" x1="'+left+'" y1="'+Y+'" x2="'+(width-right)+'" y2="'+Y+'"/><text class="chart-label" x="3" y="'+(Y+4)+'">'+(opts.percent?v.toFixed(1):v.toFixed(2))+'</text>';}
  svg+='<line class="chart-axis" x1="'+left+'" y1="'+(height-bottom)+'" x2="'+(width-right)+'" y2="'+(height-bottom)+'"/>';
  if(opts.labels){for(let i=0;i<n;i+=Math.max(1,Math.floor(n/5))){svg+='<text class="chart-label" x="'+x(i)+'" y="'+(height-7)+'" text-anchor="middle">'+esc(opts.labels[i]||"")+'</text>';}}
  for(const [j,s] of series.entries()){let started=false,p="";s.values.forEach((v,i)=>{if(!Number.isFinite(v))return;p+=(started?" L":"M")+x(i).toFixed(1)+","+y(v).toFixed(1);started=true});svg+='<path class="chart-line '+(j?"alt":"")+'" d="'+p+'"/>';}
  return svg+'</svg>';
}
function svgBars(values,labels,opts={}){
  const width=720,height=opts.height||235,left=44,right=10,top=15,bottom=44,min=Math.min(0,...values),max=Math.max(0,...values),range=max-min||1,baseline=top+max*(height-top-bottom)/range,bw=(width-left-right)/values.length;
  let s='<svg class="chart" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="'+esc(opts.label||"分组柱状图")+'"><line class="chart-axis" x1="'+left+'" y1="'+baseline+'" x2="'+(width-right)+'" y2="'+baseline+'"/>';
  values.forEach((v,i)=>{const barH=Math.abs(v)*(height-top-bottom)/range,Y=v>=0?baseline-barH:baseline;const fill=opts.colors?opts.colors[i]:(v>=0?"var(--accent)":"var(--coral)");s+='<rect x="'+(left+i*bw+bw*.15)+'" y="'+Y+'" width="'+(bw*.7)+'" height="'+Math.max(2,barH)+'" rx="4" fill="'+fill+'"><title>'+esc(labels[i])+': '+sign(v)+' 个百分点</title></rect><text class="chart-label" x="'+(left+(i+.5)*bw)+'" y="'+(height-10)+'" text-anchor="middle">'+esc(labels[i])+'</text>';});
  return s+'</svg>';
}
const metric=(label,value,small="")=>'<div class="metric"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong>'+(small?'<small>'+esc(small)+'</small>':"")+'</div>';
function heatmap(spread){
  const groups=new Map();for(const x of spread){const y=x.date.slice(0,4),q=Math.floor((Number(x.date.slice(5))-1)/3)+1,k=y+"|"+q;groups.set(k,(groups.get(k)||0)+x.value*100);}
  const years=[...new Set(spread.map(x=>x.date.slice(0,4)))].reverse();let out='<div class="heat"><span></span>'+[1,2,3,4].map(q=>'<span>Q'+q+'</span>').join("");
  for(const year of years){out+='<span>'+year+'</span>';for(let q=1;q<=4;q++){const v=groups.get(year+"|"+q);const strength=v==null?0:Math.min(.5,Math.abs(v)/25);const color=v==null?"var(--surface2)":v>=0?"color-mix(in srgb,var(--accent) "+Math.round((.15+strength)*100)+"%,var(--surface))":"color-mix(in srgb,var(--coral) "+Math.round((.15+strength)*100)+"%,var(--surface))";out+='<div class="heat-cell" style="background:'+color+'" title="'+year+' Q'+q+': '+(v==null?"无数据":sign(v)+" 个百分点")+'">'+(v==null?"—":sign(v))+'</div>';}}
  return out+'</div>';
}
function renderOverview(d){
  const vals=d.spread.map(x=>x.value),wins=d.annual.filter(x=>x.value>0).length,baseDates=d.byDecile[0].map(x=>x.date);
  const comparison=d.all.reduce((map,x)=>{const k=x[1]+"|"+x[0];if(!map.has(k))map.set(k,{});map.get(k)[x[2]]=x[3];return map},new Map()),boardValues=boards.map(b=>mean([...comparison].filter(([k])=>k.startsWith(b+"|")).map(([,v])=>v[1]!=null&&v[10]!=null?(v[1]-v[10])*100:null).filter(Number.isFinite)));
  const pair=d.dates.filter(date=>d.byDate.get(date)[1]!=null&&d.byDate.get(date)[state.compare]!=null).map(date=>({date,value:d.byDate.get(date)[1]-d.byDate.get(date)[state.compare]}));
  const rolling=pair.map((x,i)=>i+1>=state.roll?sum(pair.slice(i+1-state.roll,i+1).map(p=>p.value))*100:NaN);
  return '<section class="section"><h2>先看一眼：低波和高波，谁走得更远？</h2><p class="lead">D1 是过去波动较小的一组，D10 是波动较大的一组。先看两组路径，再换设定，看看结论会不会变。</p><div class="metric-grid">'+metric("月均差（百分点）",sign(mean(vals)*100),"D1 月收益减 D10 月收益")+metric("D1 领先的年份",wins+" / "+d.annual.length)+metric("可比较的月份",vals.length+" 期")+'</div><div class="panel"><h3>两组的累计走势</h3>'+svgLine([{values:d.byDecile[0].map(x=>x.value)},{values:d.byDecile[9].map(x=>x.value)}],{labels:baseDates,label:"D1 与 D10 累计净值"})+'<div class="legend"><span><i class="swatch a"></i>低波 D1</span><span><i class="swatch b"></i>高波 D10</span></div></div></section>'+
  '<div class="grid-two section"><div class="panel"><h3>十组收益，排成一列</h3>'+svgBars(d.ranked.map(x=>x.annual),d.ranked.map(x=>"D"+x.d),{colors:d.ranked.map(x=>x.d===1?"var(--accent)":x.d===10?"var(--coral)":"var(--muted)"),label:"十分位年化收益率"})+'<p class="statline">按月均收益复利换算，单位：%。D1 波动最低。</p></div><div class="panel"><h3>哪些季度出现反转？</h3>'+heatmap(d.spread)+'<p class="statline">格子里的数字是季度 D1－D10 月度收益差的算术和，单位：百分点。</p></div></div>'+
  '<section class="section"><h2>换个设定，答案会变吗？</h2><p class="lead">当前：'+state.start+'—'+state.end+' · '+esc(state.boards.join("、"))+' · '+esc(state.measure)+' · '+esc(state.weight)+'</p><div class="control-row"><label>拿 D1 与哪一组比？<select id="compare">'+mkOptions(Array.from({length:9},(_,i)=>i+2),state.compare)+'</select></label><label>滚动观察窗口：<b id="roll-value">'+state.roll+' 个月</b><input id="roll" class="range" type="range" min="3" max="24" value="'+state.roll+'"></label></div><div class="grid-two"><div class="panel"><h3>组合路径</h3>'+svgLine([{values:d.byDecile[0].map(x=>x.value)},{values:d.byDecile[state.compare-1].map(x=>x.value)}],{labels:baseDates,label:"D1 与对照组净值"})+'<div class="legend"><span><i class="swatch a"></i>低波 D1</span><span><i class="swatch b"></i>对照 D'+state.compare+'</span></div></div><div class="panel"><h3>滚动 '+state.roll+' 个月收益差</h3>'+svgLine([{values:rolling}],{labels:pair.map(x=>x.date),percent:true,label:"滚动收益差"})+'</div></div><p class="statline">D1 对 D'+state.compare+'：月均差 '+sign(mean(pair.map(x=>x.value))*100)+' 个百分点。滚动窗口重叠，曲线用于观察时段变化。</p></section>'+
  '<section class="panel"><h3>三个板块，结果一样吗？</h3>'+svgBars(boardValues,boards,{label:"板块月均收益差"})+'<p class="statline">这里保留三个板块作参照；它们仍只是当前年份的探索样本。</p></section>';
}
function forecast(d){
  const spread=d.spread,vals=spread.map(x=>x.value),look=Math.min(state.lookback,vals.length),recent=vals.slice(-look),r=rng(20261125+look*10+state.horizon),draws=[];
  for(let i=0;i<4000;i++){let v=0;for(let j=0;j<state.horizon;j++)v+=recent[Math.floor(r()*recent.length)];draws.push(v*100);}
  const guesses=[];for(let i=12;i<vals.length;i++)guesses.push({guess:mean(vals.slice(i-12,i)),actual:vals[i]});
  return {point:mean(draws),low:quant(draws,.1),high:quant(draws,.9),look,draws,tests:guesses.length,mae:mean(guesses.map(x=>Math.abs(x.guess-x.actual)))*100,zero:mean(guesses.map(x=>Math.abs(x.actual)))*100};
}
function renderForecast(d){
  const f=forecast(d),bins=Array.from({length:22},()=>0),min=Math.min(...f.draws),max=Math.max(...f.draws);for(const x of f.draws)bins[Math.min(21,Math.floor((x-min)/(max-min||1)*22))]++;
  return '<section class="section"><h2>下一观察期，会怎样？</h2><p class="lead">从已有月份的 D1－D10 收益差里重复抽样，看看未来几个月可能落在哪个范围。它研究的是组合差，不是今天 A 股指数涨跌。</p><div class="control-row"><label>向前看几个月？<b id="horizon-value">'+state.horizon+' 个月</b><input id="horizon" class="range" type="range" min="1" max="6" value="'+state.horizon+'"></label><label>参考最近多少个月？<b id="lookback-value">'+f.look+' 个月</b><input id="lookback" class="range" type="range" min="6" max="'+Math.max(6,Math.min(60,d.spread.length))+'" value="'+f.look+'"></label></div><div class="metric-grid four">'+metric("中心值",sign(f.point),"百分点")+metric("80% 范围下沿",sign(f.low),"百分点")+metric("80% 范围上沿",sign(f.high),"百分点")+metric("参考月份",f.look)+'</div><div class="panel"><h3>重复抽样的结果分布</h3>'+svgBars(bins,bins.map((_,i)=>i%4===0?(min+i*(max-min)/22).toFixed(0):""),{label:"未来组合收益差模拟分布",height:240})+'<p class="statline">截至 '+(d.spread.at(-1)?.date||"—")+'，从最近 '+f.look+' 个月重复抽取 4000 组。范围不是保证，未来市场可能完全不同。</p></div><div class="note" style="margin-top:16px"><strong>先检验一下：</strong>用过去 12 个月均值猜下个月，在 '+f.tests+' 次历史回看中，平均猜错约 <strong>'+f.mae.toFixed(2)+' 个百分点</strong>；如果每次都猜 0，平均误差是 '+f.zero.toFixed(2)+' 个百分点。误差越小越好，但不能保证未来。</div></section>'+
  '<section class="panel section"><h2>想亲自经营一间研究所？</h2><p class="lead">Mirage Lab 是独立的 12 个月经营游戏。管理团队与经费、研究历史线索，逐月揭晓你的判断。</p><a class="button" href="/game" style="display:inline-block;text-decoration:none">进入 Mirage Lab 游戏</a></section>';
}
function renderEvidence(d){
  const vals=d.spread.map(x=>x.value),s=stats(vals),annual=d.annual,rolling=d.spread.map((x,i)=>i>=11?sum(d.spread.slice(i-11,i+1).map(v=>v.value))*100:NaN);
  return '<section class="section"><h2>证据到底有多强？</h2><p class="lead">一张图看起来很有说服力，还得问：差距多大、持续多久、会不会只是样本碰巧如此？</p><div class="metric-grid">'+metric("月均差距",sign(s.mean*100)+" 个百分点")+metric("统计检验 t 值",sign(s.t))+metric("95% 近似区间","["+sign(s.low*100)+", "+sign(s.high*100)+"]","单位：百分点")+'</div><details><summary>先读懂：十分位、区间、滚动窗口</summary><p><b>十分位</b>：按波动率从小到大分十组，D1 最低，D10 最高。</p><p><b>95% 近似区间</b>：显示当前样本估计的不确定性，不是未来有 95% 概率落在这里。</p><p><b>滚动 12 个月</b>：每往后一个月，重新汇总最近 12 个月；相邻窗口共享许多月份。</p><p><b>Newey–West</b>：修正标准误的方法，考虑相邻月份可能有关联。</p></details><div class="button-row" style="margin:15px 0"><button class="button ghost" id="download-summary">导出当前研究摘要</button><button class="button ghost" id="download-data">下载月度组合 CSV</button></div></section>'+
  '<div class="grid-two section"><div class="panel"><h3>哪些年份 D1 领先？</h3>'+svgBars(annual.map(x=>x.value*100),annual.map(x=>x.year),{label:"年度 D1-D10 收益差"})+'</div><div class="panel"><h3>优势有没有持续？</h3>'+svgLine([{values:rolling}],{labels:d.spread.map(x=>x.date),label:"12个月滚动差值"})+'</div></div><div class="panel section"><h3>再缩小到季度看看</h3>'+heatmap(d.spread)+'</div>'+
  '<section class="section"><h2>这份数据从哪里来？</h2><div class="metric-grid">'+metric("原始抽样股票",state.mode==="real"?"100":"固定种子")+metric("用于分组的记录",state.mode==="real"?"4500":"演示数据")+metric("收益数据截止",d.spread.at(-1)?.date||"—")+'</div><p class="lead">'+(state.mode==="real"?"来源是 Tushare Pro 的 100 股分层探索样本。月末先按过去 60 个交易日波动率排队，再看下月收益，避免把未来数据放进排序。":"本模式由程序固定种子生成，只用于试参数和理解分析方法，不是市场证据。")+'</p><div class="note">样本只覆盖 100 只股票，历史 ST 状态、风险因子和交易成本未充分处理；不能直接代表整个 A 股市场。</div></section>'+
  '<section class="section"><h2>十组结果明细</h2><div class="panel table-scroll"><table class="data-table"><thead><tr><th>组别</th><th>平均月收益</th><th>年化换算收益</th><th>有效月份</th></tr></thead><tbody>'+d.ranked.map((x,i)=>'<tr><td>D'+x.d+'</td><td>'+sign(mean(d.byDecile[i].map(v=>v.ret))*100)+'%</td><td>'+sign(x.annual)+'%</td><td>'+d.byDecile[i].length+'</td></tr>').join("")+'</tbody></table></div><p class="statline">年化为月均收益的复利换算；历史探索结果不代表未来表现。</p></section>';
}
function htmlText(text){
  const lines=String(text||"").split(/\r?\n/),out=[];let table=[];
  const flush=()=>{if(!table.length)return;const rows=table.filter(line=>!/^\s*\|?\s*[-:| ]+\|?\s*$/.test(line)).map(line=>line.split("|").map(x=>x.trim()).filter((x,i,a)=>!(i===0&&x==="")&&!(i===a.length-1&&x==="")));if(rows.length){out.push('<table>'+rows.map((cells,i)=>'<tr>'+cells.map(x=>'<'+(i?"td":"th")+'>'+esc(x)+'</'+(i?"td":"th")+'>').join("")+'</tr>').join("")+'</table>')}table=[]};
  for(const line of lines){if(line.includes("|")&&line.split("|").length>=3){table.push(line);continue}flush();if(line.trim())out.push('<p>'+esc(line).replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>")+'</p>');}
  flush();return out.join("");
}
function renderChat(d){
  const messages=state.messages.length?state.messages:[{role:"assistant",content:"嗨，我是小股 ✦！看图、试预测、找数据里的反转，都可以问我。"}];
  return '<section class="section"><div class="chat-head"><div><h2>小股研究室 ✦</h2><p class="lead">看到不懂的图，直接问小股；也可以连续追问，或先点一个灵感问题。</p></div><button class="button ghost" id="clear-chat">清空对话</button></div><div class="note">小股会结合左侧筛选结果回答。对话次数不限；涉及少见术语时，也可以让它用一句话解释。</div><details><summary>D1、IVOL、Newey–West 是什么？</summary><p><b>D1 / D10</b>：按波动率分十组后，起伏最小／最大的两组。<b>IVOL</b>：剔除大盘等共同波动后，股票自身剩下的起伏。<b>Newey–West</b>：考虑相邻月份可能有关联的一种误差估计方法。</p></details><div class="quick"><button data-quick="用一句话概括当前筛选结果，注意数据边界">📈 一句话看结论</button><button data-quick="哪些年份低波没有跑赢高波？简要解释年度图">🔎 哪些年份反转？</button><button data-quick="请展示当前十分位年化收益表，并用一句话说明怎么读">📋 给我收益表</button></div><div class="chat-shell" id="chat-shell">'+messages.map(m=>'<div class="message '+m.role+'"><div class="avatar" aria-hidden="true">'+(m.role==="user"?"👩🏻‍🚀":"🤖")+'</div><div class="bubble">'+htmlText(m.content)+(m.table||"")+'</div></div>').join("")+(state.loading?'<div class="message assistant"><div class="avatar">🤖</div><div class="bubble"><span class="typing">小股正在整理思路 <i></i><i></i><i></i></span></div></div>':"")+'</div><form class="chat-form" id="chat-form"><textarea id="chat-input" maxlength="1000" placeholder="在这里接着聊：比如“这张图稳不稳？”" aria-label="给小股发消息"></textarea><button class="button" type="submit" '+(state.loading?"disabled":"")+'>发送</button></form></section>';
}
function currentEvidence(d){
  const s=stats(d.spread.map(x=>x.value)),wins=d.annual.filter(x=>x.value>0).length;
  return {mode:state.mode,start:state.start,end:state.end,boards:state.boards.join("、"),measure:state.measure,weight:state.weight,months:s.n,mean:sign(s.mean*100),winYears:wins,years:d.annual.length,t:sign(s.t),ci:"["+sign(s.low*100)+", "+sign(s.high*100)+"]",recent12:sign(sum(d.spread.slice(-12).map(x=>x.value))*100),deciles:d.ranked.map(x=>"D"+x.d+" "+sign(x.annual)+"%").join("；")};
}
function download(name,text,type){const blob=new Blob([text],{type}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
async function sendChat(prompt){
  if(state.loading||!prompt.trim())return;
  const d=derive(),history=state.messages.map(x=>({role:x.role,content:x.content}));
  state.messages.push({role:"user",content:prompt.trim().slice(0,1000)});state.loading=true;renderContent();
  try{const res=await fetch("/api/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({message:prompt.trim(),history,evidence:currentEvidence(d)})});const value=await res.json();if(!res.ok||value.error)throw new Error(value.error||"请求失败");
    let table="";if(/表格|收益表|收益率表|年度表|数据表|列表/.test(prompt)){const annual=/年度|年份|逐年/.test(prompt);table='<div class="table-scroll"><table class="data-table"><thead><tr>'+(annual?"<th>年份</th><th>D1－D10 收益差</th><th>样本月数</th>":"<th>组别</th><th>年化收益率</th>")+'</tr></thead><tbody>'+(annual?d.annual.map(x=>'<tr><td>'+x.year+'</td><td>'+sign(x.value*100)+' 个百分点</td><td>'+x.months+'</td></tr>').join(""):d.ranked.map(x=>'<tr><td>D'+x.d+'</td><td>'+sign(x.annual)+'%</td></tr>').join(""))+'</tbody></table></div>';}
    state.messages.push({role:"assistant",content:value.answer,table});
  }catch(err){state.messages.push({role:"assistant",content:"抱歉，这次没接上模型： "+String(err.message||err)+" 你可以稍后再试。"});}
  finally{state.loading=false;renderContent();}
}
function renderContent(){
  setTheme();setFilterOptions();document.querySelectorAll(".tabs button").forEach(b=>b.classList.toggle("active",b.dataset.tab===state.tab));
  if(!state.raw.length){root.innerHTML='<div class="panel">研究数据加载中…</div>';return;}
  if(!state.boards.length){root.innerHTML='<div class="note">至少选择一个板块，图表才能开始工作。</div>';return;}
  const d=derive();if(!d.spread.length){root.innerHTML='<div class="note">这个筛选暂时没有可比较的月份。试试扩大年份或换个板块。</div>';return;}
  root.innerHTML=state.tab==="overview"?renderOverview(d):state.tab==="forecast"?renderForecast(d):state.tab==="evidence"?renderEvidence(d):renderChat(d);
  if(state.tab==="overview"){
    $("#compare").addEventListener("change",e=>{state.compare=Number(e.target.value);renderContent()});
    $("#roll").addEventListener("input",e=>{state.roll=Number(e.target.value);renderContent()});
  }else if(state.tab==="forecast"){
    $("#horizon").addEventListener("change",e=>{state.horizon=Number(e.target.value);renderContent()});
    $("#lookback").addEventListener("change",e=>{state.lookback=Number(e.target.value);renderContent()});
  }else if(state.tab==="evidence"){
    $("#download-summary").addEventListener("click",()=>{const e=currentEvidence(d);download("volatility_mirage_summary.md","# Volatility Mirage · 筛选结果摘要\n\n- 数据："+(state.mode==="real"?"Tushare Pro 100 股探索样本":"模拟演示")+"\n- 筛选："+e.start+"—"+e.end+"；"+e.boards+"；"+e.measure+"；"+e.weight+"\n- D1－D10 月均差："+e.mean+" 个百分点\n- Newey–West t 值："+e.t+"\n- 95% 近似区间："+e.ci+" 个百分点\n- 有效月数："+e.months+"\n\n限制：探索性样本或模拟数据，不代表全 A 股或未来表现。","text/markdown")});
    $("#download-data").addEventListener("click",()=>download("volatility_mirage_portfolio_monthly.csv","date,board,decile,ret,n\n"+(state.mode==="real"?state.raw:preparedRows()).map(x=>x.join(",")).join("\n"),"text/csv"));
  }else{
    $("#clear-chat").addEventListener("click",()=>{state.messages=[];renderContent()});
    document.querySelectorAll("[data-quick]").forEach(b=>b.addEventListener("click",()=>sendChat(b.dataset.quick)));
    $("#chat-form").addEventListener("submit",e=>{e.preventDefault();const input=$("#chat-input");sendChat(input.value)});
    $("#chat-input").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendChat(e.target.value)}});
    const shell=$("#chat-shell");shell.scrollTop=shell.scrollHeight;
  }
}
function bind(){
  $("#dark-theme").addEventListener("click",()=>{state.theme="dark";localStorage.setItem("vm-theme","dark");renderContent()});
  $("#light-theme").addEventListener("click",()=>{state.theme="light";localStorage.setItem("vm-theme","light");renderContent()});
  $("#mode").addEventListener("change",e=>{state.mode=e.target.value;state.start=state.mode==="real"?2022:2010;state.end=2025;renderContent()});
  $("#start").addEventListener("change",e=>{state.start=Number(e.target.value);if(state.end<state.start)state.end=state.start;renderContent()});
  $("#end").addEventListener("change",e=>{state.end=Number(e.target.value);renderContent()});
  document.querySelectorAll('input[name="board"]').forEach(x=>x.addEventListener("change",()=>{state.boards=[...document.querySelectorAll('input[name="board"]:checked')].map(x=>x.value);renderContent()}));
  $("#measure").addEventListener("change",e=>{state.measure=e.target.value;renderContent()});
  $("#weight").addEventListener("change",e=>{state.weight=e.target.value;renderContent()});
  document.querySelectorAll(".tabs button").forEach(b=>b.addEventListener("click",()=>{state.tab=b.dataset.tab;renderContent()}));
}
bind();setTheme();setFilterOptions();
fetch("/data.json").then(r=>{if(!r.ok)throw Error("数据加载失败");return r.json()}).then(rows=>{state.raw=rows;renderContent()}).catch(err=>{root.innerHTML='<div class="note">数据暂时加载失败：'+esc(err.message)+'。刷新页面重试。</div>'});
