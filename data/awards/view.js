/* The 3D view of the awards in About Us. site.js opens it when a visitor taps an award.
   The words and logos come from the photos, see the print-....js files. The shapes are
   the corners of each award in its photo. */
(() => {
  const {
    NoToneMapping,
    EdgesGeometry,
    LineSegments,
    LineBasicMaterial,
    BackSide,
    BoxGeometry,
    BufferGeometry,
    CanvasTexture,
    Color,
    DoubleSide,
    ExtrudeGeometry,
    Float32BufferAttribute,
    Group,
    Mesh,
    MeshBasicMaterial,
    MeshPhysicalMaterial,
    PerspectiveCamera,
    PlaneGeometry,
    PMREMGenerator,
    Scene,
    Shape,
    SRGBColorSpace,
    TextureLoader,
    Raycaster,
    Vector2,
    WebGLRenderer,
  } = window.THREE;

  const S = 1 / 1000; // 1000 points of the photo = 1
  const SHAPES = {
    "dental-students-2018": {
      floor: 1770,
      outline: [
        [637, 375],
        [1153, 1095],
        [1157, 1338],
        [925, 1625],
        [408, 1635],
        [165, 1355],
        [160, 1108],
      ],
      middle: 657,
      depth: 0.05,
      bevel: 0.008,
      tint: "#fff0dd",
      line: "#c9a77f",
      base: [[1010, 400], [1036, 420], 1690, 1770],
    },
    "dental-association-2019": {
      floor: 1732,
      outline: [
        [680, 485],
        [837, 507],
        [981, 572],
        [1100, 673],
        [1186, 804],
        [1230, 952],
        [1230, 1108],
        [1186, 1256],
        [1100, 1387],
        [981, 1488],
        [837, 1553],
        [680, 1575],
        [523, 1553],
        [379, 1488],
        [260, 1387],
        [174, 1256],
        [130, 1108],
        [130, 952],
        [174, 804],
        [260, 673],
        [379, 572],
        [523, 507],
      ],
      middle: 675,
      depth: 0.075,
      bevel: 0.034,
      tint: "#cfe4d3",
      line: "#7fa08c",
      base: [[530, 150], [693, 300], 1572, 1732],
    },
    "apdsa-2019": {
      floor: 1770,
      outline: [
        [672, 280],
        [950, 810],
        [1103, 1090],
        [925, 1585],
        [430, 1592],
        [385, 1500],
        [335, 1400],
        [287, 1270],
        [257, 1130],
        [247, 985],
        [252, 905],
        [275, 800],
        [315, 690],
        [370, 590],
        [450, 480],
        [555, 372],
      ],
      middle: 677,
      depth: 0.085,
      bevel: 0.018,
      tint: "#c6e3cd",
      line: "#7ea888",
      base: [[680, 170], [863, 330], 1588, 1770],
    },
  };

  // A block that is smaller at the top: [width, depth] at the top and at the bottom
  function block([tw, td], [bw, bd], height) {
    const t = [(tw * S) / 2, (td * S) / 2],
      b = [(bw * S) / 2, (bd * S) / 2];
    const at = (x, y, z) => {
      const [w, d] = y ? t : b;
      return [x * w, y * height, z * d];
    };
    const faces = [
      [
        [-1, 0, 1],
        [1, 0, 1],
        [1, 1, 1],
        [-1, 1, 1],
      ],
      [
        [1, 0, -1],
        [-1, 0, -1],
        [-1, 1, -1],
        [1, 1, -1],
      ],
      [
        [1, 0, 1],
        [1, 0, -1],
        [1, 1, -1],
        [1, 1, 1],
      ],
      [
        [-1, 0, -1],
        [-1, 0, 1],
        [-1, 1, 1],
        [-1, 1, -1],
      ],
      [
        [-1, 1, 1],
        [1, 1, 1],
        [1, 1, -1],
        [-1, 1, -1],
      ],
      [
        [-1, 0, -1],
        [1, 0, -1],
        [1, 0, 1],
        [-1, 0, 1],
      ],
    ];
    const points = faces.flatMap(([a, b2, c, d]) => [a, b2, c, a, c, d].flatMap((p) => at(...p)));
    const shape = new BufferGeometry();
    shape.setAttribute("position", new Float32BufferAttribute(points, 3));
    shape.computeVertexNormals();
    return shape;
  }

  // The room that the glass mirrors: white lamps and a few darker walls
  function room(renderer) {
    const scene = new Scene();
    const add = (size, place, color, power = 1) => {
      const mesh = new Mesh(new BoxGeometry(...size), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) }));
      mesh.position.set(...place);
      mesh.lookAt(0, 0, 0);
      scene.add(mesh);
    };
    scene.add(new Mesh(new BoxGeometry(20, 20, 20), new MeshBasicMaterial({ color: "#8fa3b3", side: BackSide })));
    add([5, 2, 0.1], [0, 8, 3], "#ffffff", 7);
    add([1.2, 8, 0.1], [-8, 2, 3], "#ffffff", 6);
    add([1.2, 8, 0.1], [8, 1, -1], "#fff1dc", 5);
    add([3, 6, 0.1], [4, 1, -8], "#ffffff", 3);
    add([3, 9, 0.1], [-5, 0, -7], "#2b4054", 1);
    add([3, 9, 0.1], [7, 0, 5], "#2b4054", 1);
    add([20, 20, 0.1], [0, -9, 0], "#c9b08c", 1);
    const light = new PMREMGenerator(renderer);
    const { texture } = light.fromScene(scene, 0.015);
    light.dispose();
    return texture;
  }

  // The light that is seen through the glass. Without it the dark words could not be read on the dark page
  function glow() {
    const canvas = Object.assign(document.createElement("canvas"), { width: 256, height: 256 });
    const pen = canvas.getContext("2d");
    const fade = pen.createLinearGradient(0, 0, 90, 256);
    fade.addColorStop(0, "#ffffff");
    fade.addColorStop(0.45, "#f3f6f7");
    fade.addColorStop(0.62, "#fbfaf6");
    fade.addColorStop(1, "#c3d0d8");
    pen.fillStyle = fade;
    pen.fillRect(0, 0, 256, 256);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }

  // Shows the award in the canvas. Gives back a function that stops it.
  window.showAward = async function (canvas, name, print, { still = false, close } = {}) {
    const award = SHAPES[name];
    const texture = await new TextureLoader().loadAsync(print);
    const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    renderer.toneMapping = NoToneMapping;
    const scene = new Scene();
    scene.environment = room(renderer);
    const camera = new PerspectiveCamera(26, 1, 0.1, 20);

    const bottom = award.floor;
    const xs = award.outline.map(([x]) => x),
      ys = award.outline.map(([, y]) => y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const px = (x) => (x - award.middle) * S,
      py = (y) => (bottom - y) * S;

    // The faces are clear. The edges are thicker glass, so they have more color and light
    const face = new MeshPhysicalMaterial({
      roughness: 0.02,
      transmission: 1,
      ior: 1.5,
      thickness: award.depth,
      attenuationColor: award.tint,
      attenuationDistance: 1.2,
      envMapIntensity: 0.55,
      depthWrite: false,
      flatShading: true,
      side: DoubleSide,
    });
    const edge = face.clone();
    Object.assign(edge, { thickness: 0.45, attenuationDistance: 0.5, envMapIntensity: 1.1, ior: 1.6 });
    const clear = edge.clone();
    Object.assign(clear, { attenuationColor: new Color("#f4f6f1"), thickness: 0.2, envMapIntensity: 0.9 });
    const line = new LineBasicMaterial({ color: award.line, transparent: true, opacity: 0.4, depthWrite: false });
    const light = new LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.45, depthWrite: false });
    const model = new Group();
    // The bevel grows outward, so the shape is drawn a little smaller first
    const cx = (x0 + x1) / 2,
      cy = (y0 + y1) / 2;
    const inset = (v, c, size) => c + (v - c) * (1 - (2 * award.bevel) / (size * S));
    const shape = new Shape();
    award.outline.forEach(([x, y], i) => shape[i ? "lineTo" : "moveTo"](px(inset(x, cx, x1 - x0)), py(inset(y, cy, y1 - y0))));
    const plate = new ExtrudeGeometry(shape, {
      depth: award.depth,
      bevelEnabled: true,
      bevelSize: award.bevel,
      bevelThickness: Math.min(award.bevel, 0.022),
      bevelSegments: 1,
    });
    plate.translate(0, 0, -award.depth / 2);
    model.add(new Mesh(plate, [face, edge]), new LineSegments(new EdgesGeometry(plate, 8), line));
    const [top, foot, topY, footY] = award.base;
    const stand = block(top, foot, (footY - topY) * S);
    model.add(new Mesh(stand, clear), new LineSegments(new EdgesGeometry(stand, 8), light));

    const front = new Mesh(
      new PlaneGeometry((x1 - x0) * S, (y1 - y0) * S),
      new MeshBasicMaterial({ map: texture, transparent: true, side: DoubleSide, toneMapped: false, depthWrite: false }),
    );
    front.position.set(px(cx), py(cy), award.depth / 2 + Math.min(award.bevel, 0.022) + 0.001);
    front.renderOrder = 2;
    model.add(front);

    scene.add(model);
    // Only the glass sees the light behind it. On the page itself it is not drawn
    const behind = new MeshBasicMaterial({ map: glow(), depthWrite: false, depthTest: false });
    const back = new Mesh(new PlaneGeometry(7, 4), behind);
    back.onBeforeRender = () => {
      behind.colorWrite = renderer.getRenderTarget() !== null;
    };
    back.frustumCulled = false;
    scene.add(back);

    const middle = py(y0) / 2;
    let wide = 0;
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const half = Math.tan((13 * Math.PI) / 180);
      wide = Math.max((py(y0) / 2 / half) * 1.24, (0.6 / half / camera.aspect) * 1.12) + 0.1;
      camera.updateProjectionMatrix();
      draw();
    };

    // True when the award itself is at this place of the screen
    const ray = new Raycaster();
    const onAward = (e) => {
      const box = canvas.getBoundingClientRect();
      ray.setFromCamera(new Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera);
      return ray.intersectObjects(model.children.filter((part) => part.isMesh)).length > 0;
    };

    // Turning: by hand, or a slow look around at the start
    let turn = still ? 0 : -1.1,
      tilt = 0.07,
      speed = 0,
      held = null,
      begin = performance.now(),
      touched = still,
      frame = 0,
      far = 0;
    const draw = () => {
      model.rotation.y = turn;
      camera.position.set(0, middle + Math.sin(tilt) * wide, Math.cos(tilt) * wide);
      camera.lookAt(0, middle, 0);
      back.position
        .copy(camera.position)
        .multiplyScalar(-0.5)
        .setY(middle - Math.sin(tilt));
      back.quaternion.copy(camera.quaternion);
      renderer.render(scene, camera);
    };
    const tick = (now) => {
      if (!canvas.isConnected) return stop(); // the page was drawn again, for example in another language
      frame = requestAnimationFrame(tick);
      if (!touched) {
        const t = (now - begin) / 1000;
        turn = -1.1 * Math.exp(-2.2 * t) + 0.42 * Math.sin(Math.max(0, t - 1) * 0.8);
      } else if (!held && Math.abs(speed) > 0.0005) {
        turn += speed;
        speed *= 0.95;
      } else if (!held) return;
      draw();
    };
    const turnBy = (x, y = 0) => {
      touched = true;
      turn += x;
      tilt = Math.min(0.9, Math.max(-0.6, tilt + y));
      draw();
    };
    canvas.onpointerdown = (e) => {
      held = [e.clientX, e.clientY];
      far = 0;
      speed = 0;
      touched = true;
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      if (!held) return;
      const x = (e.clientX - held[0]) * 0.011;
      far += Math.abs(e.clientX - held[0]) + Math.abs(e.clientY - held[1]);
      speed = still ? 0 : x;
      turnBy(x, (e.clientY - held[1]) * 0.006);
      held = [e.clientX, e.clientY];
    };
    canvas.onpointerup = canvas.onpointercancel = () => {
      held = null;
    };
    // A tap next to the award closes it
    canvas.onclick = (e) => {
      if (far < 8 && !onAward(e)) close?.();
    };
    canvas.onkeydown = (e) => {
      const step = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
      if (step) {
        e.preventDefault();
        speed = 0;
        turnBy(...step);
      }
    };
    const watch = new ResizeObserver(resize);
    function stop() {
      cancelAnimationFrame(frame);
      watch.disconnect();
      scene.traverse((part) => {
        part.geometry?.dispose();
        [part.material].flat().forEach((material) => {
          material?.map?.dispose();
          material?.dispose();
        });
      });
      scene.environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    }
    watch.observe(canvas);
    resize();
    tick(begin);
    return stop;
  };
})();
