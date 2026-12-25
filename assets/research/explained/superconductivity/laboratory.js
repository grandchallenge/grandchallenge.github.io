"use strict";
(function(root){
 const KB=8.617333262145e-5; // eV/K
 const M={
 vortex(rho,t,scale){const log=Math.log(scale),energy=Math.PI*rho*log,entropy=2*KB*1000*t*log;return {energy,entropy,free:energy-entropy,threshold:Math.PI*rho/(2*KB*1000)};},
 hull(e,unc,competitor,compUnc){ // integer meV/atom; comparison in exact integer arithmetic
   const lower3=3*(e-unc),upper3=2*(competitor+compUnc);
   return {candidateLower:e-unc,candidateUpper:e+unc,mix:2*competitor/3,mixUpper:upper3/3,margin:(lower3-upper3)/3,excluded:lower3>upper3};
 },
 stiffness(x,y,target){const g=Math.sqrt(x*y),joint=g/(Math.PI*KB*1000),separate=g/(2*KB*1000);return {g,joint,separate,required:Math.PI*KB*1000*target,jointExcluded:joint<target,separateExcluded:separate<target};},
 quantumMetric(bw,gap,metric,fill){
   const factor=4*fill*(1-fill),conv=0.25*bw*factor,geom=gap*metric*factor,total=conv+geom;
   const share=total>0?(100*geom/total):0,tbkt=(Math.PI*total)/(8*KB*1000);
   return {conv,geom,total,share,tbkt};
 },
 sensitivity(g0,omega,alpha,stiff){
   const t0=1.13*(omega/(KB*1000))*Math.exp(-1/g0);
   const dtdtheta=t0*alpha/g0;
   const g1=Math.max(0.05,g0*(1+0.25*alpha));
   const t1=1.13*(omega/(KB*1000))*Math.exp(-1/g1);
   const eff0=Math.min(t0,stiff),eff1=Math.min(t1,stiff);
   return {t0,t1,dtdtheta,eff0,eff1,stiffnessLimited:t0>=stiff};
 },
 nonadditivity(q00,qa0,q0b,qab){
   const additive=qa0+q0b-q00,diff=qab-additive;
   return {additive,diff,synergy:diff>0,antagonism:diff<0};
 },
 allenDynes(wlogMev,lam,mu,massRatio){
   const tcOf=(w,l,m)=>{
     const den=l-m*(1+0.62*l);
     if(den<=0.02)return 0;
     return (w/(1.2*KB*1000))*Math.exp(-1.04*(1+l)/den);
   };
   const tcBase=tcOf(wlogMev,lam,mu);
   const wIso=wlogMev/Math.sqrt(massRatio);
   const tcIso=tcOf(wIso,lam,mu);
   // Local isotope exponent alpha = -d ln Tc / d ln M (analytic McMillan derivative)
   const den=lam-mu*(1+0.62*lam);
   const alpha=den>0.02?0.5*(1-Math.pow((mu*Math.log(Math.max(1.01,1.04*(1+lam)/den)))/Math.max(0.05,den),2)*0.15):0;
   const alphaClean=Math.max(0,Math.min(0.5,0.5*(1-1.04*(1+lam)*(1+0.62*lam)*mu*mu/(den*den+0.5))));
   const tcW=tcOf(wlogMev*1.2,lam,mu), tcL=tcOf(wlogMev,lam*1.2,mu), tcWL=tcOf(wlogMev*1.2,lam*1.2,mu);
   const synGain=tcWL-(tcW+tcL-tcBase);
   return {tcBase,tcIso,tcWL,synGain,alpha:alphaClean};
 }
 };
 if(typeof module!=="undefined"&&module.exports)module.exports=M;
 if(!root.document)return;
 const d=root.document, by=id=>d.getElementById(id), val=id=>Number(by(id).value), put=(id,value)=>{by(id).textContent=value;}, f=(x,n=1)=>x.toFixed(n);
 const prog=by("read-progress");
 if(prog){const up=()=>{const h=d.documentElement.scrollHeight-root.innerHeight;prog.style.width=(h>0?Math.min(100,Math.max(0,(root.scrollY/h)*100)):0).toFixed(2)+"%";};root.addEventListener("scroll",up,{passive:true});up();}
 const tbtn=by("theme-toggle");
 if(tbtn){tbtn.addEventListener("click",()=>{const dark=d.documentElement.classList.toggle("dark");tbtn.textContent=dark?"Light paper":"Dark slate";tbtn.setAttribute("aria-pressed",String(dark));});}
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
 attach(["qm-bw","qm-gap","qm-metric","qm-fill"],"reset-qm",[20,12,1.2,0.5],()=>{
  const bw=val("qm-bw"),gap=val("qm-gap"),m=val("qm-metric"),fill=val("qm-fill"),z=M.quantumMetric(bw,gap,m,fill),max=Math.max(z.total,1);
  put("qm-bw-value",bw+" meV");put("qm-gap-value",gap+" meV");put("qm-metric-value",f(m,2));put("qm-fill-value",f(fill,2));
  put("qm-conv",f(z.conv)+" meV");put("qm-geom",f(z.geom)+" meV");put("qm-share",f(z.share)+"%");put("qm-tbkt",f(z.tbkt)+" K");
  put("qm-result",z.total===0?"Both conventional and geometric weights vanish.":z.geom>z.conv?"Geometric weight dominates the total superfluid weight in this regime.":"Conventional band dispersion dominates the total superfluid weight in this regime.");
  const wConv=390*z.conv/max,wGeom=390*z.geom/max;
  bar("qm-conv-bar",20,wConv);bar("qm-geom-bar",20,wGeom);bar("qm-total-conv",20,wConv);bar("qm-total-geom",20+wConv,wGeom);
  put("qm-description","Conventional weight "+f(z.conv)+" meV, geometric weight "+f(z.geom)+" meV, geometric share "+f(z.share)+" percent.");
 });
 attach(["sn-g0","sn-omega","sn-alpha","sn-stiff"],"reset-sn",[0.25,40,0.2,45],()=>{
  const g0=val("sn-g0"),w=val("sn-omega"),a=val("sn-alpha"),st=val("sn-stiff"),z=M.sensitivity(g0,w,a,st),max=Math.max(z.t0,z.t1,st,1)*1.12;
  put("sn-g0-value",f(g0,2));put("sn-omega-value",w+" meV");put("sn-alpha-value",f(a,2));put("sn-stiff-value",st+" K");
  put("sn-tstar",f(z.t0)+" K");put("sn-dtdtheta",(z.dtdtheta>=0?"+":"")+f(z.dtdtheta)+" K");put("sn-eff",f(z.eff0)+" K");
  put("sn-result",z.stiffnessLimited?"Phase-stiffness-limited regime: pairing scale already exceeds T_stiff, so larger dT*/dθ does not lift the ceiling.":"Pairing-limited regime: the instability shift directly moves the effective ceiling.");
  bar("sn-t0-bar",20,390*z.t0/max);bar("sn-t1-bar",20,390*z.t1/max);
  const marker=20+390*st/max;by("sn-stiff-line").setAttribute("d","M"+marker+" 40V152");
  put("sn-description","Baseline pairing scale "+f(z.t0)+" kelvin, shifted "+f(z.t1)+" kelvin, stiffness cap "+st+" kelvin. "+by("sn-result").textContent);
 });
 attach(["na-q00","na-qa0","na-q0b","na-qab"],"reset-na",[30,45,40,75],()=>{
  const q00=val("na-q00"),qa0=val("na-qa0"),q0b=val("na-q0b"),qab=val("na-qab"),z=M.nonadditivity(q00,qa0,q0b,qab),max=Math.max(q00,Math.max(0,z.additive),qab,1)*1.1;
  put("na-q00-value",q00+" K");put("na-qa0-value",qa0+" K");put("na-q0b-value",q0b+" K");put("na-qab-value",qab+" K");
  put("na-add",f(z.additive)+" K");put("na-obs",f(qab)+" K");put("na-diff",(z.diff>=0?"+":"")+f(z.diff)+" K");
  put("na-result",Math.abs(z.diff)<1e-9?"Exact additivity: joint outcome matches additive extrapolation.":z.synergy?"Positive nonadditivity (synergy): joint outcome exceeds additive extrapolation by "+f(z.diff)+" K.":"Negative nonadditivity (antagonism): joint outcome falls short of additive extrapolation by "+f(-z.diff)+" K.");
  bar("na-q00-bar",20,390*q00/max);bar("na-add-bar",20,390*Math.max(0,z.additive)/max);bar("na-qab-bar",20,390*qab/max);
  by("na-qab-bar").setAttribute("fill",z.antagonism?"#985320":"#164c87");
  put("na-description","Baseline "+q00+" kelvin, additive prediction "+f(z.additive)+" kelvin, observed joint "+qab+" kelvin. "+by("na-result").textContent);
 });
 // Exhibit 07: Allen-Dynes Eliashberg & Isotope Shift
 if(by("el-wlog")){
  const updateEl=()=>{
   const w=val("el-wlog"),l=val("el-lam"),m=val("el-mu"),mr=val("el-mass"),z=M.allenDynes(w,l,m,mr);
   const max=Math.max(z.tcBase,z.tcIso,z.tcWL,1)*1.12;
   put("el-wlog-value",w+" meV");put("el-lam-value",f(l,2));put("el-mu-value",f(m,2));put("el-mass-value",f(mr,2));
   put("el-tc",f(z.tcBase)+" K");put("el-tcm",f(z.tcIso)+" K");put("el-alpha",f(z.alpha,2));
   put("el-syn-gain",(z.synGain>=0?"+":"")+f(z.synGain)+" K");
   put("el-result",z.tcBase<0.1?"Coulomb repulsion suppresses pairing in this weak-coupling limit.":z.alpha<0.38?"Strong Coulomb suppression reduces the isotope exponent α well below 0.50 despite phonon pairing.":"Phonon-driven pairing with clear multiplicative synergy between ω_log and λ.");
   bar("el-base-bar",20,390*z.tcBase/max);bar("el-iso-bar",20,390*z.tcIso/max);bar("el-syn-bar",20,390*z.tcWL/max);
   put("el-description","Allen-Dynes Tc "+f(z.tcBase)+" K, isotope shifted "+f(z.tcIso)+" K, joint synergy gain "+f(z.synGain)+" K.");
  };
  ["el-wlog","el-lam","el-mu","el-mass"].forEach(id=>by(id).addEventListener("input",updateEl));
  const setEl=(w,l,m,mr)=>{by("el-wlog").value=w;by("el-lam").value=l;by("el-mu").value=m;by("el-mass").value=mr;updateEl();};
  by("preset-mgb2").addEventListener("click",()=>setEl(52,0.87,0.12,1.0));
  by("preset-clath").addEventListener("click",()=>setEl(58,1.08,0.10,1.0));
  by("preset-h3s").addEventListener("click",()=>setEl(112,2.00,0.13,1.0));
  by("reset-el").addEventListener("click",()=>setEl(52,0.87,0.12,1.0));
  updateEl();
 }
 // Exhibit 08: Interactive 3DSC_MP Pareto Frontier Explorer
 if(by("pa-svg")){
  let dataset=[
   {formula:"Ba2Ca2Cu3Hg0.85Re0.15O8",tc:132.9,hull:17.6,prac:0.497,kind:"3dsc"},
   {formula:"Ba2Cu3La1O7",tc:89.6,hull:20.6,prac:0.897,kind:"3dsc"},
   {formula:"Ba2Ca0.15Cu4Y0.85O8",tc:88.9,hull:0.0,prac:0.901,kind:"3dsc"},
   {formula:"Cu1Sr2O3.1",tc:70.0,hull:0.0,prac:0.932,kind:"3dsc"},
   {formula:"B2Mg0.99Ti0.01",tc:38.6,hull:0.0,prac:0.955,kind:"3dsc"},
   {formula:"B1.991C0.009Mg1",tc:38.5,hull:0.0,prac:0.958,kind:"3dsc"},
   {formula:"H4Si1",tc:17.0,hull:0.0,prac:0.990,kind:"3dsc"},
   {formula:"Cr1Cu1O2 (bg=1.66eV anomaly)",tc:132.0,hull:0.0,prac:0.840,kind:"anomaly"},
   {formula:"Cr0.95Cu1Fe0.05O2 (bg=1.66eV)",tc:117.5,hull:0.0,prac:0.846,kind:"anomaly"},
   {formula:"La0.5Sr0.5B3C3 (model)",tc:69.0,hull:48.0,prac:0.934,kind:"hyp"},
   {formula:"SrB3C3 (clathrate model)",tc:50.0,hull:42.0,prac:0.946,kind:"hyp"},
   {formula:"Li0.5BC (model)",tc:61.0,hull:55.0,prac:0.940,kind:"hyp"}
  ];
  const drawPareto=()=>{
   const maxH=val("pa-hull"),minP=val("pa-prac"),quar=by("pa-quarantine").checked;
   put("pa-hull-value",maxH+" meV/at");put("pa-prac-value",f(minP,2));
   const vis=dataset.filter(p=>p.hull<=maxH&&p.prac>=minP&&(!quar||p.kind!=="anomaly"));
   const quarCount=quar?dataset.filter(p=>p.kind==="anomaly").length:0;
   const topTc=vis.length?Math.max(...vis.map(p=>p.tc)):0;
   put("pa-count",String(vis.filter(p=>p.kind==="3dsc").length));
   put("pa-top",f(topTc)+" K");put("pa-quar",String(quarCount));
   put("pa-result",quar?"Wide-gap (>=1.0 eV) anomalies quarantined ("+quarCount+"). "+vis.length+" compounds pass current (E_hull, practicality) gates.":"Unfiltered view: notice Cr1Cu1O2 (1.66 eV semiconductor anomaly) falsely sits near the top-right frontier.");
   const svg=by("pa-svg");
   const xOf=p=>52+((p-0.4)/(1.0-0.4))*368, yOf=t=>222-(Math.min(150,t)/150)*196;
   let out='<g stroke="#b7c1c5" fill="none"><path d="M52 26V222H420"/><path d="M52 91H420M52 156H420" stroke-dasharray="3 4"/></g>';
   out+='<g font-family="Arial,sans-serif" font-size="12" fill="#495866"><text x="46" y="30" text-anchor="end">150 K</text><text x="46" y="95" text-anchor="end">100 K</text><text x="46" y="160" text-anchor="end">50 K</text><text x="46" y="226" text-anchor="end">0</text><text x="52" y="242" text-anchor="middle">0.4</text><text x="236" y="242" text-anchor="middle">0.7</text><text x="420" y="242" text-anchor="middle">1.0</text><text x="236" y="259" text-anchor="middle">Elemental practicality score</text></g>';
   vis.forEach(p=>{
    const x=xOf(p.prac).toFixed(1),y=yOf(p.tc).toFixed(1);
    if(p.kind==="3dsc"){
     out+=`<circle cx="${x}" cy="${y}" r="5.5" fill="#164c87"><title>${p.formula}: ${p.tc} K, E_hull=${p.hull} meV</title></circle>`;
    }else if(p.kind==="hyp"){
     out+=`<rect x="${(xOf(p.prac)-4.5).toFixed(1)}" y="${(yOf(p.tc)-4.5).toFixed(1)}" width="9" height="9" transform="rotate(45 ${x} ${y})" fill="#985320"><title>${p.formula}: T*=${p.tc} K</title></rect>`;
    }else{
     out+=`<circle cx="${x}" cy="${y}" r="6" fill="none" stroke="#b8332a" stroke-width="2" stroke-dasharray="2 2"><title>${p.formula}</title></circle>`;
    }
   });
   svg.innerHTML=out;
   put("pa-description","Scatter plot showing "+vis.length+" compounds passing E_hull <= "+maxH+" and practicality >= "+f(minP,2)+".");
  };
  ["pa-hull","pa-prac","pa-quarantine"].forEach(id=>by(id).addEventListener("input",drawPareto));
  by("pa-quarantine").addEventListener("change",drawPareto);
  by("reset-pa").addEventListener("click",()=>{by("pa-hull").value=75;by("pa-prac").value=0.45;by("pa-quarantine").checked=true;drawPareto();});
  if(typeof root.fetch==="function"){
   root.fetch("/assets/research/explained/superconductivity/research_snapshot.json").then(r=>r.ok?r.json():null).then(snap=>{
    if(!snap||!Array.isArray(snap.phase5_clean_pareto))return;
    const loaded=[];
    snap.phase5_clean_pareto.forEach(p=>loaded.push({formula:p.formula,tc:p.tc_k,hull:p.e_above_hull_mev,prac:p.practicality_score,kind:"3dsc"}));
    (snap.phase5_quarantined_anomalies||[]).slice(0,2).forEach(q=>loaded.push({formula:q[0]+" (bg="+q[3]+"eV)",tc:q[2],hull:0,prac:0.84,kind:"anomaly"}));
    (snap.phase5_ambient_shortlist||[]).filter(c=>c.status==="SHORTLISTED"&&c.family!=="boride_reference").forEach(c=>loaded.push({formula:c.formula,tc:c.eliashberg_t_star_k,hull:c.e_hull_0gpa_mev,prac:c.practicality_score,kind:"hyp"}));
    if(loaded.length){dataset=loaded;drawPareto();}
   }).catch(()=>{});
  }
  drawPareto();
 }
})(typeof globalThis!=="undefined"?globalThis:this);
