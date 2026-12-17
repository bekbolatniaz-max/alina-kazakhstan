(function () {
  const { regions, routes, seasonTrend, gallery } = window.KZ_DATA;

  const fmtKzt = (n) => new Intl.NumberFormat("ru-RU").format(n) + " ₸";

  /* 1. МУЗЫКА ВКЛ / ВЫКЛ (мягкая фоновая пентатоника через Web Audio API) */
  let audioCtx = null;
  let musicTimer = null;
  let musicPlaying = false;
  const musicBtn = document.getElementById("musicToggle");
  const musicLabel = document.getElementById("musicLabel");

  function playNote(freq, startTime, duration) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(0.055, startTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  function startAmbientMusic() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    const scale = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33];
    let step = 0;
    const schedule = () => {
      const now = audioCtx.currentTime;
      const pattern = [0, 2, 3, 4, 3, 2, 1, 0];
      const idx = pattern[step % pattern.length];
      playNote(scale[idx], now, 0.9);
      if (step % 2 === 0) playNote(scale[0] / 2, now, 1.4);
      step++;
    };
    schedule();
    musicTimer = setInterval(schedule, 750);
  }

  function stopAmbientMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  if (musicBtn && musicLabel) {
    musicBtn.addEventListener("click", () => {
      musicPlaying = !musicPlaying;
      musicBtn.classList.toggle("playing", musicPlaying);
      musicBtn.setAttribute("aria-pressed", String(musicPlaying));
      musicLabel.textContent = musicPlaying ? "Музыка: Вкл" : "Музыка: Выкл";
      if (musicPlaying) startAmbientMusic();
      else stopAmbientMusic();
    });
  }

  /* Кнопка Наверх (Back to top) */
  const backToTopBtn = document.getElementById("backToTop");
  if (backToTopBtn) {
    backToTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* Вспомогательная функция перехода к ИИ Саяхат */
  function navigateToSayakhat(route) {
    if (document.getElementById("sayakhatForm")) {
      openRouteInSayakhat(route);
    } else {
      window.location.href = `index.html?route=${encodeURIComponent(route.id)}#sayakhat`;
    }
  }

  /* 2. РЕНДЕР КАРТОЧЕК МАРШРУТОВ */
  function createRouteCard(r) {
    const card = document.createElement("article");
    card.className = "dest-card";
    card.innerHTML = `
      <div class="dest-img-wrap">
        <img src="${r.image}" alt="${r.title}" loading="lazy" />
        <span class="pill-badge">${r.regionName}</span>
        <span class="rating-badge">★ ${r.rating.toFixed(1)}</span>
      </div>
      <div class="dest-body">
        <h3>${r.title}</h3>
        <p>${r.summary}</p>
        <div class="meta-row">
          <span class="meta-chip">📅 ${r.days} дн.</span>
          <span class="meta-chip">🌤 ${r.season}</span>
          ${r.interests.slice(0, 2).map((i) => `<span class="meta-chip">${i}</span>`).join("")}
        </div>
        <div class="card-footer">
          <span class="price-tag">${fmtKzt(r.budget)}</span>
          <button type="button" class="btn btn-primary btn-sm plan-btn" data-route-id="${r.id}">
            План с Саяхат
          </button>
        </div>
      </div>
    `;
    card.querySelector(".plan-btn").addEventListener("click", () => {
      navigateToSayakhat(r);
    });
    return card;
  }

  const popularGrid = document.getElementById("popularGrid");
  if (popularGrid) {
    routes.filter((r) => r.popular).slice(0, 3).forEach((r) => {
      popularGrid.appendChild(createRouteCard(r));
    });
  }

  /* 3. КЛИКАБЕЛЬНАЯ КАРТА КАЗАХСТАНА */
  const regionPaths = Array.from(document.querySelectorAll(".kz-region"));
  const regionInfoEl = document.getElementById("regionInfo");
  if (regionPaths.length && regionInfoEl) {
    function renderRegionInfo(regionId) {
      const reg = regions.find((x) => x.id === regionId) || regions[0];
      regionPaths.forEach((p) => p.classList.toggle("active", p.dataset.region === reg.id));

      regionInfoEl.innerHTML = `
        <div class="region-info-top">
          <div>
            <h3>${reg.name}</h3>
            <div style="font-size:0.86rem; color:var(--olive); font-weight:600;">${reg.tagline}</div>
          </div>
          <span class="meta-chip" style="background:#fff; border:1px solid var(--border);">~${fmtKzt(reg.avgBudget)}</span>
        </div>
        <p style="font-size:0.9rem; color:var(--text-muted); margin-top:8px;">${reg.description}</p>
        <div class="region-highlights">
          ${reg.highlights.map((h) => `<span class="meta-chip" style="background:#fff;">📍 ${h}</span>`).join("")}
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <span style="font-size:0.84rem; color:var(--text-muted);"><strong>Лучший сезон:</strong> ${reg.bestSeason}</span>
          <a href="routes.html?region=${encodeURIComponent(reg.id)}" class="btn btn-primary btn-sm">Показать маршруты региона →</a>
        </div>
      `;
    }

    regionPaths.forEach((path) => {
      path.addEventListener("click", () => renderRegionInfo(path.dataset.region));
    });
    renderRegionInfo("almaty");
  }

  /* 4. МИНИ-ТЕСТ «КАКОЙ ОТДЫХ ВАМ ПОДХОДИТ?» + СЛАЙДЕР БЮДЖЕТА */
  const quizButtons = Array.from(document.querySelectorAll(".quiz-chip"));
  const budgetRange = document.getElementById("budgetRange");
  const budgetDisplay = document.getElementById("budgetDisplay");
  const quizResultsEl = document.getElementById("quizResults");

  if (quizButtons.length && budgetRange && quizResultsEl) {
    function getSelectedInterests() {
      return quizButtons.filter((b) => b.classList.contains("selected")).map((b) => b.dataset.interest);
    }

    function updateQuizRecommendations() {
      const maxBudget = Number(budgetRange.value);
      budgetDisplay.textContent = "до " + fmtKzt(maxBudget);
      const chosen = getSelectedInterests();

      const scored = routes
        .filter((r) => r.budget <= maxBudget)
        .map((r) => {
          const matchCount = chosen.length
            ? r.interests.filter((i) => chosen.includes(i)).length
            : 1;
          return { route: r, score: matchCount * 10 + r.rating };
        })
        .filter((x) => (chosen.length ? x.score >= 10 : true))
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);

      if (!scored.length) {
        quizResultsEl.innerHTML = `<p style="font-size:0.88rem; color:var(--text-muted);">По заданным параметрам маршрутов не найдено — попробуйте немного увеличить бюджет или выбрать другой тип отдыха.</p>`;
        return;
      }

      quizResultsEl.innerHTML = scored
        .map(
          ({ route }) => `
          <div class="quiz-result-item">
            <div>
              <div style="font-weight:700; font-size:0.9rem; color:var(--olive-deep);">${route.title}</div>
              <div style="font-size:0.8rem; color:var(--text-muted);">${route.regionName} • ${route.days} дн. • ${route.season}</div>
            </div>
            <div style="text-align:right; white-space:nowrap;">
              <div style="font-weight:800; font-size:0.88rem; color:var(--olive-dark);">${fmtKzt(route.budget)}</div>
              <button type="button" class="quick-prompt quiz-plan-btn" data-id="${route.id}" style="margin-top:4px;">План →</button>
            </div>
          </div>
        `
        )
        .join("");

      quizResultsEl.querySelectorAll(".quiz-plan-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const found = routes.find((r) => r.id === btn.dataset.id);
          if (found) navigateToSayakhat(found);
        });
      });
    }

    quizButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        btn.classList.toggle("selected");
        updateQuizRecommendations();
      });
    });

    budgetRange.addEventListener("input", updateQuizRecommendations);

    const applyQuizBtn = document.getElementById("applyQuizToRoutes");
    if (applyQuizBtn) {
      applyQuizBtn.addEventListener("click", () => {
        const val = Number(budgetRange.value);
        const closest = [100000, 150000, 200000, 250000].find((x) => x >= val) || 999999;
        window.location.href = `routes.html?budget=${closest}`;
      });
    }

    updateQuizRecommendations();
  }

  /* 5. ФИЛЬТРЫ МАРШРУТОВ (routes.html) */
  const filterRegion = document.getElementById("filterRegion");
  const filterSeason = document.getElementById("filterSeason");
  const filterBudget = document.getElementById("filterBudget");
  const filterDays = document.getElementById("filterDays");
  const routesGrid = document.getElementById("routesGrid");
  const routesCount = document.getElementById("routesCount");

  if (filterRegion && routesGrid) {
    regions.forEach((reg) => {
      filterRegion.appendChild(new Option(reg.name, reg.id));
    });

    const params = new URLSearchParams(window.location.search);
    if (params.get("region")) filterRegion.value = params.get("region");
    if (params.get("budget")) filterBudget.value = params.get("budget");
    if (params.get("season")) filterSeason.value = params.get("season");

    function renderRoutes() {
      const regVal = filterRegion.value;
      const seasonVal = filterSeason.value;
      const budgetVal = Number(filterBudget.value);
      const daysVal = filterDays.value;

      const filtered = routes.filter((r) => {
        if (regVal !== "all" && r.regionId !== regVal) return false;
        if (seasonVal !== "all" && !r.seasons.includes(seasonVal)) return false;
        if (r.budget > budgetVal) return false;
        if (daysVal === "5+" && r.days < 5) return false;
        if (daysVal !== "all" && daysVal !== "5+" && r.days !== Number(daysVal)) return false;
        return true;
      });

      routesCount.textContent = `Найдено маршрутов: ${filtered.length} из ${routes.length}`;
      routesGrid.innerHTML = "";
      if (!filtered.length) {
        routesGrid.innerHTML = `<div class="panel-card" style="grid-column:1/-1; text-align:center;">По выбранным фильтрам маршрутов нет. Нажмите «Сбросить», чтобы увидеть все направления.</div>`;
        return;
      }
      filtered.forEach((r) => routesGrid.appendChild(createRouteCard(r)));
    }

    [filterRegion, filterSeason, filterBudget, filterDays].forEach((el) => {
      el.addEventListener("change", renderRoutes);
    });

    const resetBtn = document.getElementById("resetFilters");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        filterRegion.value = "all";
        filterSeason.value = "all";
        filterBudget.value = "999999";
        filterDays.value = "all";
        renderRoutes();
      });
    }

    renderRoutes();
  }

  /* 6. АНАЛИТИКА (analytics.html) */
  const tableSearch = document.getElementById("tableSearch");
  const analyticsTbody = document.getElementById("analyticsTbody");
  if (tableSearch && analyticsTbody) {
    let sortKey = "touristsK";
    let sortAsc = false;

    function renderAnalyticsTable() {
      const q = tableSearch.value.trim().toLowerCase();
      const list = routes
        .filter((r) => {
          if (!q) return true;
          return (
            r.title.toLowerCase().includes(q) ||
            r.regionName.toLowerCase().includes(q) ||
            r.season.toLowerCase().includes(q)
          );
        })
        .sort((a, b) => {
          const av = a[sortKey];
          const bv = b[sortKey];
          if (typeof av === "number" && typeof bv === "number") {
            return sortAsc ? av - bv : bv - av;
          }
          return sortAsc
            ? String(av).localeCompare(String(bv), "ru")
            : String(bv).localeCompare(String(av), "ru");
        });

      analyticsTbody.innerHTML = list
        .map(
          (r) => `
          <tr>
            <td><strong>${r.title}</strong></td>
            <td>${r.regionName}</td>
            <td>${r.season}</td>
            <td>${r.days} дн.</td>
            <td>${fmtKzt(r.budget)}</td>
            <td>★ ${r.rating.toFixed(1)}</td>
            <td>${r.touristsK} тыс.</td>
          </tr>
        `
        )
        .join("");
    }

    document.querySelectorAll("#analyticsTable th[data-sort]").forEach((th) => {
      th.addEventListener("click", () => {
        const key = th.dataset.sort;
        if (sortKey === key) sortAsc = !sortAsc;
        else {
          sortKey = key;
          sortAsc = true;
        }
        renderAnalyticsTable();
      });
    });

    tableSearch.addEventListener("input", renderAnalyticsTable);
    renderAnalyticsTable();

    if (typeof Chart !== "undefined") {
      const regionAvgs = regions.map((reg) => {
        const regRoutes = routes.filter((r) => r.regionId === reg.id);
        const avg = regRoutes.length
          ? Math.round(regRoutes.reduce((s, x) => s + x.budget, 0) / regRoutes.length)
          : reg.avgBudget;
        return { label: reg.shortName, avg };
      });

      new Chart(document.getElementById("budgetChart"), {
        type: "bar",
        data: {
          labels: regionAvgs.map((x) => x.label),
          datasets: [
            {
              label: "Средний бюджет (₸)",
              data: regionAvgs.map((x) => x.avg),
              backgroundColor: ["#5b7040", "#768f54", "#3d4f29", "#9ab078", "#69804a", "#a7ba89"],
              borderRadius: 8
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: {
              beginAtZero: true,
              ticks: { callback: (v) => (v / 1000) + "k ₸" }
            }
          }
        }
      });

      new Chart(document.getElementById("seasonChart"), {
        type: "line",
        data: {
          labels: seasonTrend.labels,
          datasets: [
            {
              label: "Горы и лыжи (Алматы / Алтай)",
              data: seasonTrend.mountainSki,
              borderColor: "#3d4f29",
              backgroundColor: "rgba(61, 79, 41, 0.14)",
              fill: true,
              tension: 0.35
            },
            {
              label: "Пляжи и эко-отдых (Бурабай / Каспий)",
              data: seasonTrend.beachEco,
              borderColor: "#8ea868",
              backgroundColor: "rgba(142, 168, 104, 0.16)",
              fill: true,
              tension: 0.35
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: {
              beginAtZero: true,
              max: 110,
              ticks: { callback: (v) => v + "%" }
            }
          }
        }
      });
    }
  }

  /* 7. ИИ-ПОМОЩНИК «САЯХАТ» (index.html) */
  const aiForm = document.getElementById("sayakhatForm");
  const aiMessages = document.getElementById("aiMessages");
  const aiRegionSelect = document.getElementById("aiRegion");

  function openRouteInSayakhat(route) {
    if (!aiForm) return;
    document.getElementById("aiRegion").value = route.regionId;
    document.getElementById("aiSeason").value = route.seasons[0] || "Лето";
    document.getElementById("aiDays").value = route.days >= 5 ? "5" : String(route.days);
    document.getElementById("aiBudget").value = route.budget;
    document.getElementById("aiPrompt").value = route.interests.join(", ");
    document.getElementById("sayakhat").scrollIntoView({ behavior: "smooth" });
    runSayakhat(
      {
        region: route.regionId,
        season: route.seasons[0] || "Лето",
        days: route.days,
        budget: route.budget,
        prompt: route.title
      },
      route
    );
  }

  let runSayakhat = null;

  if (aiForm && aiMessages && aiRegionSelect) {
    regions.forEach((reg) => {
      aiRegionSelect.appendChild(new Option(reg.name, reg.id));
    });

    const apiProvider = document.getElementById("apiProvider");
    const apiKeyInput = document.getElementById("apiKeyInput");
    const aiModeBadge = document.getElementById("aiModeBadge");

    apiProvider.addEventListener("change", () => {
      const map = {
        local: "● Режим: База маршрутов + умный планировщик",
        gemini: "● Режим: Google Gemini API + таблица маршрутов",
        openai: "● Режим: OpenAI API + таблица маршрутов"
      };
      aiModeBadge.textContent = map[apiProvider.value];
    });

    function appendBubble(html, isUser = false) {
      const div = document.createElement("div");
      div.className = "ai-bubble" + (isUser ? " user" : "");
      div.innerHTML = html;
      aiMessages.appendChild(div);
      aiMessages.scrollTop = aiMessages.scrollHeight;
      return div;
    }

    function pickBestRoute(regionId, season, days, budget, promptText) {
      const lower = (promptText || "").toLowerCase();
      return [...routes]
        .map((r) => {
          let score = 0;
          if (regionId === "any" || r.regionId === regionId) score += 25;
          if (r.seasons.includes(season)) score += 20;
          if (r.budget <= budget) score += 20;
          else score -= Math.min(20, (r.budget - budget) / 10000);
          score -= Math.abs(r.days - days) * 4;
          if (lower.includes("лыж") || lower.includes("сноуборд")) {
            if (r.interests.includes("Лыжи и зима")) score += 30;
          }
          if (lower.includes("пляж") || lower.includes("море") || lower.includes("озер")) {
            if (r.interests.includes("Отдых на пляже")) score += 20;
          }
          if (lower.includes("гор") || lower.includes("каньон") || lower.includes("трек")) {
            if (r.interests.includes("Горы и треккинг")) score += 20;
          }
          score += r.rating;
          return { route: r, score };
        })
        .sort((a, b) => b.score - a.score)[0].route;
    }

    function buildLocalItineraryHtml(route, req) {
      const transport = Math.round(route.budget * 0.35);
      const stay = Math.round(route.budget * 0.38);
      const food = Math.round(route.budget * 0.17);
      const tickets = route.budget - transport - stay - food;

      const daysHtml = route.dayPlan
        .map(
          (d) => `
          <div class="day-step">
            <strong>День ${d.day}: ${d.title}</strong>
            <span>${d.details}</span>
          </div>
        `
        )
        .join("");

      return `
        <strong>Саяхат подобрал маршрут из таблицы:</strong>
        <div style="font-family:var(--font-head); font-size:1.05rem; font-weight:800; color:var(--olive-deep); margin:6px 0;">
          ${route.title} (${route.regionName})
        </div>
        <div class="meta-row" style="margin-bottom:10px;">
          <span class="meta-chip">📅 ${route.days} дн.</span>
          <span class="meta-chip">🌤 ${req.season}</span>
          <span class="meta-chip">💰 Ориентир: ${fmtKzt(route.budget)}</span>
        </div>
        <div class="day-plan-list">${daysHtml}</div>
        <div style="margin-top:12px; font-size:0.84rem; color:var(--text-muted);">
          <strong>Примерная смета:</strong> транспорт ~${fmtKzt(transport)} • проживание ~${fmtKzt(stay)} • питание ~${fmtKzt(food)} • экскурсии/входы ~${fmtKzt(tickets)}.
        </div>
      `;
    }

    async function queryExternalApi(provider, apiKey, route, req) {
      const systemText =
        "Ты ИИ-помощник Саяхат на сайте «Открой Казахстан!». Составь краткий, вдохновляющий и практичный план поездки по дням на русском языке строго на основе переданной таблицы маршрутов.";
      const userText = `Запрос пользователя: регион=${req.region}, сезон=${req.season}, дней=${req.days}, бюджет=${req.budget} тг, пожелания="${req.prompt}". Запись из таблицы: ${JSON.stringify(route)}. Оформи план по дням (День 1, День 2...) и дай совет по экипировке.`;

      if (provider === "gemini") {
        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: systemText + "\n\n" + userText }] }]
            })
          }
        );
        if (!resp.ok) throw new Error("Ошибка Gemini API: " + resp.status);
        const data = await resp.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
      }

      if (provider === "openai") {
        const resp = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              { role: "system", content: systemText },
              { role: "user", content: userText }
            ]
          })
        });
        if (!resp.ok) throw new Error("Ошибка OpenAI API: " + resp.status);
        const data = await resp.json();
        return data.choices?.[0]?.message?.content || "";
      }
      return "";
    }

    runSayakhat = async function (req, forcedRoute = null) {
      const regName =
        req.region === "any"
          ? "любой регион"
          : (regions.find((r) => r.id === req.region)?.shortName || req.region);

      appendBubble(
        `Подбери поездку: <strong>${regName}</strong>, сезон <strong>${req.season}</strong>, <strong>${req.days} дн.</strong>, бюджет до <strong>${fmtKzt(req.budget)}</strong>${req.prompt ? ` (${req.prompt})` : ""}.`,
        true
      );

      const best = forcedRoute || pickBestRoute(req.region, req.season, req.days, req.budget, req.prompt);
      const provider = apiProvider.value;
      const key = apiKeyInput.value.trim();

      if (provider !== "local" && key) {
        const loading = appendBubble("<strong>Саяхат:</strong> Обращаюсь к API и составляю персональный маршрут по таблице...");
        try {
          const text = await queryExternalApi(provider, key, best, req);
          loading.innerHTML = `<strong>Саяхат (API):</strong><div style="white-space:pre-line; margin-top:8px;">${text}</div>`;
          return;
        } catch (err) {
          loading.innerHTML =
            `<div style="font-size:0.82rem; color:#8a4b2a; margin-bottom:8px;">Не удалось подключиться к внешнему API (${err.message}), переключился на встроенный планировщик по таблице:</div>` +
            buildLocalItineraryHtml(best, req);
          return;
        }
      }

      appendBubble(buildLocalItineraryHtml(best, req));
    };

    aiForm.addEventListener("submit", (e) => {
      e.preventDefault();
      runSayakhat({
        region: document.getElementById("aiRegion").value,
        season: document.getElementById("aiSeason").value,
        days: Number(document.getElementById("aiDays").value),
        budget: Number(document.getElementById("aiBudget").value) || 140000,
        prompt: document.getElementById("aiPrompt").value.trim()
      });
    });

    document.querySelectorAll(".quick-prompt[data-q]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const q = JSON.parse(btn.dataset.q);
        document.getElementById("aiRegion").value = q.region;
        document.getElementById("aiSeason").value = q.season;
        document.getElementById("aiDays").value = q.days;
        document.getElementById("aiBudget").value = q.budget;
        document.getElementById("aiPrompt").value = q.prompt;
        runSayakhat(q);
      });
    });

    document.getElementById("clearAiChat").addEventListener("click", () => {
      aiMessages.innerHTML = `<div class="ai-bubble"><strong>Саяхат:</strong> Чат очищен. Задайте параметры поездки слева — я составлю новый план по дням!</div>`;
    });

    // Если пришли с другой страницы с параметром ?route=...
    const routeParam = new URLSearchParams(window.location.search).get("route");
    if (routeParam) {
      const target = routes.find((r) => r.id === routeParam);
      if (target) openRouteInSayakhat(target);
    }
  }

  /* 8. ГАЛЕРЕЯ ИИ-ИЗОБРАЖЕНИЙ (gallery.html) */
  const galleryGrid = document.getElementById("galleryGrid");
  if (galleryGrid) {
    gallery.forEach((item) => {
      const el = document.createElement("article");
      el.className = "gallery-item";
      el.innerHTML = `
        <img src="${item.image}" alt="${item.title}" loading="lazy" />
        <div class="gallery-caption">
          <span class="ai-badge">✨ ${item.badge}</span>
          <h4>${item.title}</h4>
          <div style="font-size:0.78rem; color:var(--olive); font-weight:600; margin-bottom:5px;">${item.region}</div>
          <p>${item.caption}</p>
        </div>
      `;
      galleryGrid.appendChild(el);
    });
  }
})();
