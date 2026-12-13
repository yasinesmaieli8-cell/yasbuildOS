import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=await readFile('dashboard.js','utf8');
const elements={};function el(id){return elements[id] ||= {children:[],textContent:'',dataset:{},handlers:{},append(...x){this.children.push(...x)},appendChild(x){this.children.push(x)},replaceChildren(){this.children=[]},addEventListener(k,fn){this.handlers[k]=fn}}}
const data={'yasbuildos.projects.v1':JSON.stringify([{id:'a',name:'پروژه',city:'تهران',status:'در حال اجرا',budget:1000}]),'yasbuildos.checklist.v1':JSON.stringify({a:{reserve:100,items:[{name:'الف',done:true,unitPrice:200,status:'پرداخت‌شده',paid:500},{name:'ب',due:'2020-01-01',assignee:'علی',done:false,unitPrice:null,status:'متعهدشده',paid:100}]}})};
const document={getElementById:el,createElement:()=>({children:[],handlers:{},append(...x){this.children.push(...x)},appendChild(x){this.children.push(x)},setAttribute(){},addEventListener(k,fn){this.handlers[k]=fn},click(){}}),querySelector:()=>el('nav'),querySelectorAll:()=>[]};
let opened,openedFilter,openedStage;const window={addEventListener(){},yasbuildosOpenChecklist(id,filter,stage){opened=id;openedFilter=filter;openedStage=stage;return true}};
let exported;const URL={createObjectURL(blob){exported=blob;return 'blob:test'},revokeObjectURL(){}};
vm.runInNewContext(source,{document,localStorage:{getItem:k=>data[k]??null},window,Intl,Blob,URL,setTimeout});
assert.equal(el('dashProjectCount').textContent,'۱');assert.equal(el('dashTaskCount').textContent,'۲');assert.equal(el('dashDone').textContent,'۱');assert.equal(el('dashSpent').textContent,'۵۰۰ تومان');assert.ok(el('dashSummary').textContent.includes('۱۰۰ تومان'));assert.equal(el('dashProjects').children.length,1);assert.equal(el('dashDue').children.length,1);assert.ok(el('dashDue').children[0].children[0].textContent.includes('موعد گذشته'));assert.ok(el('dashDueCount').textContent.includes('۱ موعد گذشته'));el('dashDue').children[0].children[1].handlers.click();assert.equal(opened,'a');
const extra=JSON.parse(data['yasbuildos.checklist.v1']);extra.a.items.push(...Array.from({length:6},(_,i)=>({name:i===0?'=cmd':`کار ${i}`,done:false,due:`2027-01-0${i+1}`,unitPrice:null})));data['yasbuildos.checklist.v1']=JSON.stringify(extra);el('nav').handlers.click();assert.equal(el('dashDue').children.length,5);assert.ok(el('dashDueCount').textContent.includes('۷ فعالیت'));el('dashDueCsv').handlers.click();const csv=await exported.text();assert.ok(csv.includes('"\'=cmd"'));assert.ok(csv.includes('کار 5'));assert.ok(!csv.includes('"الف"'));
assert.ok(el('dashProjects').children[0].children[2].textContent.includes('۳۰۰ تومان'));assert.ok(el('dashProjects').children[0].children[3].textContent.includes('۷ ردیف بدون قیمت'));el('dashProjects').children[0].children[4].handlers.click();assert.equal(opened,'a');
data['yasbuildos.projects.v1']=JSON.stringify([{id:'a',name:'پروژه',budget:200}]);el('nav').handlers.click();assert.ok(el('dashProjects').children[0].children[3].textContent.includes('از بودجه بیشتر است'));
data['yasbuildos.projects.v1']=JSON.stringify([{id:'a',name:'پروژه',budget:null}]);el('nav').handlers.click();assert.equal(el('dashProjects').children[0].children[2].textContent,'بودجه ثبت نشده');
const dependencies=JSON.parse(data['yasbuildos.checklist.v1']);dependencies.a.items.push({id:'prior',name:'کار مقدماتی',done:false},{id:'blocked',name:'کار وابسته',done:false,dependencyId:'prior'},{id:'missing',name:'کار با پیش‌نیاز حذف‌شده',done:false,dependencyId:'gone'},{id:'done',name:'کار تمام‌شده',done:true,dependencyId:'prior'});data['yasbuildos.checklist.v1']=JSON.stringify(dependencies);el('nav').handlers.click();assert.ok(el('dashBlockedCount').textContent.includes('۲ فعالیت'));assert.equal(el('dashBlocked').children.length,2);assert.ok(el('dashBlocked').children[0].children[0].textContent.includes('کار مقدماتی'));assert.ok(el('dashBlocked').children[1].children[0].textContent.includes('پیش‌نیاز یافت نشد'));el('dashBlocked').children[0].children[1].handlers.click();assert.equal(opened,'a');assert.equal(openedFilter,'blocked');
dependencies.a.items.find(item=>item.id==='prior').done=true;data['yasbuildos.checklist.v1']=JSON.stringify(dependencies);el('nav').handlers.click();assert.ok(el('dashBlockedCount').textContent.includes('۱ فعالیت'));
dependencies.a.items.push({name:'سیمان',stage:'پی',quantity:10,unitPrice:30,extra:0,done:false,status:'پرداخت‌شده',paid:50},{name:'بلوک',stage:'پی',quantity:1,unitPrice:null,extra:0,done:false,status:'برآورد',paid:0});
dependencies.a.stageBudgets=[{stage:'پی',amount:200}];data['yasbuildos.checklist.v1']=JSON.stringify(dependencies);el('nav').handlers.click();
assert.ok(el('dashStageRiskCount').textContent.includes('۱ مرحله'));assert.ok(el('dashStageRisks').children[0].children[0].textContent.includes('۳۰۰ تومان'));assert.ok(el('dashStageRisks').children[0].children[0].textContent.includes('۱ ردیف بدون قیمت'));el('dashStageRisks').children[0].children[1].handlers.click();assert.equal(opened,'a');assert.equal(openedStage,'پی');
dependencies.a.stageBudgets[0].amount=400;data['yasbuildos.checklist.v1']=JSON.stringify(dependencies);el('nav').handlers.click();assert.ok(el('dashStageRiskCount').textContent.includes('۰ مرحله'));assert.ok(el('dashStageRisks').textContent.includes('بدون قیمت'));
dependencies.a.items.at(-2).paid=450;data['yasbuildos.checklist.v1']=JSON.stringify(dependencies);el('nav').handlers.click();assert.ok(el('dashStageRiskCount').textContent.includes('۱ مرحله'));
console.log('PASS dashboard totals use saved project data');

// The export covers every project and keeps unpriced estimates visibly incomplete.
data['yasbuildos.projects.v1']=JSON.stringify([{id:'a',name:'=پروژه',budget:1000},{id:'b',name:'بدون بودجه',budget:null}]);
data['yasbuildos.checklist.v1']=JSON.stringify({a:{reserve:100,items:[{quantity:2,unitPrice:100,extra:10,paid:50,status:'پرداخت‌شده',done:true},{quantity:1,unitPrice:null,extra:0,paid:150,status:'متعهدشده',done:false}]}});
el('dashProjectsCsv').handlers.click();const financial=await exported.text();
assert.ok(financial.includes(`"'=پروژه"`));assert.ok(financial.includes('"1000","100","210","1","50","150","690","700","2","1"'));
assert.ok(financial.includes('"بدون بودجه","","","","0","0","0","0","0","","","0","0"'));
const oldExport=exported;data['yasbuildos.checklist.v1']=JSON.stringify({a:{reserve:0,items:[{quantity:-1}]}});el('dashProjectsCsv').handlers.click();assert.equal(exported,oldExport);assert.ok(el('dashSummary').textContent.includes('ساخته نشد'));

// Due dates are grouped using the user's local calendar.
const localDateAt=n=>{const d=new Date();d.setDate(d.getDate()+n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
data['yasbuildos.projects.v1']=JSON.stringify([{id:'a',name:'پروژه',budget:1000}]);
data['yasbuildos.checklist.v1']=JSON.stringify({a:{items:[{name:'امروز',due:localDateAt(0)},{name:'هفته',due:localDateAt(7)},{name:'دورتر',due:localDateAt(8)},{name:'تمام‌شده',due:localDateAt(0),done:true}]}});el('nav').handlers.click();
assert.ok(el('dashDueCount').textContent.includes('۱ امروز'));assert.ok(el('dashDueCount').textContent.includes('۱ هفت روز آینده'));assert.ok(el('dashDue').children[0].children[0].textContent.includes('امروز'));assert.ok(el('dashDue').children[1].children[0].textContent.includes('هفت روز آینده'));

data['yasbuildos.projects.v1']='{invalid';el('nav').handlers.click();
for(const id of ['dashProjectCount','dashTaskCount','dashDone','dashSpent','dashDueCount','dashBlockedCount','dashStageRiskCount']) assert.equal(el(id).textContent,'—');
for(const id of ['dashProjects','dashDue','dashBlocked','dashStageRisks']) assert.equal(el(id).children.length,0);
assert.ok(el('dashSummary').textContent.includes('خوانده نشد'));
data['yasbuildos.projects.v1']='[]';el('nav').handlers.click();assert.equal(el('dashProjectCount').textContent,'۰');
