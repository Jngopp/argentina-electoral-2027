"use strict";
(function(g){
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
const share=(a,b)=>a+b>0?100*a/(a+b):null;
const rice=(y,n)=>y+n?100*Math.abs(y-n)/(y+n):null;
function audit(contest,polls){
 const actual=share(...contest.actual);
 return polls.filter(p=>p.contest===contest.id&&p.a+p.b>0).map(p=>{const estimate=share(p.a,p.b);return {...p,estimate,actual,error:estimate-actual,abs:Math.abs(estimate-actual),correct:Math.sign(estimate-50)===Math.sign(actual-50)};});
}
function metrics(rows){return {n:rows.length,mae:mean(rows.map(r=>r.abs)),bias:mean(rows.map(r=>r.error)),rmse:rows.length?Math.sqrt(mean(rows.map(r=>r.error**2))):null,correct:rows.filter(r=>r.correct).length};}
function cohesion(votes){
 const groups=new Map();
 for(const v of votes)for(const r of v.rows){if(!groups.has(r.block))groups.set(r.block,{block:r.block,votes:0,eligible:0,expressed:0,agreement:0,minority:0,yes:0,no:0,abst:0,other:0,max:0});let b=groups.get(r.block);b.votes++;b.eligible+=r.total;b.expressed+=r.yes+r.no;b.agreement+=Math.abs(r.yes-r.no);b.minority+=Math.min(r.yes,r.no);b.yes+=r.yes;b.no+=r.no;b.abst+=r.abst;b.other+=r.other;b.max=Math.max(b.max,r.total);}
 return [...groups.values()].map(b=>({...b,rice:b.expressed?100*b.agreement/b.expressed:null})).sort((a,b)=>b.max-a.max);
}
function quantile(a,q){if(!a.length)return null;const v=[...a].sort((a,b)=>a-b);const i=(v.length-1)*q;return v[Math.floor(i)]+(v[Math.ceil(i)]-v[Math.floor(i)])*(i%1);}
function holdout(contests,polls){return contests.map(c=>{const test=audit(c,polls),train=contests.filter(x=>x.id!==c.id).flatMap(x=>audit(x,polls));if(!test.length||!train.length)return null;const correction=mean(train.map(r=>r.error)),avg=mean(test.map(r=>r.estimate)),actual=share(...c.actual);const corrected=Math.max(0,Math.min(100,avg-correction));return {label:c.label,train:train.length,test:test.length,avg,corrected,actual,baseError:Math.abs(avg-actual),correctedError:Math.abs(corrected-actual)};}).filter(Boolean);}
g.Analisis22={mean,share,rice,audit,metrics,cohesion,quantile,holdout};
if(typeof module!=="undefined")module.exports=g.Analisis22;
})(globalThis);
