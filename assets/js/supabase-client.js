/* ------------------------------------------------------------------
   Swiggy prototype — Supabase adapter
   ------------------------------------------------------------------
   Loads the catalogue from Supabase when credentials are present and
   falls back to the local mock data otherwise. The Supabase JS client
   is imported lazily from a CDN so the prototype still runs offline.
------------------------------------------------------------------ */
(function () {
  const cfg = window.SWIGGY_CONFIG || {};
  const configured = Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey);
  let clientPromise = null;

  function getClient() {
    if (!configured) return Promise.resolve(null);
    if (!clientPromise) {
      clientPromise = import(
        "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"
      )
        .then(({ createClient }) =>
          createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
            auth: { persistSession: true, autoRefreshToken: true },
          })
        )
        .catch((err) => {
          console.warn("[swiggy] Supabase SDK failed to load:", err);
          return null;
        });
    }
    return clientPromise;
  }

  /** Public URL for an object in the configured Storage bucket. */
  function publicImageUrl(path) {
    if (!configured || !path) return "";
    return (
      cfg.supabaseUrl.replace(/\/$/, "") +
      "/storage/v1/object/public/" +
      encodeURIComponent(cfg.imageBucket) +
      "/" +
      path.split("/").map(encodeURIComponent).join("/")
    );
  }

  /** Convert DB rows into the nested shape used by the UI. */
  function shapeCatalogue(restaurants, items) {
    const byRestaurant = new Map();
    (items || []).forEach((row) => {
      const list = byRestaurant.get(row.restaurant_id) || [];
      list.push(row);
      byRestaurant.set(row.restaurant_id, list);
    });

    return {
      ...window.SWIGGY_DATA,
      restaurants: restaurants.map((r) => {
        const rows = (byRestaurant.get(r.id) || []).sort(
          (a, b) => (a.sort_order || 0) - (b.sort_order || 0)
        );
        const sections = [];
        rows.forEach((row) => {
          let section = sections.find((s) => s.section === row.section);
          if (!section) {
            section = { section: row.section, items: [] };
            sections.push(section);
          }
          section.items.push({
            id: row.id,
            name: row.name,
            price: row.price,
            veg: row.veg,
            rating: Number(row.rating) || 0,
            ratingCount: row.rating_count || "0",
            desc: row.description || "",
            emoji: row.emoji || "🍽️",
            image: row.image_path || "",
            bestseller: Boolean(row.bestseller),
          });
        });
        return {
          id: r.id,
          name: r.name,
          cuisines: r.cuisines || [],
          categoryIds: r.category_ids || [],
          rating: Number(r.rating) || 0,
          ratingCount: r.rating_count || "0",
          eta: r.eta || "30 mins",
          distance: r.distance || "",
          priceForTwo: r.price_for_two || 0,
          area: r.area || "",
          offer: r.offer || "",
          offerSub: r.offer_sub || "",
          veg: Boolean(r.veg),
          promoted: Boolean(r.promoted),
          image: r.image_path || "",
          emoji: r.emoji || "🍽️",
          menu: sections,
        };
      }),
    };
  }

  async function loadCatalogue() {
    if (!configured) return window.SWIGGY_DATA;
    const sb = await getClient();
    if (!sb) return window.SWIGGY_DATA;
    try {
      const [restRes, itemRes] = await Promise.all([
        sb.from("restaurants").select("*").eq("is_active", true),
        sb.from("menu_items").select("*").eq("is_available", true),
      ]);
      if (restRes.error) throw restRes.error;
      if (itemRes.error) throw itemRes.error;
      if (!restRes.data || !restRes.data.length) return window.SWIGGY_DATA;
      return shapeCatalogue(restRes.data, itemRes.data);
    } catch (err) {
      console.warn("[swiggy] falling back to mock catalogue:", err);
      return window.SWIGGY_DATA;
    }
  }

  /**
   * Persist an order. In demo mode this is a no-op (the page stores the
   * order in localStorage). With Supabase configured the order is written
   * to `orders` + `order_items`.
   */
  async function saveOrder(order) {
    if (!configured) return { ok: true, demo: true };
    const sb = await getClient();
    if (!sb) return { ok: false, error: "no-client" };
    try {
      const { data: userData } = await sb.auth.getUser();
      const { data, error } = await sb
        .from("orders")
        .insert({
          code: order.id,
          user_id: userData?.user?.id || null,
          status: "placed",
          payment_method: order.payment,
          subtotal: order.bill.itemTotal,
          delivery_fee: order.bill.delivery,
          platform_fee: order.bill.platform,
          gst: order.bill.gst,
          discount: order.bill.discount,
          total: order.bill.total,
          address: order.address,
          coupon_code: order.coupon || null,
        })
        .select()
        .single();
      if (error) throw error;

      const rows = order.items.map((i) => ({
        order_id: data.id,
        item_id: i.id,
        name: i.name,
        unit_price: i.price,
        quantity: i.qty,
        line_total: i.price * i.qty,
        vertical: i.type,
      }));
      const { error: itemsError } = await sb.from("order_items").insert(rows);
      if (itemsError) throw itemsError;
      return { ok: true, order: data };
    } catch (err) {
      console.error("[swiggy] order save failed:", err);
      return { ok: false, error: err.message };
    }
  }

  window.SwiggyBackend = {
    isConfigured: () => configured,
    getClient,
    publicImageUrl,
    loadCatalogue,
    saveOrder,
  };
})();
