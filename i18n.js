/* Presentation-only localization. Original game data and identifiers remain unchanged. */
(function(root){
  'use strict';
  const data=root.GA_I18N_DATA||(typeof require==='function'?require('./i18n-dictionary.js'):null);
  const dictionary=data.dictionary, cards=data.cards;
  const thai=/[\u0e00-\u0e7f]/;
  const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const templates=Object.entries(data.patterns||{}).map(([source,target])=>{const ids=[];const parts=source.split(/(\{\{\d+\}\})/g).map(part=>{const match=part.match(/^\{\{(\d+)\}\}$/);if(match){ids.push(match[1]);return '([\\s\\S]*?)';}return escape(part);});return {regex:new RegExp('^'+parts.join('')+'$'),target,ids,weight:source.replace(/\{\{\d+\}\}/g,'').length};}).sort((a,b)=>b.weight-a.weight);
  const phrases=new RegExp(Object.keys(dictionary).filter(k=>thai.test(k)).sort((a,b)=>b.length-a.length).map(escape).join('|'),'g');
  let lang='th';try{if(root.localStorage?.getItem('ga-language')==='en')lang='en';}catch(_){}
  function translate(value,language=lang){
    const s=String(value??'');if(language!=='en'||!thai.test(s))return s;
    if(Object.prototype.hasOwnProperty.call(dictionary,s))return dictionary[s];
    for(const pattern of templates){const match=pattern.regex.exec(s);if(match){const values={};pattern.ids.forEach((id,i)=>{const v=match[i+1];values[id]=v.length<s.length?translate(v,language):v;});return pattern.target.replace(/\{\{(\d+)\}\}/g,(_,id)=>values[id]??'');}}
    // Longest matching phrases first; preserve unit names, numbers and symbols.
    return s.replace(phrases,(match,offset,whole)=>{
      const before=whole[offset-1]||'',after=whole[offset+match.length]||'';
      const text=dictionary[match];
      return ((/[A-Za-z0-9\u0e00-\u0e7f]/.test(before)&&/^[A-Za-z0-9]/.test(text))?' ':'')+text+((/[A-Za-z0-9\u0e00-\u0e7f]/.test(after)&&/[A-Za-z0-9]$/.test(text))?' ':'');
    }).replace(/ {2,}/g,' ').replace(/ +([,.;!?])/g,'$1');
  }
  const issueThai={"Deploy Move": "เคลื่อนที่ตอน Deploy", "Adjust Move": "ปรับตำแหน่งเดิน", "Choose another hex within the same area": "เลือกใหม่ในพื้นที่เดิม", "Fast Encounter only": "ใช้ได้เฉพาะ Fast Encounter", "Asticassia unit required": "ต้องใช้ยูนิต Asticassia", "Londo Bell only": "ใช้ได้เฉพาะ Londo Bell", "No Londo Bell unit on battlefield": "ไม่มียูนิต Londo Bell บนกระดาน", "No eligible enemy / Upgrade": "ไม่มีศัตรูหรือ Upgrade ที่ตรงเงื่อนไข", "No eligible unit": "ไม่มียูนิตที่ตรงเงื่อนไข", "No legal movement": "ไม่มีตำแหน่งเดินที่ถูกกติกา", "No deployed RWS": "ไม่มี RWS บนกระดาน", "No enemy unit adjacent to Corax": "ไม่มียูนิตศัตรูประชิด Corax", "No legal landing hex adjacent to Íśvara": "ไม่มีช่องลงที่ถูกกติกาประชิด Íśvara", "No upgraded enemy unit adjacent to allied RWS": "ไม่มียูนิตศัตรูที่มี Upgrade อยู่ประชิด RWS ฝ่ายเรา", "No adjacent enemy": "ไม่มีศัตรูประชิด", "No enemy unit in Range 3": "ไม่มียูนิตศัตรูใน Range 3"};
  function issueText(value){return lang==='th'?(issueThai[value]||value):translate(value);}
  function cardPath(path,language=lang){return language==='en'?(cards[path]||path):path;}
  const originalTexts=new WeakMap(), originalAttrs=new WeakMap();
  function localizeText(node){
    if(!node||node.nodeType!==3||!node.parentElement||node.parentElement.closest('script,style,textarea,[data-no-localize]'))return;
    const previous=originalTexts.get(node),current=node.nodeValue;
    const original=previous&&current===previous.rendered?previous.original:current;
    const rendered=translate(original);if(rendered!==current)node.nodeValue=rendered;
    if(thai.test(original))originalTexts.set(node,{original,rendered});else originalTexts.delete(node);
  }
  function localizeAttrs(el){
    if(!el||el.nodeType!==1)return;
    let previous=originalAttrs.get(el)||{};
    for(const name of ['aria-label','title','alt','placeholder']){
      const current=el.getAttribute(name);if(current===null)continue;
      const last=previous[name],original=last&&current===last.rendered?last.original:current;
      const rendered=translate(original);if(current!==rendered)el.setAttribute(name,rendered);
      if(thai.test(original))previous[name]={original,rendered};else delete previous[name];
    }
    if(Object.keys(previous).length)originalAttrs.set(el,previous);else originalAttrs.delete(el);
  }
  function localizeTree(node){
    if(!node)return;if(node.nodeType===3){localizeText(node);return;}if(node.nodeType!==1)return;
    if(node.closest('script,style,textarea,[data-no-localize]'))return;
    localizeAttrs(node);const doc=node.ownerDocument;const walker=doc.createTreeWalker(node,5);let child;
    while((child=walker.nextNode())){if(child.nodeType===3)localizeText(child);else localizeAttrs(child);}
  }
  function setLanguage(next){lang=next==='en'?'en':'th';try{root.localStorage?.setItem('ga-language',lang);}catch(_){}
    if(root.document){root.document.documentElement.lang=lang;root.document.querySelectorAll('[data-ga-lang]').forEach(b=>{const selected=b.dataset.gaLang===lang;b.setAttribute('aria-pressed',String(selected));b.classList.toggle('selected',selected);});localizeTree(root.document.body);}
    return lang;
  }
  function init(){
    const doc=root.document;if(!doc)return;
    doc.querySelectorAll('[data-ga-lang]').forEach(b=>b.addEventListener('click',()=>setLanguage(b.dataset.gaLang)));
    setLanguage(lang);
    if(root.MutationObserver){const observer=new root.MutationObserver(records=>{for(const record of records){if(record.type==='characterData')localizeText(record.target);else if(record.type==='attributes')localizeAttrs(record.target);else for(const node of record.addedNodes)localizeTree(node);}});observer.observe(doc.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','title','alt','placeholder']});}
  }
  const api={t:translate,issueText,cardPath,setLanguage,get language(){return lang;},init};root.GA_I18N=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root.document)init();
})(typeof window!=='undefined'?window:globalThis);
