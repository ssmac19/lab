// Upright rig, Y up, visor forward. Bake each joint's armor into a single vertex-colored mesh.
function buildSuit(T,id,paint){
 const heavy=id===4,blade=id===5,santa=id===6,big=heavy||santa
 const B=santa?0xc82025:[0x1549dc,0xff5e06,0x292d3e][paint],D=santa?0x164c39:[0x122888,0x962504,0x15182a][paint]
 const K=0x101524,M=0x3d495d,F=0x8999ac,W=santa?0xfff3db:0xf2f6ff,A=0xffa018,G=0x060e1e,Y=0xec9f33
 const body=new T.Group(),joints=[],limbs=[],jets=[],packs=[],wings=[]
 const mat=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,shininess:35,specular:0x58647b})
 mat.onBeforeCompile=q=>q.fragmentShader=q.fragmentShader.replace('#include <opaque_fragment>',`
 float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);
 outgoingLight+=rim*vec3(.17,.29,.5);
 if(vColor.r>.99&&vColor.g>.29&&vColor.g<.4)outgoingLight+=vec3(1.,.32,.02);
 if(vColor.r<.003&&vColor.b<.02){
 vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
 outgoingLight+=vec3(.08,.16,.28)*smoothstep(.1,.22,ray.y)+vec3(.22,.26,.35)*smoothstep(.56,.61,ray.y)*(1.-smoothstep(.61,.64,ray.y));}
 #include <opaque_fragment>`)
 function bone(p,x=0,y=0,z=0){
 const g=new T.Group();p.add(g);g.position.set(x,y,z);g.userData={p:[],c:[]};joints.push(g);return g}
 function face(g,color,pts){
 const {p,c}=g.userData,rgb=new T.Color(color).toArray()
 for(let i=2;i<pts.length;i++){p.push(...pts[0],...pts[i-1],...pts[i]);c.push(...rgb,...rgb,...rgb)}
 }
 // Horizontal armor stations: height, radii, center X/Z.
 function skin(g,col,rows,N=10){
 let prev
 for(let [y,w,d,x=0,z=0] of rows){
 let ring=Array.from({length:N},(_,i)=>{let a=(i+.5)*2*Math.PI/N;return [x+w*Math.sin(a),y,z+d*Math.cos(a)]})
 if(prev)for(let i=0;i<N;i++){let j=(i+1)%N;face(g,col,[prev[i],prev[j],ring[j],ring[i]])}
 else face(g,col,ring)
 prev=ring
 }
 face(g,col,prev)}
 function pod(g,c,x,y,z,w,h,d,n=10){
 skin(g,c,[[-.5,.65],[-.32,.96],[.2,1],[.44,.81],[.5,.48]].map(([k,r])=>[y+h*k,w*r,d*r,x,z]),n)}
 function band(g,c,x,y,z,w,h,d,n=12){skin(g,c,[[y-h/2,w,d,x,z],[y+h/2,w,d,x,z]],n)}
 function ball(g,c,x,y,z,w,h,d){
 skin(g,c,Array.from({length:8},(_,i)=>{let a=Math.PI*(i/7-.5);return [y+h*Math.sin(a),w*Math.cos(a),d*Math.cos(a),x,z]}),12)}
 function panel(g,c,s,points,z,depth=.06){
 let front=points.map(([x,y,d=0])=>[x*s,y,z+d]),back=front.map(([x,y,z])=>[x,y,z-depth])
 face(g,c,front);face(g,c,back)
 front.forEach((p,i)=>{let j=(i+1)%front.length;face(g,c,[p,front[j],back[j],back[i]])})}
 const chest=bone(body),head=bone(chest,0,2.28,.04)
 const width=big?1.07:.78
 skin(chest,K,[[-.6,.53,.39],[.02,.48,.35],[1.1,width,.49],[1.75,.68,.39],[2.18,.28,.25]])
 pod(chest,D,0,-.22,0,big?.84:.62,.73,.47)
 for(let j=0;j<4;j++)pod(chest,j%2?M:K,0,.06+.22*j,.09,.54+j*.046,.25,.39)
 skin(chest,B,[[.68,.56,.47],[1.19,width,.66],[1.56,width+.04,.57],[1.78,.56,.39]])
 pod(chest,K,0,1.7,0,.54,.25,.42)
 if(santa){
 ball(chest,B,0,.65,.1,1.1,1.28,.97)
 band(chest,K,0,.04,.11,1.085,.34,.98)
 pod(chest,Y,0,.04,1.05,.28,.4,.085,8);pod(chest,K,0,.04,1.13,.17,.22,.04)
 band(chest,W,0,-.28,.1,1.01,.18,.87)
 ball(head,0xd48559,0,0,.09,.59,.64,.61)
 ball(head,W,0,-.43,.41,.64,.69,.57)
 for(let i=-3;i<=3;i++)ball(head,W,i*.151,-.64+Math.abs(i)*.09,.69,.19,.57-.065*Math.abs(i),.285)
 band(head,K,0,.14,0,.65,.25,.65)
 for(const s of [-1,1]){
 ball(head,Y,.265*s,.115,.574,.322,.254,.176)
 ball(head,G,.265*s,.115,.604,.304,.216,.187)
 ball(head,W,.204*s,-.263,.961,.278,.121,.145)}
 ball(head,0xf39a70,0,-.084,.807,.161,.129,.169)
 skin(head,B,[[.33,.69,.66],[.77,.53,.51,-.09,-.04],[1.02,.34,.39,-.35,-.15],[1.05,.17,.24,-.68,-.19]])
 ball(head,B,-.73,.87,-.2,.25,.24,.25)
 ball(head,W,-.97,.67,-.18,.25,.26,.25)
 for(let i=0;i<15;i++)ball(head,W,.6*Math.sin(i*6.283/15),.42,.59*Math.cos(i*6.283/15),.15,.16,.16)
 }else{
 skin(head,B,[[-.55,.19,.26,0,.15],[-.24,.47,.51],[.18,.54,.6],[.45,.42,.49],[.55,.19,.3]],12)
 skin(head,G,[[-.44,.12,.08,0,.47],[-.12,.385,.24,0,.38],[.21,.49,.257,0,.35],[.3,.42,.14,0,.381]],12)
 for(let s of [-1,1]){
 panel(head,W,s,[[.01,.314],[.16,.322],[.37,.456],[.135,.482]],.52)
 panel(head,B,s,[[.18,-.44],[.38,-.16],[.51,.165],[.55,-.11],[.36,-.4]],.438,.28)
 pod(head,M,.47*s,.01,-.03,.099,.48,.29)
 pod(head,A,.525*s,.02,.003,.064,.22,.172)
 skin(head,D,[[.04,.13,.17,.39*s,-.31],[.32,.12,.19,.44*s,-.39],[blade?.91:.55,.021,.054,.57*s,-.7]])
 }
 pod(chest,M,0,1.226,.608,.2,.32,.095,6)
 pod(chest,A,0,1.24,.704,.104,.14,.025,6)
 }
 for(let s of [-1,1]){
 if(!santa){
 panel(chest,B,s,[[.07,1.05],[.65,.94],[width,1.49],[.43,1.69],[.05,1.48]],.585,.36)
 panel(chest,blade?Y:W,s,[[.13,1.31],[.33,1.34],[width-.02,1.59],[.5,1.63]],.613)
 for(let j=0;j<3;j++)panel(chest,D,s,[[.07,.07+.215*j],[.51,.18+.215*j],[.6,.36+.215*j],[.11,.24+.215*j]],.495)
 }else{
 panel(chest,D,s,[[.48,.24],[.72,.25],[.83,1.49],[.62,1.65]],.852,.47)
 pod(chest,Y,.67*s,1.21,.883,.14,.27,.06)
 }
 const arm=bone(chest,s*(big?1.22:.914),1.45),elbow=bone(arm,0,-1.16),hip=bone(body,s*(big?.5:.367),-.38),shin=bone(hip,0,-1.52)
 limbs.push({arm,elbow,hip,shin,s})
 pod(arm,K,0,-.66,0,.251,1.21,.25)
 pod(arm,B,0,-.1,0,big?.51:.355,.77,big?.51:.384)
 band(arm,big?D:W,0,-.293,0,big?.475:.335,.115,big?.49:.369)
 pod(arm,D,0,-.68,0,big?.337:.256,.51,.28)
 ball(elbow,M,0,0,0,.244,.24,.238)
 let r=heavy?.546:santa?.39:.285
 skin(elbow,B,[[-1.07,r*.79,r*.83],[-.85,r,r],[-.29,r*.95,r],[-.07,r*.61,r*.64]])
 band(elbow,heavy?M:W,0,-.87,0,r*1.015,.158,r*1.025)
 panel(elbow,D,s,[[0,-.78],[r*.6,-.57],[r*.46,-.24],[.02,-.16]],r*.99,.09)
 if(heavy){
 band(elbow,K,0,-1,0,.54,.29,.54);band(elbow,A,0,-1.15,0,.445,.05,.445)
 band(elbow,M,0,-1.18,0,.396,.031,.396)
 for(let j=0;j<10;j++){let a=j*.628;pod(elbow,K,.265*Math.cos(a),-1.22,.265*Math.sin(a),.063,.065,.064)}
 }else{
 pod(elbow,K,0,-1.202,.03,r*.76,.463,r*.865)
 for(let j=-1;j<=1;j++)pod(elbow,D,.09*s,-1.255,j*.107,.134,.24,.071)
 ball(elbow,K,-.09*s,-1.18,.2,.104,.15,.099)}
 let leg=big?.461:.338
 pod(hip,K,0,-.68,0,leg,1.65,leg*1.06)
 skin(hip,B,[[-1.26,leg*.73,leg*.8],[-.74,leg*1.11,leg*1.12],[-.24,leg,leg]])
 panel(hip,santa?D:W,s,[[.06,-1.24],[leg*.75,-.71],[leg*.66,-.39],[.085,-.824]],leg*.99,.105)
 ball(shin,K,0,0,0,.286,.3,.28)
 pod(shin,B,0,-.023,.213,leg*.73,.52,.209)
 skin(shin,B,[[-1.68,leg*.77,.269],[-1.11,leg*.87,.363],[-.53,leg*1.17,.44],[-.21,leg*.87,.315]])
 band(shin,santa?W:D,0,-.4,0,leg*1.153,.144,.425)
 panel(shin,M,s,[[0,-1.6],[leg*.534,-1.32],[leg*.76,-.57],[.036,-.75]],.4,.242)
 panel(shin,A,s,[[.05,-1.3],[.097,-1.2],[.173,-.84],[.115,-.929]],.416,.041)
 pod(shin,santa?K:D,0,-1.66,.126,leg*.988,.535,.548)
 pod(shin,B,0,-1.79,.41,leg*.94,.32,.414)
 band(shin,M,0,-1.952,.188,leg,.107,.58)
 band(shin,A,0,-2.019,0,.212,.068,.212)
 jets.push({node:shin,pos:new T.Vector3(0,-2.05,0)})
 if(big){
 let pack=bone(chest);packs.push(pack)
 let x=.817*s
 band(pack,K,x,1.23,-.626,.485,2.69,.485)
 pod(pack,santa?D:B,x,1.64,-.626,.522,2.31,.52)
 for(let j=0;j<3;j++)band(pack,j===1?A:M,x,2.04+j*.143,-.626,.54,.091,.54)
 band(pack,M,x,.14,-.626,.53,.43,.53);band(pack,A,x,-.095,-.626,.461,.065,.461)
 if(heavy)panel(pack,B,s,[[.61,2.41],[.92,2.53],[1.23,3.22],[1.08,3.19]],-.607,.253)
 }else{
 const fin=bone(chest,s*.53,1.4,-.38)
 wings.push({fin,s})
 if(blade){
 panel(fin,B,s,[[0,-.22],[.49,.08],[1.74,2.48],[1.14,1.88]],0,.22)
 panel(fin,W,s,[[.92,1.073],[1.74,2.48],[1.156,1.825]],.019,.019)
 panel(fin,K,s,[[.07,-.054],[.39,.19],[1.73,-2.16],[1.24,-1.59]],-.02,.237)
 panel(fin,Y,s,[[.16,.07],[.32,.123],[.794,1.12]],.03,.032)
 }else{
 panel(fin,B,s,[[.04,-.046],[.32,.45],[1.962,.014],[2.17,-.244],[1.28,-.153]],0,.467)
 panel(fin,W,s,[[.64,.359],[1.14,.21],[1.623,-.13],[1.31,-.089]],.016)
 panel(fin,A,s,[[1.78,-.046],[2.01,-.096],[2.11,-.197],[1.86,-.126]],.028)
 }
 pod(chest,M,.44*s,.87,-.53,.287,1.62,.26)
 }
 }
 for(let g of joints){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(g.userData.p,3));geo.setAttribute('color',new T.Float32BufferAttribute(g.userData.c,3));geo.computeVertexNormals()
 g.add(new T.Mesh(geo,mat));g.userData={}
 }
 body.userData.jets=jets
 body.userData.pose=(t,flight,boost,roll)=>{
 body.rotation.x=flight*1.57
 chest.rotation.x=-.053+.04*Math.sin(t*2)
 head.rotation.x=-flight*(santa?1.07:1.32)+.074*Math.cos(t*1.82)
 head.rotation.y=(1-flight)*.28*Math.sin(t*.98)
 for(let pack of packs){pack.position.y=-flight*.72;pack.position.z=-.16*flight}
 for(let {fin,s} of wings){
 fin.rotation.y=s*(blade?.34:.15)*flight
 fin.rotation.x=-(blade?.32:.17)*flight
 fin.rotation.z=s*(blade?.18:.12)*Math.sin(t*2.2)*(.25+roll)
 }
 for(let {s,arm,elbow,hip,shin} of limbs){
 const stroke=.5+.5*Math.sin(t*2.64+s*1.57)
 arm.rotation.z=s*((big?.31:.195)+.06*Math.sin(2*t)+flight*(.24+.43*roll-.15*boost))
 arm.rotation.x=-.12+.15*flight+(s===1&&!big?flight*boost*3.01:0)
 elbow.rotation.x=-.23-(1-flight)*(.2+stroke*.51)
 hip.rotation.z=s*(.124+.073*roll)
 hip.rotation.x=-.144-(1-flight)*(.28*stroke+(s===1?.17:0))
 shin.rotation.x=.21+(1-flight)*(.54*stroke+(s===1?.33:0))
 }
 }
 return body
}
