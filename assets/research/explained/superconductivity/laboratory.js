"use strict";
(function(root){
 const KB=8.617333262145e-5; // eV/K
 const M={
 vortex(rho,t,scale){const log=Math.log(scale),energy=Math.PI*rho*log,entropy=2*KB*1000*t*log;return {energy,entropy,free:energy-entropy,threshold:Math.PI*rho/(2*KB*1000)};},
 hull(e,unc,competitor,compUnc){ // integer meV/atom; comparison in exact integer arithmetic
   const lower3=3*(e-unc),upper3=2*(competitor+compUnc);
   return {candidateLower:e-unc,candidateUpper:e+unc,mix:2*competitor/3,mixUpper:upper3/3,margin:(lower3-upper3)/3,excluded:lower3>upper3};
 },
 stiffness(x,y,target){const g=Math.sqrt(x*y),joint=g/(Math.PI*KB*1000),separate=g/(2*KB*1000);return {g,joint,separate,required:Math.PI*KB*1000*target,jointExcluded:joint<target,separateExcluded:separate<target};}
 };
 if(typeof module!=="undefined"&&module.exports)module.exports=M;
 if(!root.document)return;
 const d=root.document, by=id=>d.getElementById(id), val=id=>Number(by(id).value), put=(id,value)=>{by(id).textContent=value;}, f=(x,n=1)=>x.toFixed(n);
 function attach(ids,reset,defaults,update){ids.forEach(id=>by(id).addEventListener("input",update));by(reset).addEventListener("click",()=>{ids.forEach((id,i)=>by(id).value=defaults[i]);update();});update();}
 function bar(id,x,w){const el=by(id);el.setAttribute("x",x);el.setAttribute("width",Math.max(0,w));}
 attach(["rho","temperature","scale"],"reset-vortex",[15,250,100],()=>{
  const r=val("rho"),t=val("temperature"),s=val("scale"),z=M.vortex(r,t,s),max=Math.max(z.energy,z.entropy,1);
  put("rho-value",r+" meV");put("temperature-value",t+" K");put("scale-value",s+"");
  put("v-energy",f(z.energy)+" meV");put("v-entropy",f(z.entropy)+" meV");put("v-free",f(z.free)+" meV");put("v-threshold",f(z.threshold)+" K");
  put("v-result",Math.abs(z.free)<1e-9?"Leading logarithmic terms balance.":z.free>0?"Energy dominates this isolated-vortex estimate.":"Entropy dominates this isolated-vortex estimate.");
  bar("v-energy-bar",20,390*z.energy/max);bar("v-entropy-bar",20,390*z.entropy/max);
  put("v-description","Energy "+f(z.energy)+" meV and temperature times entropy "+f(z.entropy)+" meV. Free energy contribution "+f(z.free)+" meV, excluding core energy.");
 });
 attach(["candidate","uncertainty","competitor","comp-unc"],"reset-hull",[-50,10,-200,0],()=>{
  const e=val("candidate"),u=val("uncertainty"),c=val("competitor"),cu=val("comp-unc"),z=M.hull(e,u,c,cu);
  put("candidate-value",e+" meV/atom");put("uncertainty-value","±"+u+" meV/atom");put("competitor-value",c+" meV/atom");put("comp-unc-value","±"+cu+" meV/atom");
  put("h-lower",f(z.candidateLower)+" meV/atom");put("h-upper",f(z.mixUpper)+" meV/atom");put("h-margin",f(z.margin)+" meV/atom");
  put("h-result",z.excluded?"Certified disadvantage to this mixture, conditional on valid intervals.":"Undetermined by this certificate; stability is not established.");
  const y=n=>45-n*.52;
  by("h-line").setAttribute("d","M55 45 L145 "+y(c)+" L415 45");
  by("h-phase").setAttribute("cy",y(c));by("h-candidate").setAttribute("cy",y(e));by("h-mix").setAttribute("cy",y(z.mix));
  by("h-error").setAttribute("d","M235 "+y(e+u)+" V"+y(e-u)+" M228 "+y(e+u)+"H242 M228 "+y(e-u)+"H242");
  by("h-mix-error").setAttribute("d","M235 "+y(z.mix-2*cu/3)+" V"+y(z.mixUpper));
  put("h-description","Candidate energy "+e+" plus or minus "+u+" meV per atom. Nominal mixture "+f(z.mix)+" and upper bound "+f(z.mixUpper)+". "+by("h-result").textContent);
 });
 attach(["tx","ty","target"],"reset-stiffness",[100,40,293],()=>{
  const x=val("tx"),y=val("ty"),t=val("target"),z=M.stiffness(x,y,t),max=Math.max(z.separate,t)*1.12;
  put("tx-value",x+" meV");put("ty-value",y+" meV");put("target-value",t+" K");
  put("s-joint",f(z.joint)+" K");put("s-separate",f(z.separate)+" K");put("s-required",f(z.required)+" meV");
  put("s-result",z.separateExcluded?"Both bounds exclude the target under the model assumptions.":z.jointExcluded?"Only the joint bound excludes the target under the model assumptions.":"Neither bound excludes the target; achievement is not established.");
  bar("s-separate-bar",20,390*z.separate/max);bar("s-joint-bar",20,390*z.joint/max);
  const marker=20+390*t/max;by("s-target-line").setAttribute("d","M"+marker+" 45V160");
  put("s-description","Separate ceiling "+f(z.separate)+" kelvin, joint ceiling "+f(z.joint)+" kelvin, target "+t+" kelvin. "+by("s-result").textContent);
 });
})(typeof globalThis!=="undefined"?globalThis:this);
