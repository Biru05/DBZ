// All distances use the 240-unit atlas cell. The origin is on the floor.
// Sample the exchange clock directly so pause, replay and fast-forward agree.
function ease(t, a, b) {
  const u = Math.max(0, Math.min(1, (t-a)/(b-a)));
  return u*u*(3-2*u);
}
const mix = (a,b,t) => a+(b-a)*t;
const pulse = (t,start,peak,end) => ease(t,start,peak)*(1-ease(t,peak,end));
const toward = (point,x,y,w) => [mix(point[0],x,w),mix(point[1],y,w)];

// Equal-length two-link IK. Keep the pole on the same side, even at full reach.
function solve([x,y],[tx,ty],length,pole) {
  const d = Math.hypot(tx-x,ty-y);
  const u = d ? (tx-x)/d : 1, v = d ? (ty-y)/d : 0;
  const start = length*.85;
  const half = d/2 < start ? d/2 : start+(length-start)*Math.tanh((d/2-start)/(length-start));
  const bend = pole*Math.sqrt(length*length-half*half);
  return [[x+u*half-v*bend,y+v*half+u*bend],[x+2*u*half,y+2*v*half]];
}

// Cut head, fist and boot details once, directly from each fighter's guard artwork.
function cut(sheet,row,box,mask) {
  const [x,y,w,h,ax,ay] = box;
  const layer = document.createElement("canvas");
  layer.width = w*2;
  layer.height = h*2;
  const c = layer.getContext("2d");
  const scale = sheet.naturalWidth/960;
  c.setTransform(2,0,0,2,-2*x,-2*y);
  c.clip(new Path2D(mask));
  c.drawImage(sheet,0,row*240*scale,240*scale,240*scale,0,0,240,240);
  return ctx => ctx.drawImage(layer,x-ax,y-ay,w,h);
}

function parts(sheet,v,gold) {
  const head = v
    ? cut(sheet,1,[74,0,75,87,116,77],
      "M74 0H149V80L130 87L125 86L113 81L104 70L74 68Z")
    : cut(sheet,0,[74,0,100,83,121,73],gold
      ? "M74 0H174V76L140 83L129 81L116 74L105 70L74 66Z"
      : "M74 0H174V75L137 80L130 77L119 69L110 65L74 63Z");
  const fist = v
    ? cut(sheet,1,[143,79,22,26,153,97],"M143 79H165V104L155 102L147 98Z")
    : cut(sheet,0,[151,80,20,27,159,99],"M151 80H171V107L157 103L152 99Z");
  const boot = v
    ? cut(sheet,1,[131,174,50,55,147,215],"M131 182Q146 187 162 179L174 197L181 229H131Z")
    : cut(sheet,0,[144,182,52,49,161,213],"M145 192L173 190L196 210V231H144Z");
  const rear = v
    ? cut(sheet,1,[21,175,49,62,40,222],"M21 175L41 179Q54 193 69 192L50 237H21Z")
    : cut(sheet,0,[12,181,57,53,39,217],"M12 181L46 188L69 196L50 234H12Z");
  return {head,fist,boot,rear};
}
const ink = "#14182a";
const blue = ["#092055","#1147a2","#3474d4","#769eee"];
const orange = ["#963600","#ec7903","#ffad15","#ffe37a"];
const white = ["#787e95","#d9dce4","#fff","#fff"];
const skin = ["#9a4727","#dc8750","#ffcf97","#fff1cb"];
const navy = ["#081233","#10275c","#1f4b9b","#598bd0"];
const paths = new Map();
function paint(ctx,art,v,p,e,t,route,final,energy) {
  const {first,second,rush,landing,force,slip,clash,style} = route;
  const attack = p.attacking;
  const struck = !attack || clash;
  const jab = rush ? pulse(t,first-.086,first,first+.077) : 0;
  const hook = rush ? pulse(t,second-.071,second,second+.066) : 0;
  const punch = attack && rush ? ease(t,second+.014,.55)*(1-ease(t,.592,.76)) : 0;
  const blast = attack && !rush ? ease(t,.195,.306)*(1-ease(t,.595,.798)) : 0;
  const charge = attack && !rush ? pulse(t,0,.174,.303) : 0;
  const spirit = e.technique==="spirit";
  const raise = spirit && attack ? ease(t,0,.145)*(1-ease(t,.295,.395)) : 0;
  const recoil = struck ? pulse(t,.55,.614,landing) : 0;
  const down = final && struck ? ease(t,.61,.94) : 0;
  const hit = recoil*(.7+.3*force);
  const block = !attack ? ease(t,.034,.284)*(1-ease(t,.55,.645)) : 0;
  const evade = !attack && slip ? jab : 0;
  const load = attack && rush ? pulse(t,0,first*.39,first*.84) : 0;
  const dash = attack && rush ? pulse(t,first*.33,first*.74,first+.045) : 0;
  const spring = !final && struck ? pulse(t,landing-.066,landing+.038,1) : 0;
  const exit = attack && !clash ? pulse(t,.61,.795,.992) : 0;
  const lift = p.lift;
  const step = pulse(t,0,attack ? .19 : .26,.484);
  const sweep = style===1 && !e.technique && !v ? punch : 0;
  const strike = punch-sweep;
  const extend = attack ? Math.max(strike,hook*.85) : 0;
  const reach = attack ? jab : 0;
  const flex = load+spring+.56*charge+.32*block;
  const sway = Math.sin(t*Math.PI*2)*(v ? -1 : 1);
  const shift = 9*extend+6*reach-7*flex-6*exit+4*sway;
  const hips = [shift,-88+p.compression+14*flex+7*sweep+5*hit+3*energy-4*lift-3*sway];
  const lean = (v ? .20 : .13)+.26*reach+.42*extend+.47*dash+.13*blast
    -.34*charge-.2*exit-.57*hit-.31*evade-.22*energy+.26*spring-.49*sweep-.26*down;
  const cos = Math.cos(lean), sin = Math.sin(lean);
  const local = (x,y) => [hips[0]+x*cos-y*sin, hips[1]+x*sin+y*cos];
  const suit = v ? blue : orange;
  function path(d,color,stroke=0) {
    if (!paths.has(d)) paths.set(d,new Path2D(d));
    const shape = paths.get(d);
    ctx.fillStyle=color;
    ctx.fill(shape);
    if (stroke) {
      ctx.strokeStyle=ink;
      ctx.lineWidth=stroke;
      ctx.stroke(shape);
    }
  }
  function at([x,y],a,fn) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(a);
    fn();
    ctx.restore();
  }
  function limb(a,b,r,pal,cloth=false) {
    at(a,Math.atan2(b[1]-a[1],b[0]-a[0]),()=>{
      ctx.scale(Math.hypot(b[0]-a[0],b[1]-a[1])/40,r/12);
      path("M-8 -6Q-4 -14 10 -12Q25 -14 34 -9Q49 -9 46 4Q44 10 33 9Q18 14 6 11Q-13 10 -8 -6",pal[0],1.6);
      path("M-6 -4Q0 -14 18 -10L34 -8L44 -5L38 4Q13 10 4 7Z",pal[1]);
      path("M-5 -5Q3 -13 19 -10L34 -7Q14 5 1 2Z",pal[2]);
      path("M-2 -5Q3 -10 18 -9L5 -6Z",pal[3]);
      path(cloth ? "M16 10L34 -4L28 4L42 -2L37 5L43 5L31 9L34 3Z" :
        "M7 9Q19 7 26 -1L23 4L37 1Q22 9 7 9",pal[0]);
    });
  }
  function leg(front) {
    const sign = front ? 1 : -1;
    const hip = [hips[0]+sign*11,hips[1]];
    const kick = front ? sweep : 0;
    let foot = [sign*(v?49:54)-4+sign*flex*6, -10];
    const fold = lift*(front ? .82 : .55);
    foot = toward(foot,front ? 15 : -82,front ? -49 : -32,fold);
    foot[0] += sign*8*step-17*dash+sign*9*hit;
    foot[1] -= (front ? 9*step+exit*19 : 14*dash+extend*13)+hit*(front?25:8);
    foot = toward(foot,front ? 25:-23,-11,down);
    foot = toward(foot,96,-144,kick);
    const [knee,ankle] = solve(hip,foot,49,-1);
    limb(hip,knee,v?15:19,suit,!v);
    limb(knee,ankle,v?13:17,suit,!v);
    // Continue the thigh over the knee rather than outlining a ball joint.
    at(knee,Math.atan2(ankle[1]-knee[1],ankle[0]-knee[0]),()=>{
      if (v) {
        path("M-11 -7Q-5 -13 8 -9L13 -5L4 5L-10 5Z",blue[1]);
        path("M-10 -6Q-5 -11 6 -8L-2 -3Z",blue[2]);
        path("M-7 6L7 2L-1 6L8 5L3 9Z",blue[0]);
      } else {
        path("M-13 -11Q-6 -17 9 -14L20 -8L8 9L-10 9Z",orange[1]);
        path("M-13 -9Q-8 -16 8 -13L17 -10L2 -3L-6 3Z",orange[2]);
        path("M-13 8L1 1L-5 8L15 -2L6 7L18 4L12 13L-6 11Z",orange[0]);
        path("M-12 10L10 3L-1 10L14 9L3 14Z",orange[1]);
        path("M-9 -11L5 -12L-2 -10Z",orange[3]);
      }
    });
    const angle = Math.atan2(knee[0]-ankle[0],ankle[1]-knee[1]);
    at(ankle,angle,()=>{
      path("M-10 2L-13 -26L14 -27L8 4Z",v?white[0]:navy[0],1.5);
      path("M-6 -23L11 -25L6 0L-4 -2Z",v?white[2]:navy[1]);
    });
    at(ankle,(angle-(front ? 0:.64))*.58-kick*.75+.25*lift+.2*dash,()=>{
      if (front) art.boot(ctx);
      else art.rear(ctx);
    });
  }
  function torso() {
    at(hips,lean,()=>{
      path("M-21 5L-19 -15L-32 -42Q-36 -63 -13 -65L12 -64Q34 -63 30 -42L19 -11L21 7L4 14Z",suit[0],2);
      path("M-14 -6L-27 -55L-13 -64L18 -59L26 -42L15 4Z",suit[1]);
      path("M-17 -25L-26 -57L20 -59L29 -46L14 -23Z",navy[1],1.6);
      path("M-12 -66L-8 -80L10 -83L12 -67L21 -58Q18 -47 9 -48L-6 -57Z",skin[1],1.4);
      path("M-6 -72L16 -59L12 -53L-4 -59Z",skin[2]);
      if (v) {
        path("M-23 -60L-16 -63L-7 -49Q10 -41 20 -54L18 -62L24 -61Q38 -44 26 -32L18 -8Q1 -2 -21 -9L-25 -32Z",white[1],1.7);
        path("M-22 -46Q-10 -41 3 -43L8 -33L10 -43L29 -48L27 -36L9 -31L-18 -34Z","#fff");
        path("M-19 -34L9 -30L27 -34L16 -10L-16 -12Z","#ad7410",1.4);
        path("M-4 -29H22L20 -24H-7M-7 -23H20L18 -18H-9M-9 -17H18L15 -12H-9","#f2c340");
        path("M-23 -61L-16 -62L-10 -50L-19 -49Z M19 -61L24 -60L28 -52L22 -51Z","#ffd447",1.1);
      } else {
        path("M-31 -56L-17 -66L-10 -64L11 -30L21 -62L28 -56L28 -38L14 -14L-18 -13Z",orange[1],1.6);
        path("M-21 -58L-14 -63L6 -29L-1 -32L-15 -51L-5 -26L-22 -37ZM-3 -17L19 -35L25 -52L25 -37L12 -19Z",orange[2]);
        path("M-22 -28L3 -18L-14 -19L8 -15L-21 -12ZM7 -15L26 -35L18 -18Z",orange[0]);
        path("M-21 -17Q1 -12 21 -18L20 -7Q-4 -3 -22 -8Z",navy[1],1.6);
        path("M-20 -15L14 -10L19 -15L-4 -12Z",navy[2]);
        at([5,-11],.14+.75*dash+.43*extend-.58*hit+.26*sway,()=>{
          path("M-3 0L-10 41L-3 44L3 6L7 31L13 28L6 0Z",navy[1],1.4);
          path("M-2 2L-7 37L2 4Z",navy[2]);
        });
      }
    });
    at(local(4,-68),lean*.34-.24*hit-.32*energy+.085*sway,()=>art.head(ctx));
  }
  function arm(near) {
    const fire = near ? extend : reach;
    const pull = near ? reach : extend;
    const shoulder = local((near ? -19 : 18)+fire*(near ? 24 : 3)+blast*(near?19:0),-51);
    let hand = local(near ? 9 : 46,near ? -41 : -57);
    hand[1] += (near?4:-4)*sway;
    hand = toward(hand,near ? -17:30,-101,Math.max(load,dash,pull));
    hand = toward(hand,near ? 26:43,near ? -153:-139,block);
    const spread = e.technique==="flash";
    hand = toward(hand,spread ? (near ? -84:86) : near ? -6:23,
      spread ? -141 : e.technique==="galick" ? -130:-101,charge);

    hand = toward(hand,near ? -39:45,-79,energy);
    hand = toward(hand,near ? 68:78,near ? -143:-157,blast);
    hand = toward(hand,near ? -37:38,-220,raise);
    hand = toward(hand,107,near ? -144+hook*21:-155,fire);
    hand = toward(hand,near ? -40:28,-105,sweep);
    hand = toward(hand,near ? -8:60,near ? -110:-119,hit);
    hand = toward(hand,near ? -41:37,-73,down);
    // Arc around the shoulder on wind-up. A straight path through its
    // centre reverses the IK pole and whips the elbow across the torso.
    if (spread && near && attack) {
      hand[1] += 45*Math.sin(Math.PI*charge);
    }
    if (!near) hand[0]=Math.max(hand[0],shoulder[0]+14);
    const [elbow,wrist] = solve(shoulder,hand,36,1);
    p[near ? "nearHand":"farHand"] = wrist;
    const fabric = v ? blue : skin;
    limb(shoulder,elbow,12,fabric);
    const upper = Math.atan2(elbow[1]-shoulder[1],elbow[0]-shoulder[0]);
    at(shoulder,upper,()=>{
      path("M-12 -2Q-11 -17 6 -15L15 -12Q8 2 15 12Q-10 17 -12 -2Z",v?blue[0]:navy[0],1.4);
      path("M-10 -2Q-9 -15 8 -13L12 -11L8 -1L10 8Q-6 10 -10 -2",v?blue[1]:navy[1]);
      path("M-9 -3Q-8 -15 10 -12L11 -4L3 3Z",v?blue[2]:navy[2]);
      if (!v) {
        path("M-13 -6Q-8 -18 2 -16Q-4 -4 6 14L-8 11Z",orange[1],1);
        path("M-11 -6L0 -15L-6 -5L-4 5Z",orange[2]);
      }
    });
    limb(elbow,wrist,10,v?white:skin);
    const angle = Math.atan2(wrist[1]-elbow[1],wrist[0]-elbow[0]);
    at(wrist,angle,()=>{
      const cuff = v ? white : navy;
      path("M-16 -10L-2 -9L-2 9L-16 10Z",cuff[1],1.3);
      path("M-15 -8L-4 -7L-4 -2L-14 -1Z",cuff[2]);
      if (blast>.52 || raise>.57) {
        path("M-2 -7L7 -14L9 -13L8 -7L21 -10L23 -7L14 -3L24 -4L25 0L15 2L23 4L22 7L12 6L17 10L14 12L0 7Z",v?"#fff":skin[2],1.5);
      } else {
        ctx.rotate(1.28);
        ctx.scale(1.19,1.19);
        art.fist(ctx);
      }
    });
  }
  leg(true);
  leg(false);
  arm(false);
  torso();
  arm(true);
}

export async function mount(rig,name,gold,evolves,decode) {
  const v = name==="Vegeta";
  const cells = [];
  async function load(isGold) {
    const sheet = await decode(isGold ? "assets/gold.webp" : "assets/poses.webp");
    if (rig.isConnected) cells[+isGold] = parts(sheet,v,isGold);
  }
  await load(gold);
  if (!rig.isConnected) return;
  if (evolves && !gold) load(true).catch(()=>{});
  const canvas = document.createElement("canvas");
  canvas.className = "duel-body";
  canvas.setAttribute("aria-hidden","true");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  rig.append(canvas);
  rig.drawBody = (p,e,t,route,final,energy,detail) => {
    const art = cells[+(gold || !!rig.dataset.evolved)];
    if (!art || ctx.isContextLost?.()) return false;
    const ratio = [1,1.5,2][detail];
    if (canvas.width!==320*ratio) {
      canvas.width=320*ratio;
      canvas.height=288*ratio;
      ctx.setTransform(ratio,0,0,ratio,160*ratio,264*ratio);
      ctx.lineJoin="round";
    }
    ctx.clearRect(-160,-264,320,288);
    paint(ctx,art,v,p,e,t,route,final,energy);
    return true;
  };
}
