// Fitder settings. Both values are PUBLIC by design: they ship to every browser.
// Security comes from the database rules in schema.sql, not from hiding these.
// NEVER put the secret key (service_role) or the database password in this file.
window.FITDER_CONFIG = {
  supabaseUrl: "https://xpmfbqktkcdksevvcito.supabase.co",
  supabaseKey: "sb_publishable_yH2r2eT-FcDoGHxevvMrag_6H6s8ItR"
};
