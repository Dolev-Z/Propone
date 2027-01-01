"use strict";
(function(){
  const limits={price:[1,100000000,1],equity:[0,100000000,1],costs:[0,100000000,1],reserve:[0,100000000,1],income:[0,10000000,1],expenses:[0,10000000,1],years:[1,40,1],rate:[0,20,0],stress:[0,20,0]};
  const names={price:"מחיר הנכס",equity:"הון עצמי",costs:"עלויות נלוות",reserve:"רזרבה",income:"הכנסה",expenses:"הוצאות",years:"תקופת הלוואה",rate:"ריבית בתרחיש א׳",stress:"ריבית בתרחיש ב׳"};
  function monthlyPayment(principal,annualRate,years){
    const n=years*12,r=annualRate/1200;
    if(principal===0)return 0;
    if(r===0)return principal/n;
    return principal*r/(-Math.expm1(-n*Math.log1p(r)));
  }
  function calculate(raw){
    const v={};
    for(const [key,[min,max,integer]] of Object.entries(limits)){
      const value=raw[key];
      if(value===null || value===undefined || String(value).trim()==="")throw Error("יש למלא את השדה: "+names[key]);
      const num=Number(value);
      if(!Number.isFinite(num)||num<min||num>max||(integer&&!Number.isInteger(num))||(!integer&&Math.abs(num*100-Math.round(num*100))>1e-8))throw Error("ערך לא תקין בשדה: "+names[key]+" (טווח "+min+"–"+max+")");
      v[key]=num;
    }
    const available=Math.max(0,v.equity-v.costs-v.reserve);
    const upfrontGap=Math.max(0,v.costs+v.reserve-v.equity);
    const loan=Math.max(0,v.price-available);
    const capacity=v.income-v.expenses;
    const scenario=(rate)=>{const payment=monthlyPayment(loan,rate,v.years);return {rate,payment,left:capacity-payment}};
    return {available,upfrontGap,loan,capacity,a:scenario(v.rate),b:scenario(v.stress),difference:monthlyPayment(loan,v.stress,v.years)-monthlyPayment(loan,v.rate,v.years)};
  }
  if(typeof module!=="undefined"&&module.exports)module.exports={calculate,monthlyPayment};
  if(typeof document==="undefined")return;
  const $=id=>document.getElementById(id), form=$("calc-form");
  if(!form)return;
  const money=new Intl.NumberFormat("he-IL",{style:"currency",currency:"ILS",maximumFractionDigits:0});
  function showMoney(id,v){$(id).textContent=money.format(v===0?0:v);$(id).classList.toggle("negative",v<0);}
  function displayScenario(key,s,gap){
    $(key+"-rate").textContent=s.rate+"%";
    showMoney(key+"-pay",s.payment);showMoney(key+"-left",s.left);
    const state=$(key+"-state");
    state.textContent=gap>0?"קיים פער בעלויות ההתחלתיות":s.left<0?"פער חודשי לפי הנתונים":s.left===0?"ללא יתרה חודשית":"יתרה חודשית חיובית לפי הנתונים";
    state.classList.toggle("negative",s.left<0||gap>0);
  }
  function clearResults(){$("results").hidden=true;$("empty").hidden=false;$("warning").hidden=true;}
  form.addEventListener("submit",event=>{
    event.preventDefault();
    $("error").hidden=true;
    const purpose=form.elements.purpose;
    try{
      if(!purpose.value){purpose.focus();throw Error("יש לבחור מטרת רכישה.");}
      const values={};
      for(const key of Object.keys(limits)){
        const el=form.elements[key];values[key]=el.value;
        if(!el.validity.valid||el.value.trim()===""){el.focus();throw Error("יש להזין ערך תקין בשדה: "+names[key]);}
      }
      const result=calculate(values);
      $("profile").textContent=purpose.value+(form.elements.area.value.trim()?" · "+form.elements.area.value.trim():"");
      showMoney("available",result.available);showMoney("loan",result.loan);showMoney("capacity",result.capacity);showMoney("upfront-gap",result.upfrontGap);
      displayScenario("a",result.a,result.upfrontGap);displayScenario("b",result.b,result.upfrontGap);
      $("difference").textContent="הפרש החזר חודשי (ב׳ פחות א׳): "+money.format(result.difference);
      $("warning").hidden=result.upfrontGap===0;
      if(result.upfrontGap>0)$("warning").textContent="ההון אינו מכסה את העלויות הנלוות והרזרבה. סכום ההלוואה המוצג מיועד למחיר הנכס בלבד ואינו מכסה פער זה.";
      $("empty").hidden=true;$("results").hidden=false;
      $("result-title").focus();
    }catch(e){clearResults();$("error").textContent=e.message;$("error").hidden=false;}
  });
  form.addEventListener("reset",()=>{$("error").hidden=true;clearResults();});
  form.addEventListener("input",()=>{if(!$("results").hidden)clearResults();$("error").hidden=true;});
})();
