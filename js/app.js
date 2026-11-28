(() => {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const STORAGE_KEY = "mpi-ekosistem-v1";
  const ROUTES = ["splash", "login", "home", "tujuan", "video", "materi", "peta", "sertifikat"];

  const MATERI = [
    {
      type: "video",
      src: "assets/video/materi-1.mp4",
      title: "Mengenal Ekosistem",
      points: [
        "Ekosistem terdiri atas komponen biotik dan abiotik.",
        "Biotik adalah makhluk hidup: tumbuhan, hewan, manusia, jamur, dan mikroorganisme.",
        "Abiotik adalah benda tak hidup: air, tanah, udara, cahaya matahari, dan batu."
      ]
    },
    {
      type: "video",
      src: "assets/video/materi-2.mp4",
      title: "Rantai dan Jaring-jaring Makanan",
      points: [
        "Energi matahari masuk ke tumbuhan melalui fotosintesis.",
        "Rantai makanan menunjukkan satu jalur makan dan dimakan.",
        "Jaring-jaring makanan adalah gabungan beberapa rantai makanan."
      ]
    },
    {
      type: "image",
      src: "assets/img/materi-3.jpg",
      title: "Energi dan Keseimbangan Ekosistem",
      points: [
        "Semakin tinggi tingkat trofik, semakin sedikit energi yang tersedia.",
        "Ekosistem terganggu jika penebangan, pencemaran, atau perubahan populasi terjadi.",
        "Menanam pohon dan menjaga habitat membantu keseimbangan ekosistem."
      ]
    }
  ];

  const QUESTIONS = [
    {
      topic: "Ekosistem",
      text: "Manakah yang termasuk komponen abiotik dalam ekosistem?",
      options: ["Rumput", "Air", "Kupu-kupu", "Pohon"],
      correct: 1,
      explain: "Air adalah benda tak hidup. Rumput, kupu-kupu, dan pohon termasuk makhluk hidup atau biotik."
    },
    {
      topic: "Energi",
      text: "Rantai makanan menunjukkan hubungan makan dan dimakan antarmakhluk hidup.",
      options: ["Ya", "Tidak"],
      correct: 0,
      explain: "Benar. Rantai makanan menggambarkan perpindahan energi melalui kegiatan makan dan dimakan."
    },
    {
      topic: "Harmoni",
      text: "Organisme apakah yang bertugas menguraikan sisa makhluk hidup?",
      options: ["Produsen", "Konsumen", "Dekomposer", "Konsumen puncak"],
      correct: 2,
      explain: "Dekomposer menguraikan sisa makhluk hidup menjadi zat hara yang dapat dimanfaatkan produsen."
    }
  ];

  const MAP_POINTS = [
    { x: 15, y: 55 },
    { x: 30, y: 52 },
    { x: 50, y: 62 },
    { x: 75, y: 68 },
    { x: 90, y: 55 }
  ];

  const WALKS = [
    [[15, 55], [19, 58], [24, 56], [30, 52]],
    [[30, 52], [35, 58], [40, 62], [46, 64], [50, 62]],
    [[50, 62], [56, 68], [63, 68], [70, 70], [75, 68]],
    [[75, 68], [82, 62], [86, 58], [90, 55]]
  ];

  function freshProgress() {
    return {
      materi: { 1: false, 2: false, 3: false },
      page: 0,
      quiz: { firstTry: [null, null, null] },
      mapStep: 0
    };
  }

  function defaultState() {
    return { profile: null, sound: true, introSeen: false, progress: freshProgress() };
  }

  function loadState() {
    const base = defaultState();
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      const profile = raw.profile && typeof raw.profile.nama === "string" && raw.profile.nama.trim()
        ? {
            nama: String(raw.profile.nama).slice(0, 24),
            kelas: String(raw.profile.kelas || "").slice(0, 12),
            sekolah: String(raw.profile.sekolah || "").slice(0, 40)
          }
        : null;
      const p = raw.progress || {};
      const firstTry = Array.isArray(p.quiz && p.quiz.firstTry)
        ? p.quiz.firstTry.slice(0, 3).map((v) => (v === true ? true : v === false ? false : null))
        : [null, null, null];
      return {
        profile,
        sound: raw.sound !== false,
        introSeen: Boolean(raw.introSeen),
        progress: {
          materi: {
            1: Boolean(p.materi && p.materi[1]),
            2: Boolean(p.materi && p.materi[2]),
            3: Boolean(p.materi && p.materi[3])
          },
          page: Math.max(0, Math.min(2, Number(p.page) || 0)),
          quiz: { firstTry },
          mapStep: Math.max(0, Math.min(4, Number(p.mapStep) || 0))
        }
      };
    } catch (err) {
      return base;
    }
  }

  let state = loadState();
  let currentRoute = "login";
  let currentQuestion = -1;
  let answered = false;
  let feedbackAction = null;
  let walking = false;
  let lastFocus = null;
  let mapNotice = "";

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      /* localStorage can be blocked; the app still runs in this tab. */
    }
  }

  const materiCount = () => [1, 2, 3].filter((n) => state.progress.materi[n]).length;
  const quizCount = () => state.progress.quiz.firstTry.filter((v) => v === true).length;
  const hasProfile = () => Boolean(state.profile && state.profile.nama);

  /* ------------------------------------------------------------------ */
  /* Sound                                                               */
  /* ------------------------------------------------------------------ */

  let audioCtx = null;

  function tone(freq, dur = 0.1, type = "sine", vol = 0.05, delay = 0) {
    if (!state.sound) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const start = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(vol, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.04);
    } catch (err) {
      /* Audio can be unavailable; interactions still work. */
    }
  }

  let lastClickAt = 0;

  const sfx = {
    click: () => {
      const now = performance.now();
      if (now - lastClickAt < 80) return;
      lastClickAt = now;
      tone(720, 0.05, "sine", 0.022);
    },
    correct: () => {
      tone(523.25, 0.12);
      tone(659.25, 0.12, "sine", 0.055, 0.09);
      tone(783.99, 0.18, "sine", 0.055, 0.18);
    },
    wrong: () => {
      tone(220, 0.16, "triangle", 0.045);
      tone(164.81, 0.22, "triangle", 0.04, 0.13);
    },
    complete: () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.18, "sine", 0.05, i * 0.11));
    }
  };

  function syncVideoSound() {
    $$("video").forEach((video) => {
      video.muted = video.id === "splashVideo" ? true : !state.sound;
    });
    const btn = $("#btnSound");
    btn.setAttribute("aria-pressed", String(state.sound));
    btn.setAttribute("aria-label", state.sound ? "Matikan suara" : "Nyalakan suara");
  }

  /* ------------------------------------------------------------------ */
  /* UI helpers                                                          */
  /* ------------------------------------------------------------------ */

  function setText(sel, value) {
    const el = $(sel);
    if (el) el.textContent = value;
  }

  function showModal(modal) {
    lastFocus = document.activeElement;
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
  }

  function hideModal(modal) {
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    if (!$$(".modal").some((m) => !m.hidden)) document.body.classList.remove("modal-open");
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
    lastFocus = null;
  }

  function updateHUD() {
    const hud = $("#hud");
    const logged = hasProfile() && currentRoute !== "login" && currentRoute !== "splash";
    hud.hidden = !logged;
    document.body.classList.toggle("is-logged", logged);
    if (state.profile) {
      setText("#hudName", state.profile.nama);
      setText("#homeName", state.profile.nama);
      $("#playerChip").title = [state.profile.nama, state.profile.kelas, state.profile.sekolah].filter(Boolean).join(" · ");
    }
    syncVideoSound();
  }

  function updateHomeStats() {
    setText("#statMateri", String(materiCount()));
    setText("#statKuis", String(quizCount()));
    setText("#statPeta", state.progress.mapStep >= 4 ? "FINISH" : state.progress.mapStep === 0 ? "START" : String(state.progress.mapStep));
    setText("#menuMateri", `${materiCount()}/3 halaman`);
    setText("#menuPeta", state.progress.mapStep >= 4 ? "FINISH · sertifikat terbuka" : state.progress.mapStep === 0 ? "Mulai dari START" : `Di stasiun ${state.progress.mapStep}`);
    setText("#menuCert", state.progress.mapStep >= 4 ? "Siap dicetak" : "Belum terbuka");
  }

  /* ------------------------------------------------------------------ */
  /* Routing                                                             */
  /* ------------------------------------------------------------------ */

  function go(route) {
    if (!ROUTES.includes(route)) route = "home";
    if (window.location.hash === `#${route}`) activate(route);
    else window.location.hash = route;
  }

  function activate(route) {
    if (!ROUTES.includes(route)) route = "home";
    if (!hasProfile() && route !== "login" && route !== "splash") {
      route = "login";
      history.replaceState(null, "", "#login");
    }
    if (route === "sertifikat" && state.progress.mapStep < 4) {
      route = "peta";
      history.replaceState(null, "", "#peta");
      mapNotice = "Sertifikat terbuka setelah karakter mencapai FINISH. Selesaikan tiga soal dulu.";
    }

    currentRoute = route;
    document.body.dataset.route = route;
    $$("#splashVideo, #screen-video video, #materiStage video").forEach((video) => video.pause());
    $$(".screen").forEach((screen) => {
      screen.classList.toggle("active", screen.id === `screen-${route}`);
    });
    updateHUD();

    if (route !== "login" && route !== "splash") {
      updateHomeStats();
      window.scrollTo(0, 0);
    }

    if (route === "splash") playSplash();
    if (route === "login") renderLogin();
    if (route === "materi") renderMateri();
    if (route === "peta") renderMap();
    if (route === "sertifikat") renderCertificate();
  }

  function currentHashRoute() {
    const hash = window.location.hash.replace(/^#/, "");
    return ROUTES.includes(hash) ? hash : "";
  }

  /* ------------------------------------------------------------------ */
  /* Login                                                               */
  /* ------------------------------------------------------------------ */

  function renderLogin() {
    const box = $("#resumeBox");
    const form = $("#loginForm");
    if (hasProfile()) {
      box.hidden = false;
      form.hidden = true;
      setText("#resumeName", state.profile.nama);
      setText("#resumeMeta", [state.profile.kelas ? `Kelas ${state.profile.kelas}` : "", state.profile.sekolah].filter(Boolean).join(" · "));
    } else {
      box.hidden = true;
      form.hidden = false;
      $("#nama").focus();
    }
  }

  function openProfileForm() {
    $("#resumeBox").hidden = true;
    $("#loginForm").hidden = false;
    $("#nama").value = "";
    $("#kelas").value = "";
    $("#sekolah").value = "";
    $("#loginError").textContent = "";
    $("#nama").focus();
  }

  $("#loginForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const nama = $("#nama").value.trim().replace(/\s+/g, " ");
    const kelas = $("#kelas").value.trim();
    const sekolah = $("#sekolah").value.trim();
    if (nama.length < 2) {
      $("#loginError").textContent = "Tulis nama minimal 2 huruf, ya.";
      $("#nama").focus();
      return;
    }
    const sameUser = hasProfile() && state.profile.nama.toLowerCase() === nama.toLowerCase();
    if (!sameUser) state.progress = freshProgress();
    state.profile = { nama, kelas, sekolah };
    $("#loginError").textContent = "";
    save();
    sfx.click();
    go("home");
  });

  $("#btnResume").addEventListener("click", () => {
    sfx.click();
    go("home");
  });

  $("#btnSwitch").addEventListener("click", () => {
    const ok = window.confirm("Ganti profil akan mengosongkan kemajuan di perangkat ini. Lanjutkan?");
    if (!ok) return;
    state.profile = null;
    state.progress = freshProgress();
    state.introSeen = false;
    save();
    openProfileForm();
    go("login");
  });

  /* ------------------------------------------------------------------ */
  /* Materi                                                              */
  /* ------------------------------------------------------------------ */

  function stopStageVideo() {
    const video = $("#materiStage video");
    if (video) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    $("#materiStage").innerHTML = "";
  }

  function renderMateri() {
    const page = state.progress.page;
    const item = MATERI[page];
    stopStageVideo();

    const stage = $("#materiStage");
    if (item.type === "video") {
      const video = document.createElement("video");
      video.controls = true;
      video.playsInline = true;
      video.preload = "metadata";
      video.src = item.src;
      video.muted = !state.sound;
      video.setAttribute("aria-label", `Video materi: ${item.title}`);
      video.addEventListener("error", () => {
        const note = document.createElement("p");
        note.className = "stage-loading";
        note.textContent = "Video tidak dapat diputar. Baca poin materi di samping.";
        stage.appendChild(note);
      });
      stage.appendChild(video);
    } else {
      const img = document.createElement("img");
      img.src = item.src;
      img.alt = `Slide materi: ${item.title}`;
      img.loading = "lazy";
      stage.appendChild(img);
    }

    setText("#materiHeading", item.title);
    setText("#materiSub", `Halaman ${page + 1} dari 3 · ${item.type === "video" ? "tonton video" : "baca slide"} dengan saksama.`);
    setText("#materiTitle", item.title);
    setText("#materiNote", `Materi ${page + 1} dari 3`);

    const points = $("#materiPoints");
    points.innerHTML = "";
    item.points.forEach((text) => {
      const li = document.createElement("li");
      li.textContent = text;
      points.appendChild(li);
    });

    $$("#materiTabs button").forEach((tab) => {
      const index = Number(tab.dataset.page);
      tab.classList.toggle("is-active", index === page);
      tab.classList.toggle("is-done", Boolean(state.progress.materi[index + 1]));
      tab.setAttribute("aria-selected", String(index === page));
    });

    $("#btnPrevMateri").disabled = page === 0;
    setText("#btnNextMateri", page === 2 ? "Ke Peta Kuis" : "Lanjut");
  }

  function markMateri(page) {
    state.progress.materi[page + 1] = true;
    save();
    updateHomeStats();
  }

  $("#btnNextMateri").addEventListener("click", () => {
    const page = state.progress.page;
    markMateri(page);
    sfx.click();
    if (page < 2) {
      state.progress.page = page + 1;
      save();
      renderMateri();
    } else {
      go("peta");
    }
  });

  $("#btnPrevMateri").addEventListener("click", () => {
    if (state.progress.page <= 0) return;
    sfx.click();
    state.progress.page -= 1;
    save();
    renderMateri();
  });

  $("#materiTabs").addEventListener("click", (event) => {
    const tab = event.target.closest("button[data-page]");
    if (!tab) return;
    const page = Number(tab.dataset.page);
    if (page === state.progress.page) return;
    markMateri(state.progress.page);
    state.progress.page = page;
    save();
    sfx.click();
    renderMateri();
  });

  /* ------------------------------------------------------------------ */
  /* Peta & karakter                                                     */
  /* ------------------------------------------------------------------ */

  function mapChipState() {
    const step = state.progress.mapStep;
    $$(".map-chip").forEach((chip, index) => {
      if (index === 0) {
        chip.classList.toggle("is-done", step > 0);
        chip.classList.toggle("is-current", step === 0);
        return;
      }
      if (index === 4) {
        chip.classList.toggle("is-done", step >= 4);
        chip.classList.toggle("is-current", step === 3);
        return;
      }
      chip.classList.toggle("is-done", step > index);
      chip.classList.toggle("is-current", step === index);
    });
  }

  function placeCharacter(pointIndex, animate = true) {
    const point = MAP_POINTS[Math.max(0, Math.min(4, pointIndex))];
    const char = $("#mapChar");
    if (!animate) char.classList.add("no-anim");
    char.style.left = `${point.x}%`;
    char.style.top = `${point.y}%`;
    if (!animate) {
      void char.offsetWidth;
      char.classList.remove("no-anim");
    }
  }

  function updateMapUI(place = true) {
    const step = state.progress.mapStep;
    mapChipState();

    const start = $("#btnStart");
    start.classList.toggle("is-hidden", step > 0);

    $$(".map-node").forEach((node) => {
      const n = Number(node.dataset.node);
      const done = n === 4 ? step >= 4 : step >= n;
      const active = n === 4 ? step === 3 : step === n - 1 && step > 0;
      node.classList.toggle("is-done", done);
      node.classList.toggle("is-active", active);
      node.disabled = !(active || done);
      node.setAttribute("aria-label", done ? `Stasiun ${n}: selesai` : `Stasiun ${n}`);
    });

    const action = $("#btnMapAction");
    const hints = [
      "Karakter berdiri di dekat papan START. Tekan Mulai untuk soal pertama.",
      "Stasiun 1 selesai. Karakter siap menuju stasiun 2: Energi.",
      "Stasiun 2 selesai. Lanjut ke stasiun 3: Harmoni.",
      "Semua soal selesai. Arahkan karakter ke peti FINISH.",
      "Perjalanan selesai. Sertifikatmu sudah terbuka."
    ];
    const labels = ["Mulai dari START", "Lanjut ke Soal 2", "Lanjut ke Soal 3", "Menuju FINISH", "Lihat Sertifikat"];
    setText("#mapHint", hints[step]);
    setText("#mapFooterHint", hints[step]);
    action.textContent = labels[step];
    action.disabled = false;

    if (place) placeCharacter(step, false);
  }

  function renderMap() {
    updateMapUI(true);
    if (mapNotice) {
      setText("#mapHint", mapNotice);
      mapNotice = "";
    }
  }

  async function walkTo(target) {
    if (walking) return;
    const path = WALKS[target - 1];
    if (!path) return;
    walking = true;
    const char = $("#mapChar");
    char.classList.add("walking");
    for (const [x, y] of path) {
      char.style.left = `${x}%`;
      char.style.top = `${y}%`;
      await wait(620);
    }
    char.classList.remove("walking");
    walking = false;
  }

  async function finishJourney() {
    if (walking) return;
    closeQuiz();
    await walkTo(4);
    state.progress.mapStep = 4;
    save();
    updateMapUI(false);
    sfx.complete();
    await wait(850);
    go("sertifikat");
  }

  function mapAction() {
    const step = state.progress.mapStep;
    if (step >= 4) {
      go("sertifikat");
      return;
    }
    if (step === 3) {
      finishJourney();
      return;
    }
    openQuiz(step);
  }

  $("#btnStart").addEventListener("click", () => {
    sfx.click();
    openQuiz(0);
  });

  $("#btnMapAction").addEventListener("click", () => {
    sfx.click();
    mapAction();
  });

  $$(".map-node").forEach((node) => {
    node.addEventListener("click", () => {
      const n = Number(node.dataset.node);
      const step = state.progress.mapStep;
      if (n === 4 && step === 3) {
        finishJourney();
        return;
      }
      if (n === step + 1 && step < 3) {
        sfx.click();
        openQuiz(step);
      }
    });
  });

  /* ------------------------------------------------------------------ */
  /* Quiz                                                                */
  /* ------------------------------------------------------------------ */

  function resetOptions() {
    answered = false;
    setText("#quizExplain", "");
    $("#quizExplain").className = "quiz-explain";
    $$("#quizOptions .option").forEach((button) => {
      button.disabled = false;
      button.classList.remove("is-correct", "is-wrong", "is-dim");
    });
  }

  function openQuiz(index) {
    if (index < 0 || index > 2) return;
    currentQuestion = index;
    const q = QUESTIONS[index];
    setText("#quizStep", `Soal ${index + 1} dari 3`);
    setText("#quizTopic", q.topic);
    setText("#quizTitle", q.text);
    setText("#quizExplain", "");
    $("#quizExplain").className = "quiz-explain";

    const options = $("#quizOptions");
    options.innerHTML = "";
    q.options.forEach((label, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "option";
      button.dataset.index = String(i);
      const letter = document.createElement("span");
      letter.className = "option-letter";
      letter.textContent = "ABCD"[i];
      const text = document.createElement("span");
      text.textContent = label;
      button.append(letter, text);
      button.addEventListener("click", () => answer(i));
      options.appendChild(button);
    });

    answered = false;
    showModal($("#quizModal"));
    setTimeout(() => {
      const first = $("#quizOptions .option");
      if (first) first.focus();
    }, 80);
  }

  function closeQuiz() {
    if (!$("#quizModal").hidden) hideModal($("#quizModal"));
    currentQuestion = -1;
    answered = false;
  }

  function answer(pick) {
    if (answered || currentQuestion < 0) return;
    const q = QUESTIONS[currentQuestion];
    const correct = pick === q.correct;
    const buttons = $$("#quizOptions .option");
    answered = true;

    buttons.forEach((button, i) => {
      button.disabled = true;
      if (i === q.correct) button.classList.add("is-correct");
      if (i === pick && !correct) button.classList.add("is-wrong");
      if (i !== q.correct && i !== pick) button.classList.add("is-dim");
    });

    if (state.progress.quiz.firstTry[currentQuestion] === null) {
      state.progress.quiz.firstTry[currentQuestion] = correct;
      save();
      updateHomeStats();
    }

    const explain = $("#quizExplain");
    explain.className = `quiz-explain ${correct ? "is-ok" : "is-no"}`;
    explain.textContent = correct
      ? `Tepat! ${q.explain}`
      : `Belum tepat. ${q.explain}`;

    if (correct) {
      sfx.correct();
      setTimeout(() => showFeedback(true), 850);
    } else {
      sfx.wrong();
      setTimeout(() => showFeedback(false), 1200);
    }
  }

  $("#btnCloseQuiz").addEventListener("click", () => {
    sfx.click();
    closeQuiz();
    updateMapUI();
  });

  /* ------------------------------------------------------------------ */
  /* Feedback                                                            */
  /* ------------------------------------------------------------------ */

  function showFeedback(correct) {
    if (currentQuestion < 0 || currentRoute !== "peta") return;
    const modal = $("#feedbackModal");
    const video = $("#feedbackVideo");
    const next = $("#btnNextFeedback");
    video.pause();
    video.src = correct ? "assets/video/benar.mp4" : "assets/video/salah.mp4";
    video.muted = !state.sound;
    video.loop = false;
    video.currentTime = 0;
    next.textContent = correct ? "Lanjut" : "Coba Lagi";
    feedbackAction = correct ? "advance" : "retry";
    showModal(modal);
    const play = video.play();
    if (play && typeof play.catch === "function") {
      play.catch(() => {
        video.controls = true;
      });
    }
  }

  function closeFeedback() {
    const modal = $("#feedbackModal");
    const video = $("#feedbackVideo");
    video.pause();
    video.removeAttribute("src");
    video.load();
    video.controls = false;
    hideModal(modal);
  }

  async function handleFeedbackNext() {
    const action = feedbackAction;
    closeFeedback();
    if (action === "retry") {
      resetOptions();
      return;
    }
    if (action === "advance" && currentQuestion >= 0) {
      const index = currentQuestion;
      const target = index + 1;
      state.progress.mapStep = target;
      save();
      closeQuiz();
      updateMapUI(false);
      await walkTo(target);
      if (target === 3) {
        await wait(700);
        await finishJourney();
      } else {
        await wait(450);
        openQuiz(target);
      }
    }
    feedbackAction = null;
  }

  $("#btnNextFeedback").addEventListener("click", handleFeedbackNext);
  $("#btnSkipFeedback").addEventListener("click", handleFeedbackNext);
  $("#feedbackVideo").addEventListener("ended", () => {
    $("#btnNextFeedback").focus();
  });

  /* ------------------------------------------------------------------ */
  /* Sertifikat                                                          */
  /* ------------------------------------------------------------------ */

  function renderCertificate() {
    if (!state.profile) return;
    setText("#certName", state.profile.nama);
    const school = [state.profile.kelas ? `Kelas ${state.profile.kelas}` : "", state.profile.sekolah].filter(Boolean).join(" · ");
    setText("#certSchool", school || "IPAS Kelas 5 SD");
    const correct = quizCount();
    setText("#certScore", `${correct}/3`);

    const stars = $("#certStars");
    stars.innerHTML = "";
    for (let i = 0; i < 3; i += 1) {
      const span = document.createElement("span");
      span.className = `star${i < correct ? " on" : ""}`;
      span.textContent = "★";
      stars.appendChild(span);
    }

    const date = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(new Date());
    setText("#certDate", date);
  }

  $("#btnPrint").addEventListener("click", () => {
    sfx.click();
    window.print();
  });

  $("#btnReset").addEventListener("click", () => {
    const ok = window.confirm("Hapus kemajuan dan mulai petualangan dari awal? Profil tetap tersimpan.");
    if (!ok) return;
    state.progress = freshProgress();
    state.introSeen = true;
    save();
    updateHomeStats();
    go("peta");
  });

  $("#btnCertCard").addEventListener("click", () => {
    if (state.progress.mapStep >= 4) {
      go("sertifikat");
    } else {
      mapNotice = "Sertifikat terbuka setelah karakter mencapai FINISH. Selesaikan tiga soal dulu.";
      go("peta");
    }
  });

  /* ------------------------------------------------------------------ */
  /* Splash pembuka                                                      */
  /* ------------------------------------------------------------------ */

  function playSplash() {
    const video = $("#splashVideo");
    if (!video) return;
    video.muted = true;
    video.currentTime = 0;
    const play = video.play();
    if (play && typeof play.catch === "function") play.catch(() => {});
  }

  function finishSplash() {
    try { sessionStorage.setItem("mpi-splash-seen", "1"); } catch (err) { /* private mode */ }
    const video = $("#splashVideo");
    if (video) video.pause();
    go(hasProfile() ? "home" : "login");
  }

  $("#btnSplashStart").addEventListener("click", finishSplash);
  $("#btnSplashSkip").addEventListener("click", finishSplash);

  /* ------------------------------------------------------------------ */
  /* Intro                                                               */
  /* ------------------------------------------------------------------ */

  function openIntro() {
    const modal = $("#introModal");
    if (!modal.hidden) return;
    state.introSeen = true;
    save();
    showModal(modal);
    const video = $("#introVideo");
    video.muted = !state.sound;
    video.currentTime = 0;
    const play = video.play();
    if (play && typeof play.catch === "function") play.catch(() => {});
  }

  function closeIntro() {
    const video = $("#introVideo");
    video.pause();
    hideModal($("#introModal"));
  }

  $("#btnIntro").addEventListener("click", () => {
    sfx.click();
    openIntro();
  });

  $$('[data-close="intro"]').forEach((element) => {
    element.addEventListener("click", closeIntro);
  });

  /* ------------------------------------------------------------------ */
  /* Global events                                                       */
  /* ------------------------------------------------------------------ */

  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-go]");
    if (target) {
      event.preventDefault();
      sfx.click();
      go(target.dataset.go);
      return;
    }
    if (event.target.closest(".btn, .menu-card, .map-start")) sfx.click();
  });

  $("#btnHome").addEventListener("click", () => go("home"));

  $("#btnSound").addEventListener("click", () => {
    state.sound = !state.sound;
    save();
    syncVideoSound();
    if (state.sound) sfx.click();
  });

  $("#btnLogout").addEventListener("click", () => {
    const ok = window.confirm("Keluar dan hapus profil dari perangkat ini? Kemajuan juga akan dikosongkan.");
    if (!ok) return;
    state.profile = null;
    state.progress = freshProgress();
    state.introSeen = false;
    save();
    go("login");
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!$("#introModal").hidden) {
      closeIntro();
      return;
    }
    if (!$("#feedbackModal").hidden) {
      handleFeedbackNext();
      return;
    }
    if (!$("#quizModal").hidden) {
      closeQuiz();
      updateMapUI();
    }
  });

  window.addEventListener("hashchange", () => {
    const route = currentHashRoute() || (hasProfile() ? "home" : "login");
    activate(route);
  });

  window.addEventListener("beforeunload", () => {
    $$("video").forEach((video) => video.pause());
  });

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */

  function boot() {
    let splashSeen = false;
    try { splashSeen = sessionStorage.getItem("mpi-splash-seen") === "1"; } catch (err) { /* private mode */ }

    let route = currentHashRoute();
    if (!route) route = splashSeen ? (hasProfile() ? "home" : "login") : "splash";
    if (!hasProfile() && route !== "login" && route !== "splash") route = "login";
    history.replaceState(null, "", `#${route}`);
    activate(route);

    if ("serviceWorker" in navigator && /^https?:$/.test(window.location.protocol)) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  }

  boot();
})();