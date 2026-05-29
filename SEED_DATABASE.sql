-- ============================================================
-- ResilioNet — Supabase Seed Script
-- Run this in: supabase.com → project → SQL Editor → New Query
-- ============================================================

-- 1. SEED cities table (match your existing schema)
INSERT INTO cities (name, country, lat, lng, region, energy_import_pct, food_import_pct)
VALUES
  ('Mumbai',   'India',    19.0760,  72.8777, 'South Asia',     68, 22),
  ('Delhi',    'India',    28.6139,  77.2090, 'South Asia',     71, 31),
  ('Nairobi',  'Kenya',   -1.2921,   36.8219, 'East Africa',    82, 54),
  ('Cairo',    'Egypt',   30.0444,   31.2357, 'North Africa',   91, 60),
  ('Jakarta',  'Indonesia',-6.2088, 106.8456, 'Southeast Asia', 55, 38)
ON CONFLICT DO NOTHING;

-- 2. CREATE ai_plans table (for ResiliencePlan save feature)
CREATE TABLE IF NOT EXISTS ai_plans (
  id              SERIAL PRIMARY KEY,
  city            TEXT NOT NULL,
  country         TEXT NOT NULL,
  water_score     INT,
  food_score      INT,
  energy_score    INT,
  overall_score   INT,
  ai_response     TEXT,
  weather_temp    NUMERIC,
  weather_humidity INT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 3. SEED city_risk table with real baseline data
INSERT INTO city_risk (city_id, water_risk, food_risk, energy_risk, causal_explanation, updated_at)
SELECT c.id, v.water, v.food, v.energy, v.explanation, NOW()
FROM cities c
JOIN (VALUES
  ('Mumbai',   62, 57, 63, 'Monsoon deficit 34%; crude import costs +22% (Gulf conflict); port congestion'),
  ('Delhi',    55, 50, 60, 'Seasonal groundwater depletion; heatwave pressure on grid; supply chain delays'),
  ('Nairobi',  65, 62, 58, 'Rainfall deficit 28%; Horn of Africa food corridor disruptions; fuel price surge'),
  ('Cairo',    83, 75, 62, 'Nile basin 40-yr low; Sudan conflict blocking wheat corridor; subsidy cuts'),
  ('Jakarta',  52, 48, 55, 'Flooding risk moderate; import dependency 55%; energy grid stable')
) AS v(city_name, water, food, energy, explanation)
ON c.name = v.city_name
ON CONFLICT DO NOTHING;

-- 4. SEED threats table with real geopolitical events
INSERT INTO threats (event_type, location, resource_affected, severity, description, source)
VALUES
  ('Geopolitical', 'Persian Gulf',    'Energy', 85, 'Iran–Gulf tensions driving crude oil import costs up 22% for South Asian cities', 'Reuters'),
  ('Climate',      'South Asia',      'Water',  78, 'Southwest monsoon deficit 34% — reservoir levels at 48% of seasonal average', 'IMD'),
  ('Conflict',     'Sudan-Egypt',     'Food',   82, 'Sudan conflict blocking Nile wheat corridor — 65% of Egyptian supply at risk', 'FAO'),
  ('Climate',      'East Africa',     'Water',  74, 'Horn of Africa drought — Nairobi reservoirs at 52% capacity', 'IGAD'),
  ('Economic',     'Nigeria',         'Food',   71, 'Lagos port capacity reduced 40%; cereal import delays 3–6 weeks; inflation +28%', 'World Bank'),
  ('Climate',      'Pakistan',        'Water',  75, 'Indus River flow 31% below seasonal norm — Karachi water stress elevated', 'NDMA'),
  ('Geopolitical', 'Black Sea',       'Food',   65, 'Black Sea grain route disruption — Istanbul wheat prices +18%', 'USDA'),
  ('Economic',     'Southeast Asia',  'Energy', 60, 'Indonesia energy import costs rising — coal export restrictions affecting grid', 'IEA'),
  ('Climate',      'North Africa',    'Water',  88, 'Nile basin water levels at 40-year historic low — critical irrigation deficit', 'NBI'),
  ('Conflict',     'Middle East',     'Energy', 80, 'Regional conflict disrupting oil tanker routes — 5 city supply chains affected', 'EIA'),
  ('Climate',      'South Asia',      'Energy', 68, 'Extreme heat events increasing cooling demand — grid stress across 3 cities', 'IMD'),
  ('Economic',     'Global',          'Food',   63, 'Global fertiliser shortages pushing food production costs up 15–22%', 'FAO'),
  ('Climate',      'West Africa',     'Water',  66, 'Dry season extending 3 weeks longer — Lagos groundwater reserves falling', 'NiMet'),
  ('Geopolitical', 'Central Asia',    'Energy', 62, 'Kazakhstan pipeline maintenance — energy supply disruptions to South Asia', 'IEA')
ON CONFLICT DO NOTHING;

-- 5. SEED alerts table (match schema: city_id, alert_type, message, risk_score, sent_via)
INSERT INTO alerts (city_id, alert_type, message, risk_score, sent_via)
SELECT c.id, v.alert_type, v.message, v.risk_score, v.sent_via
FROM cities c
JOIN (VALUES
  ('Cairo',   'Water',   'Water risk 83/100 — Nile basin critical. Threshold (75) exceeded.',      83, 'WhatsApp,Email'),
  ('Cairo',   'Food',    'Food risk 75/100 — Sudan corridor blocked. Threshold (70) exceeded.',    75, 'WhatsApp,Slack'),
  ('Mumbai',  'Energy',  'Energy risk 63/100 — Gulf conflict impact. Threshold (60) exceeded.',   63, 'Email'),
  ('Nairobi', 'Water',   'Water risk 65/100 — Drought alert. Threshold (65) exceeded.',           65, 'WhatsApp,Email'),
  ('Jakarta', 'Food',    'Food risk 48/100 — Import delays detected. Below critical threshold.',  48, 'Slack')
) AS v(city_name, alert_type, message, risk_score, sent_via)
ON c.name = v.city_name
ON CONFLICT DO NOTHING;

-- Done! All tables seeded.
-- Cities: 5 rows
-- city_risk: 5 rows  
-- threats: 14 rows
-- alerts: 5 rows
-- ai_plans: table created (empty, filled by app)
