const $=id=>document.getElementById(id);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};

/* ---------- soft sounds ---------- */
let AC=null,soundOn=store.get("sound",true);
function tone(freq,dur=.12,type="sine",vol=.08,delay=0){if(!soundOn)return;try{
  AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==="suspended")AC.resume();
  const t=AC.currentTime+delay,o=AC.createOscillator(),g=AC.createGain(),f=AC.createBiquadFilter();
  f.type="lowpass";f.frequency.value=2200;o.type=type;o.frequency.setValueAtTime(freq,t);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(f);f.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+dur+.05)}catch{}}
const sfx={
  // soft wind-chime: a random note from a calm pentatonic scale with a faint bell overtone
  tap:()=>{const f=[523.25,587.33,659.25,783.99,880][Math.random()*5|0];tone(f,.55,"sine",.045);tone(f*2,.3,"sine",.01,.004);tone(f*1.5,.4,"sine",.007,.008)},
  soft:()=>tone(390,.07,"sine",.05),
  step:()=>tone(600+Math.random()*60,.07,"sine",.05),
  bump:()=>tone(150,.12,"triangle",.06),
  flip:()=>tone(700,.08,"sine",.05),
  match:()=>{tone(660,.14,"sine",.07);tone(990,.18,"sine",.06,.08)},
  miss:()=>{tone(330,.12,"triangle",.05);tone(262,.16,"triangle",.05,.09)},
  pick:()=>tone(480,.1,"sine",.06),
  drop:()=>tone(720,.1,"triangle",.06),
  select:()=>{tone(440,.1,"sine",.06);tone(660,.14,"sine",.05,.06)},
  win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.35,"sine",.07,i*.11))
};
$("snd").setAttribute("aria-pressed",soundOn);$("snd").textContent=soundOn?"Sound on":"Sound off";
$("snd").onclick=()=>{soundOn=!soundOn;store.set("sound",soundOn);$("snd").setAttribute("aria-pressed",soundOn);$("snd").textContent=soundOn?"Sound on":"Sound off";if(soundOn)sfx.select()};

/* ---------- board map ---------- */
const games=[["slide","Number Slide"],["memory","Memory Match"],["lights","Lights Out"],["hanoi","Tower of Hanoi"],["sudoku","Mini Sudoku"],["maze","Maze Run"],["power","Power Lines"]];
const ids=games.map(g=>g[0]);
let solvedSet=new Set(store.get("solved",[]).filter(i=>ids.includes(i)));
const NS="http://www.w3.org/2000/svg";
const el=(t,a={},p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p&&p.appendChild(e);return e};
const ROW_Y=i=>70+i*95, L=70, R=330;
function buildMap(){
  const svg=$("map");svg.innerHTML="";
  let d=`M ${L-40} ${ROW_Y(0)} H ${R}`;
  for(let i=1;i<7;i++){const y0=ROW_Y(i-1),y1=ROW_Y(i),r=(y1-y0)/2;
    d+= i%2 ? ` A ${r} ${r} 0 0 1 ${R} ${y1} H ${L}` : ` A ${r} ${r} 0 0 0 ${L} ${y1} H ${R}`}
  d+=` H ${R+40}`;
  el("path",{d,fill:"none",stroke:"#f3ead3","stroke-width":50,"stroke-linecap":"butt"},svg);
  el("path",{d,fill:"none",stroke:"#141416","stroke-width":44},svg);
  el("path",{d,fill:"none",stroke:"#f3ead3","stroke-width":40},svg);
  el("path",{d,fill:"none",stroke:"#141416","stroke-width":40,"stroke-dasharray":"1.5 30",opacity:.35},svg);
  // start flag
  const fl=el("g",{transform:`translate(${L-52} ${ROW_Y(0)-34})`},svg);
  el("rect",{x:0,y:0,width:44,height:18,rx:3,fill:"#1fae5a",stroke:"#141416","stroke-width":2},fl);
  const ft=el("text",{x:22,y:13,"text-anchor":"middle",class:"trk-label",style:"font-size:10px"},fl);ft.textContent="START";
  const end=el("g",{transform:`translate(${R+8} ${ROW_Y(6)+26})`},svg);
  el("rect",{x:0,y:0,width:48,height:18,rx:3,fill:"#ff6fa3",stroke:"#141416","stroke-width":2},end);
  const et=el("text",{x:24,y:13,"text-anchor":"middle",class:"trk-label",style:"font-size:10px"},end);et.textContent="FINISH";
  // rows
  games.forEach(([id,name],i)=>{
    const y=ROW_Y(i),startX=i%2?R:L;
    const g=el("g",{class:"row-hit",tabindex:0,role:"listitem","aria-label":`${i+1}. ${name}`,"data-id":id},svg);
    el("rect",{x:L-10,y:y-20,width:R-L+20,height:40,class:"hl"},g);
    const t=el("text",{x:(L+R)/2+(i%2?-12:12),y:y+5.5,"text-anchor":"middle",class:"trk-label"},g);t.textContent=name;
    const n=el("g",{class:"num"+(solvedSet.has(id)?" done":"")},g);
    el("circle",{cx:startX,cy:y,r:17},n);
    const nt=el("text",{x:startX,y:y+4.5},n);nt.textContent=solvedSet.has(id)?"✓":String(i+1).padStart(2,"0");
    g.addEventListener("click",()=>go(id));
    g.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();go(id)}});
  });
  // tokens (decoration)
  [[0,200,"#8b6cf0"],[2,140,"#ff6fa3"],[4,250,"#1fae5a"],[5,180,"#ffc21a"]].forEach(([r,x,c])=>{
    el("ellipse",{cx:x,cy:ROW_Y(r)-24,rx:11,ry:5,fill:c,stroke:"#141416","stroke-width":2},svg);
    el("rect",{x:x-11,y:ROW_Y(r)-36,width:22,height:12,fill:c,stroke:"none"},svg);
    el("ellipse",{cx:x,cy:ROW_Y(r)-36,rx:11,ry:5,fill:c,stroke:"#141416","stroke-width":2},svg);
  });
  $("solved-count").textContent=`${solvedSet.size}/7`;
  markActive();
}
function markSolved(id){if(!solvedSet.has(id)){solvedSet.add(id);store.set("solved",[...solvedSet]);buildMap()}}
function celebrate(id){sfx.win();markSolved(id)}
let curGame=ids.includes(location.hash.slice(1))?location.hash.slice(1):"slide";
function current(){return curGame}
function markActive(){document.querySelectorAll(".row-hit").forEach(g=>g.classList.toggle("active",g.dataset.id===current()))}
function jumpToPanel(id){const p=document.querySelector(".panel");
  try{p.scrollIntoView({block:"start"})}catch{}
  const top=p.getBoundingClientRect().top+scrollY-12;window.scrollTo(0,Math.max(0,top));
  const h=$("g-"+id).querySelector("h3");h.tabIndex=-1;h.focus({preventScroll:true})}
function go(id){sfx.select();curGame=id;route();jumpToPanel(id);setTimeout(()=>jumpToPanel(id),60)}
function route(){const cur=current();ids.forEach(g=>$("g-"+g).hidden=g!==cur);markActive()}
addEventListener("hashchange",()=>{const h=location.hash.slice(1);if(ids.includes(h)){curGame=h;route()}});
$("shuffle-pick").onclick=()=>{const others=ids.filter(i=>i!==current());go(others[Math.random()*others.length|0])};
$("go-next").onclick=()=>{const next=ids.find(i=>!solvedSet.has(i))||ids[(ids.indexOf(current())+1)%7];go(next)};

/* ---------- 1-8 slide ---------- */
let N=3,tiles=[],sMoves=0,sStart=0,sTimer=null,sDone=false;
function solvable(a){let inv=0;const f=a.filter(x=>x);for(let i=0;i<f.length;i++)for(let j=i+1;j<f.length;j++)if(f[i]>f[j])inv++;
  if(N%2)return inv%2===0;const rowFromBottom=N-Math.floor(a.indexOf(0)/N);return (inv+rowFromBottom)%2===1}
const isSolved=()=>tiles.every((v,i)=>i===N*N-1?v===0:v===i+1);
function sNew(){do{tiles=shuffle([...Array(N*N).keys()])}while(!solvable(tiles)||isSolved());
  sMoves=0;sDone=false;clearInterval(sTimer);sTimer=null;$("s-time").textContent="0:00";$("s-msg").textContent="";sDraw()}
function sDraw(){const b=$("slide");b.style.gridTemplateColumns=`repeat(${N},1fr)`;b.innerHTML="";
  tiles.forEach((v,i)=>{const t=document.createElement("button");
    if(v){t.textContent=v;if(v===i+1)t.classList.add("ok");t.onclick=()=>sMove(i);t.setAttribute("aria-label","Tile "+v)}else{t.className="blank";t.tabIndex=-1;t.setAttribute("aria-label","Empty")}
    b.appendChild(t)});$("s-moves").textContent=sMoves}
function sMove(i){if(sDone)return;const z=tiles.indexOf(0),r=i/N|0,c=i%N,zr=z/N|0,zc=z%N;
  if(Math.abs(r-zr)+Math.abs(c-zc)!==1){sfx.bump();return}
  [tiles[i],tiles[z]]=[tiles[z],tiles[i]];sMoves++;sfx.tap();
  if(!sTimer){sStart=Date.now();sTimer=setInterval(()=>{const s=(Date.now()-sStart)/1000|0;$("s-time").textContent=`${s/60|0}:${String(s%60).padStart(2,"0")}`},500)}
  sDraw();if(isSolved()){sDone=true;clearInterval(sTimer);$("s-msg").textContent=`Solved in ${sMoves} moves!`;celebrate("slide")}}
document.querySelectorAll("[data-size]").forEach(b=>b.onclick=()=>{N=+b.dataset.size;document.querySelectorAll("[data-size]").forEach(x=>x.setAttribute("aria-pressed",x===b));sNew()});
$("s-new").onclick=sNew;

/* ---------- memory ---------- */
const syms=["★","♥","♦","♣","♠","☀","☂","♪"];let mCards=[],mOpen=[],mTries=0,mPairs=0,mLock=false;
function mNew(){mCards=shuffle([...syms,...syms]);mOpen=[];mTries=0;mPairs=0;mLock=false;$("m-msg").textContent="";
  const b=$("mem");b.innerHTML="";mCards.forEach((s,i)=>{const c=document.createElement("button");c.textContent=s;c.setAttribute("aria-label","Card "+(i+1));c.onclick=()=>mFlip(c,i);b.appendChild(c)});mStats()}
function mStats(){$("m-tries").textContent=mTries;$("m-pairs").textContent=mPairs}
function mFlip(c,i){if(mLock||c.classList.contains("open")||c.classList.contains("done"))return;
  c.classList.add("open");mOpen.push([c,i]);sfx.flip();
  if(mOpen.length===2){mTries++;const[[a,ia],[b,ib]]=mOpen;
    if(mCards[ia]!==mCards[ib])setTimeout(sfx.miss,250);
    if(mCards[ia]===mCards[ib]){a.classList.replace("open","done");b.classList.replace("open","done");mPairs++;mOpen=[];if(mPairs<8)setTimeout(sfx.match,120);
      if(mPairs===8){$("m-msg").textContent=`All pairs found in ${mTries} tries!`;celebrate("memory")}}
    else{mLock=true;setTimeout(()=>{a.classList.remove("open");b.classList.remove("open");mOpen=[];mLock=false},750)}
    mStats()}}
$("m-new").onclick=mNew;

/* ---------- lights out ---------- */
let Lg=[],lMoves=0,lDone=false;
function lToggle(i){const r=i/5|0,c=i%5;[[r,c],[r-1,c],[r+1,c],[r,c-1],[r,c+1]].forEach(([y,x])=>{if(y>=0&&y<5&&x>=0&&x<5)Lg[y*5+x]^=1})}
function lNew(){Lg=Array(25).fill(0);for(let k=0;k<8;k++)lToggle(Math.random()*25|0);if(Lg.every(v=>!v))lToggle(12);lMoves=0;lDone=false;$("l-msg").textContent="";lDraw()}
function lDraw(){const b=$("lights");b.innerHTML="";Lg.forEach((v,i)=>{const t=document.createElement("button");if(v)t.className="on";t.setAttribute("aria-label",`Light ${i+1} ${v?"on":"off"}`);
  t.onclick=()=>{if(lDone)return;lToggle(i);lMoves++;Lg[i]?sfx.tap():sfx.soft();lDraw();if(Lg.every(x=>!x)){lDone=true;$("l-msg").textContent=`Lights out in ${lMoves} taps!`;celebrate("lights")}};b.appendChild(t)});$("l-moves").textContent=lMoves}
$("l-new").onclick=lNew;

/* ---------- hanoi ---------- */
let D=3,pegs=[],hSel=null,hMoves=0,hDone=false;const discColors=["#ff6fa3","#ffc21a","#1fae5a","#2ec4e6","#8b6cf0"];
function hNew(){pegs=[[...Array(D)].map((_,i)=>D-i),[],[]];hSel=null;hMoves=0;hDone=false;$("h-msg").textContent="";$("h-best").textContent=2**D-1;hDraw()}
function hDraw(){const b=$("hanoi");b.innerHTML="";pegs.forEach((p,pi)=>{const e=document.createElement("button");e.className="peg"+(hSel===pi?" sel":"");e.setAttribute("aria-label",`Peg ${pi+1}`);
  p.forEach(d=>{const s=document.createElement("div");s.className="disc";s.style.width=(25+d*14)+"%";s.style.background=discColors[d-1];e.appendChild(s)});
  e.onclick=()=>hClick(pi);b.appendChild(e)});$("h-moves").textContent=hMoves}
function hClick(pi){if(hDone)return;
  if(hSel===null){if(pegs[pi].length){hSel=pi;sfx.pick()}}
  else{const from=pegs[hSel],to=pegs[pi],d=from[from.length-1];
    if(pi!==hSel&&(!to.length||to[to.length-1]>d)){to.push(from.pop());hMoves++;sfx.drop()}else if(pi!==hSel)sfx.bump();else sfx.soft();hSel=null;
    if(pegs[2].length===D){hDone=true;$("h-msg").textContent=hMoves===2**D-1?`Perfect! Only ${hMoves} moves.`:`Done in ${hMoves} moves. It can be done in ${2**D-1}.`;celebrate("hanoi")}}
  hDraw()}
document.querySelectorAll("[data-discs]").forEach(b=>b.onclick=()=>{D=+b.dataset.discs;document.querySelectorAll("[data-discs]").forEach(x=>x.setAttribute("aria-pressed",x===b));hNew()});
$("h-new").onclick=hNew;

/* ---------- mini sudoku ---------- */
let sol=[],uDone=false;
function uNew(){const base=[1,2,3,4,3,4,1,2,2,1,4,3,4,3,2,1];const map=shuffle([1,2,3,4]);const g=base.map(v=>map[v-1]);
  const rows=[...shuffle([0,1]),...shuffle([2,3])],cols=Math.random()<.5?[0,1,2,3]:[1,0,3,2];
  const rr=Math.random()<.5?[rows[2],rows[3],rows[0],rows[1]]:rows;
  sol=[];for(let r=0;r<4;r++)for(let c=0;c<4;c++)sol.push(g[rr[r]*4+cols[c]]);
  const holes=new Set(shuffle([...Array(16).keys()]).slice(0,9));uDone=false;
  const b=$("sud");b.innerHTML="";$("u-msg").textContent="";
  sol.forEach((v,i)=>{const t=document.createElement("input");t.id="sud-"+i;t.inputMode="numeric";t.maxLength=1;t.setAttribute("aria-label",`Row ${(i/4|0)+1}, column ${i%4+1}`);
    if(holes.has(i)){t.oninput=()=>{t.value=t.value.replace(/[^1-4]/g,"").slice(-1);t.classList.remove("bad");if(t.value)sfx.tap();uAuto()}}else{t.value=v;t.readOnly=true}
    b.appendChild(t)})}
function uWin(){if(uDone)return;uDone=true;$("u-msg").textContent="Correct! Sudoku solved.";celebrate("sudoku")}
function uAuto(){if([...$("sud").children].every((t,i)=>+t.value===sol[i]))uWin()}
$("u-check").onclick=()=>{let wrong=0,empty=0;[...$("sud").children].forEach((t,i)=>{if(t.readOnly)return;if(!t.value)empty++;else if(+t.value!==sol[i]){t.classList.add("bad");wrong++}});
  if(wrong){$("u-msg").textContent=`${wrong} wrong (marked pink).`;sfx.miss()}else if(empty)$("u-msg").textContent=`All good so far. ${empty} left.`;else uWin()};
$("u-new").onclick=uNew;

/* ---------- maze run ---------- */
let ZN=8,walls=[],zp=[0,0],zMoves=0,zDone=false,zTimer=null,zStart=0;
// walls[cell] = [top,right,bottom,left]
function zNew(){walls=Array.from({length:ZN*ZN},()=>[1,1,1,1]);const seen=new Set([0]),stack=[0];
  while(stack.length){const c=stack[stack.length-1],r=c/ZN|0,k=c%ZN;
    const nb=[[r-1,k,0,2],[r,k+1,1,3],[r+1,k,2,0],[r,k-1,3,1]].filter(([y,x])=>y>=0&&y<ZN&&x>=0&&x<ZN&&!seen.has(y*ZN+x));
    if(!nb.length){stack.pop();continue}
    const [y,x,w,o]=nb[Math.random()*nb.length|0],n=y*ZN+x;walls[c][w]=0;walls[n][o]=0;seen.add(n);stack.push(n)}
  zp=[0,0];zMoves=0;zDone=false;clearInterval(zTimer);zTimer=null;$("z-time").textContent="0:00";$("z-msg").textContent="";zDraw()}
function zDraw(){const cv=$("maze"),x=cv.getContext("2d"),S=cv.width,pad=14,cs=(S-pad*2)/ZN;
  x.clearRect(0,0,S,S);x.fillStyle="#1fae5a";x.fillRect(pad+(ZN-1)*cs+cs*.18,pad+(ZN-1)*cs+cs*.18,cs*.64,cs*.64);
  x.strokeStyle="#f3ead3";x.lineWidth=Math.max(3,cs*.12);x.lineCap="round";x.beginPath();
  walls.forEach((w,i)=>{const r=i/ZN|0,c=i%ZN,X=pad+c*cs,Y=pad+r*cs;
    if(w[0]){x.moveTo(X,Y);x.lineTo(X+cs,Y)}if(w[1]){x.moveTo(X+cs,Y);x.lineTo(X+cs,Y+cs)}
    if(w[2]){x.moveTo(X,Y+cs);x.lineTo(X+cs,Y+cs)}if(w[3]){x.moveTo(X,Y);x.lineTo(X,Y+cs)}});
  x.stroke();x.fillStyle="#ff6fa3";x.strokeStyle="#141416";x.lineWidth=3;x.beginPath();
  x.arc(pad+zp[1]*cs+cs/2,pad+zp[0]*cs+cs/2,cs*.3,0,Math.PI*2);x.fill();x.stroke();$("z-moves").textContent=zMoves}
function zMove(dir){if(zDone)return;const D={up:[-1,0,0],right:[0,1,1],down:[1,0,2],left:[0,-1,3]}[dir];
  const i=zp[0]*ZN+zp[1];if(walls[i][D[2]]){sfx.bump();return}
  zp=[zp[0]+D[0],zp[1]+D[1]];zMoves++;sfx.step();
  if(!zTimer){zStart=Date.now();zTimer=setInterval(()=>{const s=(Date.now()-zStart)/1000|0;$("z-time").textContent=`${s/60|0}:${String(s%60).padStart(2,"0")}`},500)}
  zDraw();if(zp[0]===ZN-1&&zp[1]===ZN-1){zDone=true;clearInterval(zTimer);$("z-msg").textContent=`Out of the maze in ${zMoves} steps!`;celebrate("maze")}}
document.querySelectorAll("[data-dir]").forEach(b=>b.onclick=()=>zMove(b.dataset.dir));
addEventListener("keydown",e=>{if(current()!=="maze"||/INPUT/.test(e.target.tagName))return;const m={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"}[e.key];if(m){e.preventDefault();zMove(m)}});
let tStart=null;$("maze").addEventListener("pointerdown",e=>{tStart=[e.clientX,e.clientY]});
$("maze").addEventListener("pointerup",e=>{if(!tStart)return;const dx=e.clientX-tStart[0],dy=e.clientY-tStart[1];tStart=null;
  if(Math.max(Math.abs(dx),Math.abs(dy))<20)return;zMove(Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up"))});
document.querySelectorAll("[data-maze]").forEach(b=>b.onclick=()=>{ZN=+b.dataset.maze;document.querySelectorAll("[data-maze]").forEach(x=>x.setAttribute("aria-pressed",x===b));zNew()});
$("z-new").onclick=zNew;

/* ---------- power lines ---------- */
// sides: N=1 E=2 S=4 W=8
let WN=5,base=[],rot=[],wMoves=0,wDone=false,wSrc=0,lastLit=0;
const rotM=(m,k)=>{for(let t=0;t<(k%4);t++)m=((m<<1)|(m>>3))&15;return m};
const maskAt=i=>rotM(base[i],rot[i]);
const DIRS=[[1,-1,0,4],[2,0,1,8],[4,1,0,1],[8,0,-1,2]];
function wNew(){const n=WN*WN;base=Array(n).fill(0);wSrc=(WN>>1)*WN+(WN>>1);
  const seen=new Set([wSrc]),front=[wSrc];
  while(seen.size<n){const c=front[Math.random()*front.length|0],r=c/WN|0,k=c%WN;
    const opts=DIRS.filter(([,dr,dc])=>{const y=r+dr,x=k+dc;return y>=0&&y<WN&&x>=0&&x<WN&&!seen.has(y*WN+x)});
    if(!opts.length){front.splice(front.indexOf(c),1);continue}
    const [b,dr,dc,o]=opts[Math.random()*opts.length|0],nb=(r+dr)*WN+k+dc;
    if(rotM(base[c]|b,0)===15&&c!==wSrc&&Math.random()<.7)continue;
    base[c]|=b;base[nb]|=o;seen.add(nb);front.push(nb)}
  do{rot=base.map(()=>Math.random()*4|0)}while(powered().size===n);
  wMoves=0;wDone=false;$("w-msg").textContent="";const g=$("net");g.className="net";g.style.gridTemplateColumns=`repeat(${WN},1fr)`;g.innerHTML="";
  base.forEach((m,i)=>{const b=document.createElement("button");b.setAttribute("aria-label",`Tile ${i+1}`);
    let svg='<svg viewBox="0 0 100 100" aria-hidden="true">';
    [[1,50,0],[2,100,50],[4,50,100],[8,0,50]].forEach(([bit,x,y])=>{if(m&bit)svg+=`<line x1="50" y1="50" x2="${x}" y2="${y}"/>`});
    const deg=[1,2,4,8].filter(x=>m&x).length;
    if(i===wSrc)svg+='<rect class="src" x="28" y="28" width="44" height="44" rx="10"/>';
    else if(deg===1)svg+='<circle class="bulb" cx="50" cy="50" r="20"/>';
    else svg+='<circle cx="50" cy="50" r="8" fill="currentColor" opacity="0"/>';
    b.innerHTML=svg+'</svg>';b.onclick=()=>wTurn(i);g.appendChild(b)});
  lastLit=0;wDraw(true)}
function powered(){const on=new Set([wSrc]),q=[wSrc];
  while(q.length){const c=q.pop(),r=c/WN|0,k=c%WN,m=maskAt(c);
    for(const [b,dr,dc,o] of DIRS){const y=r+dr,x=k+dc;if(!(m&b)||y<0||y>=WN||x<0||x>=WN)continue;const nb=y*WN+x;
      if(!on.has(nb)&&(maskAt(nb)&o)){on.add(nb);q.push(nb)}}}
  return on}
function wDraw(init){const on=powered(),kids=$("net").children;let bulbs=0,lit=0;
  base.forEach((m,i)=>{const svg=kids[i].firstChild;svg.style.transform=`rotate(${rot[i]*90}deg)`;svg.classList.toggle("on",on.has(i));
    if(i!==wSrc&&[1,2,4,8].filter(x=>m&x).length===1){bulbs++;if(on.has(i))lit++}});
  $("w-moves").textContent=wMoves;$("w-lit").textContent=`${lit}/${bulbs}`;
  if(!init&&lit>lastLit)sfx.match();lastLit=lit;
  if(!init&&on.size===base.length){wDone=true;$("net").classList.add("won");$("w-msg").textContent=`All bulbs lit in ${wMoves} turns!`;celebrate("power")}}
function wTurn(i){if(wDone)return;rot[i]++;wMoves++;sfx.tap();wDraw(false)}
document.querySelectorAll("[data-net]").forEach(b=>b.onclick=()=>{WN=+b.dataset.net;document.querySelectorAll("[data-net]").forEach(x=>x.setAttribute("aria-pressed",x===b));wNew()});
$("w-new").onclick=wNew;

buildMap();sNew();mNew();lNew();hNew();uNew();zNew();wNew();route();