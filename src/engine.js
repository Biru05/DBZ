(function(g){
  'use strict';
  const cycle = {AGL:'STR', STR:'PHY', PHY:'INT', INT:'TEQ', TEQ:'AGL'};
  function typeMultiplier(a,b,enabled){
    if(!enabled || !a || !b) return 1;
    return cycle[a]===b ? 1.2 : cycle[b]===a ? 0.8 : 1;
  }

  // Curated pilot pairs, not official awakenings. Reject stale IDs after a data refresh.
  const paths = [
    ['1246','Goku','The Saiyan Among Us','1244','Supreme Warrior Awakened'],
    ['1247','Vegeta','Genius of War','1245','Pride Regained']
  ];
  function pilot(rows){
    const cards = new Map(rows.filter(r=>r.mode==='Dokkan').map(r=>[r.id,r]));
    const routes = new Map();
    for(const [id,name,title,to,nextTitle] of paths){
      const from = cards.get(id), target = cards.get(to);
      if(from?.name!==name || from.title!==title ||
         target?.name!=='Super Saiyan '+name || target.title!==nextTitle) continue;
      if(![from,target].every(r=>[r.hp,r.atk,r.def].every(n=>Number.isFinite(n)&&n>0)
         && Object.hasOwn(cycle,r.element) && r.basis.startsWith('Base'))) continue;
      routes.set(id,{from,target});
    }
    return routes;
  }

  function plan(a,b,options={}){
    const saga = a.mode==='Saga Power';
    if(a.mode!==b.mode) throw Error('Fighters must use the same battle system.');
    const maxHp = saga ? [100,100] : [a.hp,b.hp];
    if(maxHp.some(v=>!Number.isFinite(v)||v<=0)) throw Error('Both fighters need positive finite HP.');
    const ps=[a,b], hp=[...maxHp], events=[], counts=[0,0];
    const targets = options.evolution;
    if(targets && (a.mode!=='Dokkan' || targets.length!==2 || !targets.some(Boolean) ||
       targets.some((r,i)=>r && !paths.some(([id,name,title,to,nextTitle])=>
         id===ps[i].id && ps[i].name===name && ps[i].title===title &&
         r.mode==='Dokkan' && r.id===to && r.name==='Super Saiyan '+name && r.title===nextTitle))))
      throw Error('Unsupported Evolution pairing.');
    const energy = [0,0];
    const initiative = saga ? a.power - b.power :
      a.atk - b.atk ||
      a.hp - b.hp ||
      (a.def || 0) - (b.def || 0) ||
      typeMultiplier(a.element, b.element, options.typeAdv) - 1 ||
      (targets?.[0]?.atk || 0) - (targets?.[1]?.atk || 0) ||
      (targets?.[0]?.def || 0) - (targets?.[1]?.def || 0);
    const equal = initiative === 0;
    const first = initiative > 0 ? 0 : 1;

    function hit(actor){
      const p=ps[actor], q=ps[1-actor], superHit=++counts[actor]%3===0;
      const mult=typeMultiplier(p.element,q.element,options.typeAdv);
      const damage=saga ? +(8+22*p.power/(a.power+b.power)).toFixed(1) :
        Math.max(1,Math.round((.32*p.atk-.10*(q.def||0))*(superHit?1.65:1)*mult));
      const move=saga ? ['Rush combo','Ki blast','Meteor strike','Energy wave'][(counts[actor]-1)%4] :
        superHit ? (p.superAttack||'Super energy wave') : counts[actor]%2 ? 'Rush combo' : 'Ki blast';
      return {damage,superHit:saga?false:superHit,mult:saga?1:mult,move};
    }

    // Damage uses the forms at contact. Only survivors charge. A new form
    // takes effect on the next exchange, without healing or changing initiative.
    function record(attacker,h){
      const before = events.at(-1)?.hp || maxHp;
      const hpLost = before.map((value, i) => +(value - hp[i]).toFixed(1));
      const overkill = hpLost.map((loss, i) =>
        attacker === i ? 0 : Math.max(0, +(h.damage - loss).toFixed(1)),
      );
      const event={turn:events.length+1,attacker,...h,hp:[...hp],hpLost,overkill};
      if(targets){
        event.forms=[...ps];
        event.transformed=[];
        for(let i=0;i<2;i++){
          if(i===attacker || !hp[i] || !targets[i] || energy[i]===100) continue;
          energy[i]+=50;
          if(energy[i]===100){
            ps[i]=targets[i];
            event.transformed.push(i);
          }
        }
        event.energy=[...energy];
      }
      events.push(event);
    }
    if(equal){
      for(let i=0;i<40&&hp[0]>0;i++){
        const h = hit(0);
        for (let i = 0; i < 2; i++) hp[i] = Math.max(0, +(hp[i] - h.damage).toFixed(1));
        record(2,{...h, move:'Power clash'});
      }
    } else {
      for(let round=0;round<40&&hp.every(v=>v>0);round++){
        for(const actor of [first,1-first]){
          const h=hit(actor);
          hp[1-actor]=Math.max(0,+(hp[1-actor]-h.damage).toFixed(1));
          record(actor,h);
          if(hp[1-actor]<=0) break;
        }
      }
    }
    const winner=hp[0]>0 && !hp[1] ? 0 : hp[1]>0 && !hp[0] ? 1 : null;
    const reason=hp.every(v=>v>0)?'Turn limit':equal?'Equal combat stats':'Knockout';
    const result={events,winner,maxHp,reason};
    if(targets) Object.assign(result,{evolution:[...targets],finalForms:[...ps]});
    return result;
  }
  // Use the same damage labels for the arena, result and Scouter.
  function damageLabel(event, format) {
    const defender = event.attacker === 2 ? 0 : 1 - event.attacker;
    const each = event.attacker === 2 ? " each" : "";
    const overkill = event.overkill[defender];
    return format(event.damage) + " damage" + each +
      (overkill ? " · " + format(event.hpLost[defender]) + " HP lost" + each +
        " · " + format(overkill) + " overkill" + each : "");
  }

  g.BattleEngine={plan,typeMultiplier,pilot,damageLabel};
  if(typeof module!=='undefined') module.exports=g.BattleEngine;
})(typeof window==='undefined'?globalThis:window);
