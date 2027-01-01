const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
// Simulation of DOM event wiring, not a real-browser rendering test.
function harness(){
  const html=fs.readFileSync(path.join(__dirname,'./index.html'),'utf8');
  const ids=[...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);
  const nodes={};const listeners={};let focused;
  function node(id){const classes=new Set();return {textContent:'',hidden:false,focus(){focused=id},classList:{toggle(c,on){on?classes.add(c):classes.delete(c)},contains(c){return classes.has(c)}}}}
  ids.forEach(id=>{nodes[id]=node(id)});
  nodes.results.hidden=true;nodes.warning.hidden=true;nodes.error.hidden=true;
  const data={purpose:'דירה יחידה למגורים',area:'אזור לבדיקה',price:'1000000',equity:'300000',costs:'20000',reserve:'30000',income:'14000',expenses:'8000',years:'25',rate:'4',stress:'5'};
  const form=nodes['calc-form'];form.elements={};
  for(const [name,value] of Object.entries(data)){form.elements[name]={...node(name),value,validity:{valid:true}};}
  form.addEventListener=(event,fn)=>listeners[event]=fn;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'./app.js'),'utf8'),{document:{getElementById:id=>nodes[id]},Intl});
  return {nodes,form,fire:event=>listeners[event]({preventDefault(){}}),focus:()=>focused};
}
test('submit renders metrics, rate scenarios and focuses result',()=>{const h=harness();h.fire('submit');assert.equal(h.nodes.results.hidden,false);assert.equal(h.nodes.empty.hidden,true);assert.ok(h.nodes.loan.textContent.includes('750,000'));assert.equal(h.nodes['a-rate'].textContent,'4%');assert.equal(h.focus(),'result-title')});
test('empty field displays error and focuses invalid field',()=>{const h=harness();h.form.elements.price.value='';h.fire('submit');assert.equal(h.nodes.error.hidden,false);assert.equal(h.nodes.results.hidden,true);assert.equal(h.focus(),'price')});
test('changing a field after calculation hides stale results',()=>{const h=harness();h.fire('submit');h.fire('input');assert.equal(h.nodes.results.hidden,true);assert.equal(h.nodes.empty.hidden,false)});
test('reset hides results and errors',()=>{const h=harness();h.fire('submit');h.fire('reset');assert.equal(h.nodes.results.hidden,true);assert.equal(h.nodes.error.hidden,true)});
test('cash gap appears with warning',()=>{const h=harness();h.form.elements.equity.value='10000';h.fire('submit');assert.equal(h.nodes.warning.hidden,false);assert.match(h.nodes.warning.textContent,/פער/);assert.equal(h.nodes['a-state'].classList.contains('negative'),true)});

test('investment uses the 50% cap and shows a warning',()=>{const h=harness();h.form.elements.purpose.value='השקעה';h.fire('submit');assert.equal(h.nodes.ltv.textContent,'75%');assert.equal(h.nodes['ltv-warning'].hidden,false);assert.ok(h.nodes['ltv-warning'].textContent.includes('250,000'));assert.equal(h.nodes['a-state'].textContent,'המימון מעל התקרה')});
test('single home at 75% shows no cap warning',()=>{const h=harness();h.fire('submit');assert.equal(h.nodes['ltv-warning'].hidden,true);assert.equal(h.nodes['a-state'].classList.contains('negative'),false)});
test('every purpose with a cap exists in the form',()=>{const html=fs.readFileSync(path.join(__dirname,'./index.html'),'utf8');for(const p of Object.keys(require('./app.js').ltvCaps))assert.ok(html.includes('<option>'+p+'</option>'))});
