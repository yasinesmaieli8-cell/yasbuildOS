import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';

class Element {
  constructor() { this.children=[]; this.handlers={}; this.attributes={}; this.dataset={}; this.hidden=false; this.classList={contains:()=>true,add(){},remove(){},toggle(){}}; }
  set innerHTML(value) {
    this.html=value;
    if (value.includes('data-profile-action')) this.children=['view','edit','settings','plans','help','logout','login'].map(action=>{const item=new Element();item.dataset.profileAction=action;return item});
    if (value.includes('data-profile-name')) this.fields={'[data-profile-name]':new Element(),'[data-profile-role]':new Element(),'[data-profile-email]':new Element()};
  }
  append(...elements){this.children.push(...elements)}
  prepend(element){this.children.unshift(element)}
  before(element){this.inserted=element}
  insertBefore(element){this.children.push(element)}
  setAttribute(name,value){this.attributes[name]=value}
  addEventListener(name,handler){this.handlers[name]=handler}
  querySelectorAll(selector){return selector==='[data-profile-action]'?this.children:[]}
  querySelector(selector){return this.fields?.[selector] || null}
  contains(element){return this===element || this.children.includes(element)}
  click(){this.clicks=(this.clicks||0)+1;this.handlers.click?.({target:this})}
  focus(){} scrollIntoView(){}
}

const elements={}, selectors={}, listeners={};
const element=id=>elements[id] ||= new Element();
const top=selectors['.top']=new Element(), actions=selectors['.topright']=new Element();
const chip=selectors['.userchip']=new Element(), sidebar=selectors['.side']=new Element();
const nav=selectors['.nav']=new Element(), avatar=new Element(), account=new Element(), plans=new Element();
chip.querySelector=selector=>selector==='.avatar'?avatar:null;
nav.querySelector=selector=>selector==='[data-tab="auth"]'?account:selector==='[data-tab="plans"]'?plans:new Element();
const document={body:new Element(),querySelector:selector=>selectors[selector]||null,getElementById:element,createElement:()=>new Element(),addEventListener(name,handler){listeners[name]=handler}};
let profile=null;
const window={matchMedia:()=>({matches:false}),yasCloud:{profile:()=>profile},addEventListener(name,handler){listeners[name]=handler}};
vm.runInNewContext(await readFile('profile-menu.js','utf8'),{document,window,Event:class {}});
const wrapper=chip.inserted, trigger=wrapper.children[0], menu=wrapper.children[1];
assert.equal(account.hidden,true,'account tab is absent from sidebar');
trigger.click(); assert.equal(menu.hidden,false); assert.equal(trigger.attributes['aria-expanded'],'true');
listeners.click({target:new Element()}); assert.equal(menu.hidden,true,'outside click closes the menu');
profile={name:'نام خانوادگی',role:'معمار',email:'user@example.com'};
listeners['yasbuildos-auth-changed']();
assert.equal(avatar.textContent,'ن');
assert.equal(menu.children.find(item=>item.dataset.profileAction==='login').hidden,true);
assert.equal(menu.children.find(item=>item.dataset.profileAction==='edit').hidden,false);
trigger.click(); menu.handlers.click({target:{closest:()=>menu.children.find(item=>item.dataset.profileAction==='plans')}});
assert.equal(plans.clicks,1,'subscription action opens existing plans');
assert.equal(menu.hidden,true);
trigger.click(); listeners.keydown({key:'Escape'}); assert.equal(menu.hidden,true);
console.log('PASS profile menu guest/session state, navigation and dismissal');
