'use strict';

// element toggle function
const elementToggleFunc = function (elem) { elem.classList.toggle("active"); }



/*-----------------------------------*\
  #THEME TOGGLE (dark / light)
\*-----------------------------------*/

const themeToggleBtn = document.querySelector("[data-theme-toggle]");
const rootHtml = document.documentElement;

const getPreferredTheme = function () {
  const saved = localStorage.getItem("portfolio-theme");
  if (saved) return saved;
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
};

const applyTheme = function (theme) {
  rootHtml.setAttribute("data-theme", theme);
  localStorage.setItem("portfolio-theme", theme);
};

applyTheme(getPreferredTheme());

if (themeToggleBtn) {
  themeToggleBtn.addEventListener("click", function () {
    const current = rootHtml.getAttribute("data-theme") === "light" ? "dark" : "light";
    applyTheme(current);
  });
}



/*-----------------------------------*\
  #GALAXY BACKGROUND — layered depth + warp travel
\*-----------------------------------*/

const Galaxy = (function () {
  const canvas = document.getElementById("galaxy-bg");
  if (!canvas || !canvas.getContext) return { warp: function () {} };

  const ctx = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let width, height, cx, cy;
  let layers, nebulae, shootingStars, planet;

  // gentle mouse-driven parallax (desktop) — makes the whole field feel
  // like it has depth, as if you're looking out of a cockpit window
  let pointerX = 0, pointerY = 0, parallaxX = 0, parallaxY = 0;

  // scroll-driven parallax — the deep background drifts slightly as the
  // visitor scrolls, reinforcing forward motion through the scene
  let scrollParallax = 0;

  // warp state: when a page navigation happens we briefly accelerate every
  // star outward from the centre, like jumping to hyperspace
  let warpStrength = 0;

  let rafId = null;

  const rand = function (min, max) { return Math.random() * (max - min) + min; };

  const buildScene = function () {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    cx = width / 2;
    cy = height / 2;

    // three depth layers: far (small, slow, dim) to near (large, fast, bright)
    const layerConfig = [
      { count: 90, rMin: 0.3, rMax: 0.9, speed: 0.15, alphaMax: 0.55 },
      { count: 60, rMin: 0.6, rMax: 1.5, speed: 0.35, alphaMax: 0.75 },
      { count: 34, rMin: 1.1, rMax: 2.2, speed: 0.6, alphaMax: 0.95 }
    ];

    const densityScale = Math.min(1, (width * height) / (1440 * 900));

    layers = layerConfig.map(function (cfg) {
      const count = Math.max(12, Math.floor(cfg.count * densityScale));
      const stars = [];
      for (let i = 0; i < count; i++) {
        stars.push({
          x: rand(0, width),
          y: rand(0, height),
          r: rand(cfg.rMin, cfg.rMax),
          baseAlpha: rand(cfg.alphaMax * 0.4, cfg.alphaMax),
          phase: rand(0, Math.PI * 2),
          twinkleSpeed: rand(0.4, 1.4),
          driftSpeed: cfg.speed
        });
      }
      return stars;
    });

    shootingStars = [];

    // soft nebula blobs: ruby, deep blue, muted violet
    nebulae = [
      { x: width * 0.18, y: height * 0.15, r: Math.max(width, height) * 0.35, color: "hsla(352, 60%, 42%, 0.10)" },
      { x: width * 0.85, y: height * 0.8, r: Math.max(width, height) * 0.4, color: "hsla(213, 55%, 40%, 0.12)" },
      { x: width * 0.6, y: height * 0.35, r: Math.max(width, height) * 0.28, color: "hsla(280, 40%, 40%, 0.06)" }
    ];

    // a single distant planet that drifts very slowly across the far
    // background, giving the scene a sense of scale and travel
    planet = {
      x: width * 0.78,
      y: height * 0.22,
      r: Math.max(28, Math.min(width, height) * 0.06),
      hue: 213,
      driftX: -0.012,
      driftY: 0.004
    };
  };

  const drawNebulae = function (offsetX, offsetY) {
    nebulae.forEach(function (n) {
      const gradient = ctx.createRadialGradient(
        n.x + offsetX, n.y + offsetY, 0,
        n.x + offsetX, n.y + offsetY, n.r
      );
      gradient.addColorStop(0, n.color);
      gradient.addColorStop(1, "transparent");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
    });
  };

  const drawPlanet = function (offsetX, offsetY) {
    if (!planet) return;
    const px = planet.x + offsetX;
    const py = planet.y + offsetY;

    const body = ctx.createRadialGradient(
      px - planet.r * 0.35, py - planet.r * 0.35, planet.r * 0.1,
      px, py, planet.r
    );
    body.addColorStop(0, "hsla(" + planet.hue + ", 45%, 55%, 0.9)");
    body.addColorStop(0.7, "hsla(" + planet.hue + ", 50%, 30%, 0.8)");
    body.addColorStop(1, "hsla(" + planet.hue + ", 55%, 18%, 0.65)");

    ctx.globalAlpha = 1;
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(px, py, planet.r, 0, Math.PI * 2);
    ctx.fill();

    // faint outer glow so it reads as a light source, not a flat disc
    const glow = ctx.createRadialGradient(px, py, planet.r, px, py, planet.r * 1.6);
    glow.addColorStop(0, "hsla(" + planet.hue + ", 55%, 45%, 0.18)");
    glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(px, py, planet.r * 1.6, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawStatic = function () {
    ctx.clearRect(0, 0, width, height);
    drawNebulae(0, 0);
    drawPlanet(0, 0);

    ctx.fillStyle = "hsla(40, 30%, 96%, 1)";
    layers.forEach(function (stars) {
      stars.forEach(function (s) {
        ctx.globalAlpha = s.baseAlpha;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
    });
    ctx.globalAlpha = 1;
  };

  let frame = 0;
  const spawnShootingStar = function () {
    shootingStars.push({
      x: rand(width * 0.1, width * 0.9),
      y: rand(0, height * 0.3),
      len: rand(80, 160),
      speed: rand(9, 14),
      angle: Math.PI / 5,
      life: 1
    });
  };

  const animate = function () {
    frame += 1;

    // parallax easing — smoothly chase the pointer target
    parallaxX += (pointerX - parallaxX) * 0.04;
    parallaxY += (pointerY - parallaxY) * 0.04;

    // warp strength decays back to 0 after a jump
    if (warpStrength > 0.001) {
      warpStrength *= 0.9;
    } else {
      warpStrength = 0;
    }

    // ease the scroll-driven offset toward the current scroll position
    const targetScrollParallax = (window.scrollY || 0) * 0.04;
    scrollParallax += (targetScrollParallax - scrollParallax) * 0.05;

    if (planet) {
      planet.x += planet.driftX;
      planet.y += planet.driftY;
      // wrap the planet back across the far side once it drifts off-screen
      if (planet.x < -planet.r * 2) planet.x = width + planet.r * 2;
      if (planet.x > width + planet.r * 2) planet.x = -planet.r * 2;
    }

    ctx.clearRect(0, 0, width, height);
    drawNebulae(parallaxX * 0.4, parallaxY * 0.4 - scrollParallax);
    drawPlanet(parallaxX * 0.15, parallaxY * 0.15 - scrollParallax * 0.6);

    ctx.fillStyle = "hsla(40, 30%, 96%, 1)";

    layers.forEach(function (stars, layerIndex) {
      const depthFactor = (layerIndex + 1) / layers.length; // near layers move more
      const layerOffsetX = parallaxX * depthFactor;
      const layerOffsetY = parallaxY * depthFactor - scrollParallax * depthFactor;

      stars.forEach(function (s) {
        // slow constant drift, as if gliding through the field
        s.x -= s.driftSpeed * 0.06;
        s.y += s.driftSpeed * 0.02;

        // warp travel: push stars outward from the screen centre so a
        // navigation click feels like a brief jump through the galaxy
        if (warpStrength > 0) {
          const dx = s.x - cx;
          const dy = s.y - cy;
          s.x += dx * warpStrength * 0.12;
          s.y += dy * warpStrength * 0.12;
        }

        if (s.x < -10) s.x = width + 10;
        if (s.x > width + 10) s.x = -10;
        if (s.y < -10) s.y = height + 10;
        if (s.y > height + 10) s.y = -10;

        const drawX = s.x + layerOffsetX;
        const drawY = s.y + layerOffsetY;

        const twinkle = s.baseAlpha + Math.sin(frame * 0.02 * s.twinkleSpeed + s.phase) * 0.3;
        ctx.globalAlpha = Math.max(0.05, Math.min(1, twinkle));

        if (warpStrength > 0.08) {
          // stretch stars into short streaks during warp for a hyperspace feel
          const dx = (drawX - cx) * warpStrength * 0.25;
          const dy = (drawY - cy) * warpStrength * 0.25;
          ctx.strokeStyle = "hsla(40, 30%, 96%, " + ctx.globalAlpha + ")";
          ctx.lineWidth = s.r;
          ctx.beginPath();
          ctx.moveTo(drawX - dx, drawY - dy);
          ctx.lineTo(drawX, drawY);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(drawX, drawY, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    });
    ctx.globalAlpha = 1;

    // occasional shooting star for a livelier sky
    if (Math.random() < 0.006) spawnShootingStar();

    shootingStars.forEach(function (s) {
      const dx = Math.cos(s.angle) * s.speed;
      const dy = Math.sin(s.angle) * s.speed;
      s.x += dx;
      s.y += dy;
      s.life -= 0.02;

      const tailX = s.x - Math.cos(s.angle) * s.len;
      const tailY = s.y - Math.sin(s.angle) * s.len;
      const grad = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
      grad.addColorStop(0, "hsla(0, 0%, 100%, " + Math.max(0, s.life) + ")");
      grad.addColorStop(1, "transparent");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();
    });
    shootingStars = shootingStars.filter(function (s) { return s.life > 0; });

    rafId = requestAnimationFrame(animate);
  };

  buildScene();

  if (reduceMotion) {
    drawStatic();
  } else {
    animate();

    window.addEventListener("pointermove", function (e) {
      pointerX = (e.clientX - cx) * 0.03;
      pointerY = (e.clientY - cy) * 0.03;
    });

    // stop the render loop when the tab isn't visible — no point burning
    // battery animating a starfield nobody can see
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!rafId) {
        animate();
      }
    });
  }

  let resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      buildScene();
      if (reduceMotion) drawStatic();
    }, 200);
  });

  // called whenever the visitor "travels" to a new page/section
  const warp = function () {
    if (reduceMotion) return;
    warpStrength = 1;

    const flash = document.querySelector("[data-warp-flash]");
    if (flash) {
      flash.classList.remove("play");
      // force reflow so the animation can restart on rapid clicks
      void flash.offsetWidth;
      flash.classList.add("play");
    }

    // seed a small burst of shooting stars for extra travel energy
    for (let i = 0; i < 4; i++) spawnShootingStar();
  };

  return { warp: warp };
})();



/*-----------------------------------*\
  #HERO ROLE TYPING EFFECT
\*-----------------------------------*/

const roleTextEl = document.querySelector("[data-role-text]");
const roles = ["Co-Founder & MD, Recent Technology", "Programmer", "Web Designer", "Android App Developer", "Graphics Designer"];

if (roleTextEl) {
  let roleIndex = 0;
  let charIndex = 0;
  let deleting = false;

  const typeLoop = function () {
    const current = roles[roleIndex];

    if (!deleting) {
      charIndex++;
      roleTextEl.textContent = current.slice(0, charIndex);
      if (charIndex === current.length) {
        deleting = true;
        setTimeout(typeLoop, 1400);
        return;
      }
    } else {
      charIndex--;
      roleTextEl.textContent = current.slice(0, charIndex);
      if (charIndex === 0) {
        deleting = false;
        roleIndex = (roleIndex + 1) % roles.length;
      }
    }

    setTimeout(typeLoop, deleting ? 35 : 65);
  };

  typeLoop();
}



/*-----------------------------------*\
  #IMAGE LOAD FADE-IN
\*-----------------------------------*/

document.querySelectorAll(".project-img img").forEach(function (img) {
  if (img.complete) {
    img.classList.add("img-loaded");
  } else {
    img.addEventListener("load", function () { img.classList.add("img-loaded"); });
  }
});



/*-----------------------------------*\
  #SCROLL REVEAL
\*-----------------------------------*/

const revealTargets = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window && revealTargets.length) {
  const revealObserver = new IntersectionObserver(function (entries, observer) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  revealTargets.forEach(function (el) { revealObserver.observe(el); });
} else {
  revealTargets.forEach(function (el) { el.classList.add("in-view"); });
}



/*-----------------------------------*\
  #SKILL BARS ANIMATE ON VIEW
\*-----------------------------------*/

const skillsList = document.querySelector(".skills-list");

if (skillsList) {
  const fills = skillsList.querySelectorAll(".skill-progress-fill");
  fills.forEach(function (fill) {
    fill.style.setProperty("--target-width", fill.style.width || "0%");
    fill.style.width = ""; // let the stylesheet (not an inline style) control width, so .in-view can override it
  });

  if ("IntersectionObserver" in window) {
    const skillObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });

    skillObserver.observe(skillsList);
  } else {
    skillsList.classList.add("in-view");
  }
}



/*-----------------------------------*\
  #BACK TO TOP
\*-----------------------------------*/

const backToTopBtn = document.querySelector("[data-back-to-top]");

if (backToTopBtn) {
  window.addEventListener("scroll", function () {
    if (window.scrollY > 400) {
      backToTopBtn.classList.add("show");
    } else {
      backToTopBtn.classList.remove("show");
    }
  });

  backToTopBtn.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}



// sidebar variables
const sidebar = document.querySelector("[data-sidebar]");
const sidebarBtn = document.querySelector("[data-sidebar-btn]");

// sidebar toggle functionality for mobile
sidebarBtn.addEventListener("click", function () { elementToggleFunc(sidebar); });



/*-----------------------------------*\
  #TESTIMONIALS CAROUSEL (auto-advance + arrows)
\*-----------------------------------*/

const testimonialsListEl = document.querySelector("[data-testimonials-list]");
const prevArrow = document.querySelector("[data-testimonial-prev]");
const nextArrow = document.querySelector("[data-testimonial-next]");

if (testimonialsListEl) {

  const slides = Array.from(testimonialsListEl.children);
  let activeIndex = 0;
  let autoTimer = null;

  const goTo = function (index) {
    activeIndex = (index + slides.length) % slides.length;
    testimonialsListEl.scrollTo({ left: slides[activeIndex].offsetLeft, behavior: "smooth" });
  };

  const startAuto = function () {
    stopAuto();
    autoTimer = setInterval(function () { goTo(activeIndex + 1); }, 5000);
  };

  const stopAuto = function () {
    if (autoTimer) clearInterval(autoTimer);
  };

  if (nextArrow) {
    nextArrow.addEventListener("click", function () {
      goTo(activeIndex + 1);
      startAuto();
    });
  }

  if (prevArrow) {
    prevArrow.addEventListener("click", function () {
      goTo(activeIndex - 1);
      startAuto();
    });
  }

  // keep activeIndex in sync if the person swipes/scrolls manually
  let scrollSyncTimer;
  testimonialsListEl.addEventListener("scroll", function () {
    clearTimeout(scrollSyncTimer);
    scrollSyncTimer = setTimeout(function () {
      let closestIndex = 0;
      let closestDistance = Infinity;
      slides.forEach(function (slide, index) {
        const distance = Math.abs(slide.offsetLeft - testimonialsListEl.scrollLeft);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = index;
        }
      });
      activeIndex = closestIndex;
    }, 120);
  });

  testimonialsListEl.addEventListener("mouseenter", stopAuto);
  testimonialsListEl.addEventListener("mouseleave", startAuto);
  testimonialsListEl.addEventListener("touchstart", stopAuto, { passive: true });
  testimonialsListEl.addEventListener("touchend", startAuto);

  startAuto();
}



// testimonials variables
const testimonialsItem = document.querySelectorAll("[data-testimonials-item]");
const modalContainer = document.querySelector("[data-modal-container]");
const modalCloseBtn = document.querySelector("[data-modal-close-btn]");
const overlay = document.querySelector("[data-overlay]");

// modal variable
const modalImg = document.querySelector("[data-modal-img]");
const modalTitle = document.querySelector("[data-modal-title]");
const modalText = document.querySelector("[data-modal-text]");

// modal toggle function
const testimonialsModalFunc = function () {
  modalContainer.classList.toggle("active");
  overlay.classList.toggle("active");
}

// add click event to all modal items
for (let i = 0; i < testimonialsItem.length; i++) {

  testimonialsItem[i].addEventListener("click", function () {

    modalImg.src = this.querySelector("[data-testimonials-avatar]").src;
    modalImg.alt = this.querySelector("[data-testimonials-avatar]").alt;
    modalTitle.innerHTML = this.querySelector("[data-testimonials-title]").innerHTML;
    modalText.innerHTML = this.querySelector("[data-testimonials-text]").innerHTML;

    testimonialsModalFunc();

  });

}

// add click event to modal close button
modalCloseBtn.addEventListener("click", testimonialsModalFunc);
overlay.addEventListener("click", testimonialsModalFunc);

// close modal with Escape key
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && modalContainer.classList.contains("active")) {
    testimonialsModalFunc();
  }
});



/*-----------------------------------*\
  #PORTFOLIO LIGHTBOX
\*-----------------------------------*/

(function () {
  const lightbox = document.querySelector("[data-lightbox]");
  if (!lightbox) return;

  const stage = lightbox.querySelector("[data-lightbox-stage]");
  const imgEl = lightbox.querySelector("[data-lightbox-img]");
  const captionEl = lightbox.querySelector("[data-lightbox-caption]");
  const closeBtn = lightbox.querySelector("[data-lightbox-close]");
  const prevBtn = lightbox.querySelector("[data-lightbox-prev]");
  const nextBtn = lightbox.querySelector("[data-lightbox-next]");
  const triggers = Array.from(document.querySelectorAll("[data-lightbox-trigger]"));

  let currentIndex = -1;
  let lastFocused = null;

  // only browse through whichever projects are currently visible under
  // the active portfolio filter, so prev/next never jumps to a hidden item
  const visibleTriggers = function () {
    return triggers.filter(function (trigger) {
      const item = trigger.closest("[data-filter-item]");
      return !item || item.classList.contains("active");
    });
  };

  const renderIndex = function (index) {
    const list = visibleTriggers();
    if (!list.length) return;
    currentIndex = (index + list.length) % list.length;

    const trigger = list[currentIndex];
    const img = trigger.querySelector(".project-img img");
    const title = trigger.querySelector(".project-title");
    if (!img) return;

    imgEl.classList.remove("img-loaded");
    imgEl.src = img.src;
    imgEl.alt = img.alt || "";
    captionEl.textContent = title ? title.textContent : "";
    stage.classList.remove("zoomed");

    if (imgEl.complete) {
      imgEl.classList.add("img-loaded");
    }
  };

  imgEl.addEventListener("load", function () {
    imgEl.classList.add("img-loaded");
  });

  const openLightbox = function (index, triggerEl) {
    lastFocused = triggerEl || document.activeElement;
    renderIndex(index);
    lightbox.classList.add("active");
    closeBtn.focus();
  };

  const closeLightbox = function () {
    lightbox.classList.remove("active");
    stage.classList.remove("zoomed");
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  };

  triggers.forEach(function (trigger) {
    trigger.addEventListener("click", function (e) {
      e.preventDefault();
      const list = visibleTriggers();
      const index = list.indexOf(trigger);
      openLightbox(index === -1 ? 0 : index, trigger);
    });
  });

  if (prevBtn) prevBtn.addEventListener("click", function () { renderIndex(currentIndex - 1); });
  if (nextBtn) nextBtn.addEventListener("click", function () { renderIndex(currentIndex + 1); });

  imgEl.addEventListener("click", function (e) {
    e.stopPropagation();
    stage.classList.toggle("zoomed");
  });

  closeBtn.addEventListener("click", closeLightbox);

  // clicking the dark backdrop (not the image/stage) closes it
  lightbox.addEventListener("click", function (e) {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", function (e) {
    if (!lightbox.classList.contains("active")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowRight") renderIndex(currentIndex + 1);
    if (e.key === "ArrowLeft") renderIndex(currentIndex - 1);
  });
})();



// custom select variables
const select = document.querySelector("[data-select]");
const selectItems = document.querySelectorAll("[data-select-item]");
const selectValue = document.querySelector("[data-selecct-value]");
const filterBtn = document.querySelectorAll("[data-filter-btn]");

select.addEventListener("click", function () { elementToggleFunc(this); });

// add event in all select items
for (let i = 0; i < selectItems.length; i++) {
  selectItems[i].addEventListener("click", function () {

    let selectedValue = this.innerText.toLowerCase();
    selectValue.innerText = this.innerText;
    elementToggleFunc(select);
    filterFunc(selectedValue);

  });
}

// filter variables
const filterItems = document.querySelectorAll("[data-filter-item]");
const filterStatus = document.querySelector("[data-filter-status]");

const filterFunc = function (selectedValue) {

  let shownCount = 0;

  for (let i = 0; i < filterItems.length; i++) {

    if (selectedValue === "all") {
      filterItems[i].classList.add("active");
      shownCount++;
    } else if (selectedValue === filterItems[i].dataset.category) {
      filterItems[i].classList.add("active");
      shownCount++;
    } else {
      filterItems[i].classList.remove("active");
    }

  }

  if (filterStatus) {
    filterStatus.textContent = "Showing " + shownCount + " project" + (shownCount === 1 ? "" : "s") +
      (selectedValue === "all" ? "" : " in " + selectedValue);
  }

}

// add event in all filter button items for large screen
let lastClickedBtn = filterBtn[0];

for (let i = 0; i < filterBtn.length; i++) {

  filterBtn[i].addEventListener("click", function () {

    let selectedValue = this.innerText.toLowerCase();
    selectValue.innerText = this.innerText;
    filterFunc(selectedValue);

    lastClickedBtn.classList.remove("active");
    this.classList.add("active");
    lastClickedBtn = this;

  });

}



// contact form variables
const form = document.querySelector("[data-form]");
const formInputs = document.querySelectorAll("[data-form-input]");
const formBtn = document.querySelector("[data-form-btn]");

// add event to all form input field
for (let i = 0; i < formInputs.length; i++) {
  formInputs[i].addEventListener("input", function () {

    // check form validation
    if (form.checkValidity()) {
      formBtn.removeAttribute("disabled");
    } else {
      formBtn.setAttribute("disabled", "");
    }

  });
}



/*-----------------------------------*\
  #PAGE NAVIGATION — jump through the galaxy to get there
\*-----------------------------------*/

const navigationLinks = document.querySelectorAll("[data-nav-link]");
const pages = document.querySelectorAll("[data-page]");

// add event to all nav link
for (let i = 0; i < navigationLinks.length; i++) {
  navigationLinks[i].addEventListener("click", function () {

    // only play the warp jump if we're actually going to a different page
    const alreadyActive = this.classList.contains("active");

    for (let i = 0; i < pages.length; i++) {
      if (this.innerHTML.toLowerCase() === pages[i].dataset.page) {
        pages[i].classList.add("active");
        navigationLinks[i].classList.add("active");
        window.scrollTo(0, 0);
      } else {
        pages[i].classList.remove("active");
        navigationLinks[i].classList.remove("active");
      }
    }

    if (!alreadyActive) Galaxy.warp();

  });
}

// allow hero CTA buttons to jump to a page via data-goto-page
document.querySelectorAll("[data-goto-page]").forEach(function (btn) {
  btn.addEventListener("click", function () {
    const targetPage = this.dataset.gotoPage;
    navigationLinks.forEach(function (link) {
      if (link.innerHTML.toLowerCase() === targetPage) link.click();
    });
  });
});



$(document).ready(function () {
  // Handle form submission
  $("form").submit(function (e) {
      e.preventDefault(); // Prevent the default form submission

      const $btn = $(formBtn);
      $btn.addClass("loading").attr("disabled", true);

      // Perform the form submission using AJAX
      $.ajax({
          url: $(this).attr("action"),
          method: "POST",
          data: $(this).serialize(),
          success: function () {
              // Hide the form and show the success message
              $("form").hide();
              $("#success-message").show();
          },
          error: function () {
              // Handle the error here (e.g., display an error message)
              $btn.removeClass("loading").removeAttr("disabled");
              alert("An error occurred while submitting the form. Please try again.");
          }
      });
  });
});