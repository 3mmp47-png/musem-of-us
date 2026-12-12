/* ==========================================================================
   MUSEUM OF US — Warm Sunlit Wooden Gallery
   Clean minimal museum with secret 5-tap Settings on "MUSEUM OF US"
   ========================================================================== */

(function () {
  const STORAGE_KEY = "museum_of_us_chalisa_v4";
  const GH_TOKEN_KEY = "museum_of_us_gh_token_local_only";
  const GH_REPO = "3mmp47-png/musem-of-us";
  const GH_BRANCH = "main";

  const CAT_LABELS = {
    date: "เดต & เที่ยว",
    daily: "วันธรรมดา",
    special: "วันพิเศษ",
  };

  const DEFAULT_CONFIG = {
    siteName: "MUSEM OF US",
    logoDataUrl: "favicon.svg",
    displayTitle: "For u chalisa <3",
    startDate: "2026-06-30",
    passcode: "3006",
    youtubeUrl: "https://youtu.be/9nDjgusMmCY",
    youtubeStart: "00:49",
    lead: "นิทรรศการส่วนตัวที่รวบรวมความทรงจำ รูปถ่าย และเรื่องราวเล็กๆ ของเราสองคน ตั้งแต่ 30 June 2026 เป็นต้นมา เดินเลื่อนไปทางขวาเพื่อชมชิ้นงาน หรือกดเพิ่มเรื่องราวใหม่ขึ้นผนังได้เลย",
    exhibits: [
      {
        id: "ex1",
        title: "วันเริ่มต้นของเรา",
        date: "2026-06-30",
        category: "special",
        place: "30 June 2026 · Beginning",
        story:
          "วันที่ 30 มิถุนายน 2026 วันที่เรื่องราวของเราเริ่มต้นขึ้นอย่างเป็นทางการ เป็นวันที่จำได้แม่นและอบอุ่นที่สุดเลย",
        image: "assets/memory-1.jpg",
      },
      {
        id: "ex2",
        title: "เดินริมทะเลตอนพระอาทิตย์ตก",
        date: "2026-08-14",
        category: "date",
        place: "Sunset Walk · 35mm Film",
        story:
          "ลมทะเลตอนเย็นกับท้องฟ้าสีอุ่นๆ เดินคุยกันไปเรื่อยๆ แบบไม่ต้องรีบไปไหน เป็นความทรงจำที่คิดถึงทีไรก็ยิ้มทุกที",
        image: "assets/memory-2.jpg",
      },
      {
        id: "ex3",
        title: "คืนฝนตกกับร่มคันเดียว",
        date: "2026-10-05",
        category: "daily",
        place: "Rainy Night",
        story:
          "ฝนเทลงมาแบบไม่บอกล่วงหน้า มีร่มใสอยู่คันเดียวเลยต้องเดินเบียดกันกลับ ไหล่เปียกไปข้างนึงแต่ขำกันตลอดทาง",
        image: "assets/memory-3.jpg",
      },
      {
        id: "ex4",
        title: "คืนปูเสื่อนอนดูดาว",
        date: "2026-11-22",
        category: "date",
        place: "Stargazing Night",
        story:
          "หาที่เงียบๆ นั่งดูดาวด้วยกัน อากาศเย็นกำลังดี เป็นคืนที่สบายใจและอบอุ่นที่สุดเลย",
        image: "assets/memory-4.jpg",
      },
    ],
  };

  let config = loadConfig();
  let inspectingId = null;
  let pendingPhotoDataUrl = "";
  let ytPlaying = false;
  let localAudioUrl = "";
  let localAudioName = "";

  function parseTimeToSeconds(str) {
    const raw = (str || "").trim();
    if (!raw) return 0;
    if (/^\d+$/.test(raw)) return Math.max(0, parseInt(raw, 10));
    const parts = raw.split(":").map((p) => parseInt(p, 10));
    if (parts.some(Number.isNaN)) return 0;
    if (parts.length === 2) return Math.max(0, parts[0] * 60 + parts[1]);
    if (parts.length === 3) return Math.max(0, parts[0] * 3600 + parts[1] * 60 + parts[2]);
    return 0;
  }

  function extractYouTubeStartFromUrl(url) {
    const m = (url || "").match(/[?&](?:t|start)=([0-9hms]+)/i);
    if (!m) return null;
    const val = m[1];
    if (/^\d+$/.test(val)) return parseInt(val, 10);
    let total = 0;
    const h = val.match(/(\d+)h/i);
    const min = val.match(/(\d+)m/i);
    const s = val.match(/(\d+)s/i);
    if (h) total += parseInt(h[1], 10) * 3600;
    if (min) total += parseInt(min[1], 10) * 60;
    if (s) total += parseInt(s[1], 10);
    return total || null;
  }

  function extractYouTubeId(input) {
    const str = (input || "").trim();
    if (!str) return null;
    if (/^[a-zA-Z0-9_-]{11}$/.test(str)) return str;
    const patterns = [
      /[?&]v=([a-zA-Z0-9_-]{11})/,
      /youtu\.be\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    ];
    for (const re of patterns) {
      const m = str.match(re);
      if (m && m[1]) return m[1];
    }
    return null;
  }

  function getStartSeconds() {
    const manual = parseTimeToSeconds(config.youtubeStart);
    if (manual > 0) return manual;
    const fromUrl = extractYouTubeStartFromUrl(config.youtubeUrl);
    return fromUrl || 0;
  }

  function startBackgroundMusic() {
    const audioEl = document.getElementById("local-audio-player");
    const host = document.getElementById("yt-player-host");
    const warnEl = document.getElementById("yt-file-warning");
    const startSec = getStartSeconds();

    // 1. Local MP3/M4A file (works 100% offline & on file://)
    if (localAudioUrl && audioEl) {
      if (window.romanticSynth) window.romanticSynth.stop();
      if (host) {
        host.innerHTML = "";
        host.hidden = true;
      }
      if (warnEl) warnEl.hidden = true;
      ytPlaying = false;
      if (audioEl.src !== localAudioUrl) {
        audioEl.src = localAudioUrl;
      }
      const seekAndPlay = () => {
        try {
          if (startSec > 0 && (!audioEl.duration || startSec < audioEl.duration)) {
            audioEl.currentTime = startSec;
          }
        } catch {}
        audioEl.play().catch(() => {});
      };
      if (audioEl.readyState >= 1) {
        seekAndPlay();
      } else {
        audioEl.addEventListener("loadedmetadata", seekAndPlay, { once: true });
        audioEl.load();
      }
      return;
    }

    // 2. YouTube Embed with exact start time (&start=seconds)
    const ytId = extractYouTubeId(config.youtubeUrl);
    if (ytId && host) {
      if (window.romanticSynth) window.romanticSynth.stop();
      if (audioEl) audioEl.pause();
      host.hidden = false;
      if (warnEl) warnEl.hidden = window.location.protocol !== "file:";
      host.innerHTML = `<iframe
        src="https://www.youtube.com/embed/${ytId}?autoplay=1&start=${startSec}&loop=1&playlist=${ytId}&rel=0"
        title="Background Music"
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerpolicy="strict-origin-when-cross-origin"
      ></iframe>`;
      ytPlaying = true;
      return;
    }

    // 3. Built-in warm piano synth fallback
    if (host) {
      host.innerHTML = "";
      host.hidden = true;
    }
    if (warnEl) warnEl.hidden = true;
    if (audioEl) audioEl.pause();
    ytPlaying = false;
    if (window.romanticSynth) window.romanticSynth.start();
  }

  function stopBackgroundMusic() {
    const audioEl = document.getElementById("local-audio-player");
    const host = document.getElementById("yt-player-host");
    if (audioEl) audioEl.pause();
    if (host) {
      host.innerHTML = "";
      host.hidden = true;
    }
    ytPlaying = false;
    if (window.romanticSynth) window.romanticSynth.stop();
  }

  function isMusicPlaying() {
    const audioEl = document.getElementById("local-audio-player");
    const localPlaying = Boolean(audioEl && !audioEl.paused && audioEl.src);
    return localPlaying || ytPlaying || Boolean(window.romanticSynth?.isPlaying);
  }

  function loadConfig() {
    const published =
      window.MUSEUM_PUBLISHED_DATA && typeof window.MUSEUM_PUBLISHED_DATA === "object"
        ? window.MUSEUM_PUBLISHED_DATA
        : null;
    const base = published
      ? { ...structuredClone(DEFAULT_CONFIG), ...structuredClone(published) }
      : structuredClone(DEFAULT_CONFIG);

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      return {
        ...base,
        ...parsed,
        exhibits: parsed.exhibits?.length ? parsed.exhibits : base.exhibits,
      };
    } catch {
      return base;
    }
  }

  function saveConfig() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      showToast("พื้นที่เบราว์เซอร์เต็ม ลองใช้รูปขนาดเล็กลงนะ");
    }
  }

  function getGhToken() {
    try {
      return (localStorage.getItem(GH_TOKEN_KEY) || "").trim();
    } catch {
      return "";
    }
  }

  function setGhToken(token) {
    try {
      const clean = (token || "").trim();
      if (clean) localStorage.setItem(GH_TOKEN_KEY, clean);
      else localStorage.removeItem(GH_TOKEN_KEY);
    } catch {}
  }

  function buildDataJsString() {
    return (
      "// Auto-synced from MUSEM OF US\nwindow.MUSEUM_PUBLISHED_DATA = " +
      JSON.stringify(config, null, 2) +
      ";\n"
    );
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  let syncInFlight = false;
  async function syncToGitHub(commitMsg) {
    const token = getGhToken();
    if (!token || syncInFlight) return false;
    syncInFlight = true;
    const statusEl = document.getElementById("gh-sync-status");
    if (statusEl) statusEl.textContent = "กำลังอัปเดตขึ้น GitHub อัตโนมัติ...";

    try {
      const apiUrl = `https://api.github.com/repos/${GH_REPO}/contents/data.js`;
      const headers = {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      };

      // 1. Get current file SHA
      let sha = undefined;
      const getRes = await fetch(`${apiUrl}?ref=${GH_BRANCH}&t=${Date.now()}`, { headers });
      if (getRes.ok) {
        const meta = await getRes.json();
        sha = meta.sha;
      }

      // 2. Commit updated data.js directly to main
      const putRes = await fetch(apiUrl, {
        method: "PUT",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          message: commitMsg || "Update MUSEM OF US stories",
          content: utf8ToBase64(buildDataJsString()),
          branch: GH_BRANCH,
          ...(sha ? { sha } : {}),
        }),
      });

      if (!putRes.ok) {
        const errText = await putRes.text();
        console.error("GitHub sync failed:", putRes.status, errText);
        if (statusEl) {
          statusEl.textContent = "อัปเดตไม่สำเร็จ — ตรวจสอบว่า Token มีสิทธิ์ Contents: Read & Write";
        }
        showToast("เชื่อมต่อ GitHub ไม่สำเร็จ ลองเช็ก Token อีกครั้งนะ");
        return false;
      }

      if (statusEl) statusEl.textContent = "เชื่อมต่อแล้ว ✓ อัปเดตขึ้นเว็บจริงอัตโนมัติ";
      showToast("อัปเดตขึ้นเว็บจริง (GitHub) แล้ว! รอ ~30 วิแฟนจะเห็นทันที ✦");
      return true;
    } catch (err) {
      console.error("GitHub sync error:", err);
      showToast("ไม่สามารถเชื่อมต่อ GitHub ได้ในขณะนี้");
      return false;
    } finally {
      syncInFlight = false;
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatShortDate(dateStr) {
    const d = new Date(dateStr + "T00:00:00");
    if (Number.isNaN(d.getTime())) return dateStr;
    const m = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    return `${String(d.getDate()).padStart(2, "0")} ${m[d.getMonth()]} ${d.getFullYear()}`;
  }

  function formatLongEnDate(dateStr) {
    const d = new Date(dateStr + "T00:00:00");
    if (Number.isNaN(d.getTime())) return dateStr;
    const m = [
      "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
      "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER",
    ];
    return `${d.getDate()} ${m[d.getMonth()]} ${d.getFullYear()}`;
  }

  // ========================================================================
  // 1. Render Content & Museum Wall
  // ========================================================================
  function renderAll() {
    const siteName = config.siteName || "MUSEM OF US";
    const titleText = config.displayTitle || "For u chalisa <3";
    document.title = siteName;

    const topNameEl = document.getElementById("topbar-site-name");
    if (topNameEl) topNameEl.textContent = siteName;

    const logoUrl = config.logoDataUrl || "favicon.svg";
    const logoImg = document.getElementById("topbar-logo-img");
    if (logoImg) logoImg.src = logoUrl;
    const favLink = document.getElementById("site-favicon");
    if (favLink) favLink.href = logoUrl;

    if (titleText.includes("<3")) {
      document.getElementById("hero-name-a").textContent = titleText.replace("<3", "").trim();
      document.getElementById("hero-name-b").textContent = "<3";
    } else {
      document.getElementById("hero-name-a").textContent = titleText;
      document.getElementById("hero-name-b").textContent = "";
    }

    document.getElementById("hero-lead").textContent = config.lead;
    document.getElementById("entrance-since").textContent = `SINCE ${formatLongEnDate(
      config.startDate
    )}`;

    updateCounter();
    renderMuseumExhibits();
  }

  function sortExhibitsByDate() {
    config.exhibits.sort((a, b) => {
      const da = new Date((a.date || "9999-12-31") + "T00:00:00").getTime();
      const db = new Date((b.date || "9999-12-31") + "T00:00:00").getTime();
      const safeA = Number.isNaN(da) ? Number.MAX_SAFE_INTEGER : da;
      const safeB = Number.isNaN(db) ? Number.MAX_SAFE_INTEGER : db;
      return safeA - safeB;
    });
  }

  function renderMuseumExhibits() {
    sortExhibitsByDate();
    const track = document.getElementById("exhibits-track");
    const strip = document.getElementById("topbar-photostrip");
    track.innerHTML = "";
    if (strip) strip.innerHTML = "";
    document.getElementById("walk-count").textContent = `${config.exhibits.length} ชิ้นงาน`;

    config.exhibits.forEach((ex, idx) => {
      const station = document.createElement("section");
      station.className = "exhibit-station";
      station.dataset.exhibitId = ex.id;
      const code = `ITEM ${String(idx + 1).padStart(2, "0")}`;
      const catLabel = CAT_LABELS[ex.category] || "ความทรงจำ";

      station.innerHTML = `
        <div class="wall-spotlight" aria-hidden="true"></div>
        <article class="exhibit-card" role="button" tabindex="0" aria-label="ดูรายละเอียด ${escapeHtml(ex.title)}">
          <div class="art-frame">
            <div class="art-mat">
              <img src="${ex.image}" alt="${escapeHtml(ex.title)}" loading="lazy" />
            </div>
          </div>
          <div class="wall-plaque">
            <div class="plaque-top">
              <span class="plaque-num">${code}</span>
              <span class="plaque-cat">${escapeHtml(catLabel)}</span>
            </div>
            <h3 class="plaque-title">${escapeHtml(ex.title)}</h3>
            <p class="plaque-date">${formatShortDate(ex.date)}</p>
            <p class="plaque-excerpt">${escapeHtml(ex.story)}</p>
            <span class="plaque-cta">แตะเพื่อดูเต็มจอ →</span>
          </div>
        </article>
      `;

      const card = station.querySelector(".exhibit-card");
      card.addEventListener("click", () => openInspectModal(ex, code));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openInspectModal(ex, code);
        }
      });

      track.appendChild(station);

      // Add matching frame to the center Topbar Photobooth Strip
      if (strip) {
        const thumb = document.createElement("button");
        thumb.type = "button";
        thumb.className = "photostrip-thumb";
        thumb.title = `${code} · ${ex.title}`;
        thumb.innerHTML = `<img src="${ex.image}" alt="${escapeHtml(ex.title)}" />`;
        thumb.addEventListener("click", () => {
          station.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        });
        strip.appendChild(thumb);
      }
    });

    updateWalkProgress();
  }

  // ========================================================================
  // 2. Live Anniversary Counter (Since 30 June 2026)
  // ========================================================================
  function updateCounter() {
    const start = new Date(config.startDate + "T00:00:00");
    const now = new Date();
    const diffMs = Math.max(0, now.getTime() - start.getTime());

    let years = now.getFullYear() - start.getFullYear();
    let months = now.getMonth() - start.getMonth();
    let days = now.getDate() - start.getDate();

    if (days < 0) {
      months -= 1;
      days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    if (years < 0) {
      years = 0;
      months = 0;
      days = 0;
    }

    const remMs = diffMs % 86400000;
    const hh = String(Math.floor(remMs / 3600000)).padStart(2, "0");
    const mm = String(Math.floor((remMs % 3600000) / 60000)).padStart(2, "0");
    const ss = String(Math.floor((remMs % 60000) / 1000)).padStart(2, "0");

    document.getElementById("cnt-years").textContent = String(years);
    document.getElementById("cnt-months").textContent = String(months);
    document.getElementById("cnt-days").textContent = String(days);
    document.getElementById("cnt-clock").textContent = `${hh}:${mm}:${ss}`;

    const totalDays = Math.floor(diffMs / 86400000);
    document.getElementById("topbar-days").textContent = `${totalDays.toLocaleString(
      "en-US"
    )} DAYS · ${formatShortDate(config.startDate)}`;
  }

  // ========================================================================
  // 3. Horizontal Museum Walk Controls
  // ========================================================================
  const hall = document.getElementById("gallery-hall");

  function updateWalkProgress() {
    const bar = document.getElementById("walk-progress-bar");
    if (!hall || !bar) return;
    const maxScroll = Math.max(1, hall.scrollWidth - hall.clientWidth);
    const pct = Math.min(100, Math.max(10, (hall.scrollLeft / maxScroll) * 100));
    bar.style.width = `${pct}%`;
  }

  function setupGalleryWalk() {
    hall.addEventListener("scroll", updateWalkProgress, { passive: true });

    hall.addEventListener(
      "wheel",
      (e) => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.preventDefault();
          hall.scrollLeft += e.deltaY * 1.15;
        }
      },
      { passive: false }
    );

    const stepSize = () => Math.min(620, hall.clientWidth * 0.75);
    document.getElementById("walk-next").addEventListener("click", () => {
      hall.scrollBy({ left: stepSize(), behavior: "smooth" });
    });
    document.getElementById("walk-prev").addEventListener("click", () => {
      hall.scrollBy({ left: -stepSize(), behavior: "smooth" });
    });
    document.getElementById("start-walk-btn").addEventListener("click", () => {
      hall.scrollBy({ left: stepSize(), behavior: "smooth" });
      if (!isMusicPlaying()) {
        startBackgroundMusic();
      }
    });

    window.addEventListener("keydown", (e) => {
      if (document.body.classList.contains("is-locked")) return;
      if (document.querySelector(".modal.is-open, .drawer.is-open")) return;
      if (e.key === "ArrowRight") hall.scrollBy({ left: stepSize(), behavior: "smooth" });
      if (e.key === "ArrowLeft") hall.scrollBy({ left: -stepSize(), behavior: "smooth" });
    });
  }

  // ========================================================================
  // 4. Inspect Exhibit Modal + Delete
  // ========================================================================
  function openInspectModal(ex, code) {
    inspectingId = ex.id;
    const modal = document.getElementById("inspect-modal");
    document.getElementById("inspect-img").src = ex.image;
    document.getElementById("inspect-img").alt = ex.title;
    document.getElementById("inspect-code").textContent = code;
    document.getElementById("inspect-cat").textContent = CAT_LABELS[ex.category] || "ความทรงจำ";
    document.getElementById("inspect-title").textContent = ex.title;
    document.getElementById("inspect-meta").textContent = `${formatShortDate(ex.date)}${
      ex.place ? " · " + ex.place : ""
    }`;
    document.getElementById("inspect-story").textContent = ex.story;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
  }

  function closeInspectModal() {
    const modal = document.getElementById("inspect-modal");
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    inspectingId = null;
  }

  document.getElementById("inspect-close").addEventListener("click", closeInspectModal);
  document.getElementById("inspect-backdrop").addEventListener("click", closeInspectModal);
  document.getElementById("inspect-delete-btn").addEventListener("click", () => {
    if (!inspectingId) return;
    if (!confirm("ต้องการลบชิ้นงานนี้ออกจากผนังพิพิธภัณฑ์ใช่ไหม?")) return;
    config.exhibits = config.exhibits.filter((e) => e.id !== inspectingId);
    saveConfig();
    closeInspectModal();
    renderMuseumExhibits();
    showToast("ลบชิ้นงานออกจากผนังแล้ว");
    syncToGitHub("Remove exhibit from MUSEM OF US");
  });

  // ========================================================================
  // 5. Curator Studio ("+ เพิ่มเรื่องราวใหม่ขึ้นผนังพิพิธภัณฑ์")
  // ========================================================================
  function compressImage(file, callback) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 1000 / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        callback(canvas.toDataURL("image/jpeg", 0.84));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function openAddStoryModal() {
    const modal = document.getElementById("add-story-modal");
    const form = document.getElementById("add-story-form");
    form.reset();
    pendingPhotoDataUrl = "";

    const today = new Date();
    document.getElementById("new-story-date").value = `${today.getFullYear()}-${String(
      today.getMonth() + 1
    ).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    document.getElementById("new-story-preview").hidden = true;
    document.getElementById("dropzone-placeholder").hidden = false;

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
  }

  function closeAddStoryModal() {
    const modal = document.getElementById("add-story-modal");
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
  }

  function setupCuratorStudio() {
    ["hero-add-story-btn", "wall-add-btn"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", openAddStoryModal);
    });
    document.getElementById("add-story-close").addEventListener("click", closeAddStoryModal);
    document.getElementById("add-story-backdrop").addEventListener("click", closeAddStoryModal);

    document.getElementById("new-story-photo").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      compressImage(file, (dataUrl) => {
        pendingPhotoDataUrl = dataUrl;
        const preview = document.getElementById("new-story-preview");
        preview.src = dataUrl;
        preview.hidden = false;
        document.getElementById("dropzone-placeholder").hidden = true;
      });
    });

    document.getElementById("add-story-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const title = document.getElementById("new-story-title").value.trim();
      const date = document.getElementById("new-story-date").value;
      const category = document.getElementById("new-story-cat").value;
      const place = document.getElementById("new-story-place").value.trim();
      const story = document.getElementById("new-story-text").value.trim();
      if (!title || !story) return;

      const fallbackImages = [
        "assets/memory-1.jpg",
        "assets/memory-2.jpg",
        "assets/memory-3.jpg",
        "assets/memory-4.jpg",
      ];
      const newExhibit = {
        id: "ex" + Date.now(),
        title,
        date: date || config.startDate,
        category,
        place: place || "Our Archive",
        story,
        image:
          pendingPhotoDataUrl || fallbackImages[config.exhibits.length % fallbackImages.length],
      };

      config.exhibits.push(newExhibit);
      sortExhibitsByDate();
      saveConfig();
      closeAddStoryModal();
      renderMuseumExhibits();

      if (window.romanticSynth) window.romanticSynth.playChime();
      showToast("แขวนเรื่องราวใหม่และเรียงตามวันที่ให้แล้ว ✦");
      syncToGitHub(`Add memory: ${newExhibit.title}`);

      requestAnimationFrame(() => {
        const target = document.querySelector(`[data-exhibit-id="${newExhibit.id}"]`);
        if (target) {
          target.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        }
      });
    });
  }

  // ========================================================================
  // 6. Passcode Entrance Gate
  // ========================================================================
  function setupLockScreen() {
    const lockScreen = document.getElementById("lock-screen");
    const dotsBox = document.getElementById("passcode-dots");
    const dots = Array.from(dotsBox.querySelectorAll("span"));
    const errorEl = document.getElementById("lock-error");
    let entered = "";

    document.body.classList.add("is-locked");

    function updateDots() {
      dots.forEach((d, idx) => d.classList.toggle("filled", idx < entered.length));
    }

    function unlock() {
      lockScreen.classList.add("is-unlocked");
      document.body.classList.remove("is-locked");
      if (extractYouTubeId(config.youtubeUrl)) {
        startBackgroundMusic();
      } else if (window.romanticSynth) {
        window.romanticSynth.playChime();
      }
    }

    function pushDigit(d) {
      if (entered.length >= 4) return;
      entered += d;
      errorEl.innerHTML = "&nbsp;";
      updateDots();
      if (entered.length === 4) {
        if (entered === config.passcode) {
          setTimeout(unlock, 160);
        } else {
          dotsBox.classList.add("shake");
          errorEl.textContent = "รหัสไม่ถูกต้อง ลองใหม่อีกครั้งนะ";
          setTimeout(() => {
            dotsBox.classList.remove("shake");
            entered = "";
            updateDots();
          }, 420);
        }
      }
    }

    document.getElementById("keypad").addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      if (btn.dataset.key !== undefined) pushDigit(btn.dataset.key);
      else if (btn.id === "keypad-back") {
        entered = entered.slice(0, -1);
        updateDots();
      } else if (btn.id === "keypad-skip") unlock();
    });

    window.addEventListener("keydown", (e) => {
      if (lockScreen.classList.contains("is-unlocked")) return;
      if (e.key >= "0" && e.key <= "9") pushDigit(e.key);
      else if (e.key === "Backspace") {
        entered = entered.slice(0, -1);
        updateDots();
      }
    });

    document.getElementById("relock-btn").addEventListener("click", () => {
      entered = "";
      updateDots();
      errorEl.innerHTML = "&nbsp;";
      document.getElementById("editor-drawer").classList.remove("is-open");
      lockScreen.classList.remove("is-unlocked");
      document.body.classList.add("is-locked");
    });
  }

  // ========================================================================
  // 7. Secret 5-Tap Settings on "MUSEUM OF US" Badge
  // ========================================================================
  function setupSettingsDrawer() {
    const drawer = document.getElementById("editor-drawer");
    const trigger = document.getElementById("secret-settings-trigger");
    const musicBtn = document.getElementById("settings-music-toggle");

    const syncMusicBtn = () => {
      const playing = isMusicPlaying();
      const hasYt = Boolean(extractYouTubeId(config.youtubeUrl));
      if (playing) {
        musicBtn.textContent = hasYt
          ? "ปิดเพลง YouTube (กำลังเล่นอยู่)"
          : "ปิดเพลงเปียโน (กำลังเล่นอยู่)";
      } else {
        musicBtn.textContent = hasYt
          ? "เปิดเพลง YouTube ที่บันทึกไว้"
          : "เปิดเพลงคลอในพิพิธภัณฑ์";
      }
    };

    const open = () => {
      document.getElementById("cfg-site-name").value = config.siteName || "MUSEM OF US";
      document.getElementById("cfg-display-title").value = config.displayTitle;
      document.getElementById("cfg-start-date").value = config.startDate;
      document.getElementById("cfg-passcode").value = config.passcode;
      document.getElementById("cfg-lead").value = config.lead;
      document.getElementById("cfg-youtube-url").value = config.youtubeUrl || "";
      document.getElementById("cfg-youtube-start").value = config.youtubeStart || "00:00";
      document.getElementById("audio-file-label").textContent =
        localAudioName || "เลือกไฟล์ MP3 / M4A";
      const existingToken = getGhToken();
      document.getElementById("cfg-gh-token").value = existingToken;
      document.getElementById("gh-sync-status").textContent = existingToken
        ? "เชื่อมต่อ GitHub แล้ว ✓ เพิ่มรูปหรือแก้ข้อมูลจะอัปเดตขึ้นเว็บจริงอัตโนมัติ"
        : "ยังไม่ได้เชื่อมต่อ — ใส่ Token ครั้งเดียว เวลาเพิ่มรูป/แก้ข้อมูลจะอัปเดตขึ้นเว็บจริงอัตโนมัติ";
      syncMusicBtn();
      drawer.classList.add("is-open");
      drawer.setAttribute("aria-hidden", "false");
    };

    document.getElementById("cfg-logo-file").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const size = 128;
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          config.logoDataUrl = canvas.toDataURL("image/png");
          saveConfig();
          renderAll();
          document.getElementById("logo-file-label").textContent = file.name;
          showToast("เปลี่ยนโลโก้เว็บเรียบร้อย ✦");
          syncToGitHub("Update site logo");
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });

    document.getElementById("export-data-btn").addEventListener("click", () => {
      const jsContent =
        "// Generated from MUSEM OF US Settings\nwindow.MUSEUM_PUBLISHED_DATA = " +
        JSON.stringify(config, null, 2) +
        ";\n";
      const blob = new Blob([jsContent], { type: "application/javascript;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "data.js";
      a.click();
      URL.revokeObjectURL(url);
      showToast("ดาวน์โหลด data.js แล้ว! นำไปวางทับในโฟลเดอร์ก่อนอัปโหลดขึ้นเว็บได้เลย");
    });

    document.getElementById("cfg-audio-file").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (localAudioUrl) URL.revokeObjectURL(localAudioUrl);
      localAudioUrl = URL.createObjectURL(file);
      localAudioName = file.name;
      document.getElementById("audio-file-label").textContent = file.name;
      config.youtubeStart = document.getElementById("cfg-youtube-start").value.trim() || "00:00";
      saveConfig();
      startBackgroundMusic();
      syncMusicBtn();
      showToast(`กำลังเล่นเพลง ${file.name} ♫`);
    });

    const close = () => {
      drawer.classList.remove("is-open");
      drawer.setAttribute("aria-hidden", "true");
    };

    // Tap "MUSEUM OF US" 5 times to open Settings
    let tapCount = 0;
    let tapTimer = null;
    trigger.addEventListener("click", () => {
      tapCount += 1;
      clearTimeout(tapTimer);
      if (tapCount >= 5) {
        tapCount = 0;
        open();
      } else {
        tapTimer = setTimeout(() => {
          tapCount = 0;
        }, 2500);
      }
    });

    musicBtn.addEventListener("click", () => {
      if (isMusicPlaying()) {
        stopBackgroundMusic();
      } else {
        startBackgroundMusic();
      }
      syncMusicBtn();
    });

    document.getElementById("drawer-close").addEventListener("click", close);
    document.getElementById("drawer-backdrop").addEventListener("click", close);

    document.getElementById("editor-form").addEventListener("submit", (e) => {
      e.preventDefault();
      config.siteName = document.getElementById("cfg-site-name").value.trim() || "MUSEM OF US";
      config.displayTitle =
        document.getElementById("cfg-display-title").value.trim() || "For u chalisa <3";
      config.startDate = document.getElementById("cfg-start-date").value || DEFAULT_CONFIG.startDate;
      const code = document.getElementById("cfg-passcode").value.replace(/\D/g, "");
      config.passcode = code.length === 4 ? code : DEFAULT_CONFIG.passcode;
      config.lead = document.getElementById("cfg-lead").value.trim();

      const rawYt = document.getElementById("cfg-youtube-url").value.trim();
      const rawStart = document.getElementById("cfg-youtube-start").value.trim() || "00:00";
      if (rawYt && !extractYouTubeId(rawYt)) {
        showToast("ลิงก์ YouTube ไม่ถูกต้อง ลองวางลิงก์ใหม่อีกครั้งนะ");
        return;
      }
      const ytChanged =
        rawYt !== (config.youtubeUrl || "") || rawStart !== (config.youtubeStart || "00:00");
      config.youtubeUrl = rawYt;
      config.youtubeStart = rawStart;

      const newToken = document.getElementById("cfg-gh-token").value.trim();
      setGhToken(newToken);

      saveConfig();
      renderAll();
      if (ytChanged) {
        if (config.youtubeUrl || localAudioUrl) {
          startBackgroundMusic();
          syncMusicBtn();
          showToast(`บันทึกและเริ่มเล่นเพลงที่เวลา ${rawStart} แล้ว ♫`);
        } else {
          stopBackgroundMusic();
          syncMusicBtn();
          showToast("บันทึกการตั้งค่าแล้ว");
        }
      } else {
        showToast("บันทึกการตั้งค่าแล้ว");
      }
      if (newToken) {
        syncToGitHub("Update MUSEM OF US settings");
      }
      if (!config.youtubeUrl || window.location.protocol !== "file:") {
        close();
      }
    });

    document.getElementById("reset-btn").addEventListener("click", () => {
      if (!confirm("รีเซ็ตข้อมูลและชิ้นงานในพิพิธภัณฑ์กลับเป็นค่าเริ่มต้นใช่ไหม?")) return;
      localStorage.removeItem(STORAGE_KEY);
      config = structuredClone(DEFAULT_CONFIG);
      renderAll();
      close();
      showToast("รีเซ็ตเรียบร้อย");
    });
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeInspectModal();
      closeAddStoryModal();
      document.getElementById("editor-drawer").classList.remove("is-open");
    }
  });

  // Boot
  renderAll();
  setupGalleryWalk();
  setupCuratorStudio();
  setupLockScreen();
  setupSettingsDrawer();
  setInterval(updateCounter, 1000);
})();
