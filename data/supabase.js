/* The address of your Supabase project.
   In Supabase, click "Connect" at the top to find both values.
   These two are safe on GitHub, because the rules in setup.sql protect your data.
   Never write a "secret" or "service_role" key or your database password here. */
window.SUPABASE = {
  url: "https://ctlrneolriaweffdqgwc.supabase.co", // for example "https://abcdefgh.supabase.co"
  key: "sb_publishable_oBQMwnB61PM9HsY8V-3jcQ_cUgjOl7y", // the publishable key: "sb_publishable_..."
};

/* ---------- Do not change anything below ----------
   Finds the address and the key also when more text was copied with them,
   and says what is wrong when they cannot work. */
(() => {
  const url = String(window.SUPABASE.url || "").trim();
  const key = String(window.SUPABASE.key || "").trim();
  const project = url.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i);
  const goodUrl = project
    ? `https://${project[1]}.supabase.co`
    : (url.match(/https:\/\/[\w-]+(\.[\w-]+)+|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i) || [""])[0];

  // The old kind of key says inside what it is allowed to do
  const roleOf = (token) => {
    try {
      return JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role;
    } catch {
      return "";
    }
  };
  const oldKey = (key.match(/eyJ[\w-]+\.[\w-]+\.[\w-]+/) || [""])[0];
  const goodKey = (key.match(/sb_publishable_[\w-]+/) || [""])[0] || (roleOf(oldKey) === "anon" ? oldKey : "");

  let problem = "";
  if (/sb_secret_/.test(url + key) || (oldKey && roleOf(oldKey) === "service_role"))
    problem = "The key in data/supabase.js is a SECRET key. Remove it now, and make a new secret key in Supabase. Use the publishable key here. It starts with sb_publishable_";
  else if ((url || key) && !goodUrl)
    problem = "The url in data/supabase.js is not correct. It looks like https://abcdefgh.supabase.co";
  else if ((url || key) && !goodKey)
    problem = "The key in data/supabase.js is not correct. Copy the publishable key. It starts with sb_publishable_";

  window.SUPABASE = problem ? { url: "", key: "", problem } : { url: goodUrl, key: goodKey, problem };
})();
