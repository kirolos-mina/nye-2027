/* Happy New Year — countdown that opens a letter at midnight.
   All words, photos and the song live in content.json. */

(function () {
  "use strict";

  var DEFAULTS = {
    meta: {
      recipient: "دودو",
      newYear: "2027-01-01T00:00:00+02:00",
      siteTitle: "Happy New Year"
    },
    cover: { script: "Happy New Year", hint: "دوسي في أي حتة" },
    countdown: {
      label: "باقي على السنة الجديدة",
      note: "الساعة ١٢ بالليل الرسالة هتفتح لوحدها",
      units: { days: "يوم", hours: "ساعة", minutes: "دقيقة", seconds: "ثانية" }
    },
    reveal: {
      script: "Happy New Year",
      title: "[العنوان — اكتبه انت]",
      body: "[هنا تكتب رسالة راس السنة بكلامك انت]",
      after: ""
    },
    photos: [],
    photoNote: "صورتك هنا",
    song: { title: "", artist: "", youtubeId: "", src: "" }
  };

  var el = {
    cover: document.getElementById("cover"),
    coverScript: document.getElementById("cover-script"),
    coverName: document.getElementById("cover-name"),
    coverHint: document.getElementById("cover-hint"),
    countdown: document.getElementById("countdown"),
    cdLabel: document.getElementById("cd-label"),
    cdNote: document.getElementById("cd-note"),
    cdGrid: document.getElementById("cd-grid"),
    d: document.getElementById("cd-d"),
    h: document.getElementById("cd-h"),
    m: document.getElementById("cd-m"),
    s: document.getElementById("cd-s"),
    reveal: document.getElementById("reveal"),
    revealScript: document.getElementById("reveal-script"),
    draft: document.getElementById("draft"),
    title: document.getElementById("letter-title"),
    body: document.getElementById("letter-body"),
    after: document.getElementById("letter-after"),
    photos: document.getElementById("photos"),
    music: document.getElementById("music"),
    musicText: document.getElementById("music-text"),
    yt: document.getElementById("yt"),
    scene: document.getElementById("scene"),
    who: document.getElementById("who")
  };

  var cfg = DEFAULTS;
  var endAt = 0;
  var timer = null;
  var revealed = false;
  var started = false;
  var preview = "";
  var audio = null;
  var ytPlayer = null;
  var ytReady = false;
  var musicWanted = false;

  function deepMerge(base, extra) {
    var out = {};
    var key;
    for (key in base) if (Object.prototype.hasOwnProperty.call(base, key)) out[key] = base[key];
    for (key in extra) {
      if (!Object.prototype.hasOwnProperty.call(extra, key)) continue;
      var a = out[key];
      var b = extra[key];
      if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) {
        out[key] = deepMerge(a, b);
      } else if (b !== null && b !== undefined) {
        out[key] = b;
      }
    }
    return out;
  }

  function pad(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function isPlaceholder(text) {
    return /\[[^\]]+\]/.test(String(text || ""));
  }

  function toParagraphs(text) {
    return String(text || "")
      .split(/\n{1,}/)
      .map(function (line) { return line.trim(); })
      .filter(function (line) { return line.length > 0; });
  }

  /* ---------------- build ---------------- */

  function applyContent() {
    document.title = cfg.meta.siteTitle || "Happy New Year";

    el.coverScript.textContent = cfg.cover.script || "";
    el.coverName.textContent = cfg.meta.recipient || "";
    el.coverHint.textContent = cfg.cover.hint || "";

    el.cdLabel.textContent = cfg.countdown.label || "";
    el.cdNote.textContent = cfg.countdown.note || "";
    document.getElementById("u-d").textContent = cfg.countdown.units.days;
    document.getElementById("u-h").textContent = cfg.countdown.units.hours;
    document.getElementById("u-m").textContent = cfg.countdown.units.minutes;
    document.getElementById("u-s").textContent = cfg.countdown.units.seconds;

    el.revealScript.textContent = cfg.reveal.script || "";
    el.title.textContent = cfg.reveal.title || "";

    el.body.innerHTML = "";
    toParagraphs(cfg.reveal.body).forEach(function (line) {
      var p = document.createElement("p");
      p.textContent = line;
      el.body.appendChild(p);
    });

    el.after.textContent = cfg.reveal.after || "";

    var drafty = isPlaceholder(cfg.reveal.body) || isPlaceholder(cfg.reveal.title);
    el.draft.hidden = !drafty || preview === "";

    renderPhotos();
    renderWho();
    renderClosing();
    setupMusic();
  }

  function renderClosing() {
    var closing = cfg.closing || {};
    var box = document.getElementById("closing");
    if (!box) return;
    if (!closing.src || !String(closing.src).trim()) {
      box.hidden = true;
      return;
    }
    document.getElementById("closing-img").src = closing.src;
    document.getElementById("closing-cap").textContent = closing.caption || "";
    box.hidden = false;
  }

  function renderWho() {
    var avatar = cfg.avatar || {};
    var note = document.getElementById("who-note");
    el.who.innerHTML = "";

    if (avatar.src && String(avatar.src).trim()) {
      var img = document.createElement("img");
      img.src = avatar.src;
      img.alt = avatar.alt || "";
      img.decoding = "async";
      el.who.appendChild(img);
      if (note) note.hidden = true;
      return;
    }

    var wrap = document.createElement("div");
    wrap.style.cssText = "width:100%;height:100%";
    wrap.innerHTML =
      '<svg viewBox="0 0 100 160" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M50 90c21 0 33 16 33 40v30H17v-30c0-24 12-40 33-40Z" fill="#4a2a1c"/>' +
      '<ellipse cx="50" cy="36" rx="27" ry="31" fill="#33190f"/>' +
      '<rect x="43" y="74" width="14" height="20" rx="7" fill="#43261a"/>' +
      '<ellipse cx="50" cy="50" rx="18" ry="21" fill="#43261a"/>' +
      '<path d="M32 46c0-14 8-22 18-22s18 8 18 22c0 4-1 8-2 11 2-14-4-20-16-20s-18 6-16 20c-1-3-2-7-2-11Z" fill="#33190f"/>' +
      '<path d="M30 48c-2 16 0 26 4 34 2-12 2-22 1-32-1-2-3-3-5-2Z" fill="#33190f"/>' +
      '<path d="M70 48c2 16 0 26-4 34-2-12-2-22-1-32 1-2 3-3 5-2Z" fill="#33190f"/>' +
      '</svg>';
    el.who.appendChild(wrap);
    if (note) {
      note.textContent = cfg.avatarNote || "صورتها هنا";
      note.hidden = false;
    }
  }

  function renderPhotos() {
    var list = (cfg.photos || []).filter(function (p) { return p && p.src; });
    el.photos.innerHTML = "";

    if (!list.length) {
      for (var i = 0; i < 3; i++) {
        var fig = document.createElement("figure");
        fig.className = "ph ph-empty";
        var art = document.createElement("div");
        art.className = "ph-art";
        var star = document.createElement("span");
        star.textContent = "\u2726";
        art.appendChild(star);
        var cap = document.createElement("figcaption");
        cap.textContent = cfg.photoNote || "";
        fig.appendChild(art);
        fig.appendChild(cap);
        el.photos.appendChild(fig);
      }
      return;
    }

    list.forEach(function (photo) {
      var fig = document.createElement("figure");
      fig.className = "ph";
      var img = document.createElement("img");
      img.src = photo.src;
      img.alt = photo.caption || "";
      img.loading = "lazy";
      img.decoding = "async";
      fig.appendChild(img);
      if (photo.caption) {
        var cap = document.createElement("figcaption");
        cap.textContent = photo.caption;
        fig.appendChild(cap);
      }
      el.photos.appendChild(fig);
    });
  }

  /* ---------------- music ---------------- */

  function setupMusic() {
    var song = cfg.song || {};
    var hasAudio = !!(song.src && String(song.src).trim());
    var hasYt = !!(song.youtubeId && String(song.youtubeId).trim());

    if (song.title) {
      el.musicText.textContent = song.title;
    } else if (song.artist) {
      el.musicText.textContent = song.artist;
    } else {
      el.musicText.textContent = "الأغنية";
    }

    if (hasAudio) {
      audio = new Audio();
      audio.src = song.src;
      audio.loop = true;
      audio.preload = "auto";
      el.music.hidden = false;
      el.music.addEventListener("click", toggleMusic);
      return;
    }

    if (hasYt) {
      el.music.hidden = false;
      el.music.addEventListener("click", toggleMusic);
      loadYouTube(song.youtubeId);
      return;
    }

    // no song yet: in his own preview we still show where the button goes
    if (preview) {
      el.music.hidden = false;
      el.music.classList.add("wants");
      el.musicText.textContent = "الأغنية (ضيفها)";
    }
  }

  function loadYouTube(id) {
    var tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    tag.onload = function () {
      window.onYouTubeIframeAPIReady = function () {
        ytPlayer = new window.YT.Player(el.yt, {
          videoId: id,
          playerVars: { autoplay: 0, controls: 0, loop: 1, playlist: id, playsinline: 1, rel: 0 },
          events: {
            onReady: function () { ytReady = true; },
            onStateChange: function (e) { setPlaying(e.data === 1); }
          }
        });
      };
      if (window.YT && window.YT.Player) window.onYouTubeIframeAPIReady();
    };
    document.head.appendChild(tag);
  }

  function setPlaying(on) {
    el.music.classList.toggle("playing", !!on);
    el.music.classList.remove("wants");
  }

  function playMusic() {
    if (audio) {
      var p = audio.play();
      if (p && p.catch) p.catch(function () { askForMusic(); });
      return;
    }
    if (ytPlayer && ytReady) {
      ytPlayer.playVideo();
      setTimeout(function () {
        if (!ytPlayer || !ytPlayer.getPlayerState || ytPlayer.getPlayerState() !== 1) askForMusic();
      }, 1600);
      return;
    }
    if (ytPlayer || el.music.hidden === false) {
      // player still warming up
      setTimeout(playMusic, 700);
    }
  }

  function askForMusic() {
    if (el.music.hidden) return;
    el.music.classList.add("wants");
    el.musicText.textContent = "شغّلي الأغنية";
  }

  function toggleMusic() {
    if (audio) {
      if (audio.paused) { audio.play().catch(function () {}); setPlaying(true); }
      else { audio.pause(); setPlaying(false); }
      return;
    }
    if (ytPlayer && ytReady) {
      var state = ytPlayer.getPlayerState();
      if (state === 1) { ytPlayer.pauseVideo(); setPlaying(false); }
      else { ytPlayer.playVideo(); setPlaying(true); }
      return;
    }
    musicWanted = true;
    el.music.classList.remove("wants");
    el.musicText.textContent = "الأغنية";
  }

  /* prime the audio inside her first tap so the song can start at midnight */
  function primeAudio() {
    if (!audio) return;
    audio.muted = true;
    var p = audio.play();
    if (p && p.then) {
      p.then(function () {
        audio.pause();
        audio.currentTime = 0;
        audio.muted = false;
      }).catch(function () {
        audio.muted = false;
      });
    } else {
      audio.muted = false;
    }
  }

  /* ---------------- flow ---------------- */

  function show(section) {
    [el.cover, el.countdown, el.reveal].forEach(function (node) {
      node.hidden = node !== section;
    });
  }

  function start() {
    if (started) return;
    started = true;
    primeAudio();

    if (preview === "1" || preview === "reveal") {
      el.cover.classList.add("is-leaving");
      setTimeout(function () { openLetter(); }, 620);
      return;
    }

    el.cover.classList.add("is-leaving");
    setTimeout(function () {
      document.body.classList.remove("is-cover");
      document.body.classList.add("is-countdown");
      show(el.countdown);
      tick();
      timer = setInterval(tick, 1000);
    }, 620);
  }

  function tick() {
    var now = Date.now();
    var left = endAt - now;

    if (left <= 0) {
      if (preview === "countdown") {
        paint(0);
        return;
      }
      openLetter();
      return;
    }

    paint(left);

    if (left <= 10000) el.countdown.classList.add("final");
    else el.countdown.classList.remove("final");
  }

  function paint(left) {
    var total = Math.floor(left / 1000);
    var days = Math.floor(total / 86400);
    var hours = Math.floor((total % 86400) / 3600);
    var minutes = Math.floor((total % 3600) / 60);
    var seconds = total % 60;

    el.d.textContent = pad(days);
    el.h.textContent = pad(hours);
    el.m.textContent = pad(minutes);
    el.s.textContent = pad(seconds);
  }

  var sceneTimers = [];
  var scenePlaying = false;

  function later(fn, ms) {
    sceneTimers.push(setTimeout(fn, ms));
  }

  function clearSceneTimers() {
    sceneTimers.forEach(clearTimeout);
    sceneTimers = [];
  }

  function openLetter() {
    if (revealed) return;
    revealed = true;
    if (timer) clearInterval(timer);
    document.body.classList.remove("is-cover", "is-countdown");
    document.body.classList.add("is-reveal");
    el.cover.hidden = true;
    el.countdown.hidden = true;
    if (window.__skyBurst) window.__skyBurst();

    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !el.scene) {
      showLetter();
      return;
    }
    playScene();
  }

  function playScene() {
    scenePlaying = true;
    el.scene.hidden = false;
    document.body.classList.add("is-scene");
    el.scene.addEventListener("click", skipScene);
    requestAnimationFrame(function () { el.scene.classList.add("playing"); });

    later(function () { el.scene.classList.add("arrived"); }, 1550);
    later(function () { el.scene.classList.add("knocking"); }, 1900);
    later(function () { el.scene.classList.remove("knocking"); }, 3150);
    later(function () { el.scene.classList.add("open"); }, 3100);
    later(function () { el.scene.classList.add("handoff"); }, 4000);
    later(showLetter, 5350);
    later(function () { el.scene.classList.add("leaving"); }, 5500);
    later(function () {
      el.scene.hidden = true;
      scenePlaying = false;
      document.body.classList.remove("is-scene");
    }, 6500);
  }

  function skipScene() {
    if (!scenePlaying) return;
    scenePlaying = false;
    clearSceneTimers();
    el.scene.hidden = true;
    document.body.classList.remove("is-scene");
    showLetter();
  }

  function showLetter() {
    if (!el.reveal.hidden) return;
    el.reveal.hidden = false;
    setTimeout(playMusic, 420);
  }

  /* ---------------- boot ---------------- */

  function boot() {
    applyContent();
    endAt = new Date(cfg.meta.newYear).getTime();
    if (isNaN(endAt)) endAt = new Date("2027-01-01T00:00:00+02:00").getTime();

    // she opens the link after midnight: the scene plays straight away
    if (Date.now() >= endAt && preview !== "countdown") {
      el.cover.hidden = true;
      el.countdown.hidden = true;
      openLetter();
      return;
    }

    if (preview === "1" || preview === "reveal" || preview === "countdown") {
      el.coverHint.textContent = "معاينة — دوسي في أي حتة ✨";
    }

    el.cover.addEventListener("click", start);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") start();
    });
  }

  var params = new URLSearchParams(window.location.search);
  preview = params.get("preview") || "";

  fetch("content.json", { cache: "no-store" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) {
      if (data) cfg = deepMerge(DEFAULTS, data);
      boot();
    })
    .catch(function () { boot(); });

  /* ---------------- night sky ---------------- */

  (function sky() {
    var canvas = document.getElementById("sky");
    var ctx = canvas.getContext("2d");
    var stars = [];
    var shots = [];
    var flakes = [];
    var burstUntil = 0;
    var w = 0;
    var h = 0;
    var dpr = 1;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }

    function build() {
      var count = Math.round(Math.min(190, (w * h) / 2600));
      stars = [];
      for (var i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() * 1.25 + 0.35,
          a: Math.random() * 0.55 + 0.2,
          tw: Math.random() * Math.PI * 2,
          tws: 0.4 + Math.random() * 1.1,
          vy: 0.008 + Math.random() * 0.022,
          gold: Math.random() < 0.16
        });
      }

      var snowCount = Math.round(Math.min(80, (w * h) / 7000));
      flakes = [];
      for (var j = 0; j < snowCount; j++) {
        flakes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.7 + Math.random() * 1.5,
          vy: 0.18 + Math.random() * 0.45,
          ph: Math.random() * Math.PI * 2,
          amp: 0.15 + Math.random() * 0.5,
          a: 0.25 + Math.random() * 0.45
        });
      }
    }

    function shooting() {
      var fromLeft = Math.random() < 0.5;
      shots.push({
        x: fromLeft ? -40 : w + 40,
        y: Math.random() * h * 0.42,
        vx: (fromLeft ? 1 : -1) * (2.9 + Math.random() * 1.6),
        vy: 1.2 + Math.random() * 1.0,
        life: 0,
        max: 62 + Math.random() * 26
      });
    }

    function frame(t) {
      ctx.clearRect(0, 0, w, h);

      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        s.tw += 0.014 * s.tws;
        s.y -= s.vy;
        if (s.y < -2) { s.y = h + 2; s.x = Math.random() * w; }
        var alpha = s.a * (0.62 + 0.38 * Math.sin(s.tw));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.gold
          ? "rgba(233,207,154," + alpha.toFixed(3) + ")"
          : "rgba(238,242,255," + alpha.toFixed(3) + ")";
        ctx.fill();
      }

      for (var j = shots.length - 1; j >= 0; j--) {
        var sh = shots[j];
        sh.life++;
        sh.x += sh.vx;
        sh.y += sh.vy;
        var fade = Math.sin((sh.life / sh.max) * Math.PI);
        var grad = ctx.createLinearGradient(sh.x, sh.y, sh.x - sh.vx * 15, sh.y - sh.vy * 22);
        grad.addColorStop(0, "rgba(255,246,225," + (0.85 * fade).toFixed(3) + ")");
        grad.addColorStop(1, "rgba(255,246,225,0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(sh.x - sh.vx * 15, sh.y - sh.vy * 22);
        ctx.stroke();
        if (sh.life > sh.max) shots.splice(j, 1);
      }

      if (Date.now() < burstUntil) {
        if (shots.length < 5 && Math.random() < 0.055) shooting();
      } else if (Math.random() < 0.0045) {
        shooting();
      }

      for (var k = 0; k < flakes.length; k++) {
        var f = flakes[k];
        f.ph += 0.008;
        f.y += f.vy;
        f.x += Math.sin(f.ph) * f.amp;
        if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(240,244,255," + f.a.toFixed(3) + ")";
        ctx.fill();
      }

      requestAnimationFrame(frame);
    }

    window.__skyBurst = function () {
      burstUntil = Date.now() + 2200;
      for (var i = 0; i < 5; i++) setTimeout(shooting, i * 150);
    };

    window.addEventListener("resize", resize);
    resize();
    requestAnimationFrame(frame);
  })();
})();
