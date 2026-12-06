/* Independent geometric oracle: intersect a segment against the six polygon edges,
   classify the midpoint of each resulting interval. No cube sampling or strip clipping. */
const assert=require('node:assert/strict'),D=require('../data'),E=require('../engine');
const eps=1e-9;
const center=h=>[3*h.q,2*h.r+(h.q&1)];
const vertices=[[2,0],[1,1],[-1,1],[-2,0],[-1,-1],[1,-1]];
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
function oracle(a,b){
 const A=center(a),B=center(b),d=sub(B,A),norm=d[0]*d[0]+d[1]*d[1];
 if(!norm)return [[E.key(a.q,a.r)]];
 const candidates=[];
 for(let q=Math.min(a.q,b.q)-1;q<=Math.max(a.q,b.q)+1;q++)for(let r=Math.min(a.r,b.r)-1;r<=Math.max(a.r,b.r)+1;r++){
  const c=center({q,r}),v=vertices.map(p=>[p[0]+c[0],p[1]+c[1]]),ts=[0,1];
  for(let i=0;i<6;i++){
   const p=v[i],e=sub(v[(i+1)%6],p),delta=sub(p,A),den=cross(d,e);
   if(den){const t=cross(delta,e)/den,u=cross(delta,d)/den;if(t>=-eps&&t<=1+eps&&u>=-eps&&u<=1+eps)ts.push(Math.max(0,Math.min(1,t)));}
   else if(cross(delta,d)===0){for(const P of [p,v[(i+1)%6]]){const m=sub(P,A),t=(m[0]*d[0]+m[1]*d[1])/norm;if(t>=0&&t<=1)ts.push(t);}}
  }
  ts.sort((x,y)=>x-y);
  let lo=Infinity,hi=-Infinity;
  for(let i=1;i<ts.length;i++)if(ts[i]-ts[i-1]>eps){const t=(ts[i]+ts[i-1])/2,m=[A[0]+t*d[0],A[1]+t*d[1]];
   if(v.every((p,j)=>cross(sub(v[(j+1)%6],p),sub(m,p))>=-eps)){lo=Math.min(lo,ts[i-1]);hi=Math.max(hi,ts[i]);}}
  if(hi-lo>eps)candidates.push({lo,hi,k:E.key(q,r)});
 }
 // Split at all entry/exit parameters, then read the set of hexes containing
 // each open interval. Point-only vertex touches never create an interval.
 const cuts=[...new Set(candidates.flatMap(h=>[h.lo,h.hi]))].sort((x,y)=>x-y),groups=[];
 for(let i=1;i<cuts.length;i++)if(cuts[i]-cuts[i-1]>eps){const t=(cuts[i]+cuts[i-1])/2,choices=candidates.filter(h=>h.lo<t&&t<h.hi).map(h=>h.k).sort();assert(choices.length>=1&&choices.length<=2);if(groups.at(-1)?.join('|')!==choices.join('|'))groups.push(choices);}
 return groups.reduce((paths,g)=>paths.flatMap(p=>g.map(k=>[...p,k])),[[]]);
}
const sig=paths=>paths.map(p=>p.map(h=>typeof h==='string'?h:E.key(h.q,h.r)).join(';')).sort();
const original=D.map;let total=0;
try{for(const map of Object.values(D.maps)){
 D.map=map;const s=E.setupGame(()=>.5);s.units=[];s.garrisons=[];s.rws=[];const cells=Object.values(s.board);let count=0;
 for(let i=0;i<cells.length;i++)for(let j=i+1;j<cells.length;j++){
  const a=cells[i],b=cells[j],expected=oracle(a,b),actual=E.lineVariants(a,b);
  assert.deepEqual(sig(actual),sig(expected),`${map.id}: ${E.key(a.q,a.r)} -> ${E.key(b.q,b.r)}`);
  assert.deepEqual(sig(E.lineVariants(b,a)),sig(expected.map(p=>p.slice().reverse())),`reverse ${map.id}: ${i},${j}`);
  // Compare the real terrain-only result independently, including invalid board hexes.
  const high=Math.max(a.elevation,b.elevation),same=a.elevation===b.elevation;
  const clear=expected.some(path=>path.slice(1,-1).every(k=>s.board[k]&&s.board[k].elevation<=high&&(same||s.board[k].elevation<high)));
  // Base team is the enemy only when it differs from source.team. Mark both bases
  // as non-blocking for this geometry check by omitting the corresponding pairs.
  const bases=new Set(map.featureCoordinates.bases.map(h=>E.key(h.q,h.r)));
  if(!expected.some(p=>p.slice(1,-1).some(k=>bases.has(k))))assert.equal(E.hasLineOfSight(s,a,b),clear,`terrain ${map.id}: ${i},${j}`);
  count++;
 }
 total+=count;console.log(`  ${map.id}: ${count} unordered pairs, both directions`);
} }finally{D.map=original;}
console.log(`✓ Independent polygon-edge oracle agrees on ${total} map pairs (${total*2} directed paths)`);
