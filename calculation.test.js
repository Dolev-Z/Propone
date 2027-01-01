const test=require('node:test');
const assert=require('node:assert/strict');
const {calculate,monthlyPayment}=require('./app.js');
// Synthetic inputs for software QA only; no real market data or personal information.
const base={price:1000000,equity:300000,costs:20000,reserve:30000,income:14000,expenses:8000,years:25,rate:4,stress:5};
test('initial cash and required financing',()=>{
 const r=calculate(base);assert.equal(r.available,250000);assert.equal(r.loan,750000);assert.equal(r.upfrontGap,0);assert.equal(r.capacity,6000);
});
test('fixed rate payment independently checked using direct formula',()=>{
 const r=calculate(base);
 const p=750000,n=300,i=0.04/12;
 const expected=p*i*Math.pow(1+i,n)/(Math.pow(1+i,n)-1);
 assert.ok(Math.abs(r.a.payment-expected)<0.0001);
 assert.ok(Math.abs(r.a.left-(6000-expected))<0.0001);
});
test('zero interest',()=>assert.equal(monthlyPayment(120000,0,10),1000));
test('cash purchase: no loan',()=>{const r=calculate({...base,equity:1200000});assert.equal(r.loan,0);assert.equal(r.a.payment,0);});
test('higher interest raises payment',()=>{const r=calculate(base);assert.ok(r.b.payment>r.a.payment);assert.equal(r.difference,r.b.payment-r.a.payment);});
test('lower interest can be scenario B',()=>{assert.ok(calculate({...base,stress:3}).difference<0)});
test('upfront cost shortfall shown separately',()=>{const r=calculate({...base,equity:10000});assert.equal(r.upfrontGap,40000);assert.equal(r.loan,1000000);assert.equal(r.available,0)});
test('deficit is not clamped away',()=>{const r=calculate({...base,income:4000,expenses:6000});assert.equal(r.capacity,-2000);assert.ok(r.a.left<0)});
test('invalid or missing numeric inputs rejected',()=>{for(const change of [{price:-1},{rate:21},{years:0},{equity:''},{expenses:Infinity},{years:2.5},{reserve:null}])assert.throws(()=>calculate({...base,...change}));});
test('rates restricted to two decimal places, consistent with form',()=>{assert.throws(()=>calculate({...base,rate:4.001}));assert.doesNotThrow(()=>calculate({...base,rate:4.01}));});

test('financing share and missing equity against the cap',()=>{const r=calculate({...base,price:2000000,equity:100000},0.5);assert.equal(r.ltv,0.975);assert.equal(r.missingEquity,950000);});
test('financing exactly at the cap is allowed',()=>assert.equal(calculate(base,0.75).missingEquity,0));
test('one shekel above the cap is flagged',()=>assert.equal(calculate({...base,equity:299999},0.75).missingEquity,1));
test('loan period limited to 30 years',()=>{assert.throws(()=>calculate({...base,years:31}));assert.doesNotThrow(()=>calculate({...base,years:30}));});
