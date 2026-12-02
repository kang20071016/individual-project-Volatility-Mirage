import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createContext,runInContext} from "node:vm";
import worker from "../dist/server/index.js";

const rootPath=resolve(import.meta.dirname,"..");
const script=await readFile(resolve(rootPath,"site/game.js"),"utf8");
const storage=new Map();
const root={innerHTML:"",addEventListener(_name,callback){this.click=callback;}};
const toggle={textContent:"",addEventListener(){}};
const document={body:{className:""},querySelector(selector){return selector==="#game-root"?root:selector==="#theme-toggle"?toggle:null;}};
const localStorage={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)};
const context=createContext({document,localStorage,window:{scrollTo(){},confirm(){return true;}},fetch:url=>worker.fetch(new Request("https://example.test"+url),{}),console,Blob,URL,setTimeout});
runInContext(script,context,{filename:"game.js"});
await new Promise(resolve=>setTimeout(resolve,0));
assert.match(root.innerHTML,/初建研究所/);

function click(action,value){root.click({target:{closest(){return {dataset:{action,value},disabled:false};}}});}
for(const year of [2023,2024,2025]){
  click("start",String(year));
  assert.match(root.innerHTML,new RegExp(`研究行动：${year}-01`));
  for(let round=0;round<12;round++){
    click("research",round%2?"audit":"backtest");
    click("event",round%3?"0":"skip");
    click("board",round%2?"主板":"all");
    click("tier",round%3?"low":"middle");
    click("guess",round%3?"uncertain":"low");
    click("commit");
    assert.match(root.innerHTML,/本月档案已解封/);
    assert.equal(JSON.parse(storage.get("vm-mirage-lab-v2")).history.length,round+1);
    click("next");
  }
  assert.match(root.innerHTML,/年度复盘/);
  assert.equal(JSON.parse(storage.get("vm-mirage-lab-v2")).stage,"ending");
}
const gameResponse=await worker.fetch(new Request("https://example.test/game"),{});
assert.equal(gameResponse.status,200);
assert.match(await gameResponse.text(),/Mirage Lab/);
console.log("Game smoke check passed: 3 seasons, 36 monthly turns, save and result routes");
