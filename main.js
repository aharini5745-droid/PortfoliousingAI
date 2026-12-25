import './style.css';
import { ThreeScene } from './src/three-scene.js';
import * as lucide from 'lucide';

// --- Web Audio API Synth Sound System (Zero external files needed) ---
let soundEnabled = localStorage.getItem('harini_sound_enabled') !== 'false';
let audioCtx = null;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function playSound(type) {
  if (!soundEnabled) return;
  initAudio();
  if (!audioCtx) return;

  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  const now = audioCtx.currentTime;

  switch (type) {
    case 'hover':
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(1600, now + 0.05);
      gain.gain.setValueAtTime(0.02, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
      break;

    case 'nodeHover':
      osc.type = 'sine';
      osc.frequency.setValueAtTime(400, now);
      osc.frequency.exponentialRampToValueAtTime(900, now + 0.15);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
      break;

    case 'click':
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(500, now);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.08);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
      break;

    case 'keypress':
      osc.type = 'sine';
      osc.frequency.setValueAtTime(350 + Math.random() * 180, now);
      gain.gain.setValueAtTime(0.015, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
      osc.start(now);
      osc.stop(now + 0.03);
      break;

    case 'success':
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      notes.forEach((freq, index) => {
        const oscNote = audioCtx.createOscillator();
        const gainNote = audioCtx.createGain();
        oscNote.connect(gainNote);
        gainNote.connect(audioCtx.destination);
        
        const noteStart = now + (index * 0.06);
        oscNote.type = 'sine';
        oscNote.frequency.setValueAtTime(freq, noteStart);
        
        gainNote.gain.setValueAtTime(0.04, noteStart);
        gainNote.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.15);
        
        oscNote.start(noteStart);
        oscNote.stop(noteStart + 0.15);
      });
      break;
  }
}

// Bind sound toggle button actions
document.addEventListener('DOMContentLoaded', () => {
  lucide.createIcons();
  
  const soundToggle = document.getElementById('sound-toggle');
  if (soundToggle) {
    const updateToggleButton = () => {
      if (soundEnabled) {
        soundToggle.textContent = 'SOUND: ON';
        soundToggle.classList.remove('muted');
      } else {
        soundToggle.textContent = 'SOUND: OFF';
        soundToggle.classList.add('muted');
      }
    };
    
    updateToggleButton();
    
    soundToggle.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      localStorage.setItem('harini_sound_enabled', soundEnabled);
      updateToggleButton();
      if (soundEnabled) {
        playSound('click');
        volumePulseEffect(200, 0.1);
      }
    });
  }
});

// 1. Initialize 3D Canvas Background Scene
const threeContainer = document.getElementById('three-container');
let threeScene;

if (threeContainer) {
  threeScene = new ThreeScene('three-container');
}

// 2. Custom Elastic Trailing Cursor
const cursor = document.getElementById('custom-cursor');
const cursorDot = document.getElementById('custom-cursor-dot');

let mouseX = 0, mouseY = 0;     // Target positions
let cursorX = 0, cursorY = 0;   // Interpolated positions
let isMobile = window.matchMedia("(max-width: 768px)").matches;

if (cursor && cursorDot && !isMobile) {
  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    
    // Position the inner solid dot immediately
    cursorDot.style.left = `${mouseX}px`;
    cursorDot.style.top = `${mouseY}px`;
    
    // Show cursor on first movement
    if (cursor.style.opacity === '0' || !cursor.style.opacity) {
      cursor.style.opacity = '1';
      cursorDot.style.opacity = '1';
    }
  });

  // Lerp loop for the outer ring trailing effect
  const updateCursorPosition = () => {
    // 15% interpolation speed for smooth follow
    cursorX += (mouseX - cursorX) * 0.15;
    cursorY += (mouseY - cursorY) * 0.15;
    
    cursor.style.left = `${cursorX}px`;
    cursor.style.top = `${cursorY}px`;
    
    requestAnimationFrame(updateCursorPosition);
  };
  updateCursorPosition();

  // Handle pointer hover events for interactive components
  const interactiveSelector = 'a, button, .project-card, .nav-link, input, textarea, .submit-row, .hud-sec-title.clickable';
  
  document.body.addEventListener('mouseover', (e) => {
    if (e.target.closest(interactiveSelector)) {
      cursor.classList.add('hovering');
      playSound('hover');
    }
  });

  document.body.addEventListener('mouseout', (e) => {
    if (e.target.closest(interactiveSelector)) {
      cursor.classList.remove('hovering');
    }
  });

  // Handle mouse down/up click states
  window.addEventListener('mousedown', () => {
    cursor.classList.add('clicking');
    playSound('click');
  });

  window.addEventListener('mouseup', () => {
    cursor.classList.remove('clicking');
  });

  // Hide cursor when leaving window
  document.addEventListener('mouseleave', () => {
    cursor.style.opacity = '0';
    cursorDot.style.opacity = '0';
  });
} else if (cursor && cursorDot) {
  // Mobile / Touch devices - hide custom cursors
  cursor.style.display = 'none';
  cursorDot.style.display = 'none';
}

// 3. Scroll progress tracker & Active Section Navigation
const sections = document.querySelectorAll('section');
const navLinks = document.querySelectorAll('.nav-link');

const handleScroll = () => {
  const scrollY = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const scrollRatio = docHeight > 0 ? scrollY / docHeight : 0;

  // Pass scroll percentage to 3D Camera Script
  if (threeScene) {
    threeScene.updateCameraScroll(scrollRatio);
  }

  // Update navbar links active highlights based on scroll position
  let currentSectionId = '';
  sections.forEach(sec => {
    const sectionTop = sec.offsetTop - 120;
    const sectionHeight = sec.offsetHeight;
    if (scrollY >= sectionTop && scrollY < sectionTop + sectionHeight) {
      currentSectionId = sec.getAttribute('id');
    }
  });

  if (currentSectionId) {
    navLinks.forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === `#${currentSectionId}`) {
        link.classList.add('active');
      }
    });
  }
};

window.addEventListener('scroll', handleScroll);
// Run initial pass to set correct camera position
handleScroll();

// 4. 3D Card Hover Tilt Parallax Effect
const projectCards = document.querySelectorAll('.project-card');

projectCards.forEach(card => {
  card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left; // Mouse offset inside card
    const y = e.clientY - rect.top;
    
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    // Maximum tilt angles (+- 10 degrees)
    const tiltX = ((centerY - y) / centerY) * 10;
    const tiltY = ((x - centerX) / centerX) * 10;

    card.style.transform = `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale3d(1.02, 1.02, 1.02)`;
    card.style.borderColor = `rgba(0, 240, 255, 0.45)`;
    card.style.boxShadow = `0 15px 35px rgba(0, 240, 255, 0.2), 0 0 10px rgba(189, 0, 255, 0.15)`;
  });

  card.addEventListener('mouseleave', () => {
    card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
    card.style.borderColor = '';
    card.style.boxShadow = '';
  });
});

// 5. Orbital 3D Skill Node Hover Events & UI Interaction
const tooltip = document.getElementById('node-tooltip');
const tooltipName = document.getElementById('tooltip-name');
const tooltipCat = document.getElementById('tooltip-cat');
const hudHelp = document.querySelector('.hud-help');

// Specific description metrics for each skill node
const skillDataDetails = {
  "React": "Building components, virtual DOM optimization, state management with hooks & context.",
  "CSS3": "Responsive layout styling, custom CSS grids, flexing variables, keyframe CSS animation.",
  "JavaScript": "Strong ES6 core knowledge, scripting logic, asynchronous promises, DOM API interactions.",
  "NextJS": "SSR/SSG frameworks, backend endpoints, route structures, metadata indexing optimizations.",
  "Node.js": "High throughput asynchronous microservices, runtime operations, file stream buffering.",
  "Express": "API endpoints, modular router systems, middleware handlers, rate limiters.",
  "Python": "Computational scripts, data modeling libraries (pandas, numpy), API frameworks.",
  "Django": "Python Model-View-Template framework, secure ORM database queries, built-in admin consoles.",
  "PostgreSQL": "Relational constraints, complex indexing schemes, custom queries, database pools.",
  "MongoDB": "NoSQL document collections, aggregation filters, index layouts, clustering schemas.",
  "Redis": "Memory caching keys, publish-subscriber message brokers, session store buffers.",
  "SQL": "Relational schemas, transactional executions, custom inner joins, performance profiling.",
  "Docker": "Multi-stage container pipelines, images packaging, container clustering, dev alignment.",
  "AWS": "ECS Fargate containers, API Gateways, S3 bucket storage, serverless lambdas.",
  "Git": "Collaborative branch topologies, commit traces, rebase/merge resolutions, pipeline hooks.",
  "Nginx": "Reverse proxy structures, caching layouts, SSL encryption wrappers, load balancers."
};

window.addEventListener('node-hover', (e) => {
  const { name, category, color, x, y } = e.detail;
  playSound('nodeHover');
  
  if (tooltip) {
    tooltipName.textContent = name;
    tooltipCat.textContent = category;
    tooltipCat.style.color = color;
    tooltip.style.borderColor = color;
    tooltip.style.boxShadow = `0 4px 20px ${color}40`;
    
    // Position tooltip slightly offset from mouse
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
    tooltip.classList.add('visible');
  }

  // Update HUD bio box
  if (hudHelp) {
    const details = skillDataDetails[name] || "Integrated tech stack node.";
    hudHelp.innerHTML = `<strong style="color: ${color}">${category.toUpperCase()} // ${name.toUpperCase()}</strong><br>${details}`;
  }
});

window.addEventListener('node-leave', () => {
  if (tooltip) {
    tooltip.classList.remove('visible');
  }
  
  if (hudHelp) {
    hudHelp.innerHTML = `Hover over the floating glowing nodes in the 3D scene to inspect the technologies powering the systems architecture.`;
  }
});


// 7. Contact Terminal Shell Simulation Logic
const contactForm = document.getElementById('contact-form');
const terminalOutput = document.getElementById('terminal-output');

if (contactForm && terminalOutput) {
  // Mechanical typing sound feedback
  contactForm.addEventListener('keydown', (e) => {
    if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter') {
      playSound('keypress');
    }
  });

  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = document.getElementById('form-name').value || 'GUEST_USER';
    const email = document.getElementById('form-email').value || 'GUEST@DOMAIN.COM';
    const message = document.getElementById('form-message').value || '';

    // Clear and execute typing sequence
    terminalOutput.innerHTML = '';
    
    const logLines = [
      { text: `> INITIATING ENCRYPTED UPLINK TRANSMISSION...`, delay: 100, class: '' },
      { text: `> ESTABLISHING DIRECT SOCKET TO HARINI [SSL/TLS]`, delay: 300, class: '' },
      { text: `> PACKET HEADER: [SENDER: ${name.toUpperCase()}] [RELAY: ${email.toUpperCase()}]`, delay: 600, class: '' },
      { text: `> STRUCTURING RAW PAYLOAD (${message.length} bytes)`, delay: 900, class: '' },
      { text: `> SENDING RAW PACKETS...`, delay: 1300, class: '' },
      { text: `> [BUFFER SENT] - WAITING FOR RELAY ACKNOWLEDGMENT...`, delay: 1800, class: '' },
      { text: `> CONNECTION CLOSED. DISPATCH SUCCESSFUL!`, delay: 2400, class: 'success' }
    ];

    logLines.forEach(line => {
      setTimeout(() => {
        const lineDiv = document.createElement('div');
        lineDiv.className = `output-line ${line.class}`;
        lineDiv.textContent = line.text;
        terminalOutput.appendChild(lineDiv);
        
        // Auto scroll terminal output
        terminalOutput.scrollTop = terminalOutput.scrollHeight;
        
        // Trigger particle blasts on intermediate events
        if (line.text.includes('SENDING')) {
          if (threeScene) {
            threeScene.triggerBlastEffect(0x00f0ff); // Cyan pulse
          }
        }
        if (line.text.includes('SUCCESSFUL')) {
          playSound('success');
          if (threeScene) {
            threeScene.triggerBlastEffect(0xbd00ff); // Purple pulse
          }
        }
      }, line.delay);
    });

    // Reset contact form
    contactForm.reset();
  });
}

// 8. Collapsible Profile HUD Accordion
document.addEventListener('DOMContentLoaded', () => {
  const hudTitles = document.querySelectorAll('.hud-sec-title.clickable');
  hudTitles.forEach(title => {
    title.addEventListener('click', () => {
      const parentSec = title.closest('.hud-sec');
      
      if (parentSec) {
        parentSec.classList.toggle('collapsed');
        
        // Play synthetic click audio
        playSound('click');
      }
    });
  });
});
