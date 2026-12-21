const Mat4 = {
    identity() { return [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]; },
    mul(a, b) {
        const r = new Array(16);
        for (let i = 0; i < 4; i++)
            for (let j = 0; j < 4; j++) {
                let s = 0;
                for (let k = 0; k < 4; k++) s += a[i*4+k] * b[k*4+j];
                r[i*4+j] = s;
            }
        return r;
    },
    translate(x,y,z) { return [1,0,0,x, 0,1,0,y, 0,0,1,z, 0,0,0,1]; },
    scale(x,y,z)     { return [x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1]; },
    rotX(a) { const c=Math.cos(a), s=Math.sin(a); return [1,0,0,0, 0,c,-s,0, 0,s,c,0, 0,0,0,1]; },
    rotY(a) { const c=Math.cos(a), s=Math.sin(a); return [c,0,s,0, 0,1,0,0, -s,0,c,0, 0,0,0,1]; },
    rotZ(a) { const c=Math.cos(a), s=Math.sin(a); return [c,-s,0,0, s,c,0,0, 0,0,1,0, 0,0,0,1]; },

    rotationAroundAxis(P1, P2, theta) {
        let ux = P2[0]-P1[0], uy = P2[1]-P1[1], uz = P2[2]-P1[2];
        const len = Math.hypot(ux,uy,uz);
        if (len < 1e-8) return Mat4.identity();
        ux /= len; uy /= len; uz /= len;
        const c = Math.cos(theta), s = Math.sin(theta), t = 1 - c;
        const R = [
            c + ux*ux*t,      ux*uy*t - uz*s,  ux*uz*t + uy*s,  0,
            uy*ux*t + uz*s,   c + uy*uy*t,     uy*uz*t - ux*s,  0,
            uz*ux*t - uy*s,   uz*uy*t + ux*s,  c + uz*uz*t,     0,
            0,0,0,1
        ];
        return Mat4.mul(Mat4.translate(P1[0],P1[1],P1[2]),
               Mat4.mul(R, Mat4.translate(-P1[0],-P1[1],-P1[2])));
    },
    mulVec(m, v) {
        return [
            m[0]*v[0]+m[1]*v[1]+m[2]*v[2]+m[3]*v[3],
            m[4]*v[0]+m[5]*v[1]+m[6]*v[2]+m[7]*v[3],
            m[8]*v[0]+m[9]*v[1]+m[10]*v[2]+m[11]*v[3],
            m[12]*v[0]+m[13]*v[1]+m[14]*v[2]+m[15]*v[3]
        ];
    },
    lookAt(eye, target, up) {
        let f = [target[0]-eye[0], target[1]-eye[1], target[2]-eye[2]];
        const fl = Math.hypot(...f); f = f.map(x=>x/fl);
        let r = [f[1]*up[2]-f[2]*up[1], f[2]*up[0]-f[0]*up[2], f[0]*up[1]-f[1]*up[0]];
        const rl = Math.hypot(...r); r = r.map(x=>x/rl);
        const u = [r[1]*f[2]-r[2]*f[1], r[2]*f[0]-r[0]*f[2], r[0]*f[1]-r[1]*f[0]];
        return [
            r[0], r[1], r[2], -(r[0]*eye[0]+r[1]*eye[1]+r[2]*eye[2]),
            u[0], u[1], u[2], -(u[0]*eye[0]+u[1]*eye[1]+u[2]*eye[2]),
            -f[0],-f[1],-f[2],  (f[0]*eye[0]+f[1]*eye[1]+f[2]*eye[2]),
            0,0,0,1
        ];
    },
    perspective(fovDeg, aspect, near, far) {
        const f = 1 / Math.tan(fovDeg * Math.PI / 360);
        return [
            f/aspect,0,0,0,
            0,f,0,0,
            0,0,(far+near)/(near-far), 2*far*near/(near-far),
            0,0,-1,0
        ];
    },
    ortho(l,r,b,t,n,f) {
        return [
            2/(r-l),0,0,-(r+l)/(r-l),
            0,2/(t-b),0,-(t+b)/(t-b),
            0,0,-2/(f-n),-(f+n)/(f-n),
            0,0,0,1
        ];
    }
};

const Vec3 = {
    sub(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]];},
    cross(a,b){return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];},
    dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];},
    norm(a){const l=Math.hypot(...a);return l>1e-8?a.map(x=>x/l):[0,0,0];}
};

function makeRandom(seed) {
    let s = (seed >>> 0) || 1;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const ri = (rng,a,b) => a + Math.floor(rng()*(b-a+1));
const rf = (rng,a,b) => a + rng()*(b-a);

function earClip(pts) {
    const n = pts.length;
    if (n < 3) return [];
    const idx = [...Array(n).keys()];
    const out = [];
    const area2 = (a,b,c) =>
        (pts[b].x-pts[a].x)*(pts[c].y-pts[a].y) -
        (pts[b].y-pts[a].y)*(pts[c].x-pts[a].x);
    const inside = (p,a,b,c) => {
        const d1 = area2(a,b,p), d2 = area2(b,c,p), d3 = area2(c,a,p);
        const neg = d1<0 || d2<0 || d3<0;
        const pos = d1>0 || d2>0 || d3>0;
        return !(neg && pos);
    };
    let guard = 0;
    while (idx.length > 3 && guard++ < 5000) {
        let cut = false;
        for (let i = 0; i < idx.length; i++) {
            const i0 = idx[(i-1+idx.length)%idx.length];
            const i1 = idx[i];
            const i2 = idx[(i+1)%idx.length];
            if (area2(i0,i1,i2) <= 0) continue;
            let has = false;
            for (let j = 0; j < idx.length; j++) {
                const k = idx[j];
                if (k===i0||k===i1||k===i2) continue;
                if (inside(k,i0,i1,i2)) { has = true; break; }
            }
            if (has) continue;
            out.push([i0,i1,i2]);
            idx.splice(i,1);
            cut = true;
            break;
        }
        if (!cut) break;
    }
    if (idx.length === 3) out.push([idx[0],idx[1],idx[2]]);
    return out;
}

function generateDetail(seed) {
    const rng = makeRandom(seed);
    const N = ri(rng,5,8);
    const M = ri(rng,3,6);
    const R_out = 1.0;
    const R_in  = rf(rng,0.55,0.75);
    const r_hole = rf(rng,0.25,0.55) * Math.min(R_in, R_out);
    const dx = rf(rng,-0.15,0.15);
    const dy = rf(rng,-0.15,0.15);
    const H = rf(rng,0.4,0.8);
    const alpha = rf(rng,15,45) * Math.PI / 180;
    const ktaper = rf(rng,0.75,0.95);

    const vertices = [];
    const addV = (x,y,z) => { vertices.push([x,y,z]); return vertices.length-1; };

    const outerFront = [];
    for (let i = 0; i < 2*N; i++) {
        const ang = i * Math.PI / N;
        const r = (i%2===0) ? R_out : R_in;
        outerFront.push(addV(r*Math.cos(ang), r*Math.sin(ang), 0));
    }
    const innerFront = [];
    for (let i = 0; i < M; i++) {
        const ang = i*2*Math.PI/M;
        innerFront.push(addV(dx + r_hole*Math.cos(ang), dy + r_hole*Math.sin(ang), 0));
    }
    const ca = Math.cos(alpha), sa = Math.sin(alpha);
    const back = v => {
        const x = v[0]*ktaper, y = v[1]*ktaper;
        return addV(x*ca - y*sa, x*sa + y*ca, H);
    };
    const outerBack = outerFront.map(i => back(vertices[i]));
    const innerBack = innerFront.map(i => back(vertices[i]));

    const triangles = [];
    const addTri = (a,b,c) => triangles.push([a,b,c]);

    const nO = outerFront.length;
    for (let i = 0; i < nO; i++) {
        const j = (i+1)%nO;
        addTri(outerFront[i], outerFront[j], outerBack[j]);
        addTri(outerFront[i], outerBack[j], outerBack[i]);
    }
    const nI = innerFront.length;
    for (let i = 0; i < nI; i++) {
        const j = (i+1)%nI;
        addTri(innerFront[i], innerBack[j], innerFront[j]);
        addTri(innerFront[i], innerBack[i], innerBack[j]);
    }

    const cap = (outerIdx, innerIdx, front) => {
        const outerPts = outerIdx.map(i => ({ x: vertices[i][0], y: vertices[i][1], id: i }));
        const outerTris = earClip(outerPts);
        for (const [a, b, c] of outerTris) {
            if (front) addTri(outerPts[a].id, outerPts[b].id, outerPts[c].id);
            else       addTri(outerPts[a].id, outerPts[c].id, outerPts[b].id);
        }
        const innerPts = innerIdx.map(i => ({ x: vertices[i][0], y: vertices[i][1], id: i }));
        const nI2 = innerPts.length;
        for (let i = 0; i < nI2; i++) {
            const j = (i + 1) % nI2;
            const a = innerPts[i], b = innerPts[j];
            const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
            let best = 0, bd = Infinity;
            for (let k = 0; k < outerPts.length; k++) {
                const dx_ = outerPts[k].x - mx, dy_ = outerPts[k].y - my;
                const d = dx_*dx_ + dy_*dy_;
                if (d < bd) { bd = d; best = k; }
            }
            const o = outerPts[best].id;
            if (front) addTri(a.id, o, b.id);
            else       addTri(a.id, b.id, o);
        }
    };

    cap(outerFront, innerFront, true);
    cap(outerBack, innerBack, false);

    return { vertices, triangles, meta: { N, M, R_out, R_in, r_hole, dx, dy, H,
        alpha: alpha*180/Math.PI, ktaper, seed } };
}

function generateLetterSh() {
    const verts = [], tris = [];
    const pushBox = (x0,x1,y0,y1,z0,z1) => {
        const o = verts.length;
        verts.push(
            [x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],
            [x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]
        );
        tris.push(
            [o+0,o+1,o+2],[o+0,o+2,o+3],
            [o+4,o+6,o+5],[o+4,o+7,o+6],
            [o+0,o+4,o+5],[o+0,o+5,o+1],
            [o+3,o+2,o+6],[o+3,o+6,o+7],
            [o+0,o+3,o+7],[o+0,o+7,o+4],
            [o+1,o+5,o+6],[o+1,o+6,o+2]
        );
    };
    pushBox(-0.6,-0.4,-0.6,0.6,-0.15,0.15);
    pushBox(-0.1, 0.1,-0.6,0.6,-0.15,0.15);
    pushBox( 0.4, 0.6,-0.6,0.6,-0.15,0.15);
    pushBox(-0.6, 0.6,-0.6,-0.35,-0.15,0.15);
    return { vertices: verts, triangles: tris };
}

const viewports = [0,1,2,3].map(i => document.getElementById('vp'+i));
const canvases = viewports.map(el => { const c = document.createElement('canvas'); el.appendChild(c); return c; });
const ctxs = canvases.map(c => c.getContext('2d'));

let model = { vertices: [], triangles: [], meta: {} };

const state = {
    tx:0, ty:0, tz:0, sx:1, sy:1, sz:1,
    rx:0, ry:0, rz:0,
    p1:[0,0,0], p2:[1,0,0], angle:0,
    light:[0.4,0.6,0.7],
    cam: { eye:[3,3,5], target:[0,0,0], up:[0,1,0], fov:60 }
};

function buildModelMatrix() {
    const S = Mat4.scale(state.sx, state.sy, state.sz);
    const Rxyz = Mat4.mul(Mat4.rotZ(state.rz*Math.PI/180),
                 Mat4.mul(Mat4.rotY(state.ry*Math.PI/180),
                          Mat4.rotX(state.rx*Math.PI/180)));
    const Raxis = Mat4.rotationAroundAxis(state.p1, state.p2, state.angle*Math.PI/180);
    const T = Mat4.translate(state.tx, state.ty, state.tz);
    return Mat4.mul(T, Mat4.mul(Raxis, Mat4.mul(Rxyz, S)));
}

function drawViewport(ctx, canvas, mode) {
    const W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#0a0a12';
    ctx.fillRect(0,0,W,H);

    const M = buildModelMatrix();
    const aspect = W/H;
    let V, P;
    if (mode === 'persp') {
        V = Mat4.lookAt(state.cam.eye, state.cam.target, state.cam.up);
        P = Mat4.perspective(state.cam.fov, aspect, 0.1, 100);
    } else {
        const range = 2.2;
        const halfW = range * Math.max(1, aspect);
        const halfH = range;
        V = Mat4.identity();
        P = Mat4.ortho(-halfW, halfW, -halfH, halfH, -100, 100);
    }

    const nV = model.vertices.length;
    const screen = new Array(nV);
    const world  = new Array(nV);
    for (let i = 0; i < nV; i++) {
        const v = model.vertices[i];
        let p = Mat4.mulVec(M, [v[0],v[1],v[2],1]);
        world[i] = [p[0],p[1],p[2]];
        let q;
        if (mode === 'xz')      q = [p[0], p[2], -p[1], 1];
        else if (mode === 'yz') q = [-p[2], p[1], p[0], 1];
        else                    q = [p[0], p[1], p[2], 1];
        q = Mat4.mulVec(P, Mat4.mulVec(V, q));
        const w = (mode === 'persp') ? q[3] : 1;
        const inv = Math.abs(w) > 1e-6 ? 1/w : 1;
        const nx = q[0]*inv, ny = q[1]*inv, nz = q[2]*inv;
        screen[i] = [ (nx*0.5+0.5)*W, (1-(ny*0.5+0.5))*H, nz ];
    }

    const zbuf = new Float32Array(W*H).fill(Infinity);
    const img = ctx.getImageData(0,0,W,H);
    const data = img.data;
    const L = Vec3.norm(state.light);

    for (const tri of model.triangles) {
        const [a,b,c] = tri;
        const sA = screen[a], sB = screen[b], sC = screen[c];
        if (!sA || !sB || !sC) continue;

        const wA = world[a], wB = world[b], wC = world[c];
        let N = Vec3.norm(Vec3.cross(Vec3.sub(wB,wA), Vec3.sub(wC,wA)));

        const diff = Math.max(0, Vec3.dot(N, L));
        const shade = 0.15 + 0.85*diff;
        const r = Math.floor(255*shade*0.4);
        const g = Math.floor(255*shade*0.9);
        const bl= Math.floor(255*shade);

        rasterTriangle(sA,sB,sC, r,g,bl, W,H, zbuf, data);
    }

    ctx.putImageData(img, 0, 0);

    drawAxesAndGrid(ctx, mode, W, H, V, P);
    drawAxisP1P2(ctx, mode, W, H, V, P, M);

    ctx.save();
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#6cf';
    ctx.fillText(mode==='persp'?'Перспектива':
                 mode==='xy'?'Спереди':
                 mode==='xz'?'Сверху':'Сбоку', 8, H-8);
    ctx.restore();
}

function rasterTriangle(A,B,C, r,g,b, W,H, zbuf, data) {
    const minX = Math.max(0, Math.floor(Math.min(A[0],B[0],C[0])));
    const maxX = Math.min(W-1, Math.ceil(Math.max(A[0],B[0],C[0])));
    const minY = Math.max(0, Math.floor(Math.min(A[1],B[1],C[1])));
    const maxY = Math.min(H-1, Math.ceil(Math.max(A[1],B[1],C[1])));
    const denom = (B[1]-C[1])*(A[0]-C[0]) + (C[0]-B[0])*(A[1]-C[1]);
    if (Math.abs(denom) < 1e-6) return;
    const eps = -1e-6;
    for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
            const w0 = ((B[1]-C[1])*(x-C[0]) + (C[0]-B[0])*(y-C[1])) / denom;
            const w1 = ((C[1]-A[1])*(x-C[0]) + (A[0]-C[0])*(y-C[1])) / denom;
            const w2 = 1 - w0 - w1;
            if (w0 < eps || w1 < eps || w2 < eps) continue;
            const z = w0*A[2] + w1*B[2] + w2*C[2];
            const idx = y*W + x;
            if (z >= zbuf[idx]) continue;
            zbuf[idx] = z;
            const o = idx*4;
            data[o] = r; data[o+1] = g; data[o+2] = b; data[o+3] = 255;
        }
    }
}

function projectPoint(pt, mode, V, P, W, H) {
    let q = [pt[0],pt[1],pt[2],1];
    if (mode === 'xz')      q = [q[0], q[2], -q[1], 1];
    else if (mode === 'yz') q = [-q[2], q[1], q[0], 1];
    q = Mat4.mulVec(P, Mat4.mulVec(V, q));
    const w = (mode === 'persp') ? q[3] : 1;
    const inv = Math.abs(w) > 1e-6 ? 1/w : 1;
    return [ (q[0]*inv*0.5+0.5)*W, (1-(q[1]*inv*0.5+0.5))*H ];
}

function drawAxesAndGrid(ctx, mode, W, H, V, P) {
    ctx.save();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    const step = 0.25;
    for (let t = -2; t <= 2; t += step) {
        const p1 = projectPoint([t,-2,0], mode, V, P, W, H);
        const p2 = projectPoint([t, 2,0], mode, V, P, W, H);
        ctx.beginPath(); ctx.moveTo(p1[0],p1[1]); ctx.lineTo(p2[0],p2[1]); ctx.stroke();
        const p3 = projectPoint([-2,t,0], mode, V, P, W, H);
        const p4 = projectPoint([ 2,t,0], mode, V, P, W, H);
        ctx.beginPath(); ctx.moveTo(p3[0],p3[1]); ctx.lineTo(p4[0],p4[1]); ctx.stroke();
    }
    const O = projectPoint([0,0,0], mode, V, P, W, H);
    const X = projectPoint([1,0,0], mode, V, P, W, H);
    const Y = projectPoint([0,1,0], mode, V, P, W, H);
    const Z = projectPoint([0,0,1], mode, V, P, W, H);
    ctx.strokeStyle = '#f44'; ctx.beginPath(); ctx.moveTo(O[0],O[1]); ctx.lineTo(X[0],X[1]); ctx.stroke();
    ctx.strokeStyle = '#4f4'; ctx.beginPath(); ctx.moveTo(O[0],O[1]); ctx.lineTo(Y[0],Y[1]); ctx.stroke();
    ctx.strokeStyle = '#44f'; ctx.beginPath(); ctx.moveTo(O[0],O[1]); ctx.lineTo(Z[0],Z[1]); ctx.stroke();
    ctx.restore();
}

function drawAxisP1P2(ctx, mode, W, H, V, P, M) {
    const p1 = Mat4.mulVec(M, [state.p1[0],state.p1[1],state.p1[2],1]);
    const p2 = Mat4.mulVec(M, [state.p2[0],state.p2[1],state.p2[2],1]);
    const s1 = projectPoint(p1, mode, V, P, W, H);
    const s2 = projectPoint(p2, mode, V, P, W, H);
    ctx.save();
    ctx.setLineDash([6,4]);
    ctx.strokeStyle = '#ff0';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(s1[0],s1[1]); ctx.lineTo(s2[0],s2[1]); ctx.stroke();
    ctx.restore();
}

function updateDiagnostics() {
    const V = model.vertices.length;
    const F = model.triangles.length;
    const edgeSet = new Set();
    for (const [a,b,c] of model.triangles) {
        for (const [x,y] of [[a,b],[b,c],[c,a]]) {
            const k = x<y ? x+'_'+y : y+'_'+x;
            edgeSet.add(k);
        }
    }
    const E = edgeSet.size;
    const chi = V - E + F;
    const M = buildModelMatrix();
    let cx=0, cy=0, cz=0;
    for (const v of model.vertices) {
        const p = Mat4.mulVec(M, [v[0],v[1],v[2],1]);
        cx+=p[0]; cy+=p[1]; cz+=p[2];
    }
    cx/=V; cy/=V; cz/=V;
    let area = 0;
    for (const [a,b,c] of model.triangles) {
        const A = Mat4.mulVec(M, [model.vertices[a][0],model.vertices[a][1],model.vertices[a][2],1]);
        const B = Mat4.mulVec(M, [model.vertices[b][0],model.vertices[b][1],model.vertices[b][2],1]);
        const C = Mat4.mulVec(M, [model.vertices[c][0],model.vertices[c][1],model.vertices[c][2],1]);
        const ab = Vec3.sub(B,A), ac = Vec3.sub(C,A);
        area += 0.5*Math.hypot(...Vec3.cross(ab,ac));
    }
    document.getElementById('diag').innerHTML = `
        <div>V = ${V}, E = ${E}, F = ${F}</div>
        <div>V − E + F = <b class="${chi===0?'ok':'bad'}">${chi}</b>
            ${chi===0?'(род 1 — с отверстием)':''}</div>
        <div>Центр масс: (${cx.toFixed(3)}, ${cy.toFixed(3)}, ${cz.toFixed(3)})</div>
        <div>Площадь: ${area.toFixed(3)}</div>
    `;
}

function updateMatrixDisplay() {
    const M = buildModelMatrix();
    const tbl = document.getElementById('mat');
    let html = '';
    for (let i = 0; i < 4; i++) {
        html += '<tr>';
        for (let j = 0; j < 4; j++) html += `<td>${M[i*4+j].toFixed(2)}</td>`;
        html += '</tr>';
    }
    tbl.innerHTML = html;
}

function rebuildModel(seed) {
    const L = generateLetterSh();
    const D = generateDetail(seed);
    for (const v of L.vertices) v[0] -= 1.5;
    for (const v of D.vertices) v[0] += 1.5;
    const vertices = [...L.vertices, ...D.vertices];
    const tris = [...L.triangles];
    const base = L.vertices.length;
    for (const [a,b,c] of D.triangles) tris.push([a+base, b+base, c+base]);
    model = { vertices, triangles: tris, meta: D.meta };
    updateDiagnostics();
    updateMatrixDisplay();
    renderAll();
}

function renderAll() {
    const modes = ['xy','xz','yz','persp'];
    for (let i = 0; i < 4; i++) drawViewport(ctxs[i], canvases[i], modes[i]);
}

function resizeAll() {
    const dpr = window.devicePixelRatio || 1;
    for (let i = 0; i < 4; i++) {
        const rect = viewports[i].getBoundingClientRect();
        canvases[i].width  = Math.floor(rect.width*dpr);
        canvases[i].height = Math.floor(rect.height*dpr);
        canvases[i].style.width  = rect.width+'px';
        canvases[i].style.height = rect.height+'px';
    }
    renderAll();
}

function bindUI() {
    const ids = ['tx','ty','tz','sx','sy','sz','rx','ry','rz','ang',
                 'lx','ly','lz','p1x','p1y','p1z','p2x','p2y','p2z'];
    ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', () => {
            state.tx = +document.getElementById('tx').value;
            state.ty = +document.getElementById('ty').value;
            state.tz = +document.getElementById('tz').value;
            state.sx = +document.getElementById('sx').value;
            state.sy = +document.getElementById('sy').value;
            state.sz = +document.getElementById('sz').value;
            state.rx = +document.getElementById('rx').value;
            state.ry = +document.getElementById('ry').value;
            state.rz = +document.getElementById('rz').value;
            state.angle = +document.getElementById('ang').value;
            state.p1 = [+document.getElementById('p1x').value,
                        +document.getElementById('p1y').value,
                        +document.getElementById('p1z').value];
            state.p2 = [+document.getElementById('p2x').value,
                        +document.getElementById('p2y').value,
                        +document.getElementById('p2z').value];
            state.light = [+document.getElementById('lx').value,
                           +document.getElementById('ly').value,
                           +document.getElementById('lz').value];
            renderAll(); updateMatrixDisplay(); updateDiagnostics();
        });
    });
    document.getElementById('gen').addEventListener('click', () => {
        rebuildModel(+document.getElementById('seed').value || 1);
    });
    document.getElementById('reset').addEventListener('click', () => {
        ['tx','ty','tz'].forEach(id => document.getElementById(id).value = 0);
        ['rx','ry','rz','ang'].forEach(id => document.getElementById(id).value = 0);
        ['sx','sy','sz'].forEach(id => document.getElementById(id).value = 1);
        state.tx=state.ty=state.tz=0;
        state.sx=state.sy=state.sz=1;
        state.rx=state.ry=state.rz=0; state.angle=0;
        renderAll(); updateMatrixDisplay(); updateDiagnostics();
    });

    let dragging=false, lastX=0, lastY=0;
    const vp3 = viewports[3];
    vp3.addEventListener('mousedown', e => { dragging=true; lastX=e.clientX; lastY=e.clientY; });
    window.addEventListener('mouseup', () => dragging=false);
    window.addEventListener('mousemove', e => {
        if (!dragging) return;
        const dx=e.clientX-lastX, dy=e.clientY-lastY;
        lastX=e.clientX; lastY=e.clientY;
        const eye=state.cam.eye, t=state.cam.target;
        let vx=eye[0]-t[0], vy=eye[1]-t[1], vz=eye[2]-t[2];
        let r=Math.hypot(vx,vy,vz);
        let theta=Math.atan2(vx,vz), phi=Math.acos(vy/r);
        theta -= dx*0.01; phi -= dy*0.01;
        phi = Math.max(0.05, Math.min(Math.PI-0.05, phi));
        state.cam.eye = [
            t[0]+r*Math.sin(phi)*Math.sin(theta),
            t[1]+r*Math.cos(phi),
            t[2]+r*Math.sin(phi)*Math.cos(theta)
        ];
        renderAll();
    });
    vp3.addEventListener('wheel', e => {
        e.preventDefault();
        const eye=state.cam.eye, t=state.cam.target;
        const dir=Vec3.sub(eye,t); const len=Math.hypot(...dir);
        const k=Math.max(0.5, Math.min(20, len*(e.deltaY>0?1.1:0.9)))/len;
        state.cam.eye = [t[0]+dir[0]*k, t[1]+dir[1]*k, t[2]+dir[2]*k];
        renderAll();
    }, { passive:false });
}

window.addEventListener('resize', resizeAll);
resizeAll();
bindUI();
rebuildModel(42);