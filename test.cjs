// Run: npm install --no-save vega@5.33.0 && node test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const vega = require(process.env.VEGA_RUNTIME || 'vega');
const spec = require('./dashboard.vg.json');
const html = fs.readFileSync(__dirname+'/index.html','utf8');
assert.deepEqual(JSON.parse(html.match(/<script id="spec" type="application\/json">([\s\S]*?)<\/script>/)[1]),spec);
const data = Object.fromEntries(spec.data.filter(d=>d.values).map(d=>[d.name,d.values]));
const fields=['from_obj_id','to_obj_id','from_obj_type','to_obj_type','rel_info_filter'];
for(const rel of data.relationships)assert.deepEqual(Object.keys(rel).sort(),[...fields].sort());
assert.equal(data.relationships.length,23);
const docs=new Map(data.documents.map(d=>[d.obj_id,d.name]));
const devices=new Map(data.devices.map(d=>[d.obj_id,d.name]));
// Independent reference traversal for testing the Vega dataflow.
function expected(p){
 const result=[];
 function dfs(path,depth){
  if(depth===p.maxHops)return;
  for(const r of data.relationships.filter(r=>r.from_obj_id===path.at(-1)&&r.to_obj_type==='Device'&&!path.includes(r.to_obj_id))){
   const next=[...path,r.to_obj_id], doc=next[0], target=next.at(-1);
   const q=(a,b,s)=>(a+' '+b).toLowerCase().includes(s.toLowerCase());
   if((p.deviceType==='All'||r.rel_info_filter===p.deviceType)&&q(doc,docs.get(doc),p.documentSearch)&&q(target,devices.get(target),p.deviceSearch)){
    result.push({path:next.join(' → '),doc,target,category:r.rel_info_filter,hops:next.length-1,edges:next.slice(1).map((n,i)=>i+'|'+next[i]+'>'+(i+1)+'|'+n),nodes:next.map((n,i)=>i+'|'+n)});
   }
   dfs(next,depth+1);
  }
 }
 for(const doc of docs.keys())dfs([doc],0);
 return result;
}
(async()=>{
 const view=new vega.View(vega.parse(spec),{renderer:'none'});
 const defaults={documentSearch:'',deviceSearch:'',deviceType:'All',maxHops:1};
 async function check(input){
  const p={...defaults,...input};
  for(const [k,v] of Object.entries(p))view.signal(k,v);
  await view.runAsync();
  const rows=expected(p),matched=view.data('matched');
  assert.deepEqual(matched.map(r=>r.path_ids).sort(),rows.map(r=>r.path).sort());
  assert.deepEqual(matched.map(r=>r.row).sort((a,b)=>a-b),Array.from({length:rows.length},(_,i)=>i+1));
  const k=view.data('kpis')[0]||{};
  const totals=[new Set(rows.map(r=>r.doc)).size,new Set(rows.map(r=>r.target)).size,rows.length];
  assert.deepEqual([k.documents||0,k.devices||0,k.associations||0],totals);
  for(const d of view.data('distribution'))assert.equal(d.count,rows.filter(r=>r.category===d.category).length);
  assert.equal(view.scale('bar')(0),0);
  assert.deepEqual(view.data('graphEdges').map(e=>e.edgeKey).sort(),[...new Set(rows.flatMap(r=>r.edges))].sort());
  assert.deepEqual(view.data('graphNodes').map(n=>n.nodeKey).sort(),[...new Set(rows.flatMap(r=>r.nodes))].sort());
  assert.equal(view.height(),626+Math.max(1,rows.length)*38);
  assert((await view.toSVG()).includes(rows.length+' matching paths'));
  console.log('PASS',JSON.stringify(input),totals.join('/'));
 }
 await check({});
 for(const maxHops of [1,2,3])for(const deviceType of ['All','server','switch','router','storage','firewall','tape'])await check({maxHops,deviceType});
 await check({documentSearch:'INFRAstructure',deviceType:'server'});
 await check({documentSearch:'D04',deviceSearch:'V04',maxHops:3});
 await check({documentSearch:'D04',deviceSearch:'V01',deviceType:'server'});
 await check({deviceSearch:'not present',maxHops:3});
 await check({});
 // Verify application functions with genuine Vega and a minimal DOM stub.
 const els=new Map();
 const document={getElementById(id){if(!els.has(id))els.set(id,{value:id==='deviceType'?'All':id==='maxHops'?'1':'',textContent:id==='spec'?JSON.stringify(spec):'',addEventListener(){},classList:{add(){}}});return els.get(id)}};
 const code=html.match(/<script>\s*('use strict';[\s\S]*?)<\/script>/)[1].replace(/init\(\);\s*$/,'');
 const context=vm.createContext({document,console,vega,window:{vega}});
 vm.runInContext(code,context);vm.runInContext("view=new vega.View(vega.parse(spec),{renderer:'none'});",context);
 await vm.runInContext('refresh()',context);
 assert.equal(els.get('associations').textContent,15);
 els.get('documentSearch').value='D04';els.get('deviceSearch').value='V04';els.get('maxHops').value='3';
 await vm.runInContext('refresh()',context);
 const csv=vm.runInContext('csv()',context);
 assert(csv.includes('D04 → V01 → V03 → V04'));
 assert(csv.includes('3'));
 assert.equal(csv.trim().split('\r\n').length,4);
 assert.equal(els.get('documents').textContent,1);
 assert.equal(els.get('devices').textContent,1);
 assert.equal(els.get('associations').textContent,3);
 assert.equal(els.get('export').disabled,false);
 console.log('PASS UI signal refresh and filtered multi-hop CSV');
})().catch(e=>{console.error(e);process.exit(1)});
