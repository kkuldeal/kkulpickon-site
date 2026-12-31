/* Manual regression: node scripts/test_electricity_calc.js */
const assert=require('node:assert/strict');
const {calculate:c,powerUsage,roundUsage}=require('../assets/electricity-calc.js');
assert.equal(powerUsage(2000,4,30),240);
assert.equal(roundUsage(powerUsage(100,8,30)+powerUsage(1000,6,30)),204);
assert.equal(c(100,'low','winter').total,16120);
assert.equal(c(250,'low','winter').total,44880);
assert.equal(c(490,'low','winter').total,122540);
assert.equal(c(300,'low','normal').energy,45460);
assert.deepEqual([100,250,400].map(n=>c(n+240,'low','winter').total-c(n,'low','winter').total),[51950,77660,93320]);
assert.equal(c(450,'low','summer').total,85740);
assert.equal(c(451,'low','summer').total,92530);
assert.equal(c(0,'low','winter').total,1120);
assert.equal(c(0,'high','winter').total,810);
assert.equal(c(1001,'low','winter').superUsage,1);
assert.equal(c(1001,'high','summer').superUsage,1);
assert.equal(c(1001,'high','summer').rates[3],601.3);
assert.equal(c(1001,'low','winter').rates[3],736.2);
assert.equal(c(1001,'low','normal').superUsage,0);
assert.throws(()=>c(-1,'low','summer'),RangeError);
assert.throws(()=>c(NaN,'low','summer'),RangeError);
assert.throws(()=>c(250,'invalid','summer'),RangeError);
for(const contract of ['low','high'])for(const season of ['summer','winter','normal']){
 const [a,b]=season==='summer'?[300,450]:[200,400];
 const t=c(a,contract,season),t2=c(b,contract,season);
 assert.equal(t.tier,1);assert.equal(c(a+1,contract,season).tier,2);
 assert.equal(t2.tier,2);assert.equal(c(b+1,contract,season).tier,3);
 let last=0;
 for(let u=0;u<=2000;u++){
  const r=c(u,contract,season);
  assert.equal(r.segments.reduce((n,v)=>n+v,0),u);
  assert.equal(r.total,r.basic+r.energy+r.climate+r.fuel+r.minimumAdjustment+r.vat+r.fund+r.rounding);
  assert.equal(r.total%10,0);assert.ok(r.total>=last);last=r.total;
 }
}
console.log('PASS: appliance usage, article amounts, low/high seasonal tariff boundaries, super-user, minimum, totals & monotonicity (12,006 bills).');
const {tierEstimates}=require('../assets/electricity-calc.js');
const {usage,annual,efficiency,efficiencyLimit}=require('../assets/appliance-electricity-calc.js');
assert.deepEqual(tierEstimates(0),[0,0,0]);
assert.deepEqual(tierEstimates(216),[32620,55650,78210]);
assert.deepEqual(tierEstimates(240),[36240,61830,86910]);
assert.throws(()=>tierEstimates(-1),RangeError);
assert.equal(usage(1800,8,30,50),216);
assert.equal(usage(1800,5,30,55),148.5);
assert.equal(usage(100,8,30),24);
assert.equal(usage(2000,5,30,0),0);
assert.equal(annual(30,'month'),360);
assert.equal(efficiencyLimit('year'),100000);
assert.equal(annual(efficiencyLimit('month'),'month'),100000);
const a={kwh:360,price:900000},b={kwh:480,price:750000};
assert.deepEqual(efficiency(a,b,'year',250),{aa:360,bb:480,ca:90000,cb:120000,saving:30000,winner:'A',premium:150000,payback:5});
assert.equal(efficiency(b,a,'year',250).winner,'B');
assert.equal(efficiency(a,a,'year',250).payback,null);
assert.equal(efficiency(a,b,'year',0).payback,null);
assert.equal(efficiency({...a,price:700000},b,'year',250).payback,null);
assert.equal(efficiency({...a,kwh:30},{...b,kwh:40},'month',250).payback,5);
console.log('PASS: independent tier estimates, appliance usage, AC load, energy label conversion, payback and edge cases.');
