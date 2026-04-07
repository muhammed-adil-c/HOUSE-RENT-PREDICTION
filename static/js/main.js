// Quantum Nebula Engine
const canvas = document.getElementById('starfield');
const ctx = canvas.getContext('2d');
let stars = [];
const numStars = 300;
let mouse = { x: 0, y: 0 };

function initStars() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    stars = [];
    for (let i = 0; i < numStars; i++) {
        stars.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            z: Math.random() * canvas.width,
            size: Math.random() * 2 + 0.5,
            opacity: Math.random() * 0.5 + 0.3,
            color: Math.random() > 0.8 ? '#818cf8' : '#fff'
        });
    }
}

function drawStars() {
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    stars.forEach(star => {
        let k = 128.0 / star.z;
        let px = star.x * k + canvas.width / 2;
        let py = star.y * k + canvas.height / 2;
        
        let ox = (mouse.x - canvas.width / 2) * (star.z / canvas.width) * 0.05;
        let oy = (mouse.y - canvas.height / 2) * (star.z / canvas.width) * 0.05;

        if (px >= 0 && px <= canvas.width && py >= 0 && py <= canvas.height) {
            let size = (1 - star.z / canvas.width) * 3;
            ctx.beginPath();
            ctx.fillStyle = star.color;
            ctx.globalAlpha = star.opacity * (1 - star.z / canvas.width);
            ctx.arc(px + ox, py + oy, size, 0, Math.PI * 2);
            ctx.fill();
        }

        star.z -= 1.5;
        if (star.z <= 0) {
            star.z = canvas.width;
            star.x = (Math.random() - 0.5) * canvas.width * 2;
            star.y = (Math.random() - 0.5) * canvas.height * 2;
        }
    });
    requestAnimationFrame(drawStars);
}

window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
});

window.addEventListener('resize', initStars);
initStars();
drawStars();

// --- AUTH STATE ---
let isLoggedIn = false;

async function checkSession() {
    try {
        const response = await fetch('/api/session');
        const data = await response.json();
        isLoggedIn = data.logged_in;
        updateNavUI();
        return isLoggedIn;
    } catch (e) {
        return false;
    }
}

function updateNavUI() {
    const authLink = document.getElementById('nav-auth');
    const predictLink = document.getElementById('nav-predict');
    if (isLoggedIn) {
        authLink.innerText = 'Logout';
        authLink.href = 'javascript:void(0)';
        authLink.onclick = handleLogout;
        predictLink.style.display = 'block';
    } else {
        authLink.innerText = 'Login';
        authLink.href = '#login-portal';
        authLink.onclick = null;
        predictLink.style.display = 'none';
    }
}

async function handleLogout() {
    await fetch('/api/logout');
    isLoggedIn = false;
    updateNavUI();
    showSection('login-portal');
}

// --- GLOBAL NAVIGATION LOGIC ---
window.showSection = (sectionId) => {
  if (sectionId === 'predict' && !isLoggedIn) {
      sectionId = 'login-portal';
  }

  // Reset to login view whenever accessing login portal
  if (sectionId === 'login-portal') {
      const loginView = document.getElementById('login-view');
      const registerView = document.getElementById('register-view');
      if (loginView && registerView) {
          loginView.style.display = 'block';
          registerView.style.display = 'none';
      }
  }

  const sections = document.querySelectorAll('.container');
  const navLinks = document.querySelectorAll('.nav-link');

  sections.forEach(section => {
    section.classList.remove('active-section');
    if (section.id === `${sectionId}-section`) {
      section.classList.add('active-section');
    }
  });

  navLinks.forEach(link => {
    link.classList.remove('active');
    if (link.getAttribute('href') === `#${sectionId}`) {
      link.classList.add('active');
    }
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });
  
  if (history.pushState) {
    history.pushState(null, null, `#${sectionId}`);
  }
};

window.toggleAuthMode = (mode) => {
    const loginView = document.getElementById('login-view');
    const registerView = document.getElementById('register-view');
    const authCard = document.getElementById('auth-card');

    if (!loginView || !registerView) return;

    // Add cinematic transition class
    authCard.style.transition = 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)';
    authCard.style.opacity = '0';
    authCard.style.transform = 'perspective(1000px) rotateY(15deg) scale(0.95)';

    setTimeout(() => {
        if (mode === 'register') {
            loginView.style.display = 'none';
            registerView.style.display = 'block';
        } else {
            loginView.style.display = 'block';
            registerView.style.display = 'none';
        }
        authCard.style.opacity = '1';
        authCard.style.transform = 'perspective(1000px) rotateY(0deg) scale(1)';
    }, 300);
};

// --- DOM CONTENT LOADED ---
document.addEventListener('DOMContentLoaded', async () => {
  await checkSession();

  // 3D Tilt Logic
  const cards = document.querySelectorAll('.glass-card');
  cards.forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = (y - centerY) / 20;
      const rotateY = (centerX - x) / 20;
      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
      const brightness = 1 + (y / rect.height) * 0.2;
      card.style.filter = `brightness(${brightness})`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
      card.style.filter = 'brightness(1)';
    });
  });

  // Magnetic Buttons
  const magneticButtons = document.querySelectorAll('button');
  magneticButtons.forEach(btn => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      btn.style.transform = `translate(${x * 0.3}px, ${y * 0.5}px) scale(1.02)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = 'translate(0, 0) scale(1)';
    });
  });

  // Nav Link Clicks
  const navLinks = document.querySelectorAll('.nav-link');
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const sectionId = link.getAttribute('href').substring(1);
      if (link.id !== 'nav-auth' || !isLoggedIn) {
          showSection(sectionId);
      }
    });
  });

  // Initial Routing
  let hash = window.location.hash.replace('#', '');
  if (!hash || (hash === 'predict' && !isLoggedIn)) {
      hash = 'about';
  }
  showSection(hash);

  // Price Counter
  function animateValue(obj, start, end, duration) {
    let startTimestamp = null;
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const val = Math.floor(progress * (end - start) + start);
      obj.innerHTML = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
      }).format(val);
      if (progress < 1) window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  }

  // Login Form Submission
  const loginForm = document.getElementById('login-form');
  const loginError = document.getElementById('login-error');
  if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          loginError.style.display = 'none';
          const formData = new FormData(loginForm);
          const data = Object.fromEntries(formData.entries());
          
          try {
              const response = await fetch('/api/login', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(data)
              });
              const result = await response.json();
              if (result.success) {
                  isLoggedIn = true;
                  updateNavUI();
                  showSection('predict');
              } else {
                  loginError.innerText = result.error;
                  loginError.style.display = 'block';
              }
          } catch (err) {
              loginError.innerText = 'Uplink failure. Please retry.';
              loginError.style.display = 'block';
          }
      });
  }

  // Register Form Submission
  const registerForm = document.getElementById('register-form');
  const registerError = document.getElementById('register-error');
  const registerSuccess = document.getElementById('register-success');
  if (registerForm) {
      registerForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          registerError.style.display = 'none';
          registerSuccess.style.display = 'none';
          const formData = new FormData(registerForm);
          const data = Object.fromEntries(formData.entries());
          
          try {
              const response = await fetch('/api/register', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(data)
              });
              const result = await response.json();
              if (result.success) {
                  registerSuccess.innerText = result.message;
                  registerSuccess.style.display = 'block';
                  registerForm.reset();
                  setTimeout(() => toggleAuthMode('login'), 2000);
              } else {
                  registerError.innerText = result.error;
                  registerError.style.display = 'block';
              }
          } catch (err) {
              registerError.innerText = 'Nexus registration failure. Retry transmission.';
              registerError.style.display = 'block';
          }
      });
  }

  // Prediction Form Submission
  const form = document.getElementById('prediction-form');
  const resultDiv = document.getElementById('result');
  const predictedValue = document.getElementById('predicted-value');
  const submitBtn = document.getElementById('submit-btn');

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      submitBtn.disabled = true;
      submitBtn.innerText = 'Calculating Trajectory...';
      
      const formData = new FormData(form);
      const data = Object.fromEntries(formData.entries());

      try {
        const response = await fetch('/predict', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        const result = await response.json();
        if (result.success) {
          setTimeout(() => {
            resultDiv.style.display = 'block';
            resultDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
            animateValue(predictedValue, 0, result.prediction, 1500);
            
            // Render Hotels
            const hotelResults = document.getElementById('hotel-results');
            const hotelList = document.getElementById('hotel-list');
            hotelList.innerHTML = '';
            
            if (result.hotels && result.hotels.length > 0) {
              hotelResults.style.display = 'block';
              result.hotels.forEach((hotel, index) => {
                const card = document.createElement('div');
                card.className = 'hotel-card';
                card.style.animationDelay = `${index * 0.15}s`;
                card.innerHTML = `
                  <div class="status-badge">Available</div>
                  <div class="hotel-name">${hotel.name}</div>
                  <div class="hotel-details">
                    <a href="tel:${hotel.contact}" class="hotel-link">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                      ${hotel.contact}
                    </a>
                    <div class="hotel-link">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                      ${hotel.city} Orbital Sector
                    </div>
                  </div>
                `;
                
                // Add 3D Tilt to new card
                card.addEventListener('mousemove', (e) => {
                  const rect = card.getBoundingClientRect();
                  const x = e.clientX - rect.left;
                  const y = e.clientY - rect.top;
                  const centerX = rect.width / 2;
                  const centerY = rect.height / 2;
                  const rotateX = (y - centerY) / 10;
                  const rotateY = (centerX - x) / 10;
                  card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
                });
                card.addEventListener('mouseleave', () => {
                  card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
                });
                
                hotelList.appendChild(card);
              });
            } else {
              hotelResults.style.display = 'none';
            }
            
            submitBtn.disabled = false;
            submitBtn.innerText = 'Launch Prediction 🚀';
          }, 1200);
        } else {
          if (response.status === 403) {
              isLoggedIn = false;
              updateNavUI();
              showSection('login-portal');
          }
          alert('Error: ' + (result.error || 'Uplink error'));
          submitBtn.disabled = false;
          submitBtn.innerText = 'Launch Prediction \ud83d\ude80';
        }
      } catch (error) {
        submitBtn.disabled = false;
        submitBtn.innerText = 'Launch Prediction \ud83d\ude80';
      }
    });
  }

  // Contact Form
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const btn = contactForm.querySelector('button');
      btn.innerText = 'Establishing Uplink...';
      btn.disabled = true;
      setTimeout(() => {
        alert('Transmission Successful. An orbital agent will contact you shortly.');
        btn.innerText = 'Establish Uplink';
        btn.disabled = false;
        contactForm.reset();
      }, 2000);
    });
  }
});
