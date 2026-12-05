(function () {
  "use strict";

  var cfg = window.SITE_CONFIG || {};

  function digitsPhone(phone) {
    return String(phone || "").replace(/\D/g, "");
  }

  function waLink(text) {
    var num = digitsPhone(cfg.whatsapp || cfg.phone);
    var base = "https://wa.me/" + num;
    if (text) base += "?text=" + encodeURIComponent(text);
    return base;
  }

  function telLink() {
    return "tel:+" + digitsPhone(cfg.phone);
  }

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function $all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function setText(sel, value) {
    $all(sel).forEach(function (el) {
      el.textContent = value;
    });
  }

  function setHref(sel, href) {
    $all(sel).forEach(function (el) {
      el.setAttribute("href", href);
    });
  }

  function showIf(sel, condition) {
    $all(sel).forEach(function (el) {
      el.hidden = !condition;
    });
  }

  /* ——— Bind config to DOM ——— */
  function applyConfig() {
    if (cfg.fullName) setText("[data-config='fullName']", cfg.fullName);
    if (cfg.shortName) setText("[data-config='shortName']", cfg.shortName);
    if (cfg.role) setText("[data-config='role']", cfg.role);
    if (cfg.tagline) setText("[data-config='tagline']", cfg.tagline);
    if (cfg.copyrightOrg) setText("[data-config='copyrightOrg']", cfg.copyrightOrg);
    if (cfg.year) setText("[data-config='year']", String(cfg.year));

    if (cfg.phone) {
      setText("[data-config='phone']", cfg.phone);
      setHref("[data-config-href='phone']", telLink());
    }

    setHref("[data-config-href='whatsapp']", waLink());
    setHref(
      "[data-config-href='whatsapp-consult']",
      waLink("Здравствуйте! Хочу получить консультацию по бухгалтерским/налоговым вопросам.")
    );

    var hasTelegram = Boolean(cfg.telegram);
    showIf("[data-show='telegram']", hasTelegram);
    if (hasTelegram) {
      setText("[data-config='telegram']", "@" + cfg.telegram.replace(/^@/, ""));
      setHref("[data-config-href='telegram']", "https://t.me/" + cfg.telegram.replace(/^@/, ""));
    }

    var hasEmail = Boolean(cfg.email);
    showIf("[data-show='email']", hasEmail);
    if (hasEmail) {
      setText("[data-config='email']", cfg.email);
      setHref("[data-config-href='email']", "mailto:" + cfg.email);
    }

    var hasCity = Boolean(cfg.city);
    showIf("[data-show='city']", hasCity);
    if (hasCity) setText("[data-config='city']", cfg.city);

    var hasSchedule = Boolean(cfg.schedule);
    showIf("[data-show='schedule']", hasSchedule);
    if (hasSchedule) setText("[data-config='schedule']", cfg.schedule);

    var about = cfg.about || {};
    var bioEl = $("[data-config='aboutBio']");
    var noteEl = $("[data-about-placeholder]");
    var introEl = $("[data-about-intro]");
    var bioParagraphs = [];
    if (Array.isArray(about.bio)) {
      bioParagraphs = about.bio.map(function (p) {
        return String(p || "").trim();
      }).filter(Boolean);
    } else if (about.bio) {
      bioParagraphs = String(about.bio)
        .split(/\n\s*\n/)
        .map(function (p) {
          return p.trim();
        })
        .filter(Boolean);
    }
    if (bioEl) {
      if (bioParagraphs.length) {
        bioEl.hidden = false;
        bioEl.innerHTML = "";
        bioParagraphs.forEach(function (text, i) {
          var p = document.createElement("p");
          p.textContent = text;
          if (i === 0) p.className = "about-bio-lead";
          bioEl.appendChild(p);
        });
        if (noteEl) noteEl.hidden = true;
        if (introEl) introEl.hidden = true;
      } else {
        bioEl.hidden = true;
        bioEl.innerHTML = "";
        if (noteEl) noteEl.hidden = false;
        if (introEl) introEl.hidden = false;
      }
    }

    var factsList = $("[data-config='aboutFacts']");
    if (factsList) {
      factsList.innerHTML = "";
      var facts = Array.isArray(about.facts) ? about.facts.filter(Boolean) : [];
      if (facts.length) {
        facts.forEach(function (fact) {
          var li = document.createElement("li");
          li.innerHTML =
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg><span></span>';
          li.querySelector("span").textContent = fact;
          factsList.appendChild(li);
        });
        factsList.hidden = false;
      } else {
        factsList.hidden = true;
      }
    }
  }

  function headerOffset() {
    var raw = getComputedStyle(document.documentElement).getPropertyValue("--header-h");
    var n = parseFloat(raw);
    return isNaN(n) ? 72 : n;
  }

  function revealIn(root) {
    if (!root) return;
    var scope = root.classList && root.classList.contains("reveal") ? root : null;
    if (scope) scope.classList.add("is-visible");
    $all(".reveal", root).forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  function scrollToTarget(target) {
    if (!target) return;
    revealIn(target.closest("section") || target);
    revealIn(target);
    var top = target.getBoundingClientRect().top + window.pageYOffset - headerOffset();
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }

  /* ——— Header scroll + mobile menu ——— */
  function initHeader() {
    var header = $(".site-header");
    var toggle = $(".menu-toggle");
    var nav = $("#site-nav");
    if (!header) return;

    function onScroll() {
      header.classList.toggle("is-scrolled", window.scrollY > 12);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    function setMenu(open) {
      if (!toggle || !nav) return;
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
      document.body.style.overflow = open ? "hidden" : "";
    }

    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        setMenu(!nav.classList.contains("is-open"));
      });

      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") setMenu(false);
      });
    }

    $all('a[href^="#"]').forEach(function (link) {
      link.addEventListener("click", function (e) {
        var href = link.getAttribute("href");
        if (!href || href === "#" || href === "#top") {
          if (href === "#top") {
            e.preventDefault();
            setMenu(false);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
          return;
        }
        var target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        setMenu(false);
        requestAnimationFrame(function () {
          scrollToTarget(target);
          if (history.replaceState) history.replaceState(null, "", href);
        });
      });
    });
  }

  /* ——— Reveal on scroll ——— */
  function initReveal() {
    var items = $all(".reveal");
    if (!items.length) return;

    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -8% 0px" }
    );

    items.forEach(function (el) {
      io.observe(el);
    });

    if (location.hash) {
      var hashed = document.querySelector(location.hash);
      if (hashed) {
        revealIn(hashed.closest("section") || hashed);
        requestAnimationFrame(function () {
          scrollToTarget(hashed);
        });
      }
    }
  }

  /* ——— ИП / ТОО tabs ——— */
  function initServiceTabs() {
    var tabs = $all('[role="tab"]', $("#services"));
    if (!tabs.length) return;

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var target = tab.getAttribute("aria-controls");
        tabs.forEach(function (t) {
          t.setAttribute("aria-selected", t === tab ? "true" : "false");
        });
        $all('[role="tabpanel"]', $("#services")).forEach(function (panel) {
          panel.hidden = panel.id !== target;
        });
      });
    });
  }

  /* ——— Forms → WhatsApp ——— */
  function buildMessage(form) {
    var data = new FormData(form);
    var lines = [];
    var title = form.getAttribute("data-wa-title") || "Заявка с сайта";
    lines.push(title);
    lines.push("");
    data.forEach(function (value, key) {
      if (String(value).trim()) {
        var label = form.querySelector('[name="' + key + '"]');
        var nice =
          (label && label.getAttribute("data-label")) ||
          (label && label.getAttribute("aria-label")) ||
          key;
        lines.push(nice + ": " + String(value).trim());
      }
    });
    return lines.join("\n");
  }

  function initForms() {
    $all("form[data-wa-form]").forEach(function (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!form.checkValidity()) {
          form.reportValidity();
          return;
        }
        var msg = buildMessage(form);
        window.open(waLink(msg), "_blank", "noopener,noreferrer");
      });
    });
  }

  /* ——— Back to top ——— */
  function initBackTop() {
    var btn = $(".back-top");
    if (!btn) return;

    function sync() {
      btn.classList.toggle("is-visible", window.scrollY > 500);
    }
    window.addEventListener("scroll", sync, { passive: true });
    sync();

    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ——— Current year fallback ——— */
  function initYear() {
    if (!cfg.year) setText("[data-config='year']", String(new Date().getFullYear()));
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyConfig();
    initYear();
    initHeader();
    initReveal();
    initServiceTabs();
    initForms();
    initBackTop();
  });
})();
