// COSMOS LAB — Three.js 고도화 3D 태양계 & 심우주 시뮬레이션 엔진
(function () {
  const container = document.getElementById("solar3dCanvasWrap");
  const labelsLayer = document.getElementById("planetLabelsLayer");
  const planetDock = document.getElementById("planetDock");
  const infoPanel = document.getElementById("telemetryPanel");
  const infoCloseBtn = document.getElementById("telemetryCloseBtn");
  const playPauseBtn = document.getElementById("playPauseBtn");
  const speedSlider = document.getElementById("speedSlider");
  const speedValueEl = document.getElementById("speedValue");
  const toggleOrbitsBtn = document.getElementById("toggleOrbitsBtn");
  const toggleLabelsBtn = document.getElementById("toggleLabelsBtn");
  const resetViewBtn = document.getElementById("resetViewBtn");

  if (!container || typeof THREE === "undefined") {
    if (container) {
      container.innerHTML =
        '<div class="three-fallback">Three.js 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 새로고침해 주세요.</div>';
    }
    return;
  }

  // =========================================================================
  // 1. 씬, 카메라, 렌더러 초기화
  // =========================================================================
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x020308);

  const camera = new THREE.PerspectiveCamera(
    48,
    container.clientWidth / container.clientHeight,
    0.1,
    2400
  );

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance"
  });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  container.appendChild(renderer.domElement);

  // 조명: 태양 중심 광원 + 심우주 은은한 성간 반사광
  const sunLight = new THREE.PointLight(0xfff4e0, 2.7, 900, 0.55);
  sunLight.position.set(0, 0, 0);
  scene.add(sunLight);

  const ambientLight = new THREE.AmbientLight(0x384b7a, 0.34);
  scene.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight(0x6fa8ff, 0x0b0f1e, 0.25);
  scene.add(hemiLight);

  // =========================================================================
  // 2. 절차적(Procedural) 고해상도 텍스처 & 셰이더 유틸리티
  // =========================================================================
  function createGlowTexture(innerColor, midColor, outerColor) {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.28, midColor);
    grad.addColorStop(0.65, outerColor);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  function createPlanetTexture(type) {
    const w = 512;
    const h = 256;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");

    // 간단한 결정적 난수 (행성마다 일관된 무늬)
    let seed = type.split("").reduce((acc, c) => acc + c.charCodeAt(0) * 131, 17);
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    if (type === "mercury") {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#7c8594");
      grad.addColorStop(0.5, "#9aa3b2");
      grad.addColorStop(1, "#6f7785");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 160; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = rand() * 14 + 2;
        ctx.fillStyle = `rgba(45, 52, 65, ${0.18 + rand() * 0.28})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(215, 224, 238, ${0.15 + rand() * 0.2})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    } else if (type === "venus") {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#c89546");
      grad.addColorStop(0.3, "#e8c47a");
      grad.addColorStop(0.5, "#f3d89b");
      grad.addColorStop(0.75, "#d8a85c");
      grad.addColorStop(1, "#b47d34");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 42; i++) {
        const y = rand() * h;
        ctx.fillStyle = `rgba(255, 240, 200, ${0.08 + rand() * 0.14})`;
        ctx.fillRect(0, y, w, rand() * 12 + 3);
      }
    } else if (type === "earth") {
      const ocean = ctx.createLinearGradient(0, 0, 0, h);
      ocean.addColorStop(0, "#103b7a");
      ocean.addColorStop(0.5, "#1557b0");
      ocean.addColorStop(1, "#0d2f66");
      ctx.fillStyle = ocean;
      ctx.fillRect(0, 0, w, h);

      // 대륙 덩어리
      for (let i = 0; i < 34; i++) {
        const cx = rand() * w;
        const cy = 28 + rand() * (h - 56);
        const rx = rand() * 44 + 14;
        const ry = rand() * 24 + 10;
        ctx.fillStyle = rand() > 0.35 ? "#2e8b57" : "#4d9a55";
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();

        if (rand() > 0.5) {
          ctx.fillStyle = "rgba(186, 162, 108, 0.5)";
          ctx.beginPath();
          ctx.ellipse(cx + 6, cy + 2, rx * 0.48, ry * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 남·북극 빙하
      ctx.fillStyle = "rgba(241, 245, 249, 0.9)";
      ctx.fillRect(0, 0, w, 16);
      ctx.fillRect(0, h - 16, w, 16);
    } else if (type === "earth_clouds") {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < 110; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const rx = rand() * 36 + 10;
        const ry = rand() * 9 + 3;
        ctx.fillStyle = `rgba(255, 255, 255, ${0.14 + rand() * 0.28})`;
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, (rand() - 0.5) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (type === "mars") {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#b95033");
      grad.addColorStop(0.5, "#d86b45");
      grad.addColorStop(1, "#9a3b22");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 95; i++) {
        const x = rand() * w;
        const y = 18 + rand() * (h - 36);
        const rx = rand() * 28 + 6;
        const ry = rand() * 14 + 4;
        ctx.fillStyle = rand() > 0.5 ? "rgba(110, 38, 22, 0.34)" : "rgba(242, 146, 98, 0.24)";
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(248, 250, 252, 0.72)";
      ctx.fillRect(0, 0, w, 10);
      ctx.fillRect(0, h - 9, w, 9);
    } else if (type === "jupiter") {
      const bands = [
        "#a88261", "#e8d2b0", "#c48458", "#f1dfc2", "#b86b43",
        "#e6ceb0", "#9e5c3b", "#ead4b4", "#c58456", "#a47a5b"
      ];
      const bandH = h / bands.length;
      bands.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, i * bandH, w, bandH + 2);
      });

      // 난류 구름 물결
      for (let i = 0; i < 55; i++) {
        ctx.fillStyle = `rgba(255, 240, 220, ${0.08 + rand() * 0.14})`;
        ctx.fillRect(0, rand() * h, w, rand() * 6 + 1.5);
      }

      // 대적점 (Great Red Spot)
      ctx.fillStyle = "#b8442a";
      ctx.beginPath();
      ctx.ellipse(w * 0.62, h * 0.64, 30, 15, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(248, 210, 175, 0.65)";
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (type === "saturn") {
      const bands = [
        "#c2a878", "#e5d3a7", "#d3bc8d", "#f0e1ba", "#c8b07e",
        "#e2cf9e", "#bda270", "#d9c493"
      ];
      const bandH = h / bands.length;
      bands.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, i * bandH, w, bandH + 2);
      });
      for (let i = 0; i < 36; i++) {
        ctx.fillStyle = `rgba(255, 248, 225, ${0.06 + rand() * 0.1})`;
        ctx.fillRect(0, rand() * h, w, rand() * 5 + 1);
      }
    } else if (type === "uranus") {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#74d4e2");
      grad.addColorStop(0.5, "#a6edf5");
      grad.addColorStop(1, "#5bc0d4");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = `rgba(220, 252, 255, ${0.08 + rand() * 0.1})`;
        ctx.fillRect(0, rand() * h, w, rand() * 7 + 2);
      }
    } else if (type === "neptune") {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#1d3d9e");
      grad.addColorStop(0.45, "#2b5ce0");
      grad.addColorStop(0.75, "#2349bd");
      grad.addColorStop(1, "#162d78");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 35; i++) {
        ctx.fillStyle = `rgba(147, 197, 253, ${0.08 + rand() * 0.15})`;
        ctx.fillRect(0, rand() * h, w, rand() * 6 + 1.5);
      }
      // 대흑점
      ctx.fillStyle = "rgba(15, 28, 78, 0.55)";
      ctx.beginPath();
      ctx.ellipse(w * 0.36, h * 0.58, 22, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === "moon") {
      ctx.fillStyle = "#b8bfc9";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = `rgba(70, 78, 92, ${0.15 + rand() * 0.28})`;
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * h, rand() * 10 + 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
  }

  function createRingTexture(isSaturn) {
    const w = 512;
    const h = 32;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");

    for (let x = 0; x < w; x++) {
      const t = x / w;
      let alpha = 0;
      let color = "225, 206, 165";

      if (isSaturn) {
        if (t > 0.08 && t < 0.94) {
          // 카시니 간극 (0.58 ~ 0.64)
          if (t > 0.58 && t < 0.64) {
            alpha = 0.05;
          } else {
            const wave = Math.sin(t * 75) * 0.14 + Math.cos(t * 190) * 0.08;
            alpha = Math.max(0.12, Math.min(0.88, 0.58 + wave));
            if (t < 0.25) alpha *= 0.45;
            if (t > 0.85) alpha *= 0.5;
            color = t > 0.64 ? "212, 194, 158" : "240, 224, 184";
          }
        }
      } else {
        // 천왕성 희미한 얼음 고리
        if (t > 0.25 && t < 0.88) {
          alpha = (Math.sin(t * 90) > 0.35 ? 0.28 : 0.06);
          color = "165, 243, 252";
        }
      }

      ctx.fillStyle = `rgba(${color}, ${alpha.toFixed(3)})`;
      ctx.fillRect(x, 0, 1, h);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  // 대기권 프레넬(Fresnel) 글로우 셰이더
  function createAtmosphereMesh(radius, hexColor, intensity = 0.72) {
    const geo = new THREE.SphereGeometry(radius * 1.075, 48, 48);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(hexColor) },
        uIntensity: { value: intensity }
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uIntensity;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float rim = 1.0 - max(dot(vNormal, vViewDir), 0.0);
          float glow = pow(rim, 3.2) * uIntensity;
          gl_FragColor = vec4(uColor, glow);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.FrontSide
    });
    return new THREE.Mesh(geo, mat);
  }

  // =========================================================================
  // 3. 심우주 배경: 다층 반짝이는 별빛 + 성운 구름
  // =========================================================================
  const starShaderUniforms = { uTime: { value: 0 } };

  (function buildDeepSpaceStars() {
    const count = 6500;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const palette = [
      new THREE.Color(0xcbdcff), // 청백색
      new THREE.Color(0xffffff), // 순백색
      new THREE.Color(0xffe7c2), // 황백색
      new THREE.Color(0x93c5fd), // 푸른 별
      new THREE.Color(0xfcd34d)  // 황금 별
    ];

    for (let i = 0; i < count; i++) {
      // 일부 별은 은하수 띠(평면 근처)에 더 밀집 배치
      const inBand = i < count * 0.42;
      const radius = 380 + Math.random() * 880;
      const theta = Math.random() * Math.PI * 2;
      const phi = inBand
        ? Math.PI / 2 + (Math.random() - 0.5) * 0.42
        : Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi);
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      sizes[i] = Math.random() * 2.6 + 0.8;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: starShaderUniforms,
      vertexShader: `
        attribute float aSize;
        attribute float aPhase;
        varying vec3 vColor;
        varying float vTwinkle;
        uniform float uTime;
        void main() {
          vColor = color;
          vTwinkle = 0.65 + 0.35 * sin(uTime * 1.8 + aPhase);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (340.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          float alpha = smoothstep(0.5, 0.05, dist) * vTwinkle;
          gl_FragColor = vec4(vColor, alpha);
        }
      `,
      transparent: true,
      vertexColors: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const starPoints = new THREE.Points(geo, mat);
    scene.add(starPoints);

    // 심우주 성운(Nebula) 발광 스프라이트 배치
    const nebulaConfigs = [
      { pos: [-320, 90, -420], scale: 520, colors: ["rgba(56,189,248,0.16)", "rgba(37,99,235,0.08)", "rgba(15,23,42,0)"] },
      { pos: [410, -70, -340], scale: 560, colors: ["rgba(129,140,248,0.15)", "rgba(147,51,234,0.07)", "rgba(15,23,42,0)"] },
      { pos: [60, 180, 440], scale: 480, colors: ["rgba(192,132,252,0.12)", "rgba(56,189,248,0.06)", "rgba(15,23,42,0)"] },
      { pos: [-440, -110, 260], scale: 500, colors: ["rgba(14,165,233,0.12)", "rgba(79,70,229,0.06)", "rgba(15,23,42,0)"] }
    ];

    nebulaConfigs.forEach((n) => {
      const tex = createGlowTexture(n.colors[0], n.colors[1], n.colors[2]);
      const sprMat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const spr = new THREE.Sprite(sprMat);
      spr.position.set(n.pos[0], n.pos[1], n.pos[2]);
      spr.scale.set(n.scale, n.scale, 1);
      scene.add(spr);
    });
  })();

  // =========================================================================
  // 4. 태양 (애니메이션 플라즈마 셰이더 + 다중 코로나 글로우)
  // =========================================================================
  const sunUniforms = { uTime: { value: 0 } };
  const sunGeo = new THREE.SphereGeometry(7.6, 64, 64);
  const sunMat = new THREE.ShaderMaterial({
    uniforms: sunUniforms,
    vertexShader: `
      varying vec3 vPos;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vPos = position;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vPos;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.05 + vec3(0.35, -0.2, 0.25);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 p = normalize(vPos) * 3.4;
        float n1 = fbm(p + vec3(uTime * 0.14, uTime * 0.08, -uTime * 0.1));
        float n2 = fbm(p * 2.2 - vec3(uTime * 0.22, -uTime * 0.16, uTime * 0.12));
        float plasma = clamp(n1 * 0.65 + n2 * 0.55, 0.0, 1.0);

        vec3 darkOrange = vec3(0.86, 0.24, 0.04);
        vec3 brightGold = vec3(1.0, 0.68, 0.14);
        vec3 whiteHot = vec3(1.0, 0.96, 0.82);

        vec3 col = mix(darkOrange, brightGold, smoothstep(0.2, 0.72, plasma));
        col = mix(col, whiteHot, smoothstep(0.68, 0.96, plasma));

        float rim = 1.0 - max(dot(vNormal, vViewDir), 0.0);
        col += vec3(1.0, 0.55, 0.12) * pow(rim, 2.2) * 0.75;

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  sunMesh.userData = { bodyKey: "sun" };
  scene.add(sunMesh);

  // 태양 코로나 다층 글로우
  const coronaInner = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowTexture("rgba(255,244,200,0.95)", "rgba(251,146,60,0.48)", "rgba(234,88,12,0.08)"),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  coronaInner.scale.set(28, 28, 1);
  sunMesh.add(coronaInner);

  const coronaOuter = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowTexture("rgba(253,186,116,0.35)", "rgba(245,158,11,0.14)", "rgba(56,189,248,0.02)"),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  coronaOuter.scale.set(56, 56, 1);
  sunMesh.add(coronaOuter);

  // =========================================================================
  // 5. 행성 데이터 & 3D 오브젝트 생성
  // =========================================================================
  const bodyMetadata = {
    sun: {
      name: "태양",
      en: "Sun",
      type: "G형 주계열성",
      distance: "태양계 중심",
      period: "은하 공전 약 2.3억 년",
      tilt: "7.25°",
      temp: "광구 약 5,500℃",
      moons: "8개 행성 거느림",
      desc: "태양계 전체 질량의 99.86%를 차지하는 중심 항성으로, 내부 수소 핵융합 반응을 통해 빛과 열 에너지를 방출합니다.",
      focusDist: 28,
      mesh: sunMesh
    }
  };

  const planetSpecs = [
    {
      key: "mercury",
      name: "수성",
      en: "Mercury",
      type: "지구형 행성",
      radius: 1.15,
      orbitRadius: 15,
      orbitSpeed: 0.62,
      rotSpeed: 0.008,
      tiltDeg: 0.03,
      distance: "0.39 AU",
      period: "약 88일",
      temp: "-180 ~ 430℃",
      moons: "0개",
      desc: "태양에 가장 가깝고 크기가 가장 작은 암석 행성입니다. 대기가 거의 없어 운석 구덩이가 많고 일교차가 극심합니다."
    },
    {
      key: "venus",
      name: "금성",
      en: "Venus",
      type: "지구형 행성",
      radius: 1.85,
      orbitRadius: 22,
      orbitSpeed: 0.45,
      rotSpeed: -0.004,
      tiltDeg: 177.4,
      atmosphere: 0xf6c978,
      distance: "0.72 AU",
      period: "약 225일",
      temp: "약 460℃",
      moons: "0개",
      desc: "두꺼운 이산화탄소 대기의 폭주 온실 효과로 태양계에서 가장 뜨겁고, 지구와 반대 방향으로 역자전합니다."
    },
    {
      key: "earth",
      name: "지구",
      en: "Earth",
      type: "지구형 행성",
      radius: 2.05,
      orbitRadius: 31,
      orbitSpeed: 0.34,
      rotSpeed: 0.022,
      tiltDeg: 23.4,
      atmosphere: 0x38bdf8,
      hasClouds: true,
      hasMoon: true,
      distance: "1.00 AU",
      period: "365.25일",
      temp: "평균 약 15℃",
      moons: "1개 (달)",
      desc: "액체 물과 질소·산소 대기, 강력한 자기장이 어우러져 생명체가 번성하는 푸른 행성입니다."
    },
    {
      key: "mars",
      name: "화성",
      en: "Mars",
      type: "지구형 행성",
      radius: 1.5,
      orbitRadius: 41,
      orbitSpeed: 0.26,
      rotSpeed: 0.02,
      tiltDeg: 25.2,
      atmosphere: 0xf87171,
      distance: "1.52 AU",
      period: "약 687일",
      temp: "평균 약 -63℃",
      moons: "2개 (포보스·데이모스)",
      desc: "표면의 산화철 먼지로 붉게 빛나며, 태양계 최고 화산인 올림푸스 산과 거대한 마리네리스 협곡이 있습니다."
    },
    {
      key: "jupiter",
      name: "목성",
      en: "Jupiter",
      type: "목성형 가스 행성",
      radius: 4.8,
      orbitRadius: 64,
      orbitSpeed: 0.145,
      rotSpeed: 0.042,
      tiltDeg: 3.1,
      atmosphere: 0xfdba74,
      galileanMoons: true,
      distance: "5.20 AU",
      period: "약 11.9년",
      temp: "구름 상층 약 -110℃",
      moons: "95개 이상",
      desc: "태양계 최대 규모의 가스 행성으로 거대 폭풍 대적점과 갈릴레이 4대 위성(이오·유로파·가니메데·칼리스토)을 거느립니다."
    },
    {
      key: "saturn",
      name: "토성",
      en: "Saturn",
      type: "목성형 가스 행성",
      radius: 4.05,
      orbitRadius: 87,
      orbitSpeed: 0.105,
      rotSpeed: 0.036,
      tiltDeg: 26.7,
      ring: { inner: 5.2, outer: 9.8, isSaturn: true },
      distance: "9.58 AU",
      period: "약 29.5년",
      temp: "구름 상층 약 -140℃",
      moons: "146개 이상",
      desc: "얼음과 암석 입자로 이루어진 장엄한 고리가 특징이며, 평균 밀도가 물보다 낮은 유일한 행성입니다."
    },
    {
      key: "uranus",
      name: "천왕성",
      en: "Uranus",
      type: "얼음 거대 행성",
      radius: 2.85,
      orbitRadius: 112,
      orbitSpeed: 0.075,
      rotSpeed: -0.025,
      tiltDeg: 97.8,
      atmosphere: 0x67e8f9,
      ring: { inner: 3.8, outer: 5.5, isSaturn: false },
      distance: "19.2 AU",
      period: "약 84년",
      temp: "약 -195℃",
      moons: "28개 이상",
      desc: "자전축이 약 98° 기울어져 옆으로 누워 굴러가듯 공전하며, 메테인 대기 때문에 청록색을 띱니다."
    },
    {
      key: "neptune",
      name: "해왕성",
      en: "Neptune",
      type: "얼음 거대 행성",
      radius: 2.75,
      orbitRadius: 136,
      orbitSpeed: 0.056,
      rotSpeed: 0.028,
      tiltDeg: 28.3,
      atmosphere: 0x60a5fa,
      distance: "30.1 AU",
      period: "약 165년",
      temp: "약 -200℃",
      moons: "16개 이상",
      desc: "수학적 중력 계산으로 존재가 먼저 예측된 태양계 최외곽 행성이며, 시속 2,000km의 초음속 강풍이 붑니다."
    }
  ];

  const planetInstances = [];
  const clickableMeshes = [sunMesh];
  const orbitLines = [];

  planetSpecs.forEach((spec, idx) => {
    // 궤도선 생성
    const orbitPoints = [];
    const segments = 160;
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      orbitPoints.push(new THREE.Vector3(Math.cos(a) * spec.orbitRadius, 0, Math.sin(a) * spec.orbitRadius));
    }
    const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPoints);
    const orbitMat = new THREE.LineBasicMaterial({
      color: 0x3b4d70,
      transparent: true,
      opacity: 0.42
    });
    const orbitLine = new THREE.Line(orbitGeo, orbitMat);
    scene.add(orbitLine);
    orbitLines.push({ key: spec.key, line: orbitLine, mat: orbitMat });

    // 공전 피벗 & 행성 그룹
    const orbitGroup = new THREE.Group();
    const initialAngle = idx * 1.15 + 0.4;
    orbitGroup.position.set(
      Math.cos(initialAngle) * spec.orbitRadius,
      0,
      Math.sin(initialAngle) * spec.orbitRadius
    );
    scene.add(orbitGroup);

    const tiltGroup = new THREE.Group();
    tiltGroup.rotation.z = THREE.MathUtils.degToRad(spec.tiltDeg);
    orbitGroup.add(tiltGroup);

    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(spec.radius, 48, 48),
      new THREE.MeshStandardMaterial({
        map: createPlanetTexture(spec.key),
        roughness: spec.key === "earth" ? 0.52 : 0.78,
        metalness: 0.06
      })
    );
    mesh.userData = { bodyKey: spec.key };
    tiltGroup.add(mesh);
    clickableMeshes.push(mesh);

    // 대기권 프레넬 글로우
    if (spec.atmosphere) {
      tiltGroup.add(createAtmosphereMesh(spec.radius, spec.atmosphere, 0.7));
    }

    // 지구 구름층
    let cloudsMesh = null;
    if (spec.hasClouds) {
      cloudsMesh = new THREE.Mesh(
        new THREE.SphereGeometry(spec.radius * 1.022, 48, 48),
        new THREE.MeshStandardMaterial({
          map: createPlanetTexture("earth_clouds"),
          transparent: true,
          opacity: 0.82,
          depthWrite: false
        })
      );
      tiltGroup.add(cloudsMesh);
    }

    // 토성 / 천왕성 고리
    if (spec.ring) {
      const ringGeo = new THREE.RingGeometry(spec.ring.inner, spec.ring.outer, 128);
      // 방사형 UV 매핑 재계산
      const pos = ringGeo.attributes.position;
      const uv = ringGeo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const r = Math.sqrt(x * x + y * y);
        const u = (r - spec.ring.inner) / (spec.ring.outer - spec.ring.inner);
        uv.setXY(i, u, 0.5);
      }
      const ringMat = new THREE.MeshStandardMaterial({
        map: createRingTexture(spec.ring.isSaturn),
        side: THREE.DoubleSide,
        transparent: true,
        roughness: 0.85,
        metalness: 0.05,
        depthWrite: false
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      tiltGroup.add(ringMesh);
    }

    // 지구 달(Moon) & 목성 갈릴레이 위성
    const moons = [];
    if (spec.hasMoon) {
      const moonMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.46, 24, 24),
        new THREE.MeshStandardMaterial({ map: createPlanetTexture("moon"), roughness: 0.9 })
      );
      orbitGroup.add(moonMesh);
      moons.push({ mesh: moonMesh, dist: 3.9, speed: 1.9, angle: 0.5 });
    }
    if (spec.galileanMoons) {
      const galSpecs = [
        { dist: 6.7, r: 0.34, color: 0xfde047, speed: 2.2 },
        { dist: 8.0, r: 0.3, color: 0xe2e8f0, speed: 1.65 },
        { dist: 9.5, r: 0.44, color: 0xcbd5e1, speed: 1.15 },
        { dist: 11.2, r: 0.38, color: 0x94a3b8, speed: 0.8 }
      ];
      galSpecs.forEach((gm, i) => {
        const m = new THREE.Mesh(
          new THREE.SphereGeometry(gm.r, 18, 18),
          new THREE.MeshStandardMaterial({ color: gm.color, roughness: 0.85 })
        );
        orbitGroup.add(m);
        moons.push({ mesh: m, dist: gm.dist, speed: gm.speed, angle: i * 1.5 });
      });
    }

    const instance = {
      spec,
      orbitGroup,
      mesh,
      cloudsMesh,
      moons,
      angle: initialAngle
    };
    planetInstances.push(instance);

    bodyMetadata[spec.key] = {
      name: spec.name,
      en: spec.en,
      type: spec.type,
      distance: spec.distance,
      period: spec.period,
      tilt: `${spec.tiltDeg}°`,
      temp: spec.temp,
      moons: spec.moons,
      desc: spec.desc,
      focusDist: Math.max(spec.radius * 4.6, 8.5),
      mesh: orbitGroup
    };
  });

  // =========================================================================
  // 6. 화성~목성 소행성대 (InstancedMesh 1,400개) & 카이퍼 벨트 입자
  // =========================================================================
  const asteroidGroup = new THREE.Group();
  scene.add(asteroidGroup);

  (function buildAsteroidAndKuiperBelts() {
    // 1) 소행성대 (48 ~ 57 반경)
    const count = 1400;
    const rockGeo = new THREE.DodecahedronGeometry(0.24, 0);
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x8e95a3,
      roughness: 0.92,
      metalness: 0.12
    });
    const inst = new THREE.InstancedMesh(rockGeo, rockMat, count);
    const dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 48.2 + Math.random() * 8.6;
      const y = (Math.random() - 0.5) * 2.4;
      dummy.position.set(Math.cos(angle) * dist, y, Math.sin(angle) * dist);
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      const s = 0.45 + Math.random() * 1.35;
      dummy.scale.set(s, s * (0.7 + Math.random() * 0.5), s);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    asteroidGroup.add(inst);

    // 2) 카이퍼 벨트 외곽 얼음 먼지 띠 (148 ~ 175 반경)
    const kCount = 1300;
    const kPos = new Float32Array(kCount * 3);
    for (let i = 0; i < kCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 148 + Math.random() * 28;
      kPos[i * 3] = Math.cos(a) * d;
      kPos[i * 3 + 1] = (Math.random() - 0.5) * 6;
      kPos[i * 3 + 2] = Math.sin(a) * d;
    }
    const kGeo = new THREE.BufferGeometry();
    kGeo.setAttribute("position", new THREE.BufferAttribute(kPos, 3));
    const kMat = new THREE.PointsMaterial({
      color: 0x7dd3fc,
      size: 0.65,
      transparent: true,
      opacity: 0.38,
      depthWrite: false
    });
    const kuiper = new THREE.Points(kGeo, kMat);
    asteroidGroup.add(kuiper);
  })();

  // =========================================================================
  // 7. 커스텀 댐핑 오빗 카메라 & 시네마틱 천체 추적 컨트롤러
  // =========================================================================
  const camState = {
    targetPos: new THREE.Vector3(0, 0, 0),
    currentTarget: new THREE.Vector3(0, 0, 0),
    theta: 0.55,
    phi: 1.08,
    radius: 148,
    desiredTheta: 0.55,
    desiredPhi: 1.08,
    desiredRadius: 148,
    isDragging: false,
    lastX: 0,
    lastY: 0,
    dragMoved: false
  };

  let focusedBodyKey = null;

  function focusOnBody(key) {
    focusedBodyKey = key;
    updateDockActive(key || "overview");

    // 궤도 하이라이트
    orbitLines.forEach((o) => {
      if (o.key === key) {
        o.mat.color.setHex(0x38bdf8);
        o.mat.opacity = 0.92;
      } else {
        o.mat.color.setHex(0x3b4d70);
        o.mat.opacity = 0.42;
      }
    });

    if (!key) {
      camState.desiredRadius = 152;
      camState.desiredPhi = 1.06;
      infoPanel.classList.remove("open");
      return;
    }

    const meta = bodyMetadata[key];
    if (!meta) return;
    camState.desiredRadius = meta.focusDist;
    camState.desiredPhi = Math.min(camState.desiredPhi, 1.24);
    showTelemetry(meta);
  }

  function showTelemetry(meta) {
    document.getElementById("telBadge").textContent = meta.type;
    document.getElementById("telTitle").textContent = `${meta.name} (${meta.en})`;
    document.getElementById("telDesc").textContent = meta.desc;
    document.getElementById("telDist").textContent = meta.distance;
    document.getElementById("telPeriod").textContent = meta.period;
    document.getElementById("telTilt").textContent = meta.tilt;
    document.getElementById("telTemp").textContent = meta.temp;
    document.getElementById("telMoons").textContent = meta.moons;
    infoPanel.classList.add("open");
  }

  // 마우스 & 터치 드래그 회전 / 휠 줌
  const domEl = renderer.domElement;

  domEl.addEventListener("pointerdown", (e) => {
    camState.isDragging = true;
    camState.dragMoved = false;
    camState.lastX = e.clientX;
    camState.lastY = e.clientY;
    domEl.setPointerCapture(e.pointerId);
  });

  domEl.addEventListener("pointermove", (e) => {
    if (camState.isDragging) {
      const dx = e.clientX - camState.lastX;
      const dy = e.clientY - camState.lastY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) camState.dragMoved = true;

      camState.desiredTheta -= dx * 0.0062;
      camState.desiredPhi = Math.max(0.14, Math.min(Math.PI - 0.14, camState.desiredPhi - dy * 0.0058));
      camState.lastX = e.clientX;
      camState.lastY = e.clientY;
    } else {
      handleHover(e);
    }
  });

  domEl.addEventListener("pointerup", (e) => {
    camState.isDragging = false;
    if (!camState.dragMoved) {
      handleClickPick(e);
    }
  });

  domEl.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1.11 : 0.9;
      camState.desiredRadius = Math.max(6.5, Math.min(420, camState.desiredRadius * factor));
    },
    { passive: false }
  );

  // =========================================================================
  // 8. 3D 레이캐스팅 (클릭으로 천체 선택) & 3D→2D 플로팅 라벨
  // =========================================================================
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();

  function updatePointerNDC(e) {
    const rect = domEl.getBoundingClientRect();
    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function handleHover(e) {
    updatePointerNDC(e);
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(clickableMeshes, false);
    domEl.style.cursor = hits.length > 0 ? "pointer" : "grab";
  }

  function handleClickPick(e) {
    updatePointerNDC(e);
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(clickableMeshes, false);
    if (hits.length > 0) {
      const key = hits[0].object.userData.bodyKey;
      if (key) focusOnBody(key);
    }
  }

  // 플로팅 HTML 라벨 생성
  const labelEntries = [];
  const labelTargets = [
    { key: "sun", label: "태양", obj: sunMesh, yOffset: 9.2 },
    ...planetInstances.map((p) => ({
      key: p.spec.key,
      label: p.spec.name,
      obj: p.orbitGroup,
      yOffset: p.spec.radius + 1.8
    }))
  ];

  labelTargets.forEach((lt) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "planet-3d-label";
    el.textContent = lt.label;
    el.addEventListener("click", () => focusOnBody(lt.key));
    labelsLayer.appendChild(el);
    labelEntries.push({ ...lt, el });
  });

  // 하단 행성 선택 독 생성
  const dockItems = [
    { key: "overview", label: "전체 시점" },
    { key: "sun", label: "태양" },
    ...planetSpecs.map((p) => ({ key: p.key, label: p.name }))
  ];

  dockItems.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dock-btn" + (item.key === "overview" ? " active" : "");
    btn.dataset.dockKey = item.key;
    btn.textContent = item.label;
    btn.addEventListener("click", () => {
      focusOnBody(item.key === "overview" ? null : item.key);
    });
    planetDock.appendChild(btn);
  });

  function updateDockActive(activeKey) {
    planetDock.querySelectorAll(".dock-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.dockKey === activeKey);
    });
  }

  // =========================================================================
  // 9. HUD 컨트롤 연동
  // =========================================================================
  let isPlaying = true;
  let speedMultiplier = 1.0;
  let showOrbits = true;
  let showLabels = true;

  playPauseBtn.addEventListener("click", () => {
    isPlaying = !isPlaying;
    playPauseBtn.textContent = isPlaying ? "일시정지" : "재생";
    playPauseBtn.classList.toggle("active", !isPlaying);
  });

  speedSlider.addEventListener("input", () => {
    speedMultiplier = parseFloat(speedSlider.value);
    speedValueEl.textContent = `${speedMultiplier.toFixed(1)}x`;
  });

  toggleOrbitsBtn.addEventListener("click", () => {
    showOrbits = !showOrbits;
    orbitLines.forEach((o) => {
      o.line.visible = showOrbits;
    });
    toggleOrbitsBtn.classList.toggle("active", showOrbits);
  });

  toggleLabelsBtn.addEventListener("click", () => {
    showLabels = !showLabels;
    labelsLayer.classList.toggle("hidden", !showLabels);
    toggleLabelsBtn.classList.toggle("active", showLabels);
  });

  resetViewBtn.addEventListener("click", () => {
    camState.desiredTheta = 0.55;
    camState.desiredPhi = 1.06;
    focusOnBody(null);
  });

  infoCloseBtn.addEventListener("click", () => {
    focusOnBody(null);
  });

  // 리사이즈 대응
  function handleResize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener("resize", handleResize);

  // =========================================================================
  // 10. 메인 애니메이션 루프
  // =========================================================================
  const clock = new THREE.Clock();
  const tempVec = new THREE.Vector3();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    starShaderUniforms.uTime.value = elapsed;
    sunUniforms.uTime.value = elapsed;

    if (isPlaying) {
      sunMesh.rotation.y += 0.0025 * speedMultiplier;
      asteroidGroup.rotation.y += 0.015 * dt * speedMultiplier;

      planetInstances.forEach((p) => {
        p.angle += p.spec.orbitSpeed * dt * 0.45 * speedMultiplier;
        p.orbitGroup.position.set(
          Math.cos(p.angle) * p.spec.orbitRadius,
          0,
          Math.sin(p.angle) * p.spec.orbitRadius
        );
        p.mesh.rotation.y += p.spec.rotSpeed * speedMultiplier;
        if (p.cloudsMesh) {
          p.cloudsMesh.rotation.y += p.spec.rotSpeed * 1.28 * speedMultiplier;
        }
        p.moons.forEach((m) => {
          m.angle += m.speed * dt * speedMultiplier;
          m.mesh.position.set(Math.cos(m.angle) * m.dist, 0, Math.sin(m.angle) * m.dist);
        });
      });
    }

    // 카메라 추적 대상 업데이트
    if (focusedBodyKey && bodyMetadata[focusedBodyKey]) {
      bodyMetadata[focusedBodyKey].mesh.getWorldPosition(camState.targetPos);
    } else {
      camState.targetPos.set(0, 0, 0);
    }

    // 부드러운 댐핑 보간
    const damp = 1 - Math.exp(-dt * 6.5);
    camState.currentTarget.lerp(camState.targetPos, damp);
    camState.theta += (camState.desiredTheta - camState.theta) * damp;
    camState.phi += (camState.desiredPhi - camState.phi) * damp;
    camState.radius += (camState.desiredRadius - camState.radius) * damp;

    camera.position.set(
      camState.currentTarget.x + camState.radius * Math.sin(camState.phi) * Math.cos(camState.theta),
      camState.currentTarget.y + camState.radius * Math.cos(camState.phi),
      camState.currentTarget.z + camState.radius * Math.sin(camState.phi) * Math.sin(camState.theta)
    );
    camera.lookAt(camState.currentTarget);

    renderer.render(scene, camera);

    // 3D -> 2D 라벨 투영 업데이트
    if (showLabels) {
      const halfW = container.clientWidth / 2;
      const halfH = container.clientHeight / 2;
      labelEntries.forEach((entry) => {
        entry.obj.getWorldPosition(tempVec);
        tempVec.y += entry.yOffset;
        tempVec.project(camera);

        if (tempVec.z > 1) {
          entry.el.style.opacity = "0";
          entry.el.style.pointerEvents = "none";
        } else {
          const x = tempVec.x * halfW + halfW;
          const y = -tempVec.y * halfH + halfH;
          entry.el.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
          entry.el.style.opacity = focusedBodyKey === entry.key ? "1" : "0.86";
          entry.el.style.pointerEvents = "auto";
          entry.el.classList.toggle("active", focusedBodyKey === entry.key);
        }
      });
    }
  }

  animate();
})();
