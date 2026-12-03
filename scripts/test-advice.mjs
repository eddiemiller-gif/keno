import assert from 'node:assert/strict';
import vm from 'node:vm';
import worker from '../worker/index.js';
const html=await(await worker.fetch(new Request('https://test/'))).text();
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1].split("$('grid').onclick")[0];
const nodes={};const c=vm.createContext({Intl,Date,document:{getElementById:id=>nodes[id]??={}}});vm.runInContext(script,c);
const games=Array.from({length:10},(_,i)=>({id:i+1,numbers:[...(i<8?[1]:[]),...(i<6?[2]:[]),...(i>=5?[3]:[4]),5,6,...Array.from({length:15},(_,j)=>j+20)]}));c.games=games;
const result=vm.runInContext('gameSuggestions(games)',c);
assert.deepEqual(Array.from(result.items,x=>x.size),[3,4,5]);
for(const item of result.items){assert.equal(item.picks.length,item.size);assert.equal(new Set(item.picks.map(p=>p.n)).size,item.size);for(const p of item.picks){assert.equal(p.hits,games.filter(g=>g.numbers.includes(p.n)).length);assert.ok(p.n>=1&&p.n<=80)}}
c.tieGames=Array.from({length:10},(_,i)=>({id:i+1,numbers:[...(i>=5?[3]:[4]),...(i%2===0?[7]:[])]}));
assert.equal(vm.runInContext('gameSuggestions(tieGames).items[0].picks.some(p=>p.n===3)',c),true);
assert.equal(vm.runInContext('gameSuggestions(tieGames).items[0].picks.find(p=>p.n===3).change',c),5);
assert.equal(vm.runInContext('gameSuggestions([]).items.length',c),0);
assert.equal(vm.runInContext('gameSuggestions(games.slice(0,4)).items.length',c),0);
assert.equal(vm.runInContext('gameSuggestions(games.slice(-5)).windowSize',c),2);
vm.runInContext('draws=games;renderAdvice()',c);assert.match(nodes['advice-grid'].innerHTML,/3-number game/);assert.match(nodes['advice-grid'].innerHTML,/4-number game/);assert.match(nodes['advice-grid'].innerHTML,/5-number game/);assert.match(nodes['advice-scope'].textContent,/10 selected games/);
vm.runInContext('draws=[];renderAdvice()',c);assert.equal(nodes['advice-grid'].innerHTML,'');assert.match(nodes['advice-scope'].textContent,/at least 5/);
// Equal frequencies use momentum before the final numeric tie-break.
const tied=vm.runInContext('gameSuggestions(tieGames).items[0].picks',c);assert.equal(tied.find(p=>p.n===3).hits,5);
c.momentumTie=Array.from({length:10},(_,i)=>({id:i+1,numbers:[1,2,...(i>=5?[7]:[3])]}));assert.deepEqual(Array.from(vm.runInContext('gameSuggestions(momentumTie).items[0].picks',c),p=>p.n),[1,2,7]);
console.log('Passed: game sizes, unique picks, actual hit counts, small-window sizing, data minimum, and populated/empty rendering.');
