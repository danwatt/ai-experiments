{
const D=AVC.map;
const $=i=>document.getElementById(i),R=Math.PI/180;
const n=(Math.sin(34*R)+Math.sin(40*R))/2,C=Math.cos(34*R)**2+2*n*Math.sin(34*R);
const alb=l0=>([x,y])=>{const r=Math.sqrt(C-2*n*Math.sin(y*R))/n,t=n*(x-l0)*R;return[r*Math.sin(t),-(Math.sqrt(C-2*n*Math.sin(37*R))/n-r*Math.cos(t))]};
function proj(l0,[x0,y0,x1,y1],W){const a=alb(l0),pt=[];for(let i=0;i<=20;i++){const x=x0+(x1-x0)*i/20;pt.push(a([x,y0]),a([x,y1]))}
 const X=pt.map(p=>p[0]),Y=pt.map(p=>p[1]),l=Math.min(...X),k=W/(Math.max(...X)-l),t=Math.min(...Y);
 return{f:p=>{const q=a(p);return[(q[0]-l)*k,(q[1]-t)*k]},H:(Math.max(...Y)-t)*k}}
// Borders that follow a parallel curve on this projection, so long edges get extra points every quarter degree.
// Without them, two outlines of the same border drift apart wherever one has fewer points.
const dense=(l,z)=>(z?[...l,l[0]]:l).flatMap((p,i,a)=>{if(!i)return[p];const q=a[i-1],k=Math.ceil(Math.max(Math.abs(p[0]-q[0]),Math.abs(p[1]-q[1]))*4)||1;return Array.from({length:k},(_,j)=>[q[0]+(p[0]-q[0])*(j+1)/k,q[1]+(p[1]-q[1])*(j+1)/k])});
const path=(f,l,z)=>'M'+dense(l,z).map(p=>f(p).map(v=>v.toFixed(1)).join()).join('L')+(z?'Z':'');
const area=(f,rs,at)=>`<path d="${rs.map(r=>path(f,r,1)).join('')}" ${at}/>`;
// The 6 counties the conduit would serve, outlined so they show over the district colors.
const serve=(f,w,x='')=>area(f,D.serve,`fill="none" stroke="var(--surface)" stroke-width="${w+3}" stroke-linejoin="round"`)+area(f,D.serve,`style="fill:color-mix(in srgb,var(--chart-1) 16%,transparent)" stroke="var(--brand)" stroke-width="${w}" stroke-linejoin="round" ${x}`);
const line=(f,l,c,w,x='')=>`<path d="${path(f,l)}" fill="none" stroke="var(--${c})" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${x}/>`;
// Roads in Bluebonnet's base map style: every casing first, then every road, so crossings stay clean.
const roads=(f,by,strong)=>`<g class="bb-map__roads${strong?' bb-map__roads--strong':''}">`+['casing','road'].map(p=>Object.entries(by).map(([k,ls])=>`<path class="bb-map__${p} bb-map__${p}--${k}" d="${ls.map(l=>path(f,l)).join('')}"/>`).join('')).join('')+'</g>';
const T=(x,y,s,c='',a='start',z=14,h='')=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="${c}" text-anchor="${a}" style="font-size:${z}px${h?`;--h:var(--${h})`:''}">${s}</text>`;
const dot=([x,y],r,fill,st)=>`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="var(--${fill})" stroke="var(--${st})" stroke-width="2"/>`;
function chev(f,l,gap,s,start){const q=l.map(f);let o='',acc=start;for(let i=1;i<q.length;i++){const[a,b]=[q[i-1],q[i]],d=Math.hypot(b[0]-a[0],b[1]-a[1]);acc+=d;if(acc>gap){acc=0;const j=Math.max(0,i-4),k=Math.min(q.length-1,i+4),g=Math.atan2(q[k][1]-q[j][1],q[k][0]-q[j][0])/R;
 o+=`<path transform="translate(${b[0].toFixed(1)},${b[1].toFixed(1)}) rotate(${g.toFixed(0)})" d="M${-s},${-s}L${s},0L${-s},${s}Z" fill="var(--chart-2)" stroke="var(--surface)" stroke-width="1.5"/>`}}return o}
function label(f,[nm,la,lo,dx,dy,a,c],z,r,fill,st,h){const p=f([lo,la]);return dot(p,r,fill,st)+T(p[0]+dx,p[1]+dy,nm,c||'',a||'start',z,h)}
const w=el=>{const s=getComputedStyle(el.parentNode);return Math.max(el.id=='near'?1088:0,el.parentNode.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight))};
const shade=()=>document.querySelector('#shade input:checked').value,lu=()=>shade()=='land';
const V=AVC.votes;
const on=()=>$('cd-far').checked;
const P={'CO-7':['Pettersen','D'],'CO-3':['Hurd','R'],'CO-4':['Boebert','R','vacant'],'KS-1':['Mann','R'],'KS-4':['Estes','R'],'OK-3':['Lucas','R'],'OK-1':['Tedford','R'],'OK-2':['Brecheen','R'],'AR-3':['Womack','R'],'AR-4':['Westerman','R'],'AR-2':['Hill','R'],'AR-1':['Crawford','R']};
const col=k=>P[k][1]=='D'?'dem':'rep';
const hatch=id=>`<defs><pattern id="${id}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="color-mix(in srgb,var(--party-rep) 8%,var(--map-land))"/><rect width="3" height="7" fill="color-mix(in srgb,var(--party-rep) 24%,var(--map-land))"/></pattern></defs>`;
const tint=(k,id)=>P[k][2]?`url(#${id})`:`color-mix(in srgb,var(--party-${col(k)}) 18%,var(--map-land))`;
const dist=(f,set,id,sw)=>Object.keys(set).map(k=>area(f,set[k],`style="fill:${tint(k,id)}" stroke="var(--ink-muted)" stroke-width="${sw}"`)).join('');
const party=(x,y,t,k,z)=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" style="font-size:${z}px;fill:var(--party-${col(k)}-text)">${t}</text>`;
function far(){const el=$('far'),W=w(el),sm=W<620,{f,H}=proj(-99,[-109.2,33.0,-89.6,41.1],W),z=sm?13:15;
 el.setAttribute('viewBox',`0 0 ${W} ${H}`);el.style.height=H+'px';let o='';
 for(const s in D.states){const main='CO KS OK AR'.includes(s);o+=area(f,D.states[s],`fill="var(--${main?'map-land':'surface'})" stroke="var(--map-boundary)" stroke-width="${main?1.2:.6}"`)}
 const cd=on(),big=W>=900;
 if(cd)o+=hatch('hf')+dist(f,D.cd,'hf',.9)+serve(f,sm?1.5:2.5);
 else for(const c in D.counties)o+=area(f,D.counties[c],'fill="var(--brand-soft)"');
 o+=roads(f,{i:AVC.roads.far});
 o+=line(f,D.river,'chart-2',sm?2.5:4);o+=chev(f,D.river,W/9,sm?4:7,W/16);
 {const A=[D.avc.trunk,...Object.values(D.avc.spurs).flat()];for(const[c,k]of[['on-brand-fill',sm?4.5:6.5],['chart-1',sm?2.5:4]])for(const l of A)o+=line(f,l,c,k)}
 const N=cd&&!sm?[['Colorado',40.55,-105.5],['Kansas',39.55,-97.6],['Oklahoma',34.6,-98.1],['Arkansas',36.15,-92.2]]:[sm?['Colorado',40.3,-104.4]:['Colorado',39.9,-105.6],['Kansas',38.75,-97.2],['Oklahoma',35.3,-98.4],['Arkansas',35.8,-92.6]];
 for(const[a,b,c]of N){const p=f([c,b]);o+=T(...p,a,'','middle',sm?15:22)}
 const pl=(sm?[['Tulsa',36.128,-95.9023,8,-5],['Wichita',37.6906,-97.3458,8,5]]:
 [['Pueblo',38.2683,-104.6137,4,-13,'middle'],['Dodge City',37.7607,-100.0184,0,24,'middle'],['Great Bend',38.3587,-98.7989,-4,-12,'end'],['Wichita',37.6906,-97.3458,11,5],['Tulsa',36.128,-95.9023,10,-8],['Fort Smith',35.3493,-94.3709,-4,22,'end'],['Little Rock',34.7232,-92.3563,10,-8],['Pine Bluff',34.2116,-92.0176,-10,16,'end']]);
 for(const q of pl)if(!cd||(big||sm?q[0]!='Tulsa':['Pueblo','Wichita','Little Rock'].includes(q[0])))o+=label(f,q,z,sm?3:4,'surface','ink');
 if(cd&&!sm){
  for(const[k,la,lo]of[['CO-7',39.0,-105.25],['CO-3',37.75,-107.4],['CO-4',39.45,-103.25],['KS-1',39.1,-100.9],['KS-4',37.5,-98.6],['OK-3',36.45,-98.7],['OK-1',36.6,-95.75],['OK-2',34.75,-95.6],['AR-3',36.05,-93.75],['AR-4',34.5,-93.8],['AR-2',35.5,-92.3],['AR-1',35.6,-91.1]]){const p=f([lo,la]);
   o+=party(p[0],p[1],k,k,15);if(big)o+=party(p[0],p[1]+15,`${P[k][0]} (${P[k][1]})${P[k][2]?', vacant':''}`,k,13)}}
 if(big)for(const[t,la,lo,x]of[['I-25',37.09,-104.68,'end'],['I-70',39.02,-99.75],['I-35',36.5,-97.45,'end'],['I-40',35.6,-99.3]])o+=T(...f([lo,la]),t,'s',x,12);
 const a=f(D.river[0]),b=f(D.river.at(-1));
 o+=dot(a,sm?4:6,'chart-2','surface')+T(a[0]-(sm?4:6),a[1]-(sm?9:13),sm?'Starts here':'Starts near Leadville','w','middle',z);
 o+=dot(b,sm?4:6,'chart-2','surface')+(sm?T(b[0]+4,b[1]+16,'Mississippi','w','end',z):T(b[0]+10,b[1]+20,'Joins the Mississippi','w','end',z));
 const[e]=[f([-103.4,37.65])];o+=T(e[0],e[1]+(sm?14:17),sm?'Pipeline':'Arkansas Valley Conduit','p','middle',sm?14:17);
 el.innerHTML=o}
// Land cover: classes 1 to 6 on a lon/lat grid, redrawn in the map's projection as one mask per color.
// Precinct votes: [county, number, [[D, R, all] per year], rings as deltas of 1/10000 degree].
const lead=v=>(v[0]-v[1])/v[2]*100,says=m=>Math.abs(m)<.05?'Tied':(m>0?'D +':'R +')+Math.abs(m).toFixed(1);
const vfill=m=>m==0?'var(--map-land)':`color-mix(in srgb,var(--party-${m>0?'dem':'rep'}) ${Math.abs(m)>=40?52:Math.abs(m)>=15?30:13}%,var(--map-land))`;
const ring=(f,q)=>{let x=0,y=0;const l=[];for(let i=0;i<q.length;i+=2){x+=q[i];y+=q[i+1];l.push([x/1e4-105,y/1e4+37])}return path(f,l,1)};
const VC={"Bent":{"2016":-31.0327,"2020":-33.905,"2024":-38.8762},"Crowley":{"2016":-48.461,"2020":-47.6571,"2024":-47.4209},"Kiowa":{"2016":-74.5029,"2020":-77.1872,"2024":-74.3917},"Otero":{"2016":-23.4856,"2020":-22.4624,"2024":-26.3948},"Prowers":{"2016":-46.7504,"2020":-45.8551,"2024":-50.6511},"Pueblo":{"2016":-0.4959,"2020":1.7214,"2024":-5.1222}};
function votes(f,yr){const i=yr=='2020'?1:0;return V[yr=='2024'?1:0].map(([c,n,v,g])=>{const t=v[i],m=lead(t);
 return`<path d="${g.map(q=>ring(f,q)).join('')}" fill-rule="evenodd" style="fill:${vfill(m)}" stroke="var(--map-land)" stroke-width=".5"><title>${c} County precinct ${n}, ${yr}: ${says(m)}. Democrat ${t[0].toLocaleString('en-US')}, Republican ${t[1].toLocaleString('en-US')}, all ${t[2].toLocaleString('en-US')}</title></path>`}).join('')}
let grid=null,lc={};
{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=1010;c.height=336;const x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,1010,336).data;grid=new Uint8Array(1010*336);for(let i=0;i<grid.length;i++)grid[i]=Math.round(d[i*4]/40);if(lu())near()};im.src='data:image/png;base64,'+AVC.land}
function land(W,H){
 if(lc.W!=W){const w=Math.round(W),h=Math.round(H),P=proj(-103.6,[-104.98,37.8,-102.3,38.62],W),o=P.f([-103.6,37]),r0=Math.sqrt(C-2*n*Math.sin(37*R))/n;
  const g=P.f([-103.6,38]),k=(o[1]-g[1])/(r0-Math.sqrt(C-2*n*Math.sin(38*R))/n);
  const cv=[1,3,4,5].map(()=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');return{c,x,d:x.createImageData(w,h)}});
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=(x+.5-o[0])/k,Y=r0-(o[1]-y-.5)/k,r=Math.hypot(X,Y),lo=-103.6+Math.atan2(X,Y)/R/n,la=Math.asin((C-r*r*n*n)/2/n)/R;
   const i=Math.floor((lo+105.06)/.003),j=Math.floor((38.71-la)/.003);if(i<0||j<0||i>1009||j>335)continue;const v=grid[j*1010+i];if(!v)continue;
   cv[{3:1,4:2,5:3}[v]||0].d.data.fill(255,(y*w+x)*4,(y*w+x)*4+4)}
  lc={W,u:cv.map(q=>{q.x.putImageData(q.d,0,0);return q.c.toDataURL()})}}
 return lc.u.map((u,i)=>`<mask id="lc${i}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><image href="${u}" width="${W}" height="${H}" preserveAspectRatio="none"/></mask><rect width="${W}" height="${H}" mask="url(#lc${i})" style="fill:${LC[i]}"/>`).join('')}
const LC=[['chart-10',14],['chart-3',70],['chart-10',85],['ink-muted',75]].map(([c,p])=>`color-mix(in srgb,var(--${c}) ${p}%,var(--map-land))`);
function near(){const el=$('near'),W=w(el),{f,H}=proj(-103.6,[-104.98,37.8,-102.3,38.62],W);
 el.setAttribute('viewBox',`0 0 ${W} ${H}`);el.style.height=H+'px';el.style.width=W+'px';let o=`<rect width="${W}" height="${H}" fill="var(--map-land)"/>`;
 const cd=on(),yr=+shade()?shade():'',ld=yr||lu()&&grid,hl=ld?'map-land':'brand-soft';
 if(yr)o+=votes(f,yr);else if(ld)o+=land(W,H);
 o+='<g class="top">';
 if(cd&&!ld)o+=hatch('hn')+dist(f,D.cdn,'hn',0);
 for(const c in D.counties)o+=area(f,D.counties[c],(cd||ld?'fill="none"':'fill="var(--brand-soft)"')+' stroke="var(--map-boundary)" stroke-width="1"');
 if(cd&&!ld)o+=serve(f,3,'stroke-dasharray="9 6"');
 o+=roads(f,{us:AVC.roads.us,i:AVC.roads.i},ld);
 for(const c in D.lakes)o+=area(f,D.lakes[c],'fill="var(--chart-2)"');
 if(cd)for(const k in D.cdn)o+=area(f,D.cdn[k],'fill="none" stroke="var(--ink)" stroke-width="2"');
 o+=line(f,D.near,'chart-2',3)+chev(f,D.near,W/7,5,W/20);
 // Every dark edge first, then every gold line, so the edges don't cut across the joints.
 {const A=[[D.avc.del,2,3.5],[Object.values(D.avc.spurs).flat(),3.5,6],[[D.avc.trunk],6,9]];
  for(const e of[1,0])for(const[ls,k,b]of A)for(const l of ls)o+=line(f,l,e?'on-brand-fill':'chart-1',e?b:k)}
 for(const[a,la,lo]of[['Pueblo County',38.47,-104.42],['Crowley County',38.42,-103.79],['Otero County',37.86,-103.72],['Bent County',37.88,-103.07],['Kiowa County',38.44,-103.2],['Prowers County',37.9,-102.54]]){const p=f([lo,la]);o+=T(...p,a,'s','middle',15,hl);if(yr){const m=VC[a.replace(' County','')][yr];o+=`<text x="${p[0].toFixed(1)}" y="${(p[1]+17).toFixed(1)}" text-anchor="middle" style="font-size:15px;fill:var(--party-${m>0?'dem':'rep'}-text)">${says(m)}</text>`}}
 const P=[['Boone',38.2506,-104.2609,4,-12],['Avondale',38.2352,-104.3482,-4,20,'end'],['Fowler',38.1306,-104.0261,-9,16,'end'],['Olney Springs',38.1663,-103.9445,-14,-30,'end'],['Crowley',38.1935,-103.8597,3,-13,'end'],['Ordway',38.2208,-103.7566,5,-13,'end'],['Sugar City',38.2328,-103.6633,10,4],['Manzanola',38.1088,-103.8668,-22,27,'end'],['Rocky Ford',38.0499,-103.7221,-9,20,'end'],['Swink',38.0141,-103.6282,-8,16,'end'],['La Junta',37.9794,-103.5473,10,10],['Cheraw',38.1077,-103.511,9,-6],['Las Animas',38.0697,-103.2232,6,20],['Hasty',38.1123,-102.957,0,22,'middle'],['McClave',38.1315,-102.8504,-2,-12,'end'],['Wiley',38.1546,-102.7192,10,5],['Lamar',38.076,-102.6147,11,4],['Eads',38.4816,-102.7798,11,5]];
 for(const q of P)o+=label(f,q,14,4.5,q[0]=='Eads'?'surface':'chart-1',q[0]=='Eads'?'brand':'on-brand-fill',hl);
 o+=label(f,['Pueblo',38.2683,-104.6137,-6,26,'middle'],17,5,'surface','ink',hl);
 const L=(la,lo,s,c,a,z=14)=>T(...f([lo,la]),s,c,a,z,hl);
 for(const[t,la,lo,x]of[['I-25',37.938,-104.79],['US 50',38.365,-104.77],['US 50',38.03,-102.43],['US 287',38.545,-102.775],['US 287',37.832,-102.598],['US 350',37.808,-103.815,'end'],['US 385',38.516,-102.35,'end']])o+=L(la,lo,t,'s',x,12);
 o+=L(38.19,-104.79,'Pueblo Reservoir','w','middle')+L(37.985,-102.9,'John Martin Reservoir','w','middle')+L(38.115,-104.2,'Arkansas River','w','end');
 o+=L(38.135,-103.24,'Trunk line','p','middle',17)+L(38.35,-102.8,'Eads spur','p','end')+L(38.3,-103.8,'Sugar City spur','p','end')+L(37.925,-103.6,'La Junta spur','p','end');
 const c=f(D.avc.trunk[0]);o+=dot(c,6,'ink','surface')+T(c[0]+14,c[1]-29,'Pipeline starts here, fed','p','middle',14,hl)+T(c[0]+14,c[1]-13,'through Pueblo’s system','p','middle',14,hl);
 if(cd){for(const[k,la,lo,a,b]of[['CO-3',37.955,-104.42,'CO-3: Jeff Hurd (R)',''],['CO-4',38.37,-103.2,'CO-4: Lauren Boebert (R)','Resigned Dec 21, 2026; seat vacant']]){const p=f([lo,la]);o+=party(p[0],p[1],a,k,17);if(b)o+=party(p[0],p[1]+18,b,k,14)}}
 const s0=f([-104.9,37.86]),s1=f([-104.9+20/(69.17*Math.cos(37.86*R)),37.86]);o+=`<path d="M${s0}V${s0[1]+6}H${s1[0]}V${s0[1]}" fill="none" stroke="var(--ink)" stroke-width="2"/>`+T((s0[0]+s1[0])/2,s0[1]-3,'20 miles','','middle',14,hl);
 o+='</g>';
 el.innerHTML=o}
function city(){const yr=shade();if(!+yr)return;const el=$('city'),W=el.parentNode.clientWidth,{f,H}=proj(-104.62,[-104.73,38.18,-104.5,38.345],W);
 el.setAttribute('viewBox',`0 0 ${W} ${H}`);el.style.height=H+'px';el.style.width=W+'px';
 const p=f([-104.6137,38.2683]),q=f(D.avc.trunk[0]);
 el.innerHTML=`<rect width="${W}" height="${H}" fill="var(--map-land)"/>`+votes(f,yr)+'<g pointer-events="none">'+roads(f,{us:AVC.roads.us,i:AVC.roads.i},1)+line(f,D.near,'chart-2',3)+line(f,D.avc.trunk,'on-brand-fill',9)+line(f,D.avc.trunk,'chart-1',6)+[['I-25',38.331,-104.6145],['US 50',38.3285,-104.704],['US 50',38.277,-104.529]].map(([t,la,lo])=>T(...f([lo,la]),t,'s','start',12,'map-land')).join('')+dot(p,5,'surface','ink')+T(p[0]+10,p[1]-8,'Downtown','','start',15,'map-land')+(q[0]<W&&q[0]>0?dot(q,6,'ink','surface')+T(q[0]-4,q[1]-14,'Pipeline','p','end',15,'map-land'):'')+'</g>'}
// Override vote: [district, member, class, other vote, rings], already projected, deltas of 1/10 unit.
{const[O,ST]=AVC.override,rg=q=>{let x=0,y=0,o='';for(let i=0;i<q.length;i+=2){x+=q[i];y+=q[i+1];o+=(i?'L':'M')+x/10+','+y/10}return o+'Z'},FC=["var(--party-rep)", "color-mix(in srgb,var(--party-rep) 26%,var(--map-land))", "var(--party-dem)", "color-mix(in srgb,var(--party-dem) 26%,var(--map-land))", "var(--chart-context)", "var(--chart-context)"],W=['voted yes','voted no','voted yes','voted no'];
$('ovr').innerHTML=O.map(([d,m,c,x,g])=>`<path d="${g.map(rg).join('')}" fill-rule="evenodd" style="fill:${FC[c]}" stroke="var(--surface)" stroke-width=".4" vector-effect="non-scaling-stroke"><title>${d}: ${c==5?'seat vacant':m+', '+(W[c]||(x=='Present'?'voted “present”':'did not vote'))}</title></path>`).join('')+'<g class="top">'+ST.map(g=>`<path d="${g.map(rg).join('')}" fill="none" stroke="var(--ink)" stroke-width=".8" stroke-opacity=".6" vector-effect="non-scaling-stroke"/>`).join('')+'</g>'}
// Other federally funded water projects, in the override map's units so both share its state lines.
const PL={dmc:['Delta-Mendota Canal','California','l'],fkc:['Friant-Kern Canal','California','r'],slc:['San Luis Canal','California','l'],shasta:['Shasta Dam','','r'],tcc:['Tehama-Colusa pumps','','r'],endaws:['Eastern North Dakota supply','','t'],garrison:['McClusky Canal','','l'],utah:['Strawberry Highline Canal','Utah','r'],wyo:['Fort Laramie Tunnels','Wyoming','r'],idaho:['Lewiston Orchards','Idaho','r'],sd:['Belle Fourche Siphon','South Dakota','r'],mt:['Fort Peck and Dry Prairie','Montana','l'],nm:['Eastern New Mexico pipeline','','b'],ok:['Chickasaw Nation','Oklahoma','b']};
const PS={fkc:['California','$540M','r'],endaws:['North Dakota','$108M','t'],utah:['Utah','$100M','r'],wyo:['Wyoming','$100M','r'],idaho:['Idaho','$30M','r'],sd:['South Dakota','$11M','r'],mt:['Montana','','l'],nm:['New Mexico','','b'],ok:['Oklahoma','','b']};
function other(){const el=$('oth'),{roads:rd,at,cities,trunk}=AVC.projects,W=Math.min(920,el.parentNode.clientWidth),sm=W<860,[x0,x1,y0,y1]=sm?[8,514,6,446]:[-85,540,6,450],k=W/(x1-x0),H=(y1-y0)*k;
 el.setAttribute('viewBox',`0 0 ${W} ${H}`);el.style.height=H+'px';el.style.width=W+'px';
 const q=(x,y)=>[(x-x0)*k,(y-y0)*k],d=(g,z)=>{let x=0,y=0,o='';for(let i=0;i<g.length;i+=2){x+=g[i];y+=g[i+1];o+=(i?'L':'M')+q(x/10,y/10).map(v=>v.toFixed(1))}return o+(z?'Z':'')};
 let o=AVC.override[1].map(g=>`<path d="${g.map(r=>d(r,1)).join('')}" fill="var(--map-land)" stroke="var(--map-boundary)" stroke-width="1"/>`).join('');
 const r=rd.map(l=>d(l)).join('');o+=`<g class="bb-map__roads"><path class="bb-map__casing bb-map__casing--i" d="${r}"/><path class="bb-map__road bb-map__road--i" d="${r}"/></g>`;
 if(!sm)for(const[c,x,y]of cities){const p=q(x,y),e=c=='Los Angeles'?[-7,14,'end']:c=='San Francisco'?[-7,-4,'end']:c=='Las Vegas'?[7,14,'start']:c=='Oklahoma City'?[0,-9,'middle']:[7,-4,'start'];o+=`<circle cx="${p[0]}" cy="${p[1]}" r="2.5" fill="var(--map-label)" stroke="var(--surface)"/>`+T(p[0]+e[0],p[1]+e[1],c,'s',e[2],12)}
 const t=d(trunk);o+=['on-brand-fill','chart-1'].map((c,i)=>`<path d="${t}" fill="none" stroke="var(--${c})" stroke-width="${(sm?7:10)-i*4}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
 const rad=m=>m?Math.sqrt(m/235)*(sm?Math.max(11,W/38):25):sm?5:7,S=Object.entries(at).sort((a,b)=>b[1][2]-a[1][2]);
 for(const[n,[x,y,m]]of S){const p=q(x,y),r=rad(m),h=`<title>${PL[n][0]}${m?`: $${m} million`:''}</title>`;
  o+=m?`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r.toFixed(1)}" style="fill:color-mix(in srgb,var(--chart-2) 78%,transparent)" stroke="var(--surface)" stroke-width="1.5">${h}</circle>`:`<path d="M${p[0]},${p[1]-r}l${r},${r}l${-r},${r}l${-r},${-r}Z" fill="var(--ink)" stroke="var(--surface)" stroke-width="1.5">${h}</path>`}
 for(const n in sm?PS:PL){const[x,y,m]=at[n],p=q(x,y),r=rad(m),z=sm?12:14,[a,b,w]=(sm?PS:PL)[n],l2=sm?b:[b,m?`$${m}M`:''].filter(Boolean).join(', '),one=!sm&&(n=='shasta'||n=='tcc'||n=='garrison');
  const A={l:'end',r:'start',t:'middle',b:'middle'}[w],X=p[0]+(w=='l'?-r-6:w=='r'?r+6:0),n2=l2&&!one,Y=w=='t'?p[1]-r-7-(n2?z+2:0):w=='b'?p[1]+r+z+2:p[1]+z*.35-(n2?z*.55:0);
  o+=T(X,Y,one?`${a}, ${l2}`:a,'',A,z);if(n2)o+=T(X,Y+z+2,l2,'w',A,z)}
 const c=q(...[trunk.reduce((s,v,i)=>i%2?s:s+v,0)/10,trunk.reduce((s,v,i)=>i%2?s+v:s,0)/10]);o+=T(c[0]+10,c[1]+5,sm?'Conduit':'Arkansas Valley Conduit','p','start',sm?12:15);
 el.innerHTML=o}
let last=0;const draw=()=>{const v=document.documentElement.clientWidth;if(v!=last){last=v;far();near();city();other()}};
for(const i of['cd-far','cd-near'])$(i).addEventListener('change',e=>{for(const j of['cd-far','cd-near'])$(j).checked=e.target.checked;document.body.classList.toggle('no-cd',!e.target.checked);far();near()});
const pick=()=>{const v=shade();document.body.classList.toggle('land',v=='land');document.body.classList.toggle('vote',+v>0);$('yr').textContent=+v?v:'';near();city()};
$('shade').addEventListener('change',pick);
const ro=new ResizeObserver(draw);ro.observe(document.documentElement);draw();
}
