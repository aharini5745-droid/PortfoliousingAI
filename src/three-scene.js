import * as THREE from 'three';
import gsap from 'gsap';

export class ThreeScene {
  constructor(canvasContainerId) {
    this.container = document.getElementById(canvasContainerId);
    if (!this.container) return;

    this.canvas = document.createElement('canvas');
    this.container.appendChild(this.canvas);

    this.width = this.container.clientWidth;
    this.height = this.container.clientHeight;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, this.width / this.height, 0.1, 100);
    
    // Set initial camera position
    this.camera.position.set(0, 0, 8);
    this.cameraTarget = new THREE.Vector3(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.rawMouse = new THREE.Vector2(); // actual screen coordinates

    this.clock = new THREE.Clock();
    this.objectsToAnimate = [];
    this.nodes = []; // Orbiting nodes for raycasting
    
    this.scrollProgress = 0;
    this.mouseParallax = { x: 0, y: 0, targetX: 0, targetY: 0 };
    
    this.initLights();
    this.createStars();
    this.createCoreSystem();
    this.initEvents();
    this.animate();
  }

  initLights() {
    const ambientLight = new THREE.AmbientLight(0x0f1123, 1.5);
    this.scene.add(ambientLight);

    // Cyan light on one side
    this.cyanLight = new THREE.PointLight(0x00f0ff, 15, 30);
    this.cyanLight.position.set(-5, 3, 4);
    this.scene.add(this.cyanLight);

    // Purple light on the other side
    this.purpleLight = new THREE.PointLight(0xbd00ff, 20, 30);
    this.purpleLight.position.set(5, -3, 4);
    this.scene.add(this.purpleLight);

    // Soft white light pointing at center
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
    directionalLight.position.set(0, 0, 5);
    this.scene.add(directionalLight);
  }

  // Generates a dynamic glowing circular particle texture
  createCircleTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.3, 'rgba(189, 0, 255, 0.8)');
    grad.addColorStop(0.6, 'rgba(0, 240, 255, 0.2)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 16);

    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }

  createStars() {
    const starCount = 1200;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);

    const colorCyan = new THREE.Color(0x00f0ff);
    const colorPurple = new THREE.Color(0xbd00ff);
    const colorWhite = new THREE.Color(0xffffff);

    for (let i = 0; i < starCount; i++) {
      // Create positions in a large box
      positions[i * 3] = (Math.random() - 0.5) * 50;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 50;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 40 - 10; // slightly behind

      // Mix colors
      const rand = Math.random();
      let selectedColor;
      if (rand < 0.4) {
        selectedColor = colorCyan;
      } else if (rand < 0.8) {
        selectedColor = colorPurple;
      } else {
        selectedColor = colorWhite;
      }

      colors[i * 3] = selectedColor.r;
      colors[i * 3 + 1] = selectedColor.g;
      colors[i * 3 + 2] = selectedColor.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.15,
      map: this.createCircleTexture(),
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.stars = new THREE.Points(geometry, material);
    this.scene.add(this.stars);
  }

  createCoreSystem() {
    this.coreGroup = new THREE.Group();
    this.scene.add(this.coreGroup);

    // 1. Central glowing core
    const coreGeom = new THREE.IcosahedronGeometry(1.2, 2);
    const coreMat = new THREE.MeshPhongMaterial({
      color: 0x0f172a,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.6,
      wireframe: true,
      transparent: true,
      opacity: 0.8,
      shininess: 100
    });
    this.coreMesh = new THREE.Mesh(coreGeom, coreMat);
    this.coreGroup.add(this.coreMesh);

    // Inner small glowing core
    const innerGeom = new THREE.SphereGeometry(0.5, 16, 16);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x00ffcc,
      wireframe: false,
      transparent: true,
      opacity: 0.7
    });
    this.innerMesh = new THREE.Mesh(innerGeom, innerMat);
    this.coreGroup.add(this.innerMesh);

    // 2. Concentric Orbit Rings & Nodes
    // Defining 4 orbits representing parts of the stack
    const orbitData = [
      { name: "Frontend", radius: 2.2, color: 0x3b82f6, tiltX: 0.4, tiltZ: 0.2, speed: 0.4, tech: ["React", "CSS3", "JavaScript", "NextJS"] },
      { name: "Backend", radius: 3.2, color: 0x8b5cf6, tiltX: -0.3, tiltZ: -0.4, speed: -0.3, tech: ["Node.js", "Django", "Python", "Express"] },
      { name: "Database", radius: 4.2, color: 0x10b981, tiltX: 0.5, tiltZ: -0.3, speed: 0.2, tech: ["PostgreSQL", "MongoDB", "Redis", "SQL"] },
      { name: "DevOps", radius: 5.2, color: 0xf59e0b, tiltX: -0.2, tiltZ: 0.5, speed: -0.15, tech: ["Docker", "AWS", "Git", "Nginx"] }
    ];

    this.orbits = [];

    orbitData.forEach((data, index) => {
      const ringGroup = new THREE.Group();
      // Apply initial tilt
      ringGroup.rotation.x = data.tiltX;
      ringGroup.rotation.z = data.tiltZ;
      this.coreGroup.add(ringGroup);

      // Render the thin Torus ring
      const ringGeom = new THREE.TorusGeometry(data.radius, 0.02, 8, 100);
      const ringMat = new THREE.MeshBasicMaterial({
        color: data.color,
        transparent: true,
        opacity: 0.25,
        blending: THREE.AdditiveBlending
      });
      const ringMesh = new THREE.Mesh(ringGeom, ringMat);
      ringMesh.rotation.x = Math.PI / 2; // Lie flat in ringGroup's space
      ringGroup.add(ringMesh);

      // Create glowing orbiting nodes
      const nodeCount = data.tech.length;
      const ringNodes = [];

      for (let i = 0; i < nodeCount; i++) {
        const nodeGroup = new THREE.Group();
        
        // Sphere for node
        const sphereGeom = new THREE.SphereGeometry(0.12 + (index * 0.01), 16, 16);
        const sphereMat = new THREE.MeshPhongMaterial({
          color: data.color,
          emissive: data.color,
          emissiveIntensity: 0.8,
          shininess: 100
        });
        const sphereMesh = new THREE.Mesh(sphereGeom, sphereMat);
        nodeGroup.add(sphereMesh);

        // Dynamic light source inside node
        const nodeLight = new THREE.PointLight(data.color, 2, 4);
        nodeGroup.add(nodeLight);

        // Store references for animation
        const angleOffset = (i / nodeCount) * Math.PI * 2;
        nodeGroup.userData = {
          radius: data.radius,
          angleOffset: angleOffset,
          speed: data.speed,
          techName: data.tech[i],
          ringName: data.name,
          baseScale: 1.0,
          color: data.color
        };

        ringGroup.add(nodeGroup);
        this.nodes.push(nodeGroup);
        ringNodes.push(nodeGroup);
      }

      this.orbits.push({
        group: ringGroup,
        speed: data.speed,
        nodes: ringNodes
      });
    });
  }

  initEvents() {
    window.addEventListener('resize', () => this.onResize());

    // Mouse movement
    window.addEventListener('mousemove', (e) => {
      this.rawMouse.x = e.clientX;
      this.rawMouse.y = e.clientY;

      // Normalize mouse coordinates (-1 to 1) for Three.js raycasting
      this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

      // Targets for camera parallax (smooth tilt)
      this.mouseParallax.targetX = this.mouse.x * 0.8;
      this.mouseParallax.targetY = this.mouse.y * 0.8;
    });

    // Device orientation for mobile tilt
    window.addEventListener('deviceorientation', (e) => {
      if (e.beta && e.gamma) {
        this.mouseParallax.targetX = (e.gamma / 30) * 0.8;
        this.mouseParallax.targetY = ((e.beta - 45) / 30) * 0.8;
      }
    });
  }

  onResize() {
    this.width = this.container.clientWidth;
    this.height = this.container.clientHeight;

    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }

  // Camera movement script based on scroll percentage (0 to 1)
  updateCameraScroll(scrollRatio) {
    this.scrollProgress = scrollRatio;

    // Define coordinates for scroll path
    // Section 0 (Hero): Zoomed out, looking straight at core
    // Section 1 (About/Skills): Closer, offset camera to the left, target shifts slightly to the right to see skills Orbit
    // Section 2 (Projects): Camera sweeps to the right side, looks at grid, particle speed simulation
    // Section 3 (Contact): Camera moves underneath, tilts upwards
    
    let targetPosX = 0;
    let targetPosY = 0;
    let targetPosZ = 8;

    let targetLookAtX = 0;
    let targetLookAtY = 0;
    let targetLookAtZ = 0;

    if (scrollRatio <= 0.33) {
      // Interpolate between Hero and About
      const localRatio = scrollRatio / 0.33;
      targetPosX = THREE.MathUtils.lerp(0, -3.2, localRatio);
      targetPosY = THREE.MathUtils.lerp(0, 0.8, localRatio);
      targetPosZ = THREE.MathUtils.lerp(8, 5.0, localRatio);
      
      targetLookAtX = THREE.MathUtils.lerp(0, 0.8, localRatio);
      targetLookAtY = THREE.MathUtils.lerp(0, 0.2, localRatio);
      targetLookAtZ = THREE.MathUtils.lerp(0, 0, localRatio);
    } else if (scrollRatio <= 0.66) {
      // Interpolate between About and Projects
      const localRatio = (scrollRatio - 0.33) / 0.33;
      targetPosX = THREE.MathUtils.lerp(-3.2, 3.8, localRatio);
      targetPosY = THREE.MathUtils.lerp(0.8, -1.5, localRatio);
      targetPosZ = THREE.MathUtils.lerp(5.0, 5.5, localRatio);
      
      targetLookAtX = THREE.MathUtils.lerp(0.8, -0.5, localRatio);
      targetLookAtY = THREE.MathUtils.lerp(0.2, -0.3, localRatio);
      targetLookAtZ = THREE.MathUtils.lerp(0, 0, localRatio);
    } else {
      // Interpolate between Projects and Contact
      const localRatio = (scrollRatio - 0.66) / 0.34;
      targetPosX = THREE.MathUtils.lerp(3.8, 0, localRatio);
      targetPosY = THREE.MathUtils.lerp(-1.5, -4.5, localRatio);
      targetPosZ = THREE.MathUtils.lerp(5.5, 4.0, localRatio);
      
      targetLookAtX = THREE.MathUtils.lerp(-0.5, 0, localRatio);
      targetLookAtY = THREE.MathUtils.lerp(-0.3, 1.0, localRatio);
      targetLookAtZ = THREE.MathUtils.lerp(0, 0, localRatio);
    }

    // Use GSAP to animate these target variables for buttery smoothness
    gsap.to(this.camera.position, {
      x: targetPosX,
      y: targetPosY,
      z: targetPosZ,
      duration: 0.8,
      ease: 'power2.out',
      overwrite: 'auto'
    });

    gsap.to(this.cameraTarget, {
      x: targetLookAtX,
      y: targetLookAtY,
      z: targetLookAtZ,
      duration: 0.8,
      ease: 'power2.out',
      overwrite: 'auto'
    });
  }

  // Raycast to check if mouse is hovering over any technology node
  checkRaycast() {
    this.raycaster.setFromCamera(this.mouse, this.camera);
    
    // Extract actual meshes from group structure
    const meshesToCheck = [];
    this.nodes.forEach(nodeGroup => {
      // Add the sphere mesh (first child)
      meshesToCheck.push(nodeGroup.children[0]);
    });

    const intersects = this.raycaster.intersectObjects(meshesToCheck);

    if (intersects.length > 0) {
      // Find the parent node group
      const hitMesh = intersects[0].object;
      const hitNode = this.nodes.find(node => node.children[0] === hitMesh);

      if (hitNode && this.hoveredNode !== hitNode) {
        // Reset old hovered node
        if (this.hoveredNode) {
          this.resetNodeHover(this.hoveredNode);
        }

        // Set and animate new hovered node
        this.hoveredNode = hitNode;
        document.body.style.cursor = 'none'; // custom cursor active

        // Scale up node mesh
        gsap.to(hitNode.scale, {
          x: 1.8,
          y: 1.8,
          z: 1.8,
          duration: 0.3,
          ease: 'power2.out'
        });

        // Trigger dynamic tooltip overlay event
        const event = new CustomEvent('node-hover', {
          detail: {
            name: hitNode.userData.techName,
            category: hitNode.userData.ringName,
            color: '#' + hitNode.userData.color.toString(16),
            x: this.rawMouse.x,
            y: this.rawMouse.y
          }
        });
        window.dispatchEvent(event);
      }
    } else {
      if (this.hoveredNode) {
        this.resetNodeHover(this.hoveredNode);
        this.hoveredNode = null;
        
        const event = new CustomEvent('node-leave');
        window.dispatchEvent(event);
      }
    }
  }

  resetNodeHover(node) {
    gsap.to(node.scale, {
      x: node.userData.baseScale,
      y: node.userData.baseScale,
      z: node.userData.baseScale,
      duration: 0.3,
      ease: 'power2.out'
    });
  }

  // Emits a particle burst from the core outwards (called when contact form is submitted)
  triggerBlastEffect(colorHex = 0x00f0ff) {
    const burstCount = 60;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(burstCount * 3);
    const velocities = [];

    for (let i = 0; i < burstCount; i++) {
      // Starts at center
      positions[i * 3] = 0;
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = 0;

      // Random spherical velocity
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos((Math.random() * 2) - 1);
      const speed = 0.05 + Math.random() * 0.15;

      velocities.push(new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.sin(phi) * Math.sin(theta) * speed,
        Math.cos(phi) * speed
      ));
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      size: 0.3,
      color: colorHex,
      map: this.createCircleTexture(),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const burstPoints = new THREE.Points(geometry, material);
    this.scene.add(burstPoints);

    // Animate the particles expanding and fading out
    const startTime = this.clock.getElapsedTime();
    const self = this;

    function animateBurst() {
      const elapsed = self.clock.getElapsedTime() - startTime;
      const posAttr = burstPoints.geometry.getAttribute('position');

      if (elapsed > 1.5) {
        // Clean up
        self.scene.remove(burstPoints);
        burstPoints.geometry.dispose();
        burstPoints.material.dispose();
        return;
      }

      for (let i = 0; i < burstCount; i++) {
        const vel = velocities[i];
        posAttr.setX(i, posAttr.getX(i) + vel.x);
        posAttr.setY(i, posAttr.getY(i) + vel.y);
        posAttr.setZ(i, posAttr.getZ(i) + vel.z);
      }

      posAttr.needsUpdate = true;
      material.opacity = 1 - (elapsed / 1.5);

      requestAnimationFrame(animateBurst);
    }

    animateBurst();
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const elapsedTime = this.clock.getElapsedTime();

    // 1. Slow background star rotation & drift
    if (this.stars) {
      this.stars.rotation.y = elapsedTime * 0.01;
      this.stars.rotation.x = elapsedTime * 0.005;
    }

    // 2. Animate Central Core Mesh (glowing pulsing wireframe)
    if (this.coreMesh) {
      this.coreMesh.rotation.y = elapsedTime * 0.15;
      this.coreMesh.rotation.x = elapsedTime * 0.08;
      // Pulse emission scale
      this.coreMesh.material.emissiveIntensity = 0.5 + Math.sin(elapsedTime * 3) * 0.2;
    }
    
    if (this.innerMesh) {
      this.innerMesh.rotation.y = -elapsedTime * 0.3;
      const pulseScale = 1.0 + Math.sin(elapsedTime * 4) * 0.08;
      this.innerMesh.scale.set(pulseScale, pulseScale, pulseScale);
    }

    // 3. Animate Orbits & Nodes
    this.orbits.forEach((orbit, index) => {
      // Rotate the orbit ring groups slowly
      orbit.group.rotation.y = elapsedTime * (orbit.speed * 0.15);

      // Rotate nodes around their individual orbit paths
      orbit.nodes.forEach(node => {
        const data = node.userData;
        // Current angle: offset + elapsed time * speed
        const currentAngle = data.angleOffset + (elapsedTime * data.speed * 0.5);
        
        // Circular coordinates relative to their parent RingGroup
        node.position.x = Math.cos(currentAngle) * data.radius;
        node.position.z = Math.sin(currentAngle) * data.radius;
        // Let them bob up and down slightly for a floating look
        node.position.y = Math.sin(currentAngle * 2 + index) * 0.15;
      });
    });

    // 4. Smooth Camera Parallax (interpolate mouse position)
    this.mouseParallax.x += (this.mouseParallax.targetX - this.mouseParallax.x) * 0.08;
    this.mouseParallax.y += (this.mouseParallax.targetY - this.mouseParallax.y) * 0.08;

    // Apply scroll-mapped camera position and lookAt target
    const currentCameraPos = this.camera.position.clone();
    
    // Add subtle parallax offset to camera position
    const parallaxCameraPos = currentCameraPos.add(new THREE.Vector3(
      this.mouseParallax.x * 0.4,
      this.mouseParallax.y * 0.4,
      0
    ));

    this.camera.lookAt(
      this.cameraTarget.x + this.mouseParallax.x * 0.3,
      this.cameraTarget.y + this.mouseParallax.y * 0.3,
      this.cameraTarget.z
    );

    // 5. Update raycaster for hovers
    this.checkRaycast();

    // Render scene
    this.renderer.render(this.scene, this.camera);
  }
}
