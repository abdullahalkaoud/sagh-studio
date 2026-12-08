-- «صفحتي» test counter (SAG-120). Aggregated counts only: no IPs, no cookies, no visitor ids.
-- button = "view" for page visits, else the button name from /go/<slug>/<button>.
CREATE TABLE IF NOT EXISTS clicks (
  day    TEXT NOT NULL,      -- YYYY-MM-DD, Riyadh time
  slug   TEXT NOT NULL,
  button TEXT NOT NULL,
  count  INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, slug, button)
);
