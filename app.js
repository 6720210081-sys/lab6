const scene = document.querySelector('a-scene');
const catTarget = document.querySelector('#cat-target');
const itemTarget = document.querySelector('#item-target');
const winterTarget = document.querySelector('#winter-target');
const catRunner = document.querySelector('#cat-runner');
const catVisual = document.querySelector('#cat-visual');
const catMotion = document.querySelector('#cat-motion');
const powerRing = document.querySelector('#power-ring');
const winterWoman = document.querySelector('#winter-woman');
const catStatus = document.querySelector('#cat-status');
const itemStatus = document.querySelector('#item-status');
const winterStatus = document.querySelector('#winter-status');
const message = document.querySelector('#message');

const demoMode = new URLSearchParams(location.search).has('demo');
// เก็บสถานะการ์ดแยกกัน ทำให้ส่องใบไหนก่อนก็ได้
const state = { catSeen: false, itemSeen: false, winterSeen: false };
let powered = false;
let movingToWinter = false;
let arrivedAtWinter = false;
let travelStartedAt = 0;
let travelStartPosition;
let travelStartRotation;

function shouldPowerCat() {
  // TODO: แก้บรรทัด return false ด้านล่าง ให้ตรวจ state.catSeen และ state.itemSeen ด้วย &&
  // ให้คืน true เฉพาะเมื่อทั้งสองค่าเป็น true พร้อมกัน ถ้าหายไปหนึ่งใบต้องคืน false
  return false;
}

function render() {
  // หน้าเดโม (?demo) ใช้เงื่อนไขที่เตรียมไว้ URL ปกติเรียก shouldPowerCat() ที่นิสิตเติม
  const nextPowered = demoMode ? state.catSeen && state.itemSeen : shouldPowerCat();
  catStatus.textContent = state.catSeen ? 'พบแล้ว' : 'ยังไม่พบ';
  itemStatus.textContent = state.itemSeen ? 'พบแล้ว' : 'ยังไม่พบ';
  winterStatus.textContent = state.winterSeen ? 'พบแล้ว' : 'ยังไม่พบ';

  if (state.catSeen && state.winterSeen && !movingToWinter && !arrivedAtWinter) {
    movingToWinter = true;
    travelStartedAt = performance.now();
    travelStartPosition = getTargetPose(catTarget).position;
    travelStartRotation = getTargetPose(catTarget).rotation;
    catRunner.setAttribute('visible', true);
    catVisual.setAttribute('animation-mixer', 'clip: jump; loop: repeat');
  }

  if (!state.catSeen && !state.winterSeen) {
    movingToWinter = false;
    arrivedAtWinter = false;
    catRunner.setAttribute('visible', false);
    catVisual.setAttribute('animation-mixer', 'clip: idle; loop: repeat');
  } else if (state.catSeen || movingToWinter || arrivedAtWinter) {
    catRunner.setAttribute('visible', !(arrivedAtWinter && state.winterSeen));
  }
  winterWoman.setAttribute('visible', arrivedAtWinter && state.winterSeen);

  if (nextPowered !== powered) {
    powered = nextPowered;
    powerRing.setAttribute('visible', powered);
    message.classList.toggle('powered', powered);

    if (powered) {
      catMotion.setAttribute('animation__power', {
        property: 'position', from: '0 0 0', to: '0 0.12 0',
        dur: 420, dir: 'alternate', loop: true, easing: 'easeInOutSine'
      });
    } else {
      catMotion.removeAttribute('animation__power');
      catMotion.setAttribute('position', '0 0 0');
    }
  }

  if (movingToWinter) {
    message.textContent = 'แมวกำลังวิ่งไปหาการ์ด Winter!';
  } else if (arrivedAtWinter && state.winterSeen) {
    message.textContent = 'แมวแปลงร่างเป็นผู้หญิงผมดำแล้ว!';
  } else if (arrivedAtWinter) {
    message.textContent = 'แมวมาถึงการ์ด Winter แล้ว!';
  } else if (powered) {
    message.textContent = 'แมวได้พลังแล้ว!';
  } else if (state.catSeen && state.itemSeen) {
    message.textContent = 'พบทั้งสองใบแล้ว · เติม TODO ให้แมวตอบสนอง';
  } else if (state.catSeen) {
    message.textContent = 'แมวรอไอเท็ม · ขยับการ์ดไอเท็มเข้ากล้อง';
  } else if (state.itemSeen) {
    message.textContent = 'พบไอเท็ม · ขยับการ์ดแมวเข้ากล้อง';
  } else {
    message.textContent = 'ส่องการ์ดแมวหรือการ์ดไอเท็ม';
  }
}

function getTargetPose(target) {
  const parent = catRunner.object3D.parent;
  const position = target.object3D.getWorldPosition(new AFRAME.THREE.Vector3());
  const rotation = target.object3D.getWorldQuaternion(new AFRAME.THREE.Quaternion());
  const parentRotation = parent.getWorldQuaternion(new AFRAME.THREE.Quaternion()).invert();
  parent.worldToLocal(position);
  rotation.premultiply(parentRotation);
  return { position, rotation };
}

function updateCatPosition(now) {
  if (movingToWinter) {
    const progress = Math.min((now - travelStartedAt) / 1600, 1);
    const eased = progress * progress * (3 - 2 * progress);
    const destination = getTargetPose(winterTarget);
    catRunner.object3D.position.lerpVectors(travelStartPosition, destination.position, eased);
    catRunner.object3D.quaternion.slerpQuaternions(travelStartRotation, destination.rotation, eased);

    if (progress === 1) {
      movingToWinter = false;
      arrivedAtWinter = true;
      catVisual.setAttribute('animation-mixer', 'clip: idle; loop: repeat');
      render();
    }
  } else if (state.catSeen && !arrivedAtWinter) {
    const pose = getTargetPose(catTarget);
    catRunner.object3D.position.copy(pose.position);
    catRunner.object3D.quaternion.copy(pose.rotation);
  }

  requestAnimationFrame(updateCatPosition);
}

// key ระบุสถานะที่จะอัปเดตตามการ์ดที่ส่งเข้ามา
function watchTarget(target, key) {
  // พบการ์ดใบนี้ ให้ตั้งสถานะเป็น true แล้วตรวจเงื่อนไขทั้งคู่อีกครั้ง
  target.addEventListener('targetFound', () => {
    state[key] = true;
    render();
  });
  // ติดตามการ์ดใบนี้ไม่ได้แล้ว ให้ตั้งสถานะเป็น false แล้วอัปเดตหน้าจอและพลังของแมว
  target.addEventListener('targetLost', () => {
    state[key] = false;
    if (key === 'winterSeen') {
      movingToWinter = false;
      arrivedAtWinter = false;
      catVisual.setAttribute('animation-mixer', 'clip: idle; loop: repeat');
    }
    render();
  });
}

watchTarget(catTarget, 'catSeen');
watchTarget(itemTarget, 'itemSeen');
watchTarget(winterTarget, 'winterSeen');
requestAnimationFrame(updateCatPosition);
scene.addEventListener('arReady', render);
scene.addEventListener('arError', () => {
  message.textContent = 'เปิด AR ไม่ได้ · ตรวจสิทธิ์กล้องและพาธไฟล์ .mind';
});
if (!window.isSecureContext) {
  message.textContent = 'เปิดผ่านลิงก์ HTTPS ของ GitHub Pages เพื่อใช้กล้อง';
}
