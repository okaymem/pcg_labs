
const container = document.getElementById('canvas-container');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101020);

const camera = new THREE.PerspectiveCamera(
    60, window.innerWidth / window.innerHeight, 0.1, 1000
);
camera.position.set(5, 4, 9);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xffffff, 0.7));
const light = new THREE.DirectionalLight(0xffffff, 0.8);
light.position.set(10, 15, 10);
scene.add(light);

scene.add(new THREE.AxesHelper(5));
scene.add(new THREE.GridHelper(10, 10, 0x444444, 0x222222));

// ============================================================
// ОПИСАНИЕ БУКВЫ «Ш»
// Состоит из трёх вертикальных объёмных столбиков
// (левый, центральный, правый) и нижней горизонтальной
// перекладины, соединяющей их.
// Каждый элемент — параллелепипед из 8 вершин.
// ============================================================

// Массив координат вершин (тройки x, y, z)
const vertices = [
    // --- Левый вертикальный столбик ---
    0, 0, 0,       0.3, 0, 0,       0.3, 2, 0,       0, 2, 0,
    0, 0, 0.4,     0.3, 0, 0.4,     0.3, 2, 0.4,     0, 2, 0.4,

    // --- Центральный вертикальный столбик ---
    0.9, 0, 0,     1.2, 0, 0,       1.2, 2, 0,       0.9, 2, 0,
    0.9, 0, 0.4,   1.2, 0, 0.4,     1.2, 2, 0.4,     0.9, 2, 0.4,

    // --- Правый вертикальный столбик ---
    1.8, 0, 0,     2.1, 0, 0,       2.1, 2, 0,       1.8, 2, 0,
    1.8, 0, 0.4,   2.1, 0, 0.4,     2.1, 2, 0.4,     1.8, 2, 0.4,

    // --- Нижняя горизонтальная перекладина ---
    0, 0, 0,       2.1, 0, 0,       2.1, 0.3, 0,     0, 0.3, 0,
    0, 0, 0.4,     2.1, 0, 0.4,     2.1, 0.3, 0.4,   0, 0.3, 0.4
];

// Массив рёбер (пары индексов вершин)
const edges = [
    // --- Левый столбик ---
    // передняя грань
    [0,1],[1,2],[2,3],[3,0],
    // задняя грань
    [4,5],[5,6],[6,7],[7,4],
    // боковые рёбра
    [0,4],[1,5],[2,6],[3,7],

    // --- Центральный столбик ---
    [8,9],[9,10],[10,11],[11,8],
    [12,13],[13,14],[14,15],[15,12],
    [8,12],[9,13],[10,14],[11,15],

    // --- Правый столбик ---
    [16,17],[17,18],[18,19],[19,16],
    [20,21],[21,22],[22,23],[23,20],
    [16,20],[17,21],[18,22],[19,23],

    // --- Нижняя перекладина ---
    [24,25],[25,26],[26,27],[27,24],
    [28,29],[29,30],[30,31],[31,28],
    [24,28],[25,29],[26,30],[27,31]
];

// ============================================================
// Построение каркасной модели
// ============================================================
let letterObject = null;

function buildLetter() {
    // Удаляем старый объект, если есть
    if (letterObject) {
        scene.remove(letterObject);
        letterObject.geometry.dispose();
        letterObject.material.dispose();
    }

    // Формируем массив позиций для LineSegments:
    // для каждого ребра — 2 вершины (по 3 координаты)
    const positions = [];
    for (const [a, b] of edges) {
        positions.push(
            vertices[a * 3], vertices[a * 3 + 1], vertices[a * 3 + 2],
            vertices[b * 3], vertices[b * 3 + 1], vertices[b * 3 + 2]
        );
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(positions, 3)
    );

    // Центрируем модель в начале координат
    geometry.computeBoundingBox();
    const center = new THREE.Vector3();
    geometry.boundingBox.getCenter(center);
    geometry.translate(-center.x, -center.y, -center.z);

    // Материал каркаса
    const material = new THREE.LineBasicMaterial({ color: 0x00ffcc });

    letterObject = new THREE.LineSegments(geometry, material);

    // Дополнительно — точки в вершинах (для наглядности)
    const pointsMat = new THREE.PointsMaterial({
        color: 0xffaa00, size: 0.08
    });
    const points = new THREE.Points(geometry, pointsMat);
    letterObject.add(points);

    scene.add(letterObject);
    resetTransform();
}

// ============================================================
// 3D преобразования: масштаб -> вращение -> перенос
// Порядок M = T · R · S
// ============================================================
function applyTransformations() {
    if (!letterObject) return;

    const sx = parseFloat(document.getElementById('sx').value);
    const sy = parseFloat(document.getElementById('sy').value);
    const sz = parseFloat(document.getElementById('sz').value);

    const tx = parseFloat(document.getElementById('tx').value);
    const ty = parseFloat(document.getElementById('ty').value);
    const tz = parseFloat(document.getElementById('tz').value);

    const angleDeg = parseFloat(document.getElementById('angle').value);
    const angleRad = angleDeg * Math.PI / 180;

    let ax = parseFloat(document.getElementById('ax').value);
    let ay = parseFloat(document.getElementById('ay').value);
    let az = parseFloat(document.getElementById('az').value);

    // Нормализация оси вращения
    const len = Math.sqrt(ax * ax + ay * ay + az * az);
    if (len > 0) { ax /= len; ay /= len; az /= len; }

    // Сброс
    letterObject.position.set(0, 0, 0);
    letterObject.rotation.set(0, 0, 0);
    letterObject.scale.set(1, 1, 1);

    // 1. Масштабирование
    letterObject.scale.set(sx, sy, sz);

    // 2. Вращение вокруг произвольной оси
    if (angleRad !== 0 && len > 0) {
        const axis = new THREE.Vector3(ax, ay, az);
        letterObject.setRotationFromAxisAngle(axis, angleRad);
    }

    // 3. Перенос
    letterObject.position.set(tx, ty, tz);
}

// ============================================================
// Сброс параметров
// ============================================================
function resetTransform() {
    document.getElementById('sx').value = 1;
    document.getElementById('sy').value = 1;
    document.getElementById('sz').value = 1;
    document.getElementById('tx').value = 0;
    document.getElementById('ty').value = 0;
    document.getElementById('tz').value = 0;
    document.getElementById('angle').value = 0;
    document.getElementById('ax').value = 1;
    document.getElementById('ay').value = 1;
    document.getElementById('az').value = 0;
    applyTransformations();
}

// ---------- Слушатели ----------
['sx', 'sy', 'sz', 'tx', 'ty', 'tz', 'angle', 'ax', 'ay', 'az']
    .forEach(id => {
        document.getElementById(id)
            .addEventListener('input', applyTransformations);
    });

document.getElementById('reset')
    .addEventListener('click', resetTransform);

// ---------- Ресайз окна ----------
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- Анимационный цикл ----------
function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
}

// ---------- Запуск ----------
buildLetter();
animate();