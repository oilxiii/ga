const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../game.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../styles.css'),'utf8');
const c={Math,Number};vm.createContext(c);
for(const name of ['contextMenuPosition','contextBoardView']){const a=source.indexOf('  function '+name+'('),b=source.indexOf('\n  function ',a+1);assert(a>=0);vm.runInContext(source.slice(a,b),c);}
let count=0;const test=(name,fn)=>{fn();count++;console.log('✓ '+name);};
function position(view,board,size,anchor,selecting){return c.contextMenuPosition(c.contextBoardView(view,board,size),anchor,size,selecting);}
const view={left:0,top:0,width:390,height:844},size={width:260,height:100};
test('Targeting menu stays above Tactics when lower edge of battlefield is visible',()=>{const board={left:6,top:-450,width:378,height:600};const p=position(view,board,size,{x:200,y:-100},true);assert(p.y+size.height<=board.top+board.height-8);assert(p.y>=8);});
test('Short remaining board sliver never forces the menu into the Tactic hand',()=>{const board={left:6,top:-560,width:378,height:600};const p=position(view,board,size,{x:200,y:-100},true);assert(p.y+size.height<=32);});
test('Scrolled fully to Tactics: dock is offscreen, with current mode preserved',()=>{const board={left:6,top:-800,width:378,height:600};for(const selecting of [true,false]){const p=position(view,board,size,{x:200,y:-300},selecting);assert(p.y+size.height<0);}});
test('Viewport and battlefield bounds hold for both menu modes across scrolling and device sizes',()=>{for(const [width,height] of [[320,568],[390,844],[844,390],[1440,900]])for(const top of [-900,-650,-500,-50,20,450,900])for(const selecting of [true,false]){const v={left:0,top:0,width,height},b={left:6,top,width:width-12,height:700},s={width:Math.min(selecting?260:430,width-28),height:selecting?100:Math.min(height-16,400)};const p=position(v,b,s,{x:width/2,y:top+350},selecting);assert(p.x>=b.left+8);assert(p.x+s.width<=b.left+b.width-8);assert(p.y>=b.top+8);assert(p.y+s.height<=b.top+b.height-8);}});
test('Absolute dock uses battlefield-relative coordinates and scroll refresh',()=>{assert.match(css,/\.battlefield-body\s*\{\s*position:relative/);assert.match(css,/\.command-dock\s*\{\s*position:absolute/);assert.match(source,/pos\.y-board\.top/);assert.match(source,/window\.addEventListener\("scroll",refreshContextPosition/);});
console.log(`${count} battlefield dock checks passed`);
