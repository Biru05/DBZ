// Run with node tools/test-evolution.cjs against the actual browser dataset.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const {gunzipSync}=require("node:zlib");
const {plan,pilot}=require("../src/engine.js");
const {columns}=JSON.parse(gunzipSync(fs.readFileSync(__dirname+"/../src/roster.bin")));
const rows=Array.from({length:columns[0][1].length},()=>({}));
for(const [key,values,dict] of columns)
  values.forEach((v,i)=>rows[i][key]=dict?dict[v]:v);
const cards=rows.map(r=>({
  id:r.Record_ID,name:r.Character,title:r.Title,mode:r.Mode,element:r.Element,
  atk:+r.Attack,def:r.Has_Defense==="Yes"?+r.Defense:null,hp:+r.HP,
  power:+r.Power_Level,basis:r.Stat_Basis,superAttack:r.Super_Attack
}));
const routes=pilot(cards);
assert.equal(routes.size,2);
const [{from:g,target:ssg},{from:v,target:ssv}]=routes.values();
const opts={typeAdv:true,evolution:[ssg,ssv]};
const classic=plan(ssg,ssv,{typeAdv:true});
assert.deepEqual([classic.winner,classic.events.length,classic.events.at(-1).hp],[1,8,[0,1942]]);
const run=plan(g,v,opts);
assert.deepEqual(run.events.map(e=>e.energy),[[0,50],[50,50],[50,100],[100,100],[100,100]]);
assert.deepEqual(run.events.map(e=>e.damage),[1571,1468,1571,3408,3895]);
assert.deepEqual(run.events.map(e=>e.transformed),[[],[],[1],[0],[]]);
assert.deepEqual(run.maxHp,[6696,6457]);
assert.deepEqual(run.events[4].hp,[1820,0]);
assert.deepEqual(run.events[3].forms,[g,ssv]);
assert.deepEqual(run.finalForms,[ssg,ssv]);
assert.equal(run.events.at(-1).mult,.8);
assert.equal(plan(g,v,{...opts,typeAdv:false}).events.at(-1).mult,1);
assert.equal(plan(v,g,{...opts,evolution:[ssv,ssg]}).winner,1);
assert.deepEqual(plan(g,v,opts),run);
assert.equal(plan(g,v).events[3].forms,undefined);
const mirror=plan(g,g,{evolution:[ssg,ssg]});
assert.equal(mirror.winner,null);
assert.deepEqual(mirror.events[1].transformed,[0,1]);
const ko=plan(g,{...v,hp:2000},opts);
assert.equal(ko.events.length,3);
assert.equal(ko.finalForms[1].id,v.id);
assert.equal(ko.events.at(-1).energy[1],50);
const single=plan(g,ssv,{evolution:[ssg,null]});
assert.equal(single.events.every(e=>e.energy[1]===0),true);
assert.throws(()=>plan(ssg,ssv,opts));
assert.throws(()=>plan(g,v,{evolution:[ssv,ssg]}));
assert.equal(pilot([{...g,title:"Different card"},ssg]).size,0);
assert.equal(plan(g,v,opts).events[0].forms[0].atk,6192);
console.log("Evolution assertions passed");
module.exports=cards;
