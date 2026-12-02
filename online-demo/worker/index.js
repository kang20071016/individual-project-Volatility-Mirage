const html = __HTML_PAYLOAD__;
const css = __CSS_PAYLOAD__;
const js = __JS_PAYLOAD__;
const gameHtml = __GAME_HTML_PAYLOAD__;
const gameCss = __GAME_CSS_PAYLOAD__;
const gameJs = __GAME_JS_PAYLOAD__;
const data = __DATA_PAYLOAD__;
const headers = { "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "content-security-policy": "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'self'" };
function reply(body, status=200, type="application/json; charset=utf-8") { return new Response(body,{status,headers:{...headers,"content-type":type,"cache-control":"no-store"}}); }
function evidenceText(e) {
  const source=e.mode==="real"?"Tushare Pro 100 股探索样本":"固定种子生成的模拟演示";
  return `当前证据：${source}；年份 ${e.start}—${e.end}；板块 ${e.boards}；波动口径 ${e.measure}；权重 ${e.weight}；有效月份 ${e.months}；D1-D10 月均收益差 ${e.mean} 个百分点；D1 领先年份 ${e.winYears}/${e.years}；Newey-West t 值 ${e.t}；95% 近似区间 ${e.ci} 个百分点；最近 12 个月差值 ${e.recent12} 个百分点；十组年化收益 ${e.deciles}。真实样本只覆盖 100 只股票、2022-2025 年，未完整处理历史 ST、交易成本和风险因子。模拟口径仅改变排序，不能当成真实 IVOL 或下行波动率。预测是历史月差抽样情景，不能预测今日大盘或个股走势。`;
}
async function chat(request,env){
  if(request.method!=="POST") return reply(JSON.stringify({error:"仅支持 POST"}),405);
  if(Number(request.headers.get("content-length")||0)>25000) return reply(JSON.stringify({error:"消息太长啦，缩短一点再试试。"}),413);
  let input; try{input=await request.json()}catch{return reply(JSON.stringify({error:"消息格式不对。"}),400)}
  const message=String(input.message||"").trim().slice(0,1000);
  if(!message) return reply(JSON.stringify({error:"先写一句你想问的问题吧。"}),400);
  const history=Array.isArray(input.history)?input.history.slice(-20).filter(x=>x&&["user","assistant"].includes(x.role)&&typeof x.content==="string").map(x=>({role:x.role,content:x.content.slice(0,1500)})):[];
  const e=input.evidence&&typeof input.evidence==="object"?input.evidence:{};
  if(!env.DEEPSEEK_API_KEY) return reply(JSON.stringify({answer:"小股暂时在离线模式 ✦。当前 D1－D10 月均差约 "+(e.mean||"—")+" 个百分点。你可以先看图表和预测挑战，等模型服务配置好后再自由追问。",model:false}));
  try{
    const upstream=await fetch("https://api.deepseek.com/chat/completions",{method:"POST",headers:{"content-type":"application/json",authorization:`Bearer ${env.DEEPSEEK_API_KEY}`},body:JSON.stringify({model:"deepseek-chat",max_tokens:700,temperature:.45,messages:[
      {role:"system",content:"你是面向大众的 A 股低波动异象研究助手“小股”。用自然、简洁、温柔活泼的中文回答，可适度用表情，避免模板化长篇开场。根据证据回答，先直答再解释，难词顺手用一句话解释。用户要表格时可用简短 Markdown 表格。区分真实探索样本和模拟数据；不要编造实时行情或个股走势。不要提供买卖、选股、仓位、交易时机等个人投资建议。证据不足就坦诚说明。"},
      {role:"system",content:evidenceText(e)},...history,{role:"user",content:message}]})});
    if(!upstream.ok) return reply(JSON.stringify({error:`模型服务暂时没连上（${upstream.status}），稍后再试。`}),502);
    const payload=await upstream.json(),answer=payload?.choices?.[0]?.message?.content;
    if(typeof answer!=="string"||!answer.trim()) return reply(JSON.stringify({error:"小股这次没拿到回答，再试一次好吗？"}),502);
    return reply(JSON.stringify({answer:answer.trim(),model:true}));
  }catch{return reply(JSON.stringify({error:"连接模型时遇到问题，稍后再试。"}),502)}
}
export default {async fetch(request,env){const path=new URL(request.url).pathname;
  if(path==="/api/chat") return chat(request,env);
  if(path==="/") return reply(html,200,"text/html; charset=utf-8");
  if(path==="/game" || path==="/game/") return reply(gameHtml,200,"text/html; charset=utf-8");
  if(path==="/app.css") return reply(css,200,"text/css; charset=utf-8");
  if(path==="/app.js") return reply(js,200,"text/javascript; charset=utf-8");
  if(path==="/game.css") return reply(gameCss,200,"text/css; charset=utf-8");
  if(path==="/game.js") return reply(gameJs,200,"text/javascript; charset=utf-8");
  if(path==="/data.json") return reply(data,200,"application/json; charset=utf-8");
  return reply("Not found",404,"text/plain; charset=utf-8");
}};
