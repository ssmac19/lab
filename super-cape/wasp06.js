// Wasp 01 • local axes +Z nose, +Y dorsal. Sections [station, half width, floor, crown, lateral offset].
function buildWasp(T){
 const ship=new T.Group(), P=[],C=[],E=[],L=[],B=0x134bdf,D=0x0a279a,H=0x2968fb,W=0xf2f3ff,K=0x101626,M=0x333f59,F=0x667391,A=0xff9900,G=0x061326
 let sign=1
 function point(p){return [sign*p[0],p[1],p[2]]}
 function face(col,points,outline=true){
 const v=points.map(point),rgb=new T.Color(col).toArray()
 for(let j=2;j<v.length;j++){P.push(...v[0],...v[j-1],...v[j]);C.push(...rgb,...rgb,...rgb)}
 if(outline)for(let j=0;j<v.length;j++)E.push(...v[j],...v[(j+1)%v.length])
 }
 function section([z,r,l,u,x=0]){
 let a=(u-l)*.26
 return [[-.69,u],[.69,u],[1,u-a],[1,l+a],[.66,l],[-.66,l],[-1,l+a],[-1,u-a]].map(([k,y])=>[x+k*r,y,z])
 }
 function loft(col,rows){
 const rings=rows.map(section)
 face(col,rings[0]);face(col,rings.at(-1))
 for(let i=1;i<rings.length;i++)connect(col,rings[i-1],rings[i])
 }
 function connect(col,a,b){
 for(let i=0;i<a.length;i++){let j=(i+1)%a.length;face(col,[a[i],a[j],b[j],b[i]])}
 }
 function plate(col,poly,y,d=.06,b=.025,tilt=0){
 let x=0,z=0
 for(let [u,v] of poly){x+=u/poly.length;z+=v/poly.length}
 let ring=(h,k)=>poly.map(([u,v])=>[u+(x-u)*k,h+tilt*u,v+(z-v)*k])
 let a=ring(y-d,0),m=ring(y-Math.min(d*.6,b),0),t=ring(y,.045)
 face(col,a);connect(col,a,m);connect(col,m,t);face(col,t)
 }
 function pad(col,x,y,z,w,h,d){loft(col,[[z-d/2,w/2,y-h/2,y+h/2,x],[z+d/2,w/2,y-h/2,y+h/2,x]])}
 function ring(col,x,y,z,r,s,length,count=16){
 const loop=(radius,Z)=>Array.from({length:count},(_,i)=>[x+radius*Math.cos(i*6.283185/count),y+radius*Math.sin(i*6.283185/count),Z])
 connect(col,loop(r,z),loop(s,z-length))
 }
 // armored keel and dorsal spine
 loft(K,[[-3.3,.49,-.29,.26],[-2,.85,-.48,.4],[.85,.85,-.48,.39],[3.25,.46,-.36,.14],[4.83,.16,-.21,-.045]])
 loft(B,[[-3.12,.46,-.12,.43],[-1.55,.78,-.26,.65],[.03,.78,-.37,.62],[1.45,.68,-.39,.42],[2.8,.53,-.35,.25],[4.48,.26,-.27,.015],[4.88,.15,-.205,-.06]])
 loft(M,[[4.88,.15,-.205,-.06],[4.97,.135,-.195,-.08]])
 pad(K,0,-.135,4.977,.18,.064,.024)
 loft(K,[[-.64,.49,.36,.67],[.18,.61,.38,.79],[1.25,.52,.32,.72],[2.92,.28,.18,.27]])
 loft(G,[[-.42,.44,.56,.8],[.28,.52,.52,1.04],[1.12,.46,.45,.95],[2.69,.26,.25,.34],[2.87,.2,.22,.25]])
 loft(B,[[-1.7,.45,.46,.69],[-.55,.54,.55,.86],[-.26,.49,.58,.87]])
 for(let j=0;j<7;j++)pad(M,0,.56-j*.029,-1.82-j*.16,.62,.07,.09)
 for(let s of [1,-1]){
 sign=s
 
 face(W,[[.308,.262,2.8],[.119,.043,4.36],[.086,.043,4.36],[.194,.262,2.8]])
 face(W,[[.308,.262,2.8],[.194,.262,2.8],[.28,.413,1.6],[.399,.413,1.6]])
 face(A,[[.115,.041,4.38],[.085,.041,4.38],[.063,.003,4.63],[.088,.003,4.63]])
 for(let i=0;i<3;i++)pad(M,.25+i*.021,.102+i*.021,3.86-i*.13,.11,.012,.029)
 plate(W,[[1.68,.99],[1.99,.79],[2.27,-.14],[2.18,-.52],[1.92,-.11]],.287,.05,.01,-.035)
 for(let i=0;i<3;i++)plate(A,[[3.41+i*.11,-1.27],[3.47+i*.11,-1.28],[3.56+i*.11,-1.06],[3.5+i*.11,-1.05]],.243,.03,.01,-.035)
 plate(D,[[2.56,-.44],[2.85,-.54],[2.96,-1.1],[2.6,-1.06]],.242,.016,.01,-.035)
 for(let i=0;i<4;i++)pad(K,2.75,.155,-.65-i*.09,.217,.018,.032)
 face(0x88acde,[[.31,.959,1.11],[.18,.35,2.69],[.2,.35,2.69],[.35,.937,1.11]],false)
 loft(D,[[.18,.145,.03,.61,.62],[1.3,.132,-.17,.48,.65],[2.65,.082,-.19,.216,.5],[3.81,.055,-.175,.06,.34]])
 loft(M,[[.32,.08,-.38,.12,.79],[1.7,.05,-.32,.08,.73],[2.4,.043,-.26,-.023,.59]])
 for(let i=0;i<5;i++)pad(K,.79,.088,1.05+i*.085,.094,.04,.043)
 // continuous wing spar, clipped outer planform, segmented upper skins
 plate(K,[[.54,1.37],[1.55,1.13],[4.46,-.97],[4.48,-1.84],[2.43,-1.57],[1.44,-2.62],[.6,-2.7]],.11,.28,.075,-.03)
 plate(B,[[1.27,1.18],[2.53,.33],[2.59,-1.38],[1.53,-1.97]],.225,.22,.05,-.035)
 plate(W,[[1.42,1.25],[2.69,.36],[3.93,-.67],[3.69,-.85],[2.37,-.13],[1.55,.02]],.26,.17,.045,-.035)
 plate(B,[[2.36,-.14],[2.95,-.46],[3.12,-1.28],[2.39,-1.38]],.235,.16,.036,-.035)
 plate(B,[[2.95,-.46],[3.7,-.86],[4.45,-1.09],[4.39,-1.6],[3.12,-1.28]],.221,.2,.04,-.035)
 plate(H,[[2.71,.33],[4.42,-.95],[4.44,-1.09],[3.72,-.88]],.228,.13,.03,-.035)
 plate(D,[[2.4,-1.4],[3.1,-1.3],[4.38,-1.62],[4.36,-1.85],[2.44,-1.59]],.14,.12,.035,-.035)
 loft(B,[[-1.94,.105,-.18,.06,4.39],[-1,.115,-.15,.13,4.39],[-.8,.09,-.09,.058,4.38]])
 pad(A,4.39,-.02,-.785,.14,.075,.036)
 plate(M,[[1.2,-1.2],[2.1,-1.42],[2.43,-1.68],[1.88,-2.47],[1.33,-2.62]],.08,.31)
 // Belly armor and maintenance access
 plate(D,[[.12,2.58],[.36,2.36],[.65,.72],[.62,-1.9],[.14,-2.94]],-.37,.135)
 plate(M,[[.15,1.51],[.43,1.46],[.49,-.7],[.13,-.95]],-.5,.056)
 for(let i=0;i<6;i++)pad(K,.34,-.56,.46-i*.14,.23,.04,.071)
 plate(D,[[1.62,.82],[4.32,-1.04],[4.29,-1.76],[2.5,-1.51],[1.54,-1.95]],-.16,.07,.025,-.02)
 plate(W,[[2.36,.21],[3.95,-.87],[3.46,-.8],[2.22,-.08]],-.3,.04)
 loft(M,[[-2.6,.37,-.47,-.21,1.21],[-.33,.43,-.55,-.25,1.21],[.94,.32,-.405,-.22,1.19]])
 // split intake box and raised nacelle
 loft(K,[[-3.24,.39,-.39,.35,1.23],[-2.59,.58,-.53,.52,1.23],[-.07,.64,-.48,.43,1.23],[1.27,.48,-.32,.28,1.15]])
 loft(M,[[-3.02,.43,-.35,.39,1.23],[-2.55,.53,-.43,.49,1.23],[-1.61,.58,-.43,.53,1.23]])
 loft(B,[[-1.62,.58,-.28,.57,1.23],[-.86,.61,-.3,.62,1.23],[.34,.59,-.23,.57,1.23],[1.33,.43,-.17,.245,1.16]])
 loft(W,[[-2.02,.51,.14,.57,1.23],[-1.62,.54,.16,.58,1.23]])
 loft(B,[[-2.88,.42,.07,.48,1.23],[-2.04,.5,.08,.55,1.23]])
 loft(K,[[1.31,.416,-.295,.2,1.16],[1.4,.39,-.274,.17,1.16]])
 pad(A,1.27,-.055,1.407,.37,.096,.028)
 pad(0xfff8cb,1.26,-.046,1.429,.29,.04,.024)
 pad(M,.94,-.04,1.422,.07,.25,.04)
 loft(F,[[1.05,.47,-.37,-.28,1.19],[1.48,.394,-.29,-.222,1.14]])
 for(let i=0;i<4;i++){pad(K,1.4,.603,-.46+i*.112,.35,.036,.062);pad(F,1.4,.62,-.45+i*.112,.32,.02,.016)}
 for(let i=0;i<3;i++)pad(A,1.81,.23,-.65+i*.092,.059,.108,.045)
 // outboard equipment sleds
 loft(K,[[-2.82,.19,-.29,.04,2.04],[-2.33,.31,-.31,.166,2.04],[-.11,.27,-.265,.169,2.04],[.5,.19,-.21,.115,2.04]])
 loft(D,[[-2.55,.24,-.08,.208,2.05],[-1.37,.28,-.1,.272,2.05]])
 for(let j=0;j<3;j++)pad(M,2.04,.143,-1.17+.21*j,.48,.2,.15)
 pad(A,2.04,-.058,.507,.23,.05,.03)
 // canted paired vertical tails
 function fin(col,poly,o,b){
 let side=t=>poly.map(([z,y])=>[1.27+y*.26+t,y,z])
 let a=side(o),c=side(o+b);face(col,a);face(col,c);connect(col,a,c)}
 fin(B,[[-.69,.52],[-2.45,1.99],[-2.97,2.08],[-2.75,.53]],-.084,.168)
 fin(D,[[-1.67,.57],[-2.67,1.82],[-2.93,1.87],[-2.77,.57]],.085,.012)
 fin(W,[[-2.26,1.84],[-2.46,2],[-2.99,2.09],[-2.96,1.94]],-.096,.196)
 fin(A,[[-2.23,1.69],[-2.42,1.85],[-2.55,1.86],[-2.36,1.71]],.092,.014)
 loft(H,[[-2.74,.17,.46,.68,1.42],[-1.04,.19,.46,.75,1.42],[-.42,.13,.42,.59,1.42]])
 for(let i=0;i<4;i++)pad(F,1.72,-.26,-1.89-i*.17,.15,.13,.113)
 // Stencilled 01
 function mark(z,y,w,h){fin(W,[[z,y],[z-w,y],[z-w-.87*h,y+h],[z-.87*h,y+h]],.105,.007)}
 mark(-1.84,.89,.21,.04);mark(-2.04,1.12,.21,.04);mark(-1.84,.89,.047,.26);mark(-2.01,.89,.047,.26);mark(-2.135,.89,.054,.27)
 fin(A,[[-1.29,.92],[-1.75,1.31],[-1.9,1.31],[-1.43,.92]],.093,.01)
 for(let j=0;j<4;j++)pad(F,.07+j*.105,.02,-3.315,.062,.23,.07)
 // concentric iris and segmented afterburner
 ring(M,1.23,0,-2.89,.476,.46,.24)
 ring(F,1.23,0,-3.13,.48,.48,.085)
 ring(K,1.23,0,-3.215,.48,.414,.34)
 ring(M,1.23,0,-3.555,.414,.342,0)
 ring(A,1.23,0,-3.555,.342,.294,-.11)
 ring(0xfffbe2,1.23,0,-3.45,.294,0,-.1)
 for(let i=0;i<12;i++){
 let a=i*Math.PI/6
 let v=(r,j,z)=>[1.23+Math.cos(a+j)*r,Math.sin(a+j)*r,z]
 face(i%2?M:F,[v(.492,0,-3.21),v(.492,.42,-3.21),v(.432,.42,-3.53),v(.432,0,-3.53)])}
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('color',new T.Float32BufferAttribute(C,3));geo.computeVertexNormals()
 const mat=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,shininess:32,specular:0x595e75,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})
 mat.onBeforeCompile=q=>q.fragmentShader=q.fragmentShader.replace('#include <opaque_fragment>',`
 float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);
 vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
 float band=smoothstep(.87,.93,dot(ray,normalize(vec3(-.55,.62,-.6))));
 float line=smoothstep(.975,1.,dot(ray,normalize(vec3(.7,.4,-.6))));
 float sky=smoothstep(.13,.19,ray.y);
 outgoingLight*=.84+.19*sky;
 outgoingLight+=rim*vec3(.25,.44,.69)+vec3(.31,.36,.46)*(band*.13+line*.88);
 outgoingLight+=vec3(.055,.094,.16)*sky*max(0.,ray.x)*max(0.,ray.y);
 if(vColor.r<.002&&vColor.b<.03){
 outgoingLight+=vec3(.008,.019,.038)*sky+vec3(.07,.11,.17)*smoothstep(.49,.55,ray.y)*(1.-smoothstep(.58,.65,ray.y));}

 if(vColor.r>.96&&vColor.g<.5)outgoingLight+=vec3(1.,.32,.012);
 #include <opaque_fragment>`)
 ship.add(new T.Mesh(geo,mat))
 const edges=new T.BufferGeometry(); edges.setAttribute('position',new T.Float32BufferAttribute(E,3))
 ship.add(new T.LineSegments(edges,new T.LineBasicMaterial({color:0x050e29,transparent:true,opacity:.115,depthWrite:false})))
 return ship
}
