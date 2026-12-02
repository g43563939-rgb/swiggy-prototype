/* ------------------------------------------------------------------
   Swiggy prototype — application logic
   Vanilla JS, no build step. Pages are chosen via <body data-page="…">.
------------------------------------------------------------------ */
(function () {
  "use strict";

  const CFG = window.SWIGGY_CONFIG;
  const CUR = CFG.currency || "₹";
  const CART_KEY = "swiggy.cart.v1";
  const ADDR_KEY = "swiggy.address.v1";
  const LOC_KEY = "swiggy.location.v1";
  const FAV_KEY = "swiggy.favourites.v1";
  const ORDERS_KEY = "swiggy.orders.v1";
  const COUPON_KEY = "swiggy.coupon.v1";

  let DATA = window.SWIGGY_DATA;
  let cart = [];
  let onCartChange = null;

  /* ---------------- utils ---------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const money = (n) => CUR + Math.round(Number(n) || 0).toLocaleString("en-IN");
  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );
  const num = (s) => {
    const m = String(s || "").match(/\d+/);
    return m ? parseInt(m[0], 10) : 99;
  };
  const uid = (p) => p + Math.random().toString(36).slice(2, 8).toUpperCase();

  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {
        /* storage full / private mode */
      }
    },
    del(key) {
      try {
        localStorage.removeItem(key);
      } catch (e) {}
    },
  };

  /* ---------------- generated artwork ----------------
     Used until real photography is uploaded to Supabase Storage. */
  const TINTS = [
    ["#ffe6c7", "#ffb367"],
    ["#ffd9d2", "#ff8f7a"],
    ["#d9f2e3", "#7fd6a8"],
    ["#e4dcff", "#a894f5"],
    ["#ffe9a8", "#ffc94d"],
    ["#d6ecff", "#7cb8f0"],
    ["#ffe0ef", "#f58ab8"],
    ["#e8f0d8", "#a8c86a"],
  ];
  const artCache = new Map();

  function hashStr(str) {
    let h = 0;
    for (let i = 0; i < String(str).length; i++) {
      h = (h << 5) - h + String(str).charCodeAt(i);
      h |= 0;
    }
    return Math.abs(h);
  }

  function art(emoji, seed, w, h) {
    const key = emoji + "|" + seed + "|" + w + "|" + h;
    if (artCache.has(key)) return artCache.get(key);
    const tint = TINTS[hashStr(seed) % TINTS.length];
    const r = Math.min(w, h);
    const wide = w / h > 1.8;
    const cx = wide ? w * 0.8 : w * 0.5;
    const cy = wide ? h * 0.52 : h * 0.55;
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h +
      '" viewBox="0 0 ' + w + " " + h + '">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="' + tint[0] + '"/>' +
      '<stop offset="1" stop-color="' + tint[1] + '"/></linearGradient></defs>' +
      '<rect width="100%" height="100%" fill="url(#g)"/>' +
      '<circle cx="' + w * 0.82 + '" cy="' + h * 0.16 + '" r="' + r * 0.3 + '" fill="#fff" opacity="0.18"/>' +
      '<circle cx="' + w * 0.1 + '" cy="' + h * 0.92 + '" r="' + r * 0.24 + '" fill="#000" opacity="0.05"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r * (wide ? 0.3 : 0.27) + '" fill="#fff" opacity="0.32"/>' +
      '<text x="' + cx + '" y="' + (cy + r * 0.02) + '" font-size="' + r * (wide ? 0.26 : 0.32) +
      '" text-anchor="middle" dominant-baseline="middle">' + emoji + "</text></svg>";
    const uri = "data:image/svg+xml," + encodeURIComponent(svg);
    artCache.set(key, uri);
    return uri;
  }

  function imageUrl(path, emoji, seed, w, h) {
    const remote = window.SwiggyBackend?.publicImageUrl(path);
    return remote || art(emoji || "🍽️", seed || path || "food", w || 800, h || 500);
  }

  /* ---------------- cart ---------------- */
  function loadCart() {
    cart = store.get(CART_KEY, []).filter((i) => i && i.qty > 0);
  }

  function persistCart() {
    store.set(CART_KEY, cart);
  }

  function cartCount() {
    return cart.reduce((n, i) => n + i.qty, 0);
  }
  function cartSubtotal() {
    return cart.reduce((n, i) => n + i.price * i.qty, 0);
  }
  function cartQty(key) {
    const it = cart.find((i) => i.key === key);
    return it ? it.qty : 0;
  }

  function addToCart(payload) {
    const key = payload.type + ":" + payload.id;
    const existing = cart.find((i) => i.key === key);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ ...payload, key, qty: 1 });
    }
    persistCart();
    toast("Added " + payload.name);
    renderChrome();
    if (onCartChange) onCartChange();
  }

  function changeQty(key, delta) {
    const idx = cart.findIndex((i) => i.key === key);
    if (idx === -1) return;
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) cart.splice(idx, 1);
    persistCart();
    renderChrome();
    if (onCartChange) onCartChange();
  }

  function removeFromCart(key) {
    cart = cart.filter((i) => i.key !== key);
    persistCart();
    renderChrome();
    if (onCartChange) onCartChange();
  }

  function clearCart() {
    cart = [];
    persistCart();
    renderChrome();
    if (onCartChange) onCartChange();
  }

  /* ---------------- bill ---------------- */
  function computeBill(items, coupon, deliveryOverride) {
    const itemTotal = items.reduce((n, i) => n + i.price * i.qty, 0);
    const hasFood = items.some((i) => i.type === "food");
    const hasInsta = items.some((i) => i.type === "instamart");

    let delivery = 0;
    if (hasFood) {
      delivery += itemTotal >= CFG.freeDeliveryAbove ? 0 : CFG.deliveryFee;
    }
    if (hasInsta) delivery += CFG.instamartDeliveryFee;
    if (typeof deliveryOverride === "number") delivery = deliveryOverride;

    const platform = items.length ? CFG.platformFee : 0;
    const gst = Math.round(itemTotal * CFG.gstRate);
    let discount = 0;

    if (coupon) {
      if (coupon.kind === "percent") {
        discount = Math.min(Math.round(itemTotal * coupon.value), coupon.max);
      } else if (coupon.kind === "delivery") {
        discount = delivery;
      }
    }
    discount = Math.min(discount, itemTotal + delivery);

    const total = Math.max(0, itemTotal + delivery + platform + gst - discount);
    return { itemTotal, delivery, platform, gst, discount, total, savings: discount };
  }

  function evaluateCoupon(code, itemTotal, delivery) {
    const c = DATA.coupons[String(code || "").toUpperCase()];
    if (!c) return { ok: false, msg: "That coupon doesn't look right. Try another one." };
    if (itemTotal < c.min) {
      return {
        ok: false,
        msg: "Add items worth " + money(c.min - itemTotal) + " more to use " + c.code,
      };
    }
    let discount = 0;
    if (c.kind === "percent") discount = Math.min(Math.round(itemTotal * c.value), c.max);
    if (c.kind === "delivery") discount = delivery;
    return { ok: true, coupon: c, discount, msg: c.code + " applied — " + c.label };
  }

  /* ---------------- toast ---------------- */
  function toast(message, emoji) {
    let wrap = $("#toastWrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "toastWrap";
      wrap.className = "toast-wrap";
      document.body.appendChild(wrap);
    }
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = (emoji ? "<span>" + emoji + "</span>" : "") + "<span>" + esc(message) + "</span>";
    wrap.appendChild(el);
    setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => el.remove(), 260);
    }, 2200);
  }

  /* ---------------- chrome: cart bar + badges ---------------- */
  function renderChrome() {
    const count = cartCount();
    const total = cartSubtotal();

    $$(".cart-btn .badge").forEach((b) => (b.textContent = count ? String(count) : ""));
    $$(".tab .tbadge").forEach((b) => {
      b.textContent = count ? String(count) : "";
      b.classList.toggle("show", count > 0);
    });

    let bar = $("#cartBar");
    if (!bar && document.body.dataset.page !== "checkout" && document.body.dataset.page !== "order") {
      document.body.insertAdjacentHTML(
        "beforeend",
        '<div class="cart-bar" id="cartBar">' +
          '<div class="cb-left"><span class="cb-count" id="cbCount"></span>' +
          '<span class="cb-total" id="cbTotal"></span></div>' +
          '<a class="cb-right" href="checkout.html">View Cart <span>›</span></a>' +
        "</div>"
      );
      bar = $("#cartBar");
    }
    if (bar) {
      const c = $("#cbCount");
      const t = $("#cbTotal");
      if (c) c.textContent = count + (count === 1 ? " item" : " items");
      if (t) t.textContent = money(total);
      bar.classList.toggle("show", count > 0);
    }
  }

  function markActiveTab(name) {
    $$(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
    $$(".desktop-nav a").forEach((a) => a.classList.toggle("active", a.dataset.nav === name));
  }

  /* ---------------- shared renderers ---------------- */
  function ratingClass(r) {
    if (r >= 4) return "";
    if (r >= 3) return "amber";
    return "red";
  }

  function ratingChip(r) {
    return (
      '<span class="rating ' + ratingClass(r) + '"><span class="star">★</span>' +
      Number(r).toFixed(1) + "</span>"
    );
  }

  function restaurantCard(r) {
    const favs = store.get(FAV_KEY, []);
    const isFav = favs.includes(r.id);
    return (
      '<a class="rest-card" href="restaurant.html?id=' + encodeURIComponent(r.id) + '">' +
        '<div class="rest-photo">' +
          '<img src="' + imageUrl(r.image, r.emoji, r.id) + '" alt="' + esc(r.name) + '" loading="lazy">' +
          '<div class="rest-scrim"></div>' +
          '<div class="rest-offer"><strong>' + esc(r.offer) + "</strong><span>" + esc(r.offerSub) + "</span></div>" +
          (r.promoted ? '<span class="rest-badge">PROMOTED</span>' : "") +
          '<button class="rest-fav ' + (isFav ? "on" : "") + '" data-fav="' + esc(r.id) +
            '" aria-label="Save ' + esc(r.name) + '">' + (isFav ? "♥" : "♡") + "</button>" +
        "</div>" +
        '<div class="rest-body">' +
          '<div class="rest-name-row"><span class="rest-name">' + esc(r.name) + "</span></div>" +
          '<div class="rest-meta">' + ratingChip(r.rating) +
            "<span>" + esc(r.eta) + "</span><span>·</span><span>" + esc(r.distance) + "</span></div>" +
          '<div class="rest-cuisines">' + esc(r.cuisines.join(", ")) + "</div>" +
          '<div class="rest-foot"><span class="ico">🚚</span>' +
            "Free delivery above " + money(CFG.freeDeliveryAbove) +
            '<span class="spacer">' + money(r.priceForTwo) + " for two</span></div>" +
        "</div>" +
      "</a>"
    );
  }

  function instaBuyMarkup(item) {
    const key = "instamart:" + item.id;
    const q = cartQty(key);
    if (q > 0) {
      return (
        '<div class="qty-stepper" data-insta-key="' + key + '">' +
          '<button data-action="dec" data-key="' + key + '" aria-label="Remove one">−</button>' +
          '<span class="q">' + q + "</span>" +
          '<button data-action="inc" data-key="' + key + '" aria-label="Add one">+</button>' +
        "</div>"
      );
    }
    return '<button class="add-mini" data-insta="' + esc(item.id) + '">ADD</button>';
  }

  /* ---------------- home page ---------------- */
  const homeState = {
    category: "all",
    filters: new Set(),
    query: "",
  };

  function initHome() {
    renderBanners();
    renderCategories();
    renderFilterChips();
    renderRestaurants();
    renderInstamart();
    renderDineout();
    bindHomeEvents();
    renderLocation();
    onCartChange = () => {
      renderInstamart();
      renderRestaurants();
    };
    markActiveTab("food");
  }

  function renderBanners() {
    const row = $("#bannerRow");
    if (!row) return;
    row.innerHTML = DATA.offers
      .map(
        (o) =>
          '<a class="banner" data-emoji="' + o.emoji + '" href="' + o.link + '">' +
            '<div class="banner-kicker">' + esc(o.kicker) + "</div>" +
            '<div class="banner-title">' + esc(o.title) + "</div>" +
            '<div class="banner-sub">' + esc(o.sub) + "</div>" +
            '<span class="banner-cta">' + esc(o.cta) + "</span>" +
          "</a>"
      )
      .join("");
  }

  function renderCategories() {
    const row = $("#catRow");
    if (!row) return;
    const all = [{ id: "all", name: "All", emoji: "🍽️" }].concat(DATA.categories);
    row.innerHTML = all
      .map(
        (c) =>
          '<button class="cat ' + (homeState.category === c.id ? "active" : "") +
            '" data-cat="' + c.id + '">' +
            '<span class="cat-emoji">' + c.emoji + "</span>" +
            '<span class="cat-name">' + esc(c.name) + "</span></button>"
      )
      .join("");
  }

  function renderFilterChips() {
    const row = $("#chipRow");
    if (!row) return;
    const chips = [
      { id: "all", label: "⚙ Filter", kind: "all" },
      { id: "fast", label: "⏱ Under 30 mins", kind: "fast" },
      { id: "rating", label: "★ Rating 4.0+", kind: "rating" },
      { id: "veg", label: '<span class="dot"></span> Pure Veg', kind: "veg" },
      { id: "offers", label: "🏷️ Offers", kind: "offers" },
      { id: "nonveg", label: '<span class="dot nonveg"></span> Non-veg', kind: "nonveg" },
    ];
    row.innerHTML = chips
      .map(
        (c) =>
          '<button class="chip ' + (homeState.filters.has(c.id) ? "active" : "") +
            '" data-filter="' + c.id + '">' + c.label + "</button>"
      )
      .join("");
  }

  function filteredRestaurants() {
    const q = homeState.query.trim().toLowerCase();
    return DATA.restaurants.filter((r) => {
      if (homeState.category !== "all" && !r.categoryIds.includes(homeState.category)) return false;
      if (homeState.filters.has("fast") && num(r.eta) >= 30) return false;
      if (homeState.filters.has("rating") && r.rating < 4) return false;
      if (homeState.filters.has("veg") && !r.veg) return false;
      if (homeState.filters.has("nonveg") && r.veg) return false;
      if (homeState.filters.has("offers") && !r.offer) return false;
      if (q) {
        const hay = (r.name + " " + r.cuisines.join(" ") + " " + r.area + " " + r.categoryIds.join(" ")).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderRestaurants() {
    const grid = $("#restGrid");
    if (!grid) return;
    const list = filteredRestaurants();
    const title = $("#restCount");
    if (title) {
      title.textContent = list.length
        ? list.length + " restaurants delivering to you"
        : "No restaurants match that search";
    }
    if (!list.length) {
      grid.innerHTML =
        '<div class="empty-state" style="grid-column:1/-1">' +
          '<div class="empty-emoji">🍽️</div>' +
          "<h2>Nothing here yet</h2>" +
          "<p>Try a different cuisine, clear a filter, or search for “biryani”.</p>" +
          '<button class="btn-ghost" id="clearFilters">Clear filters</button>' +
        "</div>";
      const btn = $("#clearFilters");
      if (btn) {
        btn.addEventListener("click", () => {
          homeState.category = "all";
          homeState.filters.clear();
          homeState.query = "";
          const input = $("#searchInput");
          if (input) input.value = "";
          const clearBtn = $("#searchClear");
          if (clearBtn) clearBtn.classList.remove("show");
          renderCategories();
          renderFilterChips();
          renderRestaurants();
        });
      }
      return;
    }
    grid.innerHTML = list.map(restaurantCard).join("");
  }

  function renderInstamart() {
    const grid = $("#instaGrid");
    if (!grid) return;
    grid.innerHTML = DATA.instamartItems
      .map(
        (i) =>
          '<div class="insta-card">' +
            '<div class="insta-thumb"><img src="' + imageUrl(i.image, i.emoji, i.id, 400, 400) +
              '" alt="' + esc(i.name) + '" loading="lazy"></div>' +
            '<span class="insta-eta">10 mins</span>' +
            '<div class="insta-name">' + esc(i.name) + "</div>" +
            '<div class="insta-unit">' + esc(i.unit) + "</div>" +
            '<div class="insta-buy"><div class="insta-price">' + money(i.price) +
              "<s>" + money(i.mrp) + "</s></div>" + instaBuyMarkup(i) + "</div>" +
          "</div>"
      )
      .join("");
  }

  function renderDineout() {
    const grid = $("#dineGrid");
    if (!grid) return;
    grid.innerHTML = DATA.dineout
      .map(
        (d) =>
          '<div class="dine-card">' +
            '<div class="dine-photo"><img src="' + imageUrl(d.image, d.emoji, d.id, 400, 400) +
              '" alt="' + esc(d.name) + '" loading="lazy"></div>' +
            '<div class="dine-body">' +
              '<div class="dine-name">' + esc(d.name) + "</div>" +
              '<div class="dine-meta">' + ratingChip(d.rating) + " · " + esc(d.cuisines) + "</div>" +
              '<div class="dine-meta">' + esc(d.area) + " · " + money(d.priceForTwo) + " for two</div>" +
              '<div class="dine-offer">🎁 ' + esc(d.offer) + "</div>" +
              '<div class="dine-actions"><button class="btn-book" data-book="' + esc(d.id) +
                '">Book a table</button></div>' +
            "</div>" +
          "</div>"
      )
      .join("");
  }

  function bindHomeEvents() {
    const search = $("#searchInput");
    if (search) {
      search.addEventListener("input", () => {
        homeState.query = search.value;
        const clear = $("#searchClear");
        if (clear) clear.classList.toggle("show", Boolean(search.value));
        renderRestaurants();
      });
    }
    const clear = $("#searchClear");
    if (clear) {
      clear.addEventListener("click", () => {
        search.value = "";
        homeState.query = "";
        clear.classList.remove("show");
        renderRestaurants();
        search.focus();
      });
    }

    document.addEventListener("click", (e) => {
      const cat = e.target.closest("[data-cat]");
      if (cat) {
        homeState.category = cat.dataset.cat;
        renderCategories();
        renderRestaurants();
        return;
      }

      const chip = e.target.closest("[data-filter]");
      if (chip) {
        const id = chip.dataset.filter;
        if (id === "all") {
          homeState.filters.clear();
        } else if (homeState.filters.has(id)) {
          homeState.filters.delete(id);
        } else {
          homeState.filters.add(id);
        }
        renderFilterChips();
        renderRestaurants();
        return;
      }

      const fav = e.target.closest("[data-fav]");
      if (fav) {
        e.preventDefault();
        e.stopPropagation();
        const id = fav.dataset.fav;
        const favs = store.get(FAV_KEY, []);
        const at = favs.indexOf(id);
        if (at === -1) favs.push(id);
        else favs.splice(at, 1);
        store.set(FAV_KEY, favs);
        fav.classList.toggle("on", at === -1);
        fav.textContent = at === -1 ? "♥" : "♡";
        toast(at === -1 ? "Saved to favourites" : "Removed from favourites", "♥");
        return;
      }

      const insta = e.target.closest("[data-insta]");
      if (insta) {
        const item = DATA.instamartItems.find((i) => i.id === insta.dataset.insta);
        if (item) {
          addToCart({
            id: item.id,
            name: item.name,
            price: item.price,
            emoji: item.emoji,
            image: item.image,
            veg: true,
            unit: item.unit,
            type: "instamart",
            restaurantName: "Instamart",
            restaurantId: "instamart",
          });
        }
        return;
      }

      const qtyBtn = e.target.closest("[data-action][data-key]");
      if (qtyBtn) {
        const delta = qtyBtn.dataset.action === "inc" ? 1 : -1;
        changeQty(qtyBtn.dataset.key, delta);
        return;
      }

      const book = e.target.closest("[data-book]");
      if (book) {
        const place = DATA.dineout.find((d) => d.id === book.dataset.book);
        if (place) openBooking(place);
      }
    });

    bindLocationPicker();
  }

  /* ---------------- location picker ---------------- */
  function currentLocation() {
    return store.get(LOC_KEY, { label: "Home", address: "Indiranagar, Bengaluru 560038" });
  }

  function renderLocation() {
    const loc = currentLocation();
    $$("[data-loc-label]").forEach((el) => (el.textContent = loc.label));
    $$("[data-loc-address]").forEach((el) => (el.textContent = loc.address));
  }

  function bindLocationPicker() {
    const pill = $("#locPill");
    if (!pill) return;
    pill.addEventListener("click", () => {
      const list = DATA.locations
        .map(
          (l) =>
            '<button class="pay-option" data-pick-loc="' + esc(l.address) + '" data-loc-name="' +
              esc(l.label) + '" style="width:100%;text-align:left">' +
              '<span class="po-ico">📍</span><span><span class="po-name">' + esc(l.label) +
              '</span><span class="po-sub">' + esc(l.address) + "</span></span></button>"
        )
        .join("");
      openSheet(
        "<h3>Choose delivery location</h3><p class=\"sheet-sub\">Saved addresses in Bengaluru</p>" +
          list +
          '<button class="btn-primary" data-use-gps style="margin-top:12px">Use my current location</button>'
      );
    });

    document.addEventListener("click", (e) => {
      const pick = e.target.closest("[data-pick-loc]");
      if (pick) {
        store.set(LOC_KEY, { label: pick.dataset.locName, address: pick.dataset.pickLoc });
        renderLocation();
        closeSheet();
        toast("Delivering to " + pick.dataset.locName, "📍");
        return;
      }
      if (e.target.closest("[data-use-gps]")) {
        store.set(LOC_KEY, { label: "Current", address: "100 Feet Road, Indiranagar, Bengaluru" });
        renderLocation();
        closeSheet();
        toast("Location updated", "📍");
      }
    });
  }

  /* ---------------- sheet ---------------- */
  let sheetCleanup = null;

  function openSheet(html) {
    let backdrop = $("#sheetBackdrop");
    let sheet = $("#sheet");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "sheetBackdrop";
      backdrop.className = "sheet-backdrop";
      document.body.appendChild(backdrop);
    }
    if (!sheet) {
      sheet = document.createElement("div");
      sheet.id = "sheet";
      sheet.className = "sheet";
      sheet.setAttribute("role", "dialog");
      sheet.setAttribute("aria-modal", "true");
      document.body.appendChild(sheet);
    }
    sheet.innerHTML =
      '<div class="sheet-handle"></div>' +
      '<button class="sheet-close" aria-label="Close">✕</button>' +
      html;
    document.body.classList.add("no-scroll");
    requestAnimationFrame(() => {
      backdrop.classList.add("open");
      sheet.classList.add("open");
    });
    backdrop.onclick = closeSheet;
    $(".sheet-close", sheet).onclick = closeSheet;
    if (sheetCleanup) sheetCleanup();
    sheetCleanup = (ev) => {
      if (ev.key === "Escape") closeSheet();
    };
    document.addEventListener("keydown", sheetCleanup);
  }

  function closeSheet() {
    const backdrop = $("#sheetBackdrop");
    const sheet = $("#sheet");
    if (sheet) sheet.classList.remove("open");
    if (backdrop) backdrop.classList.remove("open");
    document.body.classList.remove("no-scroll");
    if (sheetCleanup) {
      document.removeEventListener("keydown", sheetCleanup);
      sheetCleanup = null;
    }
  }

  /* ---------------- dineout booking ---------------- */
  function openBooking(place) {
    const slots = place.slots
      .map(
        (s, i) =>
          '<button class="slot ' + (i === 0 ? "active" : "") + '" data-slot="' + esc(s) + '">' +
          esc(s) + "</button>"
      )
      .join("");
    openSheet(
      "<h3>Book a table</h3>" +
        '<p class="sheet-sub">' + esc(place.name) + " · " + esc(place.area) + "</p>" +
        '<div class="field"><label>Guests</label><select id="bookGuests">' +
        '<option>2 guests</option><option>3 guests</option><option>4 guests</option>' +
        '<option>6 guests</option><option>8 guests</option></select></div>' +
        '<div class="field"><label>Pick a slot</label><div class="slot-grid" id="slotGrid">' + slots + "</div></div>" +
        '<div class="field"><label>Phone number</label><input id="bookPhone" inputmode="numeric" maxlength="10" placeholder="10-digit mobile number"></div>' +
        '<button class="btn-primary" id="bookConfirm" style="background:var(--dineout)">Request table</button>' +
        '<p class="coupon-hint">Offers are indicative. The restaurant confirms availability by SMS.</p>'
    );

    const grid = $("#slotGrid");
    grid.addEventListener("click", (e) => {
      const s = e.target.closest("[data-slot]");
      if (!s) return;
      $$(".slot", grid).forEach((x) => x.classList.remove("active"));
      s.classList.add("active");
    });

    $("#bookConfirm").addEventListener("click", () => {
      const phone = $("#bookPhone").value.trim();
      if (!/^\d{10}$/.test(phone)) {
        $("#bookPhone").classList.add("invalid");
        toast("Enter a valid 10-digit mobile number");
        return;
      }
      const slot = $(".slot.active", grid)?.dataset.slot || place.slots[0];
      closeSheet();
      toast("Table for " + $("#bookGuests").value + " at " + slot + " requested", "🎉");
    });
  }

  /* ---------------- restaurant page ---------------- */
  let currentRestaurant = null;

  function initRestaurant() {
    const id = new URLSearchParams(location.search).get("id");
    currentRestaurant = DATA.restaurants.find((r) => r.id === id) || DATA.restaurants[0];
    if (!currentRestaurant) return;

    document.title = currentRestaurant.name + " · Swiggy";

    const hero = $("#restHero");
    hero.innerHTML =
      '<img src="' + imageUrl(currentRestaurant.image, currentRestaurant.emoji, currentRestaurant.id, 1200, 450) +
        '" alt="' + esc(currentRestaurant.name) + '">' +
      '<div class="rest-hero-info">' +
        "<h1>" + esc(currentRestaurant.name) + "</h1>" +
        '<div class="meta">' + ratingChip(currentRestaurant.rating) +
          "<span>" + esc(currentRestaurant.ratingCount) + " ratings</span>" +
          "<span>" + esc(currentRestaurant.cuisines.join(", ")) + "</span></div>" +
        '<div class="meta"><span>⏱ ' + esc(currentRestaurant.eta) + "</span>" +
          "<span>" + esc(currentRestaurant.distance) + "</span>" +
          "<span>" + money(currentRestaurant.priceForTwo) + " for two</span>" +
          "<span>" + esc(currentRestaurant.area) + "</span></div>" +
      "</div>";

    const offer = $("#restOffer");
    if (offer) {
      offer.innerHTML =
        '<span class="banner-cta" style="margin:0;background:var(--offer-grad);color:#fff">🏷️ ' +
        esc(currentRestaurant.offer) + " " + esc(currentRestaurant.offerSub) + "</span>";
    }

    renderMenuTabs();
    renderMenu();
    renderCartPanel();
    bindRestaurantEvents();
    markActiveTab("food");

    onCartChange = () => {
      renderCartPanel();
      syncDishControls();
    };
  }

  function renderMenuTabs() {
    const tabs = $("#menuTabs");
    if (!tabs) return;
    tabs.innerHTML = currentRestaurant.menu
      .map(
        (s, i) =>
          '<button class="menu-tab ' + (i === 0 ? "active" : "") + '" data-menu="' +
          esc(s.section) + '">' + esc(s.section) + "</button>"
      )
      .join("");
    tabs.addEventListener("click", (e) => {
      const t = e.target.closest("[data-menu]");
      if (!t) return;
      $$(".menu-tab", tabs).forEach((x) => x.classList.remove("active"));
      t.classList.add("active");
      const target = $("#sec-" + slug(t.dataset.menu));
      if (target) {
        const y = target.getBoundingClientRect().top + window.scrollY - 110;
        window.scrollTo({ top: y, behavior: "smooth" });
      }
    });
  }

  function slug(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-");
  }

  function dishMarkup(d) {
    const key = "food:" + d.id;
    const q = cartQty(key);
    return (
      '<article class="dish" data-dish-name="' + esc(d.name.toLowerCase()) + '">' +
        "<div>" +
          '<div class="dish-tags">' +
            '<span class="veg-mark ' + (d.veg ? "" : "nonveg") + '"></span>' +
            (d.bestseller ? '<span class="bestseller">★ Bestseller</span>' : "") +
          "</div>" +
          '<h3 class="dish-name">' + esc(d.name) + "</h3>" +
          '<div class="dish-price num">' + money(d.price) + "</div>" +
          (d.rating
            ? '<div class="dish-rating"><span class="star">★</span>' + Number(d.rating).toFixed(1) +
              " (" + esc(d.ratingCount) + ")</div>"
            : "") +
          '<p class="dish-desc">' + esc(d.desc) + "</p>" +
          '<button class="dish-more" data-more="' + esc(d.id) + '">More details ›</button>' +
        "</div>" +
        '<div class="dish-media">' +
          '<div class="dish-img"><img src="' + imageUrl(d.image, d.emoji, d.id, 400, 400) +
            '" alt="' + esc(d.name) + '" loading="lazy"></div>' +
          '<button class="add-btn ' + (q ? "hidden" : "") + '" data-add="' + esc(d.id) +
            '" aria-label="Add ' + esc(d.name) + '">ADD</button>' +
          '<div class="stepper ' + (q ? "show" : "") + '" data-stepper="' + esc(d.id) + '">' +
            '<button data-action="dec" data-key="' + key + '" aria-label="Remove one">−</button>' +
            '<span class="qty">' + q + "</span>" +
            '<button data-action="inc" data-key="' + key + '" aria-label="Add one">+</button>' +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function renderMenu() {
    const wrap = $("#menuSections");
    if (!wrap) return;
    wrap.innerHTML = currentRestaurant.menu
      .map(
        (s) =>
          '<section class="menu-section" id="sec-' + slug(s.section) + '">' +
            '<h2 class="menu-section-title">' + esc(s.section) + "</h2>" +
            '<div class="menu-section-count">' + s.items.length + " items</div>" +
            s.items.map(dishMarkup).join("") +
          "</section>"
      )
      .join("");
  }

  function syncDishControls() {
    $$("[data-stepper]").forEach((st) => {
      const id = st.dataset.stepper;
      const q = cartQty("food:" + id);
      const qtyEl = $(".qty", st);
      if (qtyEl) qtyEl.textContent = q;
      st.classList.toggle("show", q > 0);
      const add = $('[data-add="' + id + '"]');
      if (add) add.classList.toggle("hidden", q > 0);
    });
    $$("[data-insta-key]").forEach((st) => {
      const key = st.dataset.instaKey;
      const q = cartQty(key);
      const qtyEl = $(".q", st);
      if (qtyEl) qtyEl.textContent = q;
    });
  }

  function renderCartPanel() {
    const panel = $("#cartPanel");
    if (!panel) return;
    const count = cartCount();
    if (!count) {
      panel.classList.add("empty");
      panel.innerHTML = "";
      return;
    }
    panel.classList.remove("empty");
    const items = cart
      .map(
        (i) =>
          '<div class="cp-item"><span class="nm">' + esc(i.name) + '</span>' +
          '<span class="q">×' + i.qty + "</span>" +
          '<span class="pr">' + money(i.price * i.qty) + "</span></div>"
      )
      .join("");
    const bill = computeBill(cart, null);
    panel.innerHTML =
      "<h3>Your cart</h3>" +
      '<p class="cp-sub">' + count + (count === 1 ? " item" : " items") + " · " + esc(currentRestaurant.name) + "</p>" +
      '<div class="cp-items">' + items + "</div>" +
      '<div class="cp-total"><span>Subtotal</span><span>' + money(bill.itemTotal) + "</span></div>" +
      '<a class="btn-primary" href="checkout.html">Checkout</a>';
  }

  function bindRestaurantEvents() {
    const search = $("#searchInput");
    if (search) {
      search.addEventListener("input", () => {
        const q = search.value.trim().toLowerCase();
        const clear = $("#searchClear");
        if (clear) clear.classList.toggle("show", Boolean(q));
        $$("[data-dish-name]").forEach((el) => {
          el.classList.toggle("hidden", Boolean(q) && !el.dataset.dishName.includes(q));
        });
        $$(".menu-section").forEach((sec) => {
          const any = $$("[data-dish-name]:not(.hidden)", sec).length > 0;
          sec.classList.toggle("hidden", Boolean(q) && !any);
        });
      });
    }
    const clear = $("#searchClear");
    if (clear) {
      clear.addEventListener("click", () => {
        search.value = "";
        clear.classList.remove("show");
        search.dispatchEvent(new Event("input"));
      });
    }

    document.addEventListener("click", (e) => {
      const add = e.target.closest("[data-add]");
      if (add) {
        const dish = currentRestaurant.menu
          .flatMap((s) => s.items)
          .find((d) => d.id === add.dataset.add);
        if (dish) {
          addToCart({
            id: dish.id,
            name: dish.name,
            price: dish.price,
            emoji: dish.emoji,
            image: dish.image,
            veg: dish.veg,
            unit: currentRestaurant.name,
            type: "food",
            restaurantName: currentRestaurant.name,
            restaurantId: currentRestaurant.id,
          });
        }
        return;
      }

      const qtyBtn = e.target.closest("[data-action][data-key]");
      if (qtyBtn) {
        changeQty(qtyBtn.dataset.key, qtyBtn.dataset.action === "inc" ? 1 : -1);
        return;
      }

      const more = e.target.closest("[data-more]");
      if (more) {
        const dish = currentRestaurant.menu
          .flatMap((s) => s.items)
          .find((d) => d.id === more.dataset.more);
        if (dish) {
          openSheet(
            "<h3>" + esc(dish.name) + "</h3>" +
              '<p class="sheet-sub">' + money(dish.price) + " · " + esc(currentRestaurant.name) + "</p>" +
              '<div class="dish-tags" style="margin-bottom:10px">' +
                '<span class="veg-mark ' + (dish.veg ? "" : "nonveg") + '"></span>' +
                "<span class=\"dish-rating\" style=\"margin:0\">" + (dish.veg ? "Veg" : "Non-veg") + "</span>" +
              "</div>" +
              '<p style="font-size:13.5px;color:var(--text-2);line-height:1.6">' + esc(dish.desc) + "</p>" +
              '<p class="coupon-hint">Prepared fresh in the restaurant kitchen. Allergen information is available on request.</p>' +
              '<button class="btn-primary" data-add="' + esc(dish.id) + '">Add to cart · ' + money(dish.price) + "</button>"
          );
        }
      }
    });
  }

  /* ---------------- checkout page ---------------- */
  let appliedCoupon = null;
  let payMethod = "UPI";

  function initCheckout() {
    appliedCoupon = store.get(COUPON_KEY, null);
    const saved = store.get(ADDR_KEY, {});
    const form = $("#addrForm");
    if (form) {
      Object.entries(saved).forEach(([k, v]) => {
        const input = form.elements[k];
        if (input) input.value = v;
      });
    }
    renderCheckout();
    bindCheckout();
    markActiveTab("cart");
  }

  function renderCheckout() {
    const wrap = $("#coItems");
    if (!wrap) return;

    if (!cart.length) {
      $("#coGrid").innerHTML =
        '<div class="empty-state" style="grid-column:1/-1">' +
          '<div class="empty-emoji">🛒</div>' +
          "<h2>Your cart is empty</h2>" +
          "<p>Good food is waiting. Browse restaurants and add something delicious.</p>" +
          '<a class="btn-primary" style="max-width:260px;margin:0 auto" href="index.html">Browse restaurants</a>' +
        "</div>";
      const mobileBar = $(".co-actions-mobile");
      if (mobileBar) mobileBar.remove();
      return;
    }

    wrap.innerHTML = cart
      .map(
        (i) =>
          '<div class="co-item">' +
            '<div class="co-thumb"><img src="' + imageUrl(i.image, i.emoji, i.id, 200, 200) +
              '" alt="' + esc(i.name) + '"></div>' +
            '<div><div class="co-name">' + esc(i.name) + "</div>" +
              '<div class="co-unit">' + esc(i.unit || "") + "</div></div>" +
            '<div class="co-right"><div class="co-price">' + money(i.price * i.qty) + "</div>" +
              '<div class="qty-stepper">' +
                '<button data-action="dec" data-key="' + i.key + '" aria-label="Remove one">−</button>' +
                '<span class="q">' + i.qty + "</span>" +
                '<button data-action="inc" data-key="' + i.key + '" aria-label="Add one">+</button>' +
              "</div></div>" +
          "</div>"
      )
      .join("");

    renderBill();
  }

  function renderBill() {
    const bill = computeBill(cart, appliedCoupon);
    const box = $("#billBox");
    if (!box) return;

    box.innerHTML =
      '<div class="card-title">Bill details</div>' +
      '<div class="bill-row"><span>Item total</span><span class="v">' + money(bill.itemTotal) + "</span></div>" +
      '<div class="bill-row"><span>Delivery fee</span><span class="v">' +
        (bill.delivery ? money(bill.delivery) : '<span style="color:var(--green-dark)">FREE</span>') + "</span></div>" +
      '<div class="bill-row"><span>Platform fee</span><span class="v">' + money(bill.platform) + "</span></div>" +
      '<div class="bill-row"><span>GST &amp; restaurant charges</span><span class="v">' + money(bill.gst) + "</span></div>" +
      '<div id="couponBox" style="margin:12px 0"></div>' +
      (bill.discount
        ? '<div class="bill-row discount"><span>Coupon discount</span><span class="v">− ' + money(bill.discount) + "</span></div>"
        : "") +
      '<div class="bill-divider"></div>' +
      '<div class="bill-total"><span>To pay</span><span>' + money(bill.total) + "</span></div>" +
      (bill.savings
        ? '<div class="bill-save">🎉 You saved ' + money(bill.savings) + " on this order</div>"
        : "") +
      '<button class="btn-primary" id="placeOrderDesktop">Place order · ' + money(bill.total) + "</button>";

    const mobileTotal = $("#mobileTotal");
    if (mobileTotal) mobileTotal.textContent = money(bill.total);

    renderCoupon();

    const btn = $("#placeOrderDesktop");
    if (btn) btn.addEventListener("click", placeOrder);
  }

  function renderCoupon() {
    const box = $("#couponBox");
    if (!box) return;
    if (appliedCoupon) {
      box.innerHTML =
        '<div class="coupon-applied"><span>✅ ' + esc(appliedCoupon.code) + " · " + esc(appliedCoupon.label) +
          '</span><button id="removeCoupon">Remove</button></div>';
      $("#removeCoupon").addEventListener("click", () => {
        appliedCoupon = null;
        store.del(COUPON_KEY);
        renderBill();
        toast("Coupon removed");
      });
    } else {
      box.innerHTML =
        '<div class="coupon-box"><input id="couponInput" placeholder="Enter coupon code" autocomplete="off" maxlength="16">' +
          '<button class="coupon-apply" id="applyCoupon">Apply</button></div>' +
        '<div class="coupon-hint">Try <b>WELCOME50</b> · <b>SWIGGYIT</b> · <b>FREEDEL</b></div>';
      $("#applyCoupon").addEventListener("click", applyCoupon);
      $("#couponInput").addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          applyCoupon();
        }
      });
    }
  }

  function applyCoupon() {
    const input = $("#couponInput");
    if (!input) return;
    const bill = computeBill(cart, null);
    const res = evaluateCoupon(input.value, bill.itemTotal, bill.delivery);
    if (!res.ok) {
      toast(res.msg, "⚠️");
      return;
    }
    appliedCoupon = res.coupon;
    store.set(COUPON_KEY, appliedCoupon);
    renderBill();
    toast(res.msg, "🎉");
  }

  function bindCheckout() {
    document.addEventListener("click", (e) => {
      const qtyBtn = e.target.closest("[data-action][data-key]");
      if (qtyBtn) {
        changeQty(qtyBtn.dataset.key, qtyBtn.dataset.action === "inc" ? 1 : -1);
      }

      const pay = e.target.closest("[data-pay]");
      if (pay) {
        payMethod = pay.dataset.pay;
        $$(".pay-option").forEach((p) => p.classList.toggle("selected", p === pay));
        const radio = $("input", pay);
        if (radio) radio.checked = true;
      }
    });

    onCartChange = () => {
      if (!cart.length) {
        renderCheckout();
      } else {
        renderCheckout();
      }
    };

    const mobileBtn = $("#placeOrderMobile");
    if (mobileBtn) mobileBtn.addEventListener("click", placeOrder);

    const form = $("#addrForm");
    if (form) {
      form.addEventListener("submit", (e) => e.preventDefault());
      form.addEventListener("input", () => {
        const data = {};
        Array.from(form.elements).forEach((el) => {
          if (el.name) data[el.name] = el.value;
        });
        store.set(ADDR_KEY, data);
        el_clearErrors(form);
      });
    }
  }

  function el_clearErrors(form) {
    $$(".invalid", form).forEach((el) => el.classList.remove("invalid"));
    $$(".err", form).forEach((el) => el.classList.remove("show"));
  }

  function validateAddress() {
    const form = $("#addrForm");
    const required = [
      ["name", "Please enter your name"],
      ["phone", "Enter a valid 10-digit mobile number"],
      ["line1", "Please enter your delivery address"],
      ["pincode", "Enter a valid 6-digit pincode"],
    ];
    let ok = true;
    const values = {};
    required.forEach(([name, msg]) => {
      const el = form.elements[name];
      if (!el) return;
      const v = el.value.trim();
      values[name] = v;
      let valid = Boolean(v);
      if (name === "phone") valid = /^[6-9]\d{9}$/.test(v);
      if (name === "pincode") valid = /^\d{6}$/.test(v);
      if (!valid) {
        ok = false;
        el.classList.add("invalid");
        const err = el.parentElement.querySelector(".err");
        if (err) {
          err.textContent = msg;
          err.classList.add("show");
        }
      }
    });
    if (!ok) {
      const first = $(".invalid", form);
      if (first) first.focus();
      return null;
    }
    ["line2", "city", "label"].forEach((n) => {
      if (form.elements[n]) values[n] = form.elements[n].value.trim();
    });
    return values;
  }

  async function placeOrder() {
    if (!cart.length) {
      toast("Your cart is empty", "🛒");
      return;
    }
    const address = validateAddress();
    if (!address) {
      toast("Please complete your delivery address");
      return;
    }

    const btn = $("#placeOrderDesktop") || $("#placeOrderMobile");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Placing order…";
    }

    const bill = computeBill(cart, appliedCoupon);
    const order = {
      id: "SWG" + String(Date.now()).slice(-8),
      items: JSON.parse(JSON.stringify(cart)),
      bill,
      coupon: appliedCoupon ? appliedCoupon.code : null,
      address,
      payment: payMethod,
      placedAt: Date.now(),
      status: 0,
    };

    const res = await window.SwiggyBackend.saveOrder(order);
    if (!res.ok) {
      toast("Could not reach the server. Order saved locally.", "⚠️");
    }

    const orders = store.get(ORDERS_KEY, []);
    orders.unshift(order);
    store.set(ORDERS_KEY, orders.slice(0, 25));

    clearCart();
    appliedCoupon = null;
    store.del(COUPON_KEY);
    location.href = "order.html?id=" + encodeURIComponent(order.id);
  }

  /* ---------------- order page ---------------- */
  const STEPS = [
    { title: "Order placed", desc: "We've sent your order to the restaurant", ico: "🧾" },
    { title: "Preparing your food", desc: "The kitchen is working its magic", ico: "👨‍🍳" },
    { title: "On the way", desc: "Your delivery partner has picked up the order", ico: "🛵" },
    { title: "Delivered", desc: "Enjoy your meal!", ico: "🎉" },
  ];
  let trackTimer = null;

  function initOrder() {
    const id = new URLSearchParams(location.search).get("id");
    const orders = store.get(ORDERS_KEY, []);
    const order = orders.find((o) => o.id === id) || orders[0];

    if (!order) {
      $("#orderMain").innerHTML =
        '<div class="empty-state"><div class="empty-emoji">📦</div>' +
        "<h2>No order found</h2><p>Looks like you haven't placed an order yet.</p>" +
        '<a class="btn-primary" style="max-width:260px;margin:0 auto" href="index.html">Start ordering</a></div>';
      return;
    }

    $("#orderId").textContent = "#" + order.id;
    $("#orderMain").innerHTML = orderMarkup(order);
    updateTracking(order);

    if (order.status < 3) {
      trackTimer = setInterval(() => {
        const list = store.get(ORDERS_KEY, []);
        const live = list.find((o) => o.id === order.id);
        if (!live) return clearInterval(trackTimer);
        live.status = Math.min(3, (live.status || 0) + 1);
        store.set(ORDERS_KEY, list);
        updateTracking(live);
        if (live.status >= 3) {
          clearInterval(trackTimer);
          toast("Order delivered. Enjoy your meal!", "🎉");
        }
      }, 7000);
    }

    $("#reorderBtn")?.addEventListener("click", () => {
      clearCart();
      order.items.forEach((i) => {
        cart.push({ ...i, key: i.key || i.type + ":" + i.id });
      });
      persistCart();
      renderChrome();
      location.href = "checkout.html";
    });
  }

  function orderMarkup(order) {
    const items = order.items
      .map(
        (i) =>
          '<div class="co-item"><div class="co-thumb"><img src="' +
          imageUrl(i.image, i.emoji, i.id, 200, 200) + '" alt="' + esc(i.name) + '"></div>' +
          '<div><div class="co-name">' + esc(i.name) + "</div>" +
          '<div class="co-unit">×' + i.qty + " · " + esc(i.unit || "") + "</div></div>" +
          '<div class="co-right"><div class="co-price">' + money(i.price * i.qty) + "</div></div></div>"
      )
      .join("");

    const addr = order.address || {};
    return (
      '<div class="co-grid">' +
        "<div>" +
          '<section class="card">' +
            '<div class="track-eta"><span class="big" id="trackEta">—</span>' +
              '<span class="lbl" id="trackEtaLabel">estimated arrival</span></div>' +
            '<p class="track-sub" id="trackSub"></p>' +
            '<div class="track-steps" id="trackSteps">' +
              STEPS.map(
                (s, i) =>
                  '<div class="track-step" data-step="' + i + '">' +
                    '<div class="step-dot">' + s.ico + "</div>" +
                    "<div><div class=\"step-title\">" + s.title + "</div>" +
                    '<div class="step-desc">' + s.desc + "</div></div>" +
                  "</div>"
              ).join("") +
            "</div>" +
            '<div class="partner-card" id="partnerCard" style="display:none">' +
              '<div class="partner-avatar">🧑‍🦱</div>' +
              "<div><div class=\"partner-name\">Ravi Kumar</div>" +
                '<div class="partner-sub">Delivery partner · 4.9 ★</div></div>' +
              '<a class="partner-call" href="tel:+910000000000" aria-label="Call delivery partner">📞</a>' +
            "</div>" +
          "</section>" +
          '<section class="card">' +
            '<div class="card-title">Order details</div>' + items +
            '<div class="bill-divider"></div>' +
            '<div class="bill-total"><span>Paid via ' + esc(order.payment) + "</span><span>" +
              money(order.bill.total) + "</span></div>" +
          "</section>" +
        "</div>" +
        "<div>" +
          '<section class="card">' +
            '<div class="card-title">Delivering to</div>' +
            '<div style="font-size:13px;font-weight:700">' + esc(addr.name || "—") + "</div>" +
            '<div style="font-size:12px;color:var(--text-2);margin-top:4px;line-height:1.6">' +
              esc([addr.line1, addr.line2, addr.city, addr.pincode].filter(Boolean).join(", ")) +
            "</div>" +
            '<div style="font-size:12px;color:var(--text-2);margin-top:6px">📞 ' + esc(addr.phone || "") + "</div>" +
          "</section>" +
          '<section class="card">' +
            '<div class="card-title">Need help?</div>' +
            '<p style="font-size:12px;color:var(--text-2);line-height:1.6">Chat with us about this order — refunds, missing items or delivery issues.</p>' +
            '<button class="btn-ghost" style="width:100%;margin-top:10px" onclick="alert(\'Support chat is not wired up in the prototype.\')">Chat with support</button>' +
            '<button class="btn-primary" id="reorderBtn">Reorder</button>' +
          "</section>" +
        "</div>" +
      "</div>"
    );
  }

  function updateTracking(order) {
    const steps = $$(".track-step");
    steps.forEach((el, i) => {
      el.classList.toggle("done", i < order.status);
      el.classList.toggle("current", i === order.status);
    });

    const eta = $("#trackEta");
    const etaLabel = $("#trackEtaLabel");
    const sub = $("#trackSub");
    if (eta) eta.textContent = order.status >= 3 ? "Delivered" : (3 - order.status) * 6 + " mins";
    if (etaLabel) etaLabel.textContent = order.status >= 3 ? "enjoy your meal" : "estimated arrival";
    if (sub) {
      sub.textContent =
        order.status >= 3
          ? "Delivered at " + new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
          : "Arriving at " +
            new Date(Date.now() + (3 - order.status) * 6 * 60000).toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
            });
    }
    const partner = $("#partnerCard");
    if (partner) partner.style.display = order.status >= 2 ? "flex" : "none";
  }

  /* ---------------- boot ---------------- */
  async function init() {
    loadCart();

    // Generated artwork fallback for missing Storage objects.
    document.addEventListener(
      "error",
      (e) => {
        const img = e.target;
        if (img && img.tagName === "IMG" && !img.dataset.artFallback) {
          img.dataset.artFallback = "1";
          img.src = art("🍽️", img.alt || "swiggy", 800, 600);
        }
      },
      true
    );

    try {
      DATA = await window.SwiggyBackend.loadCatalogue();
    } catch (e) {
      DATA = window.SWIGGY_DATA;
    }
    renderChrome();

    const page = document.body.dataset.page;
    if (page === "home") initHome();
    else if (page === "restaurant") initRestaurant();
    else if (page === "checkout") initCheckout();
    else if (page === "order") initOrder();

    // keep multiple tabs in sync
    window.addEventListener("storage", (e) => {
      if (e.key === CART_KEY) {
        loadCart();
        renderChrome();
        if (onCartChange) onCartChange();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
