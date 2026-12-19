const header = document.querySelector("[data-header]");
const nav = document.querySelector("[data-nav]");
const navToggle = document.querySelector("[data-nav-toggle]");
const year = document.querySelector("[data-year]");
const canvas = document.querySelector("[data-network]");

if (year) {
  year.textContent = new Date().getFullYear();
}

const setHeaderState = () => {
  header?.classList.toggle("is-scrolled", window.scrollY > 18);
};

setHeaderState();
window.addEventListener("scroll", setHeaderState, { passive: true });

navToggle?.addEventListener("click", () => {
  const isOpen = nav?.classList.toggle("is-open") ?? false;
  navToggle.setAttribute("aria-expanded", String(isOpen));
});

nav?.addEventListener("click", (event) => {
  if (event.target instanceof HTMLAnchorElement) {
    nav.classList.remove("is-open");
    navToggle?.setAttribute("aria-expanded", "false");
  }
});

// Each tab is its own page; the active tab is marked in each page's HTML.

let networkStarted = false;

function startNetwork() {
  if (networkStarted || !canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  networkStarted = true;
  const context = canvas.getContext("2d");
  const points = [];
  let width = 0;
  let height = 0;
  let ratio = 1;
  let animationFrame = 0;
  let running = true;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const warm = document.body.classList.contains("page-contact");
  const COLORS = warm
    ? ["255, 179, 92", "255, 138, 70", "242, 196, 120", "255, 214, 160"]
    : ["176, 108, 255", "0, 217, 198", "242, 183, 96", "106, 168, 255"];
  const LINE = warm ? "255, 226, 196" : "214, 226, 240";

  // three depth layers: far points are small, slow and faint; near ones larger and brighter
  const createPoints = () => {
    points.length = 0;
    const count = Math.min(150, Math.max(60, Math.floor((width * height) / 14000)));
    for (let index = 0; index < count; index += 1) {
      const depth = Math.random();
      points.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * (0.08 + depth * 0.22),
        vy: (Math.random() - 0.5) * (0.06 + depth * 0.18),
        depth,
        radius: 0.7 + depth * 2.1,
        color: COLORS[index % COLORS.length],
      });
    }
  };

  // keep the drawing surface matched to the element's real size (no stretching)
  const resizeCanvas = () => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width), h = Math.round(rect.height);
    if (w === width && h === height && canvas.width === Math.round(w * ratio)) return;
    width = w;
    height = h;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    createPoints();
  };

  const drawNetwork = () => {
    if (!running) return;
    context.clearRect(0, 0, width, height);
    pointer.sx += (pointer.x - pointer.sx) * 0.04;
    pointer.sy += (pointer.y - pointer.sy) * 0.04;

    const pos = points.map((p) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < -30) p.x = width + 30;
      if (p.x > width + 30) p.x = -30;
      if (p.y < -30) p.y = height + 30;
      if (p.y > height + 30) p.y = -30;
      // nearer points shift more with the pointer
      return [p.x + pointer.sx * 14 * p.depth, p.y + pointer.sy * 10 * p.depth];
    });

    context.lineWidth = 1;
    for (let i = 0; i < points.length; i += 1) {
      for (let j = i + 1; j < points.length; j += 1) {
        const dx = pos[i][0] - pos[j][0];
        const dy = pos[i][1] - pos[j][1];
        const d = Math.hypot(dx, dy);
        const reach = 120 + 50 * Math.min(points[i].depth, points[j].depth);
        if (d < reach) {
          const a = (1 - d / reach) * (0.08 + 0.22 * Math.min(points[i].depth, points[j].depth));
          context.strokeStyle = `rgba(${LINE}, ${a.toFixed(3)})`;
          context.beginPath();
          context.moveTo(pos[i][0], pos[i][1]);
          context.lineTo(pos[j][0], pos[j][1]);
          context.stroke();
        }
      }
    }

    points.forEach((p, i) => {
      const [x, y] = pos[i];
      const alpha = 0.35 + 0.6 * p.depth;
      if (p.depth > 0.55) {
        const glow = context.createRadialGradient(x, y, 0, x, y, p.radius * 5);
        glow.addColorStop(0, `rgba(${p.color}, ${(0.35 * p.depth).toFixed(3)})`);
        glow.addColorStop(1, `rgba(${p.color}, 0)`);
        context.fillStyle = glow;
        context.beginPath();
        context.arc(x, y, p.radius * 5, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = `rgba(${p.color}, ${alpha.toFixed(3)})`;
      context.beginPath();
      context.arc(x, y, p.radius, 0, Math.PI * 2);
      context.fill();
    });

    animationFrame = window.requestAnimationFrame(drawNetwork);
  };

  resizeCanvas();
  if ("ResizeObserver" in window) new ResizeObserver(resizeCanvas).observe(canvas);
  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("pointermove", (e) => {
    pointer.x = e.clientX / window.innerWidth - 0.5;
    pointer.y = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });
  // pause when the header is off screen
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      const was = running;
      running = entry.isIntersecting;
      if (running && !was) animationFrame = window.requestAnimationFrame(drawNetwork);
    }).observe(canvas);
  }
  drawNetwork();
  window.addEventListener("beforeunload", () => window.cancelAnimationFrame(animationFrame));
}

window.startNetwork = startNetwork;

// On Home the 3D section hides this canvas; start the network only where it shows.
if (canvas && getComputedStyle(canvas).display !== "none") startNetwork();

// Home: if the 3D section never starts (very old browser), show the plain version.
const immersive = document.querySelector(".im-wrapper");
if (immersive) {
  setTimeout(() => {
    if (!immersive.classList.contains("is-ready") && !immersive.classList.contains("is-plain")) {
      immersive.classList.add("is-plain");
      startNetwork();
    }
  }, 9000);
}

// Contact: email links and copy buttons. Addresses are written "name|domain" in the page and
// put together here, so the plain address is not in the HTML for address-harvesting bots.
const mailOf = (value) => (value || "").split("|").join("@");
document.querySelectorAll("[data-mail]").forEach((link) => {
  link.href = `mailto:${mailOf(link.getAttribute("data-mail"))}`;
});

document.querySelectorAll("[data-copy], [data-copy-mail]").forEach((button) => {
  const label = button.textContent;
  button.addEventListener("click", async () => {
    const text = button.hasAttribute("data-copy-mail") ? mailOf(button.getAttribute("data-copy-mail")) : button.getAttribute("data-copy") || "";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    button.textContent = "Copied";
    button.classList.add("is-copied");
    setTimeout(() => {
      button.textContent = label;
      button.classList.remove("is-copied");
    }, 1600);
  });
});
