import * as THREE from
"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const container = document.getElementById("gameContainer");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x83b9e8);
scene.fog = new THREE.Fog(0x83b9e8, 70, 260);

const camera = new THREE.PerspectiveCamera(
  65, innerWidth / innerHeight, 0.1, 500
);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x405060, 2));

const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(30, 60, 20);
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 400),
  new THREE.MeshStandardMaterial({color: 0x387d42})
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.1;
scene.add(ground);

const roadMaterial = new THREE.MeshStandardMaterial({
  color: 0x242a33
});

function makeRoad(x, z, width, length, rotation = 0) {
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(width, length),
    roadMaterial
  );
  road.rotation.x = -Math.PI / 2;
  road.rotation.z = rotation;
  road.position.set(x, 0.01, z);
  scene.add(road);
}

makeRoad(0, 0, 14, 350);
makeRoad(0, 0, 350, 14, Math.PI / 2);

const buildings = [];
for (let i = 0; i < 65; i++) {
  const x = (Math.random() - .5) * 250;
  const z = (Math.random() - .5) * 250;

  if (Math.abs(x) < 12 || Math.abs(z) < 12) continue;

  const height = 5 + Math.random() * 25;
  const building = new THREE.Mesh(
    new THREE.BoxGeometry(7, height, 7),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color().setHSL(
        .58, .25, .22 + Math.random() * .25
      )
    })
  );

  building.position.set(x, height / 2, z);
  scene.add(building);
  buildings.push(building);
}

const car = new THREE.Group();

const bodyMaterial = new THREE.MeshStandardMaterial({
  color: 0x087cff,
  metalness: .7,
  roughness: .25
});

const body = new THREE.Mesh(
  new THREE.BoxGeometry(2.2, .7, 4.2),
  bodyMaterial
);
body.position.y = .8;
car.add(body);

const cabin = new THREE.Mesh(
  new THREE.BoxGeometry(1.65, .65, 1.9),
  new THREE.MeshStandardMaterial({
    color: 0x101c2d,
    metalness: .5,
    roughness: .2
  })
);
cabin.position.set(0, 1.42, -.1);
car.add(cabin);

const wheelMaterial = new THREE.MeshStandardMaterial({
  color: 0x101010
});

for (const x of [-1.1, 1.1]) {
  for (const z of [-1.35, 1.35]) {
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(.42,.42,.25,20),
      wheelMaterial
    );
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x,.45,z);
    car.add(wheel);
  }
}

scene.add(car);
car.position.set(0, 0, 0);

const trees = [];
for (let i = 0; i < 70; i++) {
  const x = (Math.random() - .5) * 280;
  const z = (Math.random() - .5) * 280;
  if (Math.abs(x) < 15 || Math.abs(z) < 15) continue;

  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(.2,.3,2,8),
    new THREE.MeshStandardMaterial({color:0x604020})
  );
  trunk.position.y = 1;
  tree.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.ConeGeometry(1.5,4,8),
    new THREE.MeshStandardMaterial({color:0x125c2d})
  );
  leaves.position.y = 3.5;
  tree.add(leaves);

  tree.position.set(x,0,z);
  scene.add(tree);
  trees.push(tree);
}

const state = {
  gas:false,
  brake:false,
  left:false,
  right:false,
  speed:0,
  cameraMode:0,
  active:false
};

function notify(message) {
  const el = document.getElementById("notification");
  el.textContent = message;
  el.style.display = "block";
  setTimeout(() => el.style.display = "none", 1600);
}

document.querySelectorAll("[data-control]").forEach(button => {
  const key = button.dataset.control === "gas"
    ? "gas" : button.dataset.control;

  button.addEventListener("pointerdown", e => {
    e.preventDefault();
    state[key] = true;
  });

  ["pointerup","pointercancel","pointerleave"].forEach(event => {
    button.addEventListener(event, () => state[key] = false);
  });
});

let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);

  const dt = Math.min((now-lastTime)/1000, .05);
  lastTime = now;

  if (state.active) {
    if (state.gas) state.speed += 25 * dt;
    else state.speed -= 8 * dt;

    if (state.brake) state.speed -= 45 * dt;

    state.speed = THREE.MathUtils.clamp(state.speed,0,120);

    if (state.left) car.rotation.y += 1.5 * dt;
    if (state.right) car.rotation.y -= 1.5 * dt;

    const direction = new THREE.Vector3(
      Math.sin(car.rotation.y), 0, Math.cos(car.rotation.y)
    );

    car.position.addScaledVector(direction, state.speed * dt * .12);

    document.getElementById("speed").textContent =
      Math.round(state.speed);

    if (state.cameraMode === 0) {
      const offset = new THREE.Vector3(0,5,-9);
      offset.applyAxisAngle(new THREE.Vector3(0,1,0), car.rotation.y);
      camera.position.copy(car.position).add(offset);
      camera.lookAt(car.position.x,1,car.position.z);
    } else {
      camera.position.set(
        car.position.x,
        car.position.y + 2.2,
        car.position.z + 0.2
      );
      camera.rotation.set(0,car.rotation.y,0);
    }
  }

  renderer.render(scene,camera);
}

camera.position.set(0,7,-12);
camera.lookAt(0,0,0);
requestAnimationFrame(animate);

function show(id) {
  document.querySelectorAll(".screen").forEach(el =>
    el.classList.add("hidden")
  );
  document.getElementById(id)?.classList.remove("hidden");
}

document.getElementById("playBtn").onclick = () => {
  state.active = true;
  document.getElementById("gameHUD").classList.remove("hidden");
  show("");
};

document.getElementById("garageBtn").onclick = () => show("garageMenu");
document.getElementById("characterBtn").onclick = () => show("characterMenu");
document.getElementById("settingsBtn").onclick = () => show("settingsMenu");

document.getElementById("pauseBtn").onclick = () => {
  state.active = false;
  show("pauseMenu");
};

document.getElementById("resumeBtn").onclick = () => {
  state.active = true;
  show("");
};

document.getElementById("homeBtn").onclick = () => {
  state.active = false;
  document.getElementById("gameHUD").classList.add("hidden");
  show("mainMenu");
};

document.getElementById("cameraBtn").onclick = () => {
  state.cameraMode = 1-state.cameraMode;
  notify(state.cameraMode ? "FIRST PERSON CAMERA" : "FOLLOW CAMERA");
};

document.getElementById("exitBtn").onclick = () => {
  state.speed = 0;
  notify("CAR EXIT FEATURE COMING SOON");
};

document.getElementById("closeGarageBtn").onclick = () => show("mainMenu");
document.getElementById("closeCharacterBtn").onclick = () => show("mainMenu");
document.getElementById("closeSettingsBtn").onclick = () => show("mainMenu");

document.querySelectorAll("[data-car]").forEach(button => {
  button.onclick = () => {
    const colors = {
      blue:0x087cff,
      red:0xe32636,
      black:0x171717
    };
    bodyMaterial.color.setHex(colors[button.dataset.car]);
    notify(button.dataset.car.toUpperCase()+" CAR SELECTED");
  };
});

document.querySelectorAll("[data-outfit]").forEach(button => {
  button.onclick = () => notify(button.dataset.outfit.toUpperCase()+" OUTFIT SELECTED");
});

document.getElementById("quality").onchange = e => {
  renderer.setPixelRatio(
    e.target.value === "low" ? 1 :
    e.target.value === "medium" ? 1.5 : 2
  );
};

window.addEventListener("resize", () => {
  camera.aspect = innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});

let progress = 0;
const loading = setInterval(() => {
  progress += 10;
  document.getElementById("progress").style.width = progress+"%";
  if (progress >= 100) {
    clearInterval(loading);
    document.getElementById("loadingScreen").classList.add("hidden");
  }
},100);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(console.error);
  });
}
