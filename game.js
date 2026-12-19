(() => {
"use strict";
const canvas=document.getElementById("renderCanvas");
const engine=new BABYLON.Engine(canvas,true,{preserveDrawingBuffer:true,stencil:true,antialias:true});
let scene,camera,ground,ghost,slots=[],placed=0,mode="guided",currentStage=0,quizIndex=0,quizScore=0,quizAnswered=false;
const total=55;
const stages=[
 {name:"Основание пирамиды",text:"Начните с нижнего ряда. Широкое ровное основание распределяет вес всей постройки.",start:0,end:25},
 {name:"Второй ярус",text:"Следующий ряд немного уже основания. Каменные блоки укладываются плотно, чтобы передавать нагрузку вниз.",start:25,end:41},
 {name:"Третий ярус",text:"По мере подъёма площадь каждого яруса уменьшается, формируя характерный силуэт пирамиды.",start:41,end:50},
 {name:"Верхние ряды",text:"Продолжайте кладку, сохраняя устойчивость и симметрию сооружения.",start:50,end:54},
 {name:"Вершина",text:"Последний блок завершает учебную модель пирамиды. В реальности внешняя поверхность была облицована гладким камнем.",start:54,end:55}
];
const questions=[
 {q:"Почему основание пирамиды делали широким?",a:["Чтобы распределить вес сооружения","Чтобы внутри было светлее","Чтобы экономить известняк"],correct:0,ex:"Широкое основание помогает передавать огромную нагрузку на грунт."},
 {q:"Как укладывали каменные блоки в учебной модели?",a:["Случайно","Рядами, один над другим","Только вертикально"],correct:1,ex:"Кладка рядами формирует устойчивую массу сооружения."},
 {q:"Что происходит с шириной ярусов к вершине пирамиды?",a:["Увеличивается","Не меняется","Уменьшается"],correct:2,ex:"Каждый следующий ярус становится меньше, создавая пирамидальную форму."},
 {q:"Какой камень широко использовался в строительстве пирамид?",a:["Известняк","Гранитная плитка современного типа","Пластик"],correct:0,ex:"Известняк был одним из основных строительных материалов."},
 {q:"Для чего нужна наружная облицовка?",a:["Для украшения и защиты поверхности","Для освещения коридоров","Для хранения инструментов"],correct:0,ex:"Гладкая облицовка формировала внешний вид пирамиды и защищала кладку."}
];
function mat(name,color,rough=.9){const m=new BABYLON.StandardMaterial(name,scene);m.diffuseColor=BABYLON.Color3.FromHexString(color);m.specularColor=new BABYLON.Color3(.12,.12,.12);m.roughness=rough;return m;}
function makeBox(name,pos,size,material){const b=BABYLON.MeshBuilder.CreateBox(name,{width:size[0],height:size[1],depth:size[2]},scene);b.position.copyFrom(pos);b.material=material;return b;}
function buildScene(){
 scene=new BABYLON.Scene(engine);scene.clearColor=new BABYLON.Color4(.68,.62,.51,1);
 camera=new BABYLON.UniversalCamera("player",new BABYLON.Vector3(9,4,12),scene);camera.setTarget(new BABYLON.Vector3(0,2,0));camera.attachControl(canvas,true);camera.speed=.28;camera.angularSensibility=3500;camera.keysUp=[87,38];camera.keysDown=[83,40];camera.keysLeft=[65,37];camera.keysRight=[68,39];camera.applyGravity=true;camera.ellipsoid=new BABYLON.Vector3(.45,.9,.45);scene.gravity=new BABYLON.Vector3(0,-.25,0);scene.collisionsEnabled=true;
 const hemi=new BABYLON.HemisphericLight("sky",new BABYLON.Vector3(0,1,0),scene);hemi.intensity=.82;
 const sun=new BABYLON.DirectionalLight("sun",new BABYLON.Vector3(-.6,-1,-.35),scene);sun.position=new BABYLON.Vector3(12,20,10);sun.intensity=1.15;
 const sand=mat("sand","#b99b6d"),stone=mat("limestone","#c7b99d"),dark=mat("dark stone","#8e806a"),gold=mat("gold","#b88b4d");
 ground=BABYLON.MeshBuilder.CreateGround("desert",{width:100,height:100,subdivisions:2},scene);ground.position.y=-.08;ground.material=sand;ground.checkCollisions=true;
 const platform=makeBox("building platform",new BABYLON.Vector3(0,.05,0),[9,.25,9],dark);platform.checkCollisions=true;
 // Distant desert silhouettes
 for(let i=0;i<9;i++){const dune=BABYLON.MeshBuilder.CreateSphere("dune"+i,{diameter:1,segments:12},scene);dune.scaling=new BABYLON.Vector3(7+Math.random()*5,1.1,3+Math.random()*3);dune.position.set(-25+i*7,-.4,-22-Math.random()*8);dune.material=sand;}
 // Background finished pyramid for scale and atmosphere
 const bg=BABYLON.MeshBuilder.CreateCylinder("distant pyramid",{height:8,diameterTop:0,diameterBottom:12,tessellation:4},scene);bg.position.set(-17,4,-22);bg.rotation.y=Math.PI/4;bg.material=stone;
 // Construction grid and blocks
 const blockMat=mat("block","#d2c3a6"),targetMat=mat("target","#e8c77d");
 let index=0;
 for(let layer=0;layer<5;layer++){
   const side=5-layer;
   const y=.55+layer*.92;
   for(let x=0;x<side;x++)for(let z=0;z<side;z++){
     const px=-(side-1)*.575+x*1.15,pz=-(side-1)*.575+z*1.15;
     const position=new BABYLON.Vector3(px,y,pz);
     const target=makeBox("target_"+index,position,[1.08,.84,1.08],targetMat);
     target.isVisible=false;target.isPickable=false;
     slots.push({position,layer,target,mesh:null,index});
     index++;
   }
 }
 // Small Egyptian-style gate and columns
 const colMat=mat("temple stone","#9f8c70");
 for(let i=0;i<2;i++){const c=BABYLON.MeshBuilder.CreateCylinder("gate column",{height:4,diameter:1,tessellation:16},scene);c.position.set(i? -5:5,2,-3);c.material=colMat;}
 const lintel=makeBox("gate lintel",new BABYLON.Vector3(0,4,-3),[11,.6,1.1],colMat);
 // Workbench and sample tools
 makeBox("workbench",new BABYLON.Vector3(6,.65,1),[2.5,1.1,1.5],dark);
 const sample=makeBox("sample block",new BABYLON.Vector3(6,1.35,1),[1.05,.85,1.05],blockMat);sample.isPickable=false;
 ghost=makeBox("placement preview",new BABYLON.Vector3(0,.5,0),[1.08,.84,1.08],mat("preview","#edcb83",.6));ghost.isPickable=false;ghost.visibility=.43;
 scene.onPointerObservable.add(info=>{if(info.type===BABYLON.PointerEventTypes.POINTERDOWN&&info.event.button===0){placeBlock();}});
 scene.onBeforeRenderObservable.add(()=>updateGhost());
 return scene;
}
function nextSlot(){return slots.find(s=>!s.mesh);}
function updateGhost(){const s=nextSlot();if(!s){ghost.isVisible=false;return;}ghost.isVisible=true;ghost.position.copyFrom(s.position);ghost.material.diffuseColor=mode==="guided"?new BABYLON.Color3(.95,.72,.32):new BABYLON.Color3(.42,.78,.68);}
function placeBlock(){
 const s=nextSlot();if(!s){setStatus("Пирамида построена! Отличная работа.");return;}
 if(mode==="guided"&&placed<stages[currentStage].start){return;}
 const block=makeBox("limestone_block_"+placed,s.position,[1.08,.84,1.08],mat("stone_"+placed,placed%4===0?"#c2b398":"#d0c1a5"));
 block.checkCollisions=true;s.mesh=block;s.target.isVisible=false;placed++;
 const st=stages.findIndex((v)=>placed>=v.start&&placed<v.end);currentStage=Math.max(0,st);
 updateUI();if(placed===total){setStatus("Пирамида завершена! Теперь можно осмотреть её снаружи и изучить этапы строительства.");}
}
function updateUI(){document.getElementById("progressLabel").textContent=`Построено: ${placed} / ${total}`;document.getElementById("progressBar").style.width=(placed/total*100)+"%";document.getElementById("stageCounter").textContent=`Этап ${Math.min(currentStage+1,5)} из 5`;document.getElementById("stageTitle").textContent=placed===total?"Постройка завершена":stages[currentStage].name;document.getElementById("stageText").textContent=placed===total?"Вы самостоятельно завершили учебную модель Великой пирамиды.":stages[currentStage].text;localStorage.setItem("ancientArchitectProgress",JSON.stringify({placed,mode}));}
function setStatus(t){document.getElementById("statusText").textContent=t;}
function hint(){const s=nextSlot();if(!s){setStatus("Все блоки установлены. Пирамида завершена.");return;}setStatus(`Подсказка: следующий блок относится к ${stages[Math.min(s.layer,4)].name.toLowerCase()}. Установите его в подсвеченное место.`);ghost.visibility=.85;setTimeout(()=>{if(ghost)ghost.visibility=.43;},1200);}
function reset(){slots.forEach(s=>{if(s.mesh){s.mesh.dispose();s.mesh=null;}s.target.isVisible=false;});placed=0;currentStage=0;updateUI();setStatus("Строительная площадка очищена. Начните с основания.");}
function switchMode(next){mode=next;document.getElementById("guidedTab").classList.toggle("active",mode==="guided");document.getElementById("freeTab").classList.toggle("active",mode==="free");setStatus(mode==="guided"?"Режим обучения: следуйте этапам и подсказкам.":"Свободный режим: стройте в своём темпе. Подсказки доступны по запросу.");updateUI();}
document.getElementById("guidedTab").onclick=()=>switchMode("guided");document.getElementById("freeTab").onclick=()=>switchMode("free");document.getElementById("hintButton").onclick=hint;document.getElementById("resetButton").onclick=reset;
window.addEventListener("keydown",e=>{if(e.key.toLowerCase()==="h")hint();});
const modal=document.getElementById("modal");
function startQuiz(){quizIndex=0;quizScore=0;showQuestion();modal.classList.remove("hidden");}
function showQuestion(){quizAnswered=false;const q=questions[quizIndex];document.getElementById("questionTitle").textContent=`Вопрос ${quizIndex+1} из ${questions.length}`;document.getElementById("questionText").textContent=q.q;document.getElementById("quizFeedback").textContent="";document.getElementById("quizFeedback").className="quiz-feedback";document.getElementById("nextQuestion").classList.add("hidden");document.getElementById("finishQuiz").classList.add("hidden");const box=document.getElementById("answers");box.innerHTML="";q.a.forEach((a,i)=>{const b=document.createElement("button");b.className="answer";b.textContent=a;b.onclick=()=>answer(i);box.appendChild(b);});}
function answer(i){if(quizAnswered)return;quizAnswered=true;const q=questions[quizIndex],fb=document.getElementById("quizFeedback");if(i===q.correct){quizScore++;fb.textContent="Верно! "+q.ex;fb.classList.add("good");}else{fb.textContent="Пока неверно. "+q.ex;fb.classList.add("bad");}document.querySelectorAll(".answer").forEach(b=>b.disabled=true);if(quizIndex===questions.length-1)document.getElementById("finishQuiz").classList.remove("hidden");else document.getElementById("nextQuestion").classList.remove("hidden");}
document.getElementById("testButton").onclick=startQuiz;document.getElementById("nextQuestion").onclick=()=>{quizIndex++;showQuestion();};document.getElementById("finishQuiz").onclick=()=>{document.getElementById("questionTitle").textContent="Результат";document.getElementById("questionText").textContent=`Ваш результат: ${quizScore} из ${questions.length}.`;document.getElementById("answers").innerHTML="";document.getElementById("quizFeedback").textContent=quizScore>=4?"Отлично! Вы хорошо усвоили материал.":"Повторите урок и попробуйте ещё раз.";document.getElementById("nextQuestion").classList.add("hidden");document.getElementById("finishQuiz").classList.add("hidden");localStorage.setItem("ancientArchitectQuiz",String(quizScore));};document.getElementById("closeModal").onclick=()=>modal.classList.add("hidden");
document.getElementById("vrButton").onclick=async()=>{try{if(!navigator.xr){setStatus("WebXR не обнаружен. Откройте сайт в Meta Quest Browser по HTTPS.");return;}const xr=await scene.createDefaultXRExperienceAsync({floorMeshes:[ground],uiOptions:{sessionMode:"immersive-vr"}});setStatus("VR-сеанс подготовлен. Следуйте запросу браузера и разрешите доступ к VR.");}catch(err){console.error(err);setStatus("Не удалось запустить VR. Проверьте HTTPS, браузер Meta Quest и разрешение на VR.");}};
scene=buildScene();updateUI();engine.runRenderLoop(()=>scene.render());window.addEventListener("resize",()=>engine.resize());
})();