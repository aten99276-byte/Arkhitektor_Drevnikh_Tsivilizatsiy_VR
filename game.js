(() => {
"use strict";
const canvas=document.getElementById("renderCanvas");
const engine=new BABYLON.Engine(canvas,true,{preserveDrawingBuffer:true,stencil:true,antialias:true});
let scene,camera,ground,ghost,slots=[],placed=0,mode="guided",currentStage=0,quizIndex=0,quizScore=0,quizAnswered=false;
const stages=[
 {name:"Подготовка основания",text:"Начните с нижнего ряда. Широкое основание распределяет вес всей постройки.",start:0,end:49},
 {name:"Первый подъём кладки",text:"Укладывайте блоки ровными рядами. Следите, чтобы соседние камни плотно примыкали друг к другу.",start:49,end:85},
 {name:"Формирование ярусов",text:"По мере подъёма каждый следующий ярус становится уже. Так постепенно возникает ступенчатая форма пирамиды.",start:85,end:110},
 {name:"Внутренняя структура",text:"Продолжайте кладку, сохраняя непрерывность и устойчивость массивного каменного ядра.",start:110,end:126},
 {name:"Верхние уровни",text:"Верхние ряды требуют точной подгонки блоков и соблюдения общей геометрии.",start:126,end:136},
 {name:"Вершина",text:"Завершите верхнюю часть учебной модели. Исторически наружную поверхность пирамиды покрывали гладкими облицовочными плитами.",start:136,end:140},
 {name:"Завершение",text:"Осмотрите получившуюся модель и повторите основные принципы кладки.",start:140,end:140}
];
const questions=[
 {q:"Почему основание пирамиды делали широким?",a:["Чтобы распределить вес сооружения","Чтобы внутри было светлее","Чтобы экономить известняк"],correct:0,ex:"Широкое основание помогает передавать огромную нагрузку на грунт."},
 {q:"Как располагали каменные блоки в кладке?",a:["Случайно","Рядами, с перевязкой швов","Только вертикально"],correct:1,ex:"Кладка рядами и смещение швов помогают связать соседние участки стены."},
 {q:"Что происходит с шириной ярусов к вершине учебной пирамиды?",a:["Увеличивается","Не меняется","Уменьшается"],correct:2,ex:"Каждый следующий ярус становится меньше, формируя пирамидальный силуэт."},
 {q:"Какой материал широко использовался при строительстве пирамид Гизы?",a:["Известняк","Пластик","Стеклоблок"],correct:0,ex:"Известняк был одним из основных материалов ядра и облицовки."},
 {q:"Для чего применяли гладкую наружную облицовку?",a:["Для формирования ровной внешней поверхности","Для освещения коридоров","Для хранения инструментов"],correct:0,ex:"Облицовочные плиты создавали более гладкую и завершённую внешнюю поверхность."}
];
const stoneMaterials=[];
function makeMat(name,hex,rough=.94){const m=new BABYLON.StandardMaterial(name,scene);m.diffuseColor=BABYLON.Color3.FromHexString(hex);m.specularColor=new BABYLON.Color3(.08,.07,.05);m.roughness=rough;return m;}
function makeTexture(name,base,seed=1){
 const tex=new BABYLON.DynamicTexture(name,{width:512,height:512},scene,false),ctx=tex.getContext();
 ctx.fillStyle=base;ctx.fillRect(0,0,512,512);
 let x=seed;const rand=()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296;};
 for(let i=0;i<9500;i++){const v=Math.floor(80+rand()*100),a=.035+rand()*.13;ctx.fillStyle=`rgba(${v},${v-8},${v-18},${a})`;const s=1+rand()*3;ctx.fillRect(rand()*512,rand()*512,s,s);}
 ctx.strokeStyle="rgba(70,58,43,.12)";ctx.lineWidth=1;
 for(let i=0;i<16;i++){let px=rand()*512,py=rand()*512;ctx.beginPath();ctx.moveTo(px,py);for(let j=0;j<4;j++){px+=(rand()-.5)*38;py+=(rand()-.5)*28;ctx.lineTo(px,py);}ctx.stroke();}
 tex.update(false);tex.wrapU=tex.wrapV=BABYLON.Texture.WRAP_ADDRESSMODE;return tex;
}
function texturedStone(name,base,seed){
 const m=makeMat(name,"#ffffff");m.diffuseTexture=makeTexture(name+"_surface",base,seed);m.bumpTexture=m.diffuseTexture;m.bumpTexture.level=.12;return m;
}
function makeBox(name,pos,size,material){
 const b=BABYLON.MeshBuilder.CreateBox(name,{width:size[0],height:size[1],depth:size[2]},scene);b.position.copyFrom(pos);b.material=material;return b;
}
function createSky(){
 const sky=BABYLON.MeshBuilder.CreateSphere("sky dome",{diameter:400,segments:24},scene);sky.isPickable=false;sky.infiniteDistance=true;
 const tex=new BABYLON.DynamicTexture("desert sky texture",{width:16,height:512},scene,false),ctx=tex.getContext();
 const grad=ctx.createLinearGradient(0,0,0,512);grad.addColorStop(0,"#627b91");grad.addColorStop(.48,"#c7b99e");grad.addColorStop(1,"#e8c99b");ctx.fillStyle=grad;ctx.fillRect(0,0,16,512);tex.update(false);
 const sm=new BABYLON.StandardMaterial("sky material",scene);sm.backFaceCulling=false;sm.disableLighting=true;sm.emissiveTexture=tex;sm.diffuseColor=new BABYLON.Color3(0,0,0);sky.material=sm;
}
function createDesert(){
 const sand=texturedStone("desert sand","#c4a575",44);
 ground=BABYLON.MeshBuilder.CreateGround("desert floor",{width:240,height:240,subdivisions:2},scene);ground.position.y=-.16;ground.material=sand;ground.checkCollisions=true;ground.receiveShadows=true;
 const duneMat=makeMat("dune sand","#b99564");
 for(let i=0;i<18;i++){
  const d=BABYLON.MeshBuilder.CreateSphere("sand dune "+i,{diameter:1,segments:16},scene);
  d.scaling=new BABYLON.Vector3(7+Math.random()*10,1.1+Math.random()*1.3,4+Math.random()*7);
  d.position.set(-48+Math.random()*96,-.9,-42+Math.random()*30);d.material=duneMat;d.isPickable=false;
 }
 const rockMat=texturedStone("weathered desert rock","#9d896b",92);
 for(let i=0;i<12;i++){const r=BABYLON.MeshBuilder.CreateIcoSphere("desert rock",{radius:1,subdivisions:1},scene);r.scaling.set(1.2+Math.random()*2,.7+Math.random(),1+Math.random()*2);r.position.set(-30+Math.random()*60,-.1,-18-Math.random()*32);r.material=rockMat;r.isPickable=false;}
 // distant pyramid silhouettes
 const distantMat=makeMat("distant limestone","#9e8c70");
 for(let i=0;i<3;i++){const p=BABYLON.MeshBuilder.CreateCylinder("distant pyramid "+i,{height:9+i*2,diameterTop:0,diameterBottom:14+i*2,tessellation:4},scene);p.position.set(-25+i*19,4.4+i,-36-i*2);p.rotation.y=Math.PI/4;p.material=distantMat;p.isPickable=false;}
}
function createArchitecture(){
 const stone=texturedStone("temple limestone","#aa987b",121),wood=makeMat("aged wood","#76583a"),dark=makeMat("dark bronze","#544735");
 // monumental entrance pylons
 for(let i=0;i<2;i++){
  const x=i===0?-7:7;
  const p=makeBox("temple pylon",new BABYLON.Vector3(x,2.5,-5),[2.4,5,1.6],stone);p.rotation.z=i===0?.035:-.035;
  const cap=makeBox("pylon cornice",new BABYLON.Vector3(x,5.1,-5),[2.6,.35,1.8],dark);
 }
 makeBox("temple lintel",new BABYLON.Vector3(0,5.25,-5),[12,.5,1.8],stone);
 // obelisks
 for(let i=0;i<2;i++){const o=BABYLON.MeshBuilder.CreateBox("obelisk base",{width:1.2,height:.5,depth:1.2},scene);o.position.set(i?-10:10,.25,-10);o.material=dark;
 const shaft=BABYLON.MeshBuilder.CreateBox("obelisk shaft",{width:.55,height:5,depth:.55},scene);shaft.position.set(i?-10:10,3,-10);shaft.material=stone;
 const tip=BABYLON.MeshBuilder.CreateCylinder("obelisk pyramidion",{height:.8,diameterTop:0,diameterBottom:.7,tessellation:4},scene);tip.position.set(i?-10:10,5.9,-10);tip.material=dark;}
 // work sled
 const sled=makeBox("wooden hauling sled",new BABYLON.Vector3(7,.28,3),[2.3,.18,1.1],wood);sled.rotation.y=-.25;
 for(let i=0;i<2;i++){const runner=makeBox("sled runner",new BABYLON.Vector3(7,.16,2.55+i*.9),[2.7,.16,.12],dark);runner.rotation.y=-.25;}
 // timber ramp to one side of construction
 const ramp=makeBox("construction ramp",new BABYLON.Vector3(6,1.25,-.2),[2.4,.35,8.5],wood);ramp.rotation.x=-.19;ramp.rotation.z=-.12;
 for(let i=0;i<12;i++){const rail=makeBox("ramp cross timber",new BABYLON.Vector3(6,1.2+i*.04,-4+i*.68),[2.45,.12,.12],dark);rail.rotation.x=-.19;rail.rotation.z=-.12;}
 // ropes / tool station
 const table=makeBox("stonecutters work table",new BABYLON.Vector3(-7,.7,2),[2.6,1.2,1.5],wood);
 for(let i=0;i<2;i++){const leg=makeBox("table leg",new BABYLON.Vector3(-8+i*2,.25,2),[.18,.8,.18],dark);}
 const chisel=BABYLON.MeshBuilder.CreateCylinder("copper chisel",{height:.8,diameter:.08,tessellation:8},scene);chisel.position.set(-7,.95,2);chisel.rotation.z=Math.PI/2;chisel.material=dark;
 const mallet=makeBox("wooden mallet",new BABYLON.Vector3(-6.4,1,2),[.18,.55,.18],wood);
}
function buildScene(){
 scene=new BABYLON.Scene(engine);scene.clearColor=new BABYLON.Color4(.72,.65,.53,1);scene.collisionsEnabled=true;scene.fogMode=BABYLON.Scene.FOGMODE_EXP2;scene.fogDensity=.0025;scene.fogColor=new BABYLON.Color3(.75,.66,.53);
 camera=new BABYLON.UniversalCamera("player",new BABYLON.Vector3(12,3.1,15),scene);camera.setTarget(new BABYLON.Vector3(0,2.4,0));camera.attachControl(canvas,true);camera.speed=.32;camera.angularSensibility=3300;camera.keysUp=[87,38];camera.keysDown=[83,40];camera.keysLeft=[65,37];camera.keysRight=[68,39];camera.applyGravity=true;camera.ellipsoid=new BABYLON.Vector3(.45,.9,.45);camera.checkCollisions=true;
 const hemi=new BABYLON.HemisphericLight("ambient sky",new BABYLON.Vector3(0,1,0),scene);hemi.intensity=.62;hemi.groundColor=new BABYLON.Color3(.42,.32,.2);
 const sun=new BABYLON.DirectionalLight("late afternoon sun",new BABYLON.Vector3(-.65,-1,-.45),scene);sun.position=new BABYLON.Vector3(22,32,20);sun.intensity=2.0;
 const shadows=new BABYLON.ShadowGenerator(2048,sun);shadows.useBlurExponentialShadowMap=true;shadows.blurKernel=24;shadows.setDarkness(.28);
 createSky();createDesert();createArchitecture();
 const platformMat=texturedStone("foundation stone","#96856d",302);
 const platform=makeBox("building foundation",new BABYLON.Vector3(0,.02,0),[10,.32,10],platformMat);platform.checkCollisions=true;platform.receiveShadows=true;shadows.addShadowCaster(platform);
 const blockColors=["#c9baa0","#c3b398","#d2c3a8","#bdae94","#d7c9ae","#b9a98d"];
 blockColors.forEach((c,i)=>stoneMaterials.push(texturedStone("limestone block "+i,c,500+i*17)));
 // 7 stepped courses: 49 + 36 + 25 + 16 + 9 + 4 + 1 = 140 blocks
 let index=0;
 for(let layer=0;layer<7;layer++){
  const side=7-layer,y=.48+layer*.76,spacing=1.02;
  for(let x=0;x<side;x++)for(let z=0;z<side;z++){
   const px=-(side-1)*spacing/2+x*spacing,pz=-(side-1)*spacing/2+z*spacing;
   const position=new BABYLON.Vector3(px,y,pz);
   const target=makeBox("placement guide "+index,position,[.98,.7,.98],makeMat("guide material "+index,"#e6bd78"));
   target.material.wireframe=true;target.material.emissiveColor=new BABYLON.Color3(.5,.28,.08);target.isVisible=false;target.isPickable=false;
   slots.push({position,layer,target,mesh:null,index});index++;
  }
 }
 ghost=makeBox("placement preview",new BABYLON.Vector3(0,.48,0),[.98,.7,.98],makeMat("preview material","#e5bf7e"));
 ghost.visibility=.35;ghost.isPickable=false;
 // Create subtle ground shadows and a few scattered limestone pieces
 const rubbleMat=stoneMaterials[3];
 for(let i=0;i<22;i++){const rubble=makeBox("loose limestone fragment",new BABYLON.Vector3(-9+Math.random()*18,.15,5+Math.random()*7),[.25+Math.random()*.35,.18,.22+Math.random()*.3],rubbleMat);rubble.rotation.y=Math.random()*Math.PI;rubble.isPickable=false;}
 scene.onPointerObservable.add(info=>{if(info.type===BABYLON.PointerEventTypes.POINTERDOWN&&info.event.button===0){placeBlock();}});
 scene.onBeforeRenderObservable.add(()=>updateGhost());
 scene._shadowGenerator=shadows;
 return scene;
}
function nextSlot(){return slots.find(s=>!s.mesh);}
function updateGhost(){
 const s=nextSlot();if(!s){ghost.isVisible=false;return;}
 ghost.isVisible=true;ghost.position.copyFrom(s.position);
}
function placeBlock(){
 const s=nextSlot();if(!s){setStatus("Строительство завершено! Вы возвели учебную модель пирамиды.");return;}
 const mat=stoneMaterials[Math.floor(Math.random()*stoneMaterials.length)];
 const block=makeBox("limestone masonry block "+placed,s.position,[.98,.7,.98],mat);
 block.checkCollisions=true;block.receiveShadows=true;scene._shadowGenerator.addShadowCaster(block);
 // small variation in stone tone and placement gives the masonry a less uniform appearance
 block.position.x+=(Math.random()-.5)*.018;block.position.z+=(Math.random()-.5)*.018;
 s.mesh=block;s.target.isVisible=false;placed++;
 const stageIndex=stages.findIndex(v=>placed>=v.start&&placed<v.end);
 currentStage=stageIndex<0?stages.length-1:stageIndex;
 updateUI();
 if(placed===140)setStatus("Пирамида завершена! Осмотрите кладку, рампу и строительную площадку. Следующий этап проекта — внутренние помещения и разрез сооружения.");
}
function updateUI(){
 document.getElementById("progressLabel").textContent=`Построено: ${placed} / 140`;
 document.getElementById("progressBar").style.width=(placed/140*100)+"%";
 document.getElementById("stageCounter").textContent=`Этап ${Math.min(currentStage+1,7)} из 7`;
 document.getElementById("stageTitle").textContent=placed===140?"Постройка завершена":stages[currentStage].name;
 document.getElementById("stageText").textContent=placed===140?stages[6].text:stages[currentStage].text;
 localStorage.setItem("ancientArchitectProgress",JSON.stringify({placed,mode}));
}
function setStatus(t){document.getElementById("statusText").textContent=t;}
function hint(){
 const s=nextSlot();if(!s){setStatus("Все 140 блоков установлены. Пирамида завершена.");return;}
 setStatus(`Подсказка: следующий блок — ${stages[Math.min(s.layer,5)].name.toLowerCase()}. Он появится в подсвеченном месте.`);
 ghost.visibility=.85;setTimeout(()=>{if(ghost)ghost.visibility=.35;},1100);
}
function reset(){
 slots.forEach(s=>{if(s.mesh){s.mesh.dispose();s.mesh=null;}s.target.isVisible=false;});
 placed=0;currentStage=0;updateUI();setStatus("Площадка очищена. Начните строительство с самого нижнего ряда.");
}
function switchMode(next){
 mode=next;document.getElementById("guidedTab").classList.toggle("active",mode==="guided");document.getElementById("freeTab").classList.toggle("active",mode==="free");
 setStatus(mode==="guided"?"Режим обучения: следуйте этапам и подсказкам.":"Свободный режим: стройте в собственном темпе. Блоки пока устанавливаются последовательно.");
 updateUI();
}
document.getElementById("guidedTab").onclick=()=>switchMode("guided");
document.getElementById("freeTab").onclick=()=>switchMode("free");
document.getElementById("hintButton").onclick=hint;
document.getElementById("resetButton").onclick=reset;
window.addEventListener("keydown",e=>{if(e.key.toLowerCase()==="h")hint();});
const modal=document.getElementById("modal");
function startQuiz(){quizIndex=0;quizScore=0;showQuestion();modal.classList.remove("hidden");}
function showQuestion(){
 quizAnswered=false;const q=questions[quizIndex];
 document.getElementById("questionTitle").textContent=`Вопрос ${quizIndex+1} из ${questions.length}`;
 document.getElementById("questionText").textContent=q.q;
 const fb=document.getElementById("quizFeedback");fb.textContent="";fb.className="quiz-feedback";
 document.getElementById("nextQuestion").classList.add("hidden");document.getElementById("finishQuiz").classList.add("hidden");
 const box=document.getElementById("answers");box.innerHTML="";
 q.a.forEach((a,i)=>{const b=document.createElement("button");b.className="answer";b.textContent=a;b.onclick=()=>answer(i);box.appendChild(b);});
}
function answer(i){
 if(quizAnswered)return;quizAnswered=true;const q=questions[quizIndex],fb=document.getElementById("quizFeedback");
 if(i===q.correct){quizScore++;fb.textContent="Верно! "+q.ex;fb.classList.add("good");}
 else{fb.textContent="Ответ неверный. "+q.ex;fb.classList.add("bad");}
 document.querySelectorAll(".answer").forEach(b=>b.disabled=true);
 if(quizIndex===questions.length-1)document.getElementById("finishQuiz").classList.remove("hidden");
 else document.getElementById("nextQuestion").classList.remove("hidden");
}
document.getElementById("testButton").onclick=startQuiz;
document.getElementById("nextQuestion").onclick=()=>{quizIndex++;showQuestion();};
document.getElementById("finishQuiz").onclick=()=>{
 document.getElementById("questionTitle").textContent="Результат";
 document.getElementById("questionText").textContent=`Ваш результат: ${quizScore} из ${questions.length}.`;
 document.getElementById("answers").innerHTML="";
 document.getElementById("quizFeedback").textContent=quizScore>=4?"Отлично! Вы хорошо усвоили материал.":"Повторите урок и попробуйте ещё раз.";
 document.getElementById("nextQuestion").classList.add("hidden");document.getElementById("finishQuiz").classList.add("hidden");
 localStorage.setItem("ancientArchitectQuiz",String(quizScore));
};
document.getElementById("closeModal").onclick=()=>modal.classList.add("hidden");
document.getElementById("vrButton").onclick=async()=>{
 try{
  if(!navigator.xr){setStatus("WebXR не обнаружен. Откройте опубликованный HTTPS-сайт в Meta Quest Browser.");return;}
  await scene.createDefaultXRExperienceAsync({floorMeshes:[ground],uiOptions:{sessionMode:"immersive-vr"}});
  setStatus("Запрос VR-сеанса отправлен браузеру. Разрешите запуск VR, если появится запрос.");
 }catch(err){console.error(err);setStatus("Не удалось запустить VR. Проверьте HTTPS, совместимый браузер и разрешение на VR.");}
};
scene=buildScene();updateUI();engine.runRenderLoop(()=>scene.render());window.addEventListener("resize",()=>engine.resize());
})();
