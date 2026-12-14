/* PERF3D: the poster (<img data-poster>) shows the same bowl at once; three.js only starts after load + idle,
   when the hero is near the viewport and the device is not weak; startup is split into small steps; the live
   canvas fades in over the poster after its first frame. Heavy procedural textures are baked to tex-*.webp. */
const host=document.getElementById('bowl'),html=document.documentElement;
const tick=()=>new Promise(r=>setTimeout(r));
const weak=(()=>{const n=navigator,c=n.connection;return !!((c&&c.saveData)||(n.deviceMemory&&n.deviceMemory<=2)||(n.hardwareConcurrency&&n.hardwareConcurrency<=2))})();
let glOK=false;if(!weak){try{const t=document.createElement('canvas');glOK=!!(t.getContext('webgl2')||t.getContext('webgl'))}catch(e){}}
if(!glOK){html.dataset.three='poster';host.classList.add('nogl')}
else try{
  if(document.readyState!=='complete')await new Promise(r=>addEventListener('load',r,{once:true}));
  await new Promise(r=>'requestIdleCallback' in window?requestIdleCallback(r,{timeout:1200}):setTimeout(r,300));
  await new Promise(r=>{const io=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){io.disconnect();r()}},{rootMargin:'300px 0px'});io.observe(host)});
  const THREE=await import('three');await tick();
  const {RoomEnvironment}=await import('three/addons/environments/RoomEnvironment.js');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const texL=new THREE.TextureLoader(),texP=n=>texL.loadAsync(new URL('tex-'+n+'.webp',location.href).href);
  const pHam=texP('hammered'),pWood=texP('walnut');
  const r=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
  r.setPixelRatio(Math.min(devicePixelRatio,matchMedia('(max-width:600px)').matches?1.25:1.5));
  r.outputColorSpace=THREE.SRGBColorSpace;
  r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.25;
  r.domElement.style.opacity='0';
  // wait for the GPU without blocking the page: a fence polled between tasks (WebGL1: one tiny readPixels)
  const gl=r.getContext(),px=new Uint8Array(4);
  const gpuIdle=async()=>{if(!gl.fenceSync){gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return}
    const f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
    while(gl.getSyncParameter(f,gl.SYNC_STATUS)!==gl.SIGNALED)await new Promise(q=>setTimeout(q,20));gl.deleteSync(f)};
  host.appendChild(r.domElement);
  await tick();
  const scene=new THREE.Scene();
  const pm=new THREE.PMREMGenerator(r);pm._setSize=function(){THREE.PMREMGenerator.prototype._setSize.call(this,128)}; // 128 px cube: looks the same here, 4x less GPU work than the default 256
  const envScene=new RoomEnvironment();
  // warm light bouncing off the counter, so the lower, hammered half of the bowl picks up bright rims
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(10,6),new THREE.MeshBasicMaterial({color:new THREE.Color(.2,.12,.06),side:THREE.DoubleSide}));panel.position.set(0,-.7,2);panel.rotation.x=-Math.PI/2;envScene.add(panel);
  const envRT=pm.fromScene(envScene,0.03);scene.environment=envRT.texture;
  pm.dispose();envScene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
  await gpuIdle();
  const cam=new THREE.PerspectiveCamera(26,1,.1,60);
  const key=new THREE.DirectionalLight(0xfff0dc,2.6);key.position.set(-3,5,4);scene.add(key);
  const rim=new THREE.DirectionalLight(0xffc79a,1.4);rim.position.set(4,3,-3.5);scene.add(rim);
  const fill=new THREE.DirectionalLight(0xffe6cc,1.1);fill.position.set(1.5,1.2,6);scene.add(fill);
  const low=new THREE.PointLight(0xffc08a,10,9,1.6);low.position.set(-.6,.35,3.2);scene.add(low);
  const low2=new THREE.PointLight(0xffd2a8,7,8,1.6);low2.position.set(1.4,.2,2.4);scene.add(low2);

  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const V=(x,y)=>new THREE.Vector2(x,y);

  /* hammered copper: many fine, round, shallow hammer blows; overlapping cups leave soft bright rims (normal map baked to tex-hammered.webp).
     The random sequence is advanced exactly as the old in-page generator did (3600 blows x 5 draws), so the lather, bubbles and fibres stay identical. */
  for(let n=0;n<3600*5;n++)rnd();
  const nTex=await pHam;nTex.wrapS=nTex.wrapT=THREE.RepeatWrapping;nTex.anisotropy=8;
nTex.repeat.set(5,1.25);
  const nTin=nTex.clone();nTin.repeat.set(4,1);nTin.needsUpdate=true;
  const copper=new THREE.MeshPhysicalMaterial({color:0xeb9d6c,metalness:1,roughness:.25,envMapIntensity:2.1,normalMap:nTex,normalScale:new THREE.Vector2(.8,.8),clearcoat:.35,clearcoatRoughness:.3});
  // fade the hammer dents out towards the silhouette, so grazing angles don't flicker into dark flecks
  copper.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{float gz=smoothstep(.06,.5,abs(dot(nonPerturbedNormal,normalize(vViewPosition))));normal=normalize(mix(nonPerturbedNormal,normal,gz));}')};
  const copperPlain=new THREE.MeshStandardMaterial({color:0xe8996a,metalness:1,roughness:.24,envMapIntensity:1.5});
  const tin=new THREE.MeshStandardMaterial({color:0xdadedd,metalness:1,roughness:.3,normalMap:nTin,normalScale:new THREE.Vector2(.6,.6),side:THREE.DoubleSide});

  const bowl=new THREE.Group();
  const outer=[V(.001,0),V(.52,0),V(.56,.02),V(.58,.07),V(.66,.09),V(.9,.22),V(1.1,.42),V(1.22,.66),V(1.3,.88),V(1.36,.98),V(1.39,1.03),V(1.37,1.075),V(1.32,1.08),V(1.28,1.04)];
  const inner=[V(1.28,1.04),V(1.23,.93),V(1.13,.67),V(.96,.43),V(.71,.26),V(.36,.18),V(.001,.16)];
  bowl.add(new THREE.Mesh(new THREE.LatheGeometry(outer,180),copper));
  bowl.add(new THREE.Mesh(new THREE.LatheGeometry(inner,180),tin));
  // rolled rim bead
  const bead=new THREE.Mesh(new THREE.TorusGeometry(1.36,.035,16,180),copperPlain);bead.rotation.x=Math.PI/2;bead.position.y=1.05;bowl.add(bead);

  // riveted lug: a bevelled shield plate following the wall, with a hanging ring
  const sh=new THREE.Shape();
  sh.moveTo(-.17,.12);sh.quadraticCurveTo(0,.17,.17,.12);sh.quadraticCurveTo(.15,-.02,.07,-.1);sh.quadraticCurveTo(0,-.19,-.07,-.1);sh.quadraticCurveTo(-.15,-.02,-.17,.12);
  const hole=new THREE.Path();hole.absarc(0,-.09,.032,0,Math.PI*2,true);sh.holes.push(hole);
  const lugGeo=new THREE.ExtrudeGeometry(sh,{depth:.012,bevelEnabled:true,bevelThickness:.014,bevelSize:.014,bevelSegments:4,curveSegments:24});
  const la=2.45,lug=new THREE.Group();
  lug.position.set(Math.cos(la)*1.335,.93,Math.sin(la)*1.335);lug.rotation.y=Math.PI/2-la;lug.rotateX(-.36);
  lug.add(new THREE.Mesh(lugGeo,copperPlain));
  for(const x of[-.08,.08]){const rv=new THREE.Mesh(new THREE.SphereGeometry(.024,20,14),copperPlain);rv.scale.z=.6;rv.position.set(x,.06,.03);lug.add(rv)}
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.13,.02,20,72),copperPlain);ring.position.set(0,-.2,.05);ring.rotation.x=.25;lug.add(ring);
  bowl.add(lug);

  await tick();
  /* lather: a soft, low cushion of foam with a few rounded swells, settled in the bowl; one soft irregular sheet spills over the rim */
  const foamM=new THREE.MeshPhysicalMaterial({color:0xe2dbcf,roughness:.72,envMapIntensity:.65,sheen:.35,sheenRoughness:.6,sheenColor:new THREE.Color(0xfff6ea),clearcoat:.12,clearcoatRoughness:.55});
  const bumps=[];for(let i=0;i<26;i++){const th=rnd()*6.283,ph=rnd()*1.1;bumps.push([Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th),.03+rnd()*.05,.22+rnd()*.2])}
  for(const [th,ph,amp,w] of [[.5,.2,.55,.42],[2.4,.5,.4,.38],[4.1,.45,.35,.36],[5.5,.7,.28,.32],[1.3,.85,.22,.3]])bumps.push([Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th),amp,w]);
  const dg=new THREE.SphereGeometry(1,160,64),dp=dg.attributes.position,v=new THREE.Vector3();
  for(let i=0;i<dp.count;i++){v.fromBufferAttribute(dp,i);let d=1+.03*Math.sin(11*v.x+3)*Math.cos(9*v.z)+.018*Math.sin(19*v.z-13*v.x)+.01*Math.sin(29*v.x+23*v.z);
    let bump=0;for(const [bx,by,bz,amp,w] of bumps){const dd=(v.x-bx)**2+(v.y-by)**2+(v.z-bz)**2;bump+=amp*Math.exp(-dd/(w*w))}
    const up=Math.max(0,v.y);d=1+(d-1)*up+Math.min(.75,bump*up);
    v.set(v.x*(1+(d-1)*.06),v.y*d,v.z*(1+(d-1)*.06));dp.setXYZ(i,v.x,v.y,v.z)}
  dg.computeVertexNormals();
  const dome=new THREE.Mesh(dg,foamM);dome.scale.set(1.27,.28,1.27);dome.position.y=1.0;bowl.add(dome);
  // rounded soft peak (used for the lather on the brush)
  function peakGeo(h,rad){
    const pts=[];for(let i=0;i<=24;i++){const t=i/24;pts.push(V(Math.max(.002,rad*Math.sqrt(Math.max(0,1-t*t))*(1+.12*Math.sin(t*3.14))),h*t))}
    return new THREE.LatheGeometry(pts,48);
  }
  // one soft, irregular sheet of foam slipping over the right rim
  {const sg=new THREE.SphereGeometry(1,64,32),sp=sg.attributes.position,w=new THREE.Vector3();
    for(let i=0;i<sp.count;i++){w.fromBufferAttribute(sp,i);const n=1+.12*Math.sin(5*w.x+1.3)*Math.cos(4*w.z)+.06*Math.sin(9*w.z+2*w.x);
      const droop=w.x>0?-.9*w.x*w.x:0;sp.setXYZ(i,w.x*n,w.y*n+droop,w.z*n)}
    sg.computeVertexNormals();
    const sheet=new THREE.Mesh(sg,foamM),sa=.45;sheet.scale.set(.2,.05,.36);
    sheet.position.set(Math.cos(sa)*1.31,1.05,Math.sin(sa)*1.31);sheet.rotation.set(0,-sa,-.45);bowl.add(sheet)}
  const bubM=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.04,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:2.2,transparent:true,opacity:.7});
  const domeY=(x,z)=>{const rr=Math.hypot(x,z)/1.27;return 1.0+.28*Math.sqrt(Math.max(0,1-rr*rr))};
  for(let i=0;i<34;i++){const a=rnd()*6.283,rd=.15+Math.sqrt(rnd())*1.0,b=new THREE.Mesh(new THREE.SphereGeometry(.012+Math.pow(rnd(),2)*.045,24,16),bubM);
    const x=Math.cos(a)*rd,z=Math.sin(a)*rd;b.position.set(x,domeY(x,z)+.02,z);bowl.add(b)}

  await tick();
  /* badger shaving brush, standing beside the bowl */
  const brush=new THREE.Group();
  // lacquered walnut handle
  for(let n=0;n<900*4+14*3;n++)rnd(); // same draws as the old in-page walnut generator (baked to tex-walnut.webp)
  const wTex=await pWood;wTex.colorSpace=THREE.SRGBColorSpace;wTex.wrapS=wTex.wrapT=THREE.RepeatWrapping;wTex.repeat.set(2,1);
  const wood=new THREE.MeshPhysicalMaterial({map:wTex,roughness:.5,clearcoat:.35,clearcoatRoughness:.35});
  const handlePts=[V(.001,0),V(.27,0),V(.29,.03),V(.27,.08),V(.21,.14),V(.18,.26),V(.2,.38),V(.24,.48),V(.225,.53),V(.24,.57),V(.001,.57)];
  brush.add(new THREE.Mesh(new THREE.LatheGeometry(handlePts,96),wood));
  const collar=new THREE.Mesh(new THREE.CylinderGeometry(.235,.245,.07,72),copperPlain);collar.position.y=.6;brush.add(collar);
  // knot: fan-shaped bulb with clumped fibre ridges and badger banding
  const kp=[V(.2,0),V(.23,.06),V(.29,.18),V(.36,.33),V(.41,.47),V(.43,.58),V(.41,.67),V(.35,.75),V(.25,.81),V(.13,.845),V(.001,.855)];
  const kg=new THREE.LatheGeometry(kp,220,0,Math.PI*2),kpos=kg.attributes.position,col=[];
  const cDark=new THREE.Color(0x2a211b),cGrey=new THREE.Color(0xa0978a),cBand=new THREE.Color(0x3a322b),cTip=new THREE.Color(0xf6f2ea),tmp=new THREE.Color();
  const band=t=>{ // 0 base .. 1 crown
    if(t<.3)return tmp.copy(cDark);
    if(t<.42)return tmp.copy(cDark).lerp(cGrey,(t-.3)/.12);
    if(t<.58)return tmp.copy(cGrey);
    if(t<.65)return tmp.copy(cGrey).lerp(cBand,(t-.58)/.07);
    if(t<.76)return tmp.copy(cBand);
    if(t<.84)return tmp.copy(cBand).lerp(cTip,(t-.76)/.08);
    return tmp.copy(cTip)};
  for(let i=0;i<kpos.count;i++){
    const x=kpos.getX(i),y=kpos.getY(i),z=kpos.getZ(i),a=Math.atan2(z,x),t=y/.855;
    const clump=.045*Math.sin(a*37+y*9)+.03*Math.sin(a*83-y*21)+.02*Math.sin(a*151);
    const k=1+clump*Math.min(1,t*2.2);kpos.setXYZ(i,x*k,y+clump*.25*t*t,z*k);
    band(t);col.push(tmp.r,tmp.g,tmp.b)}
  kg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));kg.computeVertexNormals();
  const hairM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0});
  const knot=new THREE.Mesh(kg,hairM);knot.position.y=.62;brush.add(knot);
  await tick();
  // loose splayed fibres (instanced), coloured by height on the knot
  const NF=1300,fg=new THREE.CylinderGeometry(.002,.0045,1,5,1,false);fg.translate(0,.5,0);
  const fibres=new THREE.InstancedMesh(fg,new THREE.MeshStandardMaterial({roughness:.8,metalness:0}),NF);
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),dir=new THREE.Vector3(),pos=new THREE.Vector3(),scl=new THREE.Vector3();
  const prof=t=>{const f=t*(kp.length-1),i=Math.min(kp.length-2,Math.floor(f)),u=f-i;return[kp[i].x+(kp[i+1].x-kp[i].x)*u,kp[i].y+(kp[i+1].y-kp[i].y)*u,kp[i+1].x-kp[i].x,kp[i+1].y-kp[i].y]};
  for(let i=0;i<NF;i++){
    const t=.35+Math.pow(rnd(),.6)*.63,a=rnd()*6.283,[pr,py,dr,dy]=prof(t);
    const nl=Math.hypot(dr,dy),nR=dy/nl,nY=-dr/nl; // outward profile normal
    pos.set(Math.cos(a)*pr*.92,.62+py*.95,Math.sin(a)*pr*.92);
    dir.set(Math.cos(a)*nR*.75,nY*.75+.45,Math.sin(a)*nR*.75).add(new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(.55)).normalize();
    q.setFromUnitVectors(up,dir);scl.set(1,.035+rnd()*.07,1);m4.compose(pos,q,scl);fibres.setMatrixAt(i,m4);
    const tt=Math.min(1,(py+.04)/.855);band(tt);fibres.setColorAt(i,tmp)}
  brush.add(fibres);
  // lather clinging to the tips
  const lp=[[0,.86,0,.13],[.12,.83,.08,.09],[-.13,.82,.05,.08],[.05,.84,-.13,.08],[-.06,.8,.18,.07],[.2,.76,-.04,.06],[-.22,.74,-.1,.055]];
  for(const [x,y,z,s] of lp){const b=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),foamM);b.scale.set(s*1.3,s*.8,s*1.3);b.position.set(x,.62+y,z);brush.add(b)}
  const cap=new THREE.Mesh(peakGeo(.1,.12),foamM);cap.position.set(.02,.62+.9,0);brush.add(cap);
  for(let i=0;i<10;i++){const a=rnd()*6.283,b=new THREE.Mesh(new THREE.SphereGeometry(.012+rnd()*.016,20,14),bubM);b.position.set(Math.cos(a)*.16,.62+.88+rnd()*.05,Math.sin(a)*.16);brush.add(b)}
  brush.scale.setScalar(1.12);brush.position.set(2.05,0,.35);brush.rotation.set(0,.6,-.05);

  await tick();
  /* soft contact shadows */
  function shadowTex(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
    const gr=g.createRadialGradient(128,128,6,128,128,128);gr.addColorStop(0,'rgba(20,8,2,.6)');gr.addColorStop(.5,'rgba(20,8,2,.25)');gr.addColorStop(1,'rgba(20,8,2,0)');g.fillStyle=gr;g.fillRect(0,0,256,256);return new THREE.CanvasTexture(c)}
  const sTex=shadowTex();
  const mkShadow=(w,d,x,z)=>{const s=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map:sTex,transparent:true,depthWrite:false}));s.rotation.x=-Math.PI/2;s.position.set(x,.003,z);return s};

  const rig=new THREE.Group();rig.add(bowl,brush,mkShadow(3.5,3.3,0,0),mkShadow(1.15,1.15,2.05,.35));
  rig.position.x=-.3;scene.add(rig);

  const pose=t=>{const sc=Math.min(1,scrollY/900);rig.rotation.y=Math.sin(t*.3)*.2-sc*.35+.05;bowl.position.y=0};
  const target=new THREE.Vector3(.3,.8,0),camDir=new THREE.Vector3(0,2.3,6).normalize(),probe=new THREE.Vector3();
  function size(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;r.setSize(w,h,false);cam.aspect=w/h;cam.clearViewOffset();
    const half=Math.tan(THREE.MathUtils.degToRad(cam.fov/2));const d=Math.max(1.25/half,2.75/(half*cam.aspect));
    cam.position.copy(target).addScaledVector(camDir,d);cam.lookAt(target);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    // put the counter line (y=0 under the bowl) at 88% of the canvas height
    probe.set(.3,0,.9).project(cam);const shift=(probe.y+.74)*h/2;cam.setViewOffset(w,h,0,-shift,w,h);cam.updateProjectionMatrix()}
  size();addEventListener('resize',size);
  await tick();
  // compile the shaders off the main thread where possible, then draw the first frame under the poster
  pose(0);
  if(gl.getExtension('KHR_parallel_shader_compile')&&r.compileAsync)await r.compileAsync(scene,cam);
  // without that extension the first use of each program waits for its link: do one material per task
  const meshes=[];scene.traverse(o=>{if(o.isMesh)meshes.push(o)});
  for(const mt of new Set(meshes.map(m=>m.material))){for(const m of meshes)m.visible=m.material===mt;r.render(scene,cam);await gpuIdle()}
  for(const m of meshes)m.visible=true;
  r.render(scene,cam);
  await gpuIdle();
  await new Promise(q=>requestAnimationFrame(()=>requestAnimationFrame(q)));
  // fade the live canvas in over the poster, then hide the poster
  const cvs=r.domElement,post=host.querySelector('img[data-poster]');
  cvs.style.transition='opacity .4s ease';cvs.style.opacity='1';
  html.dataset.three='ready';host.classList.add('ready');
  setTimeout(()=>{if(post)post.style.visibility='hidden'},450);
  // the live bowl holds the poster's pose until the visitor scrolls, moves the pointer or touches; then it sways for 6 s and rests again
  let vis=true,wake=()=>{},seen=false;new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis&&seen)wake();seen=true}).observe(host);
  const clock=new THREE.Clock();
  let until=0,running=false,at=0;
  // frame pacing: draw a new frame only when the GPU has finished the previous one (a slow GPU lowers the frame rate instead of blocking the page)
  let fence=null;const gpuBusy=()=>{if(!fence)return false;if(gl.getSyncParameter(fence,gl.SYNC_STATUS)!==gl.SIGNALED)return true;gl.deleteSync(fence);fence=null;return false};
  const loop=()=>{if(!vis||performance.now()>until){r.setAnimationLoop(null);running=false;return}const dt=Math.min(.05,clock.getDelta());at+=dt;if(gpuBusy())return;pose(at);r.render(scene,cam);if(gl.fenceSync){fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush()}};
  if(reduce){addEventListener('resize',()=>{pose(0);r.render(scene,cam)})}
  else{wake=()=>{until=performance.now()+6000;if(!running&&vis){running=true;clock.getDelta();r.setAnimationLoop(loop)}};for(const ev of['scroll','pointermove','touchstart','resize'])addEventListener(ev,wake,{passive:true})}
}catch(e){html.dataset.three='poster';host.classList.add('nogl');const c=host.querySelector('canvas');if(c)c.remove()}
