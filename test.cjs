// Run: npm install --no-save vega@5.33.0 && node test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const vega = require(process.env.VEGA_RUNTIME || 'vega');
const spec = require('./dashboard.vg.json');
const html = fs.readFileSync(__dirname+'/index.html','utf8');
const embedded = JSON.parse(html.match(/<script id="spec" type="application\/json">([\s\S]*?)<\/script>/)[1]);
assert.deepEqual(embedded,spec);
const fields=['from_obj_id','to_obj_id','from_obj_type','to_obj_type','rel_info_filter'];
for(const rel of spec.data.find(d=>d.name==='relationships').values) assert.deepEqual(Object.keys(rel).sort(),[...fields].sort());
(async()=>{
  const view=new vega.View(vega.parse(spec),{renderer:'none'});
  async function check(p,expected,dist){
    for(const [k,v] of Object.entries({documentSearch:'',deviceSearch:'',deviceType:'All',...p}))view.signal(k,v);
    await view.runAsync();
    const k=view.data('kpis')[0]||{};
    assert.deepEqual([k.documents||0,k.devices||0,k.associations||0],expected);
    const distribution=view.data('distribution').map(x=>x.count);
    assert.equal(distribution.reduce((a,b)=>a+b,0),expected[2]);
    if(dist)assert.deepEqual(distribution,dist);
    assert.equal(view.height(),306+Math.max(1,expected[2])*38);
    const svg=await view.toSVG();
    assert(svg.includes(expected[2]+' matching associations'));
    if(!expected[2])assert(svg.includes('No matching associations'));
    console.log('PASS',JSON.stringify(p),expected.join('/'));
  }
  await check({},[6,7,15],[5,2,2,2,2,2]);
  for(const [deviceType,expected] of Object.entries({server:[4,2,5],switch:[2,1,2],router:[2,1,2],storage:[2,1,2],firewall:[2,1,2],tape:[2,1,2]})) await check({deviceType},expected);
  await check({documentSearch:'INFRAstructure',deviceType:'server'},[1,2,2]);
  await check({documentSearch:'D04',deviceSearch:'V01',deviceType:'server'},[1,1,1]);
  await check({deviceSearch:'not present'},[0,0,0],[0,0,0,0,0,0]);
  await check({},[6,7,15]);
  // Exercise application functions with the real runtime and a minimal DOM stub.
  const els=new Map();
  const document={getElementById(id){if(!els.has(id))els.set(id,{value:id==='deviceType'?'All':'',textContent:id==='spec'?JSON.stringify(spec):'',addEventListener(){},classList:{add(){}}});return els.get(id)}};
  const code=html.match(/<script>\s*('use strict';[\s\S]*?)<\/script>/)[1].replace(/init\(\);\s*$/,'');
  const context=vm.createContext({document,console,vega,window:{vega}});
  vm.runInContext(code,context);
  vm.runInContext("view=new vega.View(vega.parse(spec),{renderer:'none'});",context);
  await vm.runInContext('refresh()',context);
  assert.equal(els.get('associations').textContent,15);
  els.get('documentSearch').value='D04';els.get('deviceSearch').value='V01';els.get('deviceType').value='server';
  await vm.runInContext('refresh()',context);
  const csv=vm.runInContext('csv()',context);
  assert(csv.includes('"D04","Infrastructure Design","V01","SRV-01","Document","Device","server"'));
  assert.equal(csv.trim().split('\r\n').length,2);
  assert.equal(els.get('documents').textContent,1);
  assert.equal(els.get('devices').textContent,1);
  assert.equal(els.get('associations').textContent,1);
  assert.equal(els.get('export').disabled,false);
  console.log('PASS application signal refresh, KPI UI values and filtered CSV generation');
})().catch(e=>{console.error(e);process.exit(1)});
