import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const source = await readFile('cloud.js', 'utf8');
function element() {
  return {children:[], handlers:{}, value:'', textContent:'', hidden:false, disabled:false, style:{}, validity:{valid:true},
    appendChild(child){this.children.push(child)}, append(...children){this.children.push(...children)}, prepend(child){this.children.unshift(child)}, insertBefore(child){this.children.push(child)}, replaceChildren(){this.children=[]},
    addEventListener(name,handler){this.handlers[name]=handler}, setAttribute(){}, reset(){}, focus(){}, reportValidity(){return true}};
}
async function setup() {
  const elements={}, tabs={}, clicks=[];
  const el=id => elements[id] ||= element();
  const document={getElementById:el, createElement:element, querySelector:selector => tabs[selector] ||= {...element(),click(){clicks.push(selector);this.handlers.click?.()}}};
  let callback, updatedAttributes;
  const client={auth:{onAuthStateChange(handler){callback=handler},async updateUser(attributes){updatedAttributes=attributes;return {data:{user:{id:'user-1',phone:'+989000000000',user_metadata:attributes.data}},error:null}}}};
  const gate={stage:'account',isActive(){return this.stage!=='open'},setStage(stage){this.stage=stage}};
  const window={supabase:{createClient:()=>client},yasSignupGate:gate};
  const location={origin:'https://example.com',pathname:'/app.html',search:'?view=signup',hash:''};
  const history={replaceState(_state,_title,url){location.search=url.includes('?')?'?'+url.split('?')[1]:''}};
  vm.runInNewContext(source,{document,window,location,history,setTimeout,URLSearchParams,confirm:()=>true,console});
  const emit=async(event,user)=>{callback(event,{user});await new Promise(resolve=>setTimeout(resolve,10));};
  return {el,clicks,window,emit,gate,getUpdatedAttributes:()=>updatedAttributes};
}

const newUser = await setup();
await newUser.emit('SIGNED_IN',{id:'user-1',phone:'+989000000000',user_metadata:{}});
assert.ok(newUser.clicks.includes('[data-tab="auth"]'),'new phone account must complete its profile');
assert.equal(newUser.gate.stage,'account');
assert.equal(newUser.window.yasCloud.chooseFreePlan(),false,'plan requires a completed profile');
newUser.el('profileFirst').value='نام'; newUser.el('profileLast').value='نام خانوادگی'; newUser.el('profileEmail').value='user@example.com';
newUser.el('profilePassword').value='securepass123';
newUser.el('profilePasswordConfirm').value='securepass123';
newUser.el('profileTitle').value='معمار';
newUser.el('profileSkills').value='طراحی';
await newUser.el('cloudProfileForm').handlers.submit({preventDefault(){}});
assert.equal(newUser.getUpdatedAttributes().password,'securepass123','optional password is sent through the authentication API');
assert.equal(newUser.getUpdatedAttributes().data.professional_title,'معمار');
assert.equal(newUser.getUpdatedAttributes().data.skills,'طراحی');
assert.equal(newUser.getUpdatedAttributes().data.password,undefined,'password is never saved in profile metadata');
assert.equal(newUser.el('profilePassword').value,'','password is cleared after saving');
assert.equal(newUser.clicks.at(-1),'[data-tab="plans"]','completed registration opens plan selection');
assert.equal(newUser.gate.stage,'plan');
assert.equal(newUser.window.yasCloud.chooseFreePlan(),true);
assert.equal(newUser.clicks.at(-1),'[data-tab="dashboard"]','free plan opens dashboard');
assert.equal(newUser.gate.stage,'open');

const existing = await setup();
const existingUser={id:'user-1',phone:'+989000000000',user_metadata:{first_name:'نام',last_name:'نام خانوادگی',contact_email:'user@example.com'}};
await existing.emit('INITIAL_SESSION',existingUser);
assert.equal(existing.el('topname').textContent, 'نام نام خانوادگی', 'header shows the saved full name');
assert.equal(existing.window.yasCloud.profile().email, 'user@example.com', 'profile exposes the saved contact email');
await existing.emit('SIGNED_IN',existingUser);
await existing.emit('USER_UPDATED',{...existingUser,user_metadata:{...existingUser.user_metadata,professional_title:'معمار'}});
assert.equal(existing.el('toprole').textContent, 'معمار', 'profile edits update the header role');
assert.equal(existing.clicks.length,0,'restored session does not skip registration screen');
assert.equal(existing.window.yasCloud.choosePlanScreen(),true);
assert.equal(existing.clicks.at(-1),'[data-tab="plans"]','continuing an existing session opens plans');
console.log('PASS signup, profile, plan selection and existing-session flow');
