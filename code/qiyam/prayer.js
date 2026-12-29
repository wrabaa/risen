// PRAYER TIMES (.108, Siza's Home only): calculated on the phone, no internet. QIYAM .27: any method + Asr Standard / Hanafi + high-latitude rule (see METHODS).
// Default place Baabda, Lebanon; the phone's own clock and time zone (summer / winter time) are used. Nothing here saves anything: app.js keeps the settings.
const Prayer=(()=>{
  const NAMES=['fajr','sunrise','dhuhr','asr','maghrib','isha'], LABEL={fajr:'Fajr',sunrise:'Sunrise',dhuhr:'Dhuhr',asr:'Asr',maghrib:'Maghrib',isha:'Isha'};
  const DEF={lat:33.834,lon:35.543};
  const rad=d=>d*Math.PI/180, deg=r=>r*180/Math.PI, sd=d=>Math.sin(rad(d)), cd=d=>Math.cos(rad(d));
  function jd(y,m,d){ if(m<=2){y-=1;m+=12} const A=Math.floor(y/100), B=2-A+Math.floor(A/4); return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5; }
  // QIYAM .27 — WORLDWIDE. Calculation methods (angles in degrees below the horizon; iMin = Isha this many minutes after Maghrib; m = Maghrib angle).
  const METHODS={
    MWL:{name:'Muslim World League',f:18,i:17}, ISNA:{name:'North America (ISNA)',f:15,i:15}, EGYPT:{name:'Egypt (General Authority)',f:19.5,i:17.5},
    MAKKAH:{name:'Umm al-Qura, Makkah',f:18.5,iMin:90}, KARACHI:{name:'Karachi (Islamic Sciences)',f:18,i:18}, TURKEY:{name:'Turkey (Diyanet)',f:18,i:17},
    TEHRAN:{name:'Tehran (Geophysics)',f:17.7,i:14,m:4.5}, JAFARI:{name:'Shia Ithna-Ashari (Qum)',f:16,i:14,m:4}, DUBAI:{name:'UAE (Dubai)',f:18.2,i:18.2},
    QATAR:{name:'Qatar',f:18,iMin:90}, KUWAIT:{name:'Kuwait',f:18,i:17.5}, SINGAPORE:{name:'SE Asia (MUIS / JAKIM / Kemenag)',f:20,i:18},
    RUSSIA:{name:'Russia',f:16,i:15}, MOROCCO:{name:'Morocco',f:19,i:17}, ALGERIA:{name:'Algeria',f:18,i:17}, TUNISIA:{name:'Tunisia',f:18,i:18},
    FRANCE:{name:'France (UOIF 12°)',f:12,i:12}, JORDAN:{name:'Jordan',f:18,i:18}
  };
  // Region → method for AUTO (rough boxes [latMin,latMax,lonMin,lonMax], first match wins). Anywhere else = Muslim World League.
  const REGIONS=[
    ['QATAR',24.4,26.2,50.7,51.7,'Qatar'],['DUBAI',22.5,26.1,51.5,56.4,'UAE'],['KUWAIT',28.5,30.1,46.5,48.5,'Kuwait'],
    ['MAKKAH',16,32.2,34.5,55.7,'Saudi Arabia'],['MAKKAH',12,19,42,54,'Yemen'],
    ['JORDAN',29.2,33.4,34.9,39.3,'Jordan'],
    ['EGYPT',22,31.7,24.7,36.9,'Egypt'],['EGYPT',8.7,22,21.8,38.6,'Sudan'],['EGYPT',19.5,33.2,9.3,24.7,'Libya'],
    ['TUNISIA',30.2,37.6,7.5,11.6,'Tunisia'],['MOROCCO',21,36,-17.2,-1,'Morocco'],['ALGERIA',19,37.1,-8.7,12,'Algeria'],
    ['TURKEY',35.8,42.1,26,44.8,'Turkey'],['TEHRAN',25,39.8,44,63.3,'Iran'],
    ['KARACHI',23.6,37.1,60.8,77.8,'Pakistan'],['KARACHI',29.4,38.5,60.5,74.9,'Afghanistan'],['KARACHI',20.6,26.6,88,92.7,'Bangladesh'],['KARACHI',6.7,35.5,68.1,97.4,'India'],
    ['SINGAPORE',-11,7.4,95,141,'Malaysia / Indonesia / Singapore'],
    ['ISNA',14,84,-170,-52,'North America'],
    ['RUSSIA',50,82,30,180,'Russia']
  ];
  const HANAFI_AUTO=['KARACHI'];                                  // South Asia: Hanafi Asr by default
  let CFG={method:'MWL',asr:1,ramadan:false};                     // set by app.js from the settings (Prayer.config)
  function region(lat,lon){ for(const r of REGIONS) if(lat>=r[1]&&lat<=r[2]&&lon>=r[3]&&lon<=r[4]) return {key:r[0],where:r[5]}; return {key:'MWL',where:''}; }
  function config(c){ CFG={...CFG,...c}; if(!METHODS[CFG.method]) CFG.method='MWL'; }
  // minutes after midnight (local clock) of each time on the day of `date`, before the user's minute fine-tuning
  function base(date,lat,lon){
    const M=METHODS[CFG.method]||METHODS.MWL, asrF=CFG.asr===2?2:1;
    const tz=-new Date(date.getFullYear(),date.getMonth(),date.getDate(),12).getTimezoneOffset()/60;
    const D=jd(date.getFullYear(),date.getMonth()+1,date.getDate())-2451545.0;
    const g=(357.529+0.98560028*D)%360, q=(280.459+0.98564736*D)%360, L=(q+1.915*sd(g)+0.020*sd(2*g))%360, e=23.439-0.00000036*D;
    const RA=((deg(Math.atan2(cd(e)*sd(L),cd(L)))/15)%24+24)%24, decl=deg(Math.asin(sd(e)*sd(L)));
    let eqt=q/15-RA; eqt=((eqt+12)%24+24)%24-12;
    const noon=12+tz-lon/15-eqt;
    const hour=(a)=>{ const x=(-sd(a)-sd(lat)*sd(decl))/(cd(lat)*cd(decl)); return x<-1||x>1?NaN:deg(Math.acos(x))/15; };   // NaN = the sun never gets there today
    const aAsr=deg(Math.atan(1/(asrF+Math.tan(rad(Math.abs(lat-decl)))))), xa=(sd(aAsr)-sd(lat)*sd(decl))/(cd(lat)*cd(decl)), tAsr=deg(Math.acos(Math.max(-1,Math.min(1,xa))))/15;
    let hs=hour(0.833);
    if(isNaN(hs)&&Math.abs(lat)>65) return base(date,lat>0?65:-65,lon);                   // midnight sun / polar night: times of the nearest latitude where the sun still rises and sets (65°)
    if(isNaN(hs)) hs=(sd(lat)*sd(decl)>0)?11.99:0.01;
    const rise=noon-hs, set=noon+hs, night=24-2*hs;
    let fajr=noon-hour(M.f), isha=M.iMin?set+(M.iMin+(CFG.ramadan&&CFG.method==='MAKKAH'?30:0))/60:noon+hour(M.i), magh=M.m?noon+hour(M.m):set;
    // HIGH LATITUDES (anywhere the sky does not get dark enough, e.g. Europe in summer): angle-based rule — Fajr no earlier than sunrise − night×f/60,
    // Isha no later than sunset + night×i/60. Far from the poles this changes nothing.
    const fMax=rise-night*M.f/60; if(isNaN(fajr)||fajr<fMax) fajr=fMax;
    if(!M.iMin){ const iMax=set+night*M.i/60; if(isNaN(isha)||isha>iMax) isha=iMax; }
    if(isNaN(magh)) magh=set;
    const h=x=>Math.round(x*60);
    return {fajr:h(fajr), sunrise:h(rise), dhuhr:h(noon+1/60), asr:h(noon+tAsr), maghrib:h(magh), isha:h(isha)};
  }
  // with the user's fine-tuning (minutes, any number, + or −)
  function times(date,place,offs){
    const b=base(date,place&&place.lat!=null?place.lat:DEF.lat,place&&place.lon!=null?place.lon:DEF.lon), o={};
    for(const n of NAMES) o[n]=b[n]+(Number(offs&&offs[n])||0);
    return o;
  }
  const clock=m=>{ m=((Math.round(m)%1440)+1440)%1440; return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'); };
  // the next of the five prayers (Sunrise is shown but never counted to): {name, at (Date), inMin}
  function next(now,place,offs){
    const five=['fajr','dhuhr','asr','maghrib','isha'], nowM=now.getHours()*60+now.getMinutes()+now.getSeconds()/60;
    const t=times(now,place,offs);
    for(const n of five) if(t[n]>nowM) return {name:n,time:t[n],inMin:Math.ceil(t[n]-nowM-1e-9)};
    const tm=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,12), t2=times(tm,place,offs);
    return {name:'fajr',time:t2.fajr,inMin:Math.ceil(1440-nowM+t2.fajr-1e-9),tomorrow:true};
  }
  const left=m=>Math.floor(m/60)+':'+String(m%60).padStart(2,'0');            // 2:29 (hours:minutes)
  // the Islamic date: the day changes at Maghrib; `adj` = the user's ±days (Lebanon often starts a month by moon sighting)
  function hijri(now,place,offs,adj){
    let d=new Date(now.getFullYear(),now.getMonth(),now.getDate(),12);
    const mag=times(now,place,offs).maghrib; if(now.getHours()*60+now.getMinutes()>=mag) d=new Date(d.getTime()+864e5);
    d=new Date(d.getTime()+(Number(adj)||0)*864e5);
    try{ const p=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'}).formatToParts(d), g=t=>(p.find(x=>x.type===t)||{}).value;
      return g('day')+' '+g('month')+' '+String(g('year')).replace(/\s*AH$/i,'')+' AH'; }catch(e){ return ''; }
  }
  return {NAMES,LABEL,DEF,times,next,left,clock,hijri,METHODS,region,config,HANAFI_AUTO,get cfg(){ return CFG; }};
})();
