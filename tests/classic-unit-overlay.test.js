const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const D=require('../data'),C=require('../custom-teams'),I=require('../i18n');
const source=fs.readFileSync(path.join(__dirname,'../custom-team-ui.js'),'utf8');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ctx=vm.createContext({root:{GA_I18N:I},esc,img:t=>esc(I.cardPath(t.card))});
vm.runInContext(source.slice(source.indexOf('const classicTacticRects='),source.indexOf('function preview(t,'))+'\nthis.layouts=classicUnitLayouts;',ctx);
const units=C.units.filter(u=>u.card.includes('/units/classic/'));
let count=0;function test(name,fn){fn();count++;console.log('✓ '+name);}
const has=html=>html.includes('ct-preview-unit-en');
const original=u=>`<img src="${esc(I.cardPath(u.card))}" alt="${esc(u.name)}">`;
test('All 6 Classic units have separate weapon and ability overlays in EN mode',()=>{I.setLanguage('en');assert.equal(units.length,6);assert.equal(Object.keys(ctx.layouts).length,6);for(const u of units){const html=ctx.previewArt(u,false),layout=ctx.layouts[u.id];assert(has(html),u.id);assert(html.includes(original(u)));assert.equal((html.match(/ct-unit-en-weapon/g)||[]).length,u.weapons.length);for(const kind of ['command','ongoing','response'])if(u[kind])assert(html.includes(esc(u[kind].textEn)),`${u.id} ${kind}`);for(const r of [...layout.weapons,...layout.abilities]){const [x,y,right,bottom]=r;assert(x>=0&&y>=0&&right>x&&bottom>y&&right<=layout.size[0]&&bottom<=layout.size[1]);}assert(fs.existsSync(path.join(__dirname,'..',u.card)));}});
test('Thai mode preserves every original unit card',()=>{I.setLanguage('th');for(const u of D.units)assert.equal(ctx.previewArt(u,false),original(u));});
test('Other English unit cards retain their own art',()=>{I.setLanguage('en');for(const u of D.units.filter(u=>!units.some(x=>x.id===u.id)))assert.equal(ctx.previewArt(u,false),original(u));});
test('No unit overlay if an English art asset is provided or a tactic is expanded',()=>{const orig=I.cardPath;I.cardPath=()=> 'assets/cards/en/new.webp';try{for(const u of units)assert(!has(ctx.previewArt(u,false)));}finally{I.cardPath=orig;}for(const c of C.tactics)assert(!has(ctx.previewArt(c,true)));});
test('Weapon status reminders, command cost, and all three ability types remain visible',()=>{const all=units.map(u=>ctx.previewArt(u,false)).join('');for(const token of ['After Attack Roll','After Combat Damage','Critical','Slow','Fracture','COMMAND','ONGOING','RESPONSE','Energy 1','Damage +2','Ignore Line of Sight'])assert(all.includes(token),token);I.setLanguage('th');});
console.log(`${count} classic unit overlay checks passed`);
