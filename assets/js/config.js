/* ------------------------------------------------------------------
   Swiggy prototype — runtime configuration
   ------------------------------------------------------------------
   Fill these in after creating your Supabase project.
   While they are empty the app runs fully on local mock data and
   locally generated placeholder artwork (no network needed).

   NEVER put the service_role key in this file. Only the anon/public
   key belongs in client-side code.
------------------------------------------------------------------ */
window.SWIGGY_CONFIG = {
  // e.g. "https://abcdefghijklm.supabase.co"
  supabaseUrl: "https://hnoaazwixyoeoqnqvkqq.supabase.co",
  // e.g. "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...."
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhub2FhendpeHlvZW9xbnF2a3FxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxOTkzNjksImV4cCI6MjExMTc3NTM2OX0.UI8ywWOOWg7cXYQ-9dDhhoUvNc1LGCWtWlG7WDN1nY8",

  // Public Storage bucket that holds food photography.
  imageBucket: "swiggy-images",

  // Commerce settings (kept client-side for the prototype only).
  currency: "₹",
  deliveryFee: 29,
  freeDeliveryAbove: 199,
  platformFee: 5,
  gstRate: 0.05,
  instamartDeliveryFee: 25,

  // Demo mode: no Supabase = mock data + localStorage cart/orders.
  demoMode: false,
};
