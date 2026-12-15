-- Starting data. Runs only when the database is empty (first start, or after a reset).

INSERT INTO catalog (item_key, label, material, size, length_cm, volume_ml, points) VALUES
  ('water-bottle-small',  'Plastic Water Bottle (330ml)', 'plastic', 'small',  16, 330,  4),
  ('water-bottle-medium', 'Plastic Water Bottle (500ml / 600ml)', 'plastic', 'small',  19, 500,  5),
  ('water-bottle-large',  'Plastic Water Bottle (1.5L)',  'plastic', 'large',  31, 1500, 10),
  ('soda-bottle-2l',      'Plastic Soda Bottle (2L)',     'plastic', 'large',  33, 2000, 11),
  ('plastic-bag',         'Plastic Bag',                  'plastic', 'medium', 40, 0,    4),
  ('plastic-container',   'Plastic Food Container',       'plastic', 'medium', 18, 750,  6),
  ('aluminum-can-small',  'Aluminum Can (330ml)',         'metal',   'small',  12, 330,  8),
  ('aluminum-can-large',  'Aluminum Can (500ml)',         'metal',   'medium', 17, 500,  12),
  ('tin-can',             'Tin / Steel Food Can',         'metal',   'medium', 11, 400,  10),
  ('metal-bottle',        'Reusable Metal Bottle',        'metal',   'large',  24, 750,  15),
  ('paper',               'Paper / Cardboard',            'paper',   'small',  21, 0,    3),
  ('glass-bottle',        'Glass Bottle',                 'glass',   'medium', 25, 500,  9);

INSERT INTO rewards (id, name, partner, cost, icon) VALUES
  ('coffee',  'Free Coffee',         'GreenBean Café', 50,  'coffee'),
  ('tote',    'Eco Tote Bag',        'EcoStore',       120, 'shopping-bag'),
  ('bike',    'Bike Rental Day',     'CityBike Cairo', 200, 'bike'),
  ('movie',   'Movie Ticket -50%',   'Cineplex',       80,  'ticket'),
  ('tree',    'Plant a Tree',        'ForestNow',      150, 'leaf'),
  ('voucher', 'EGP 100 Eco Voucher', 'GreenMart',      250, 'gift');

-- Demo account for presentations. Its 145 points equal the sum of the seeded scans below.
-- Sign in with:  email demo@wastewise.local   password wastewise123
INSERT INTO users (id, name, email, password_hash, city, points) VALUES
  (1, 'Demo Student', 'demo@wastewise.local',
   'scrypt$Kkjjm/+/qXNy8KiK0lNSDg==$VM8G9zFHqzySGkOqdyh6N/KvWcjh22zSm8MbT9r03HGcKKorVcv+8dSqNcMY+bgseTbSoxtccjR+zG6lVJkFgQ==',
   'Cairo, Egypt', 145);

-- Support staff account: answers tickets in the Support inbox. Not on the leaderboard.
-- Sign in with:  email support@wastewise.local   password support123
INSERT INTO users (name, email, password_hash, city, points, role) VALUES
  ('WasteWise Support', 'support@wastewise.local',
   'scrypt$5mW6pVTI9Gd3q5H6XHzBZg==$/Ky5xpMN8U3UzLghjIqnm0kDxrq7Et33kvSavoXgMCIfEVZ4ytulVinVtW+rX9FEAZZTlMsVflwVmEyVhVXaJQ==',
   'Cairo, Egypt', 0, 'staff');

-- Sample players for the leaderboard (no email or password, so they can't sign in).

INSERT INTO users (name, city, points) VALUES
  ('TA Salma Maher',      'Cairo, Egypt', 3120),
  ('Abdelrahman Emad',    'Cairo, Egypt', 2480),
  ('Ahmed Samy',          'Cairo, Egypt', 2310),
  ('Abdelrahman Ibrahim', 'Cairo, Egypt', 2170),
  ('Yasmine Mohamed',     'Cairo, Egypt', 1890),
  ('Shahd Ahmed',         'Cairo, Egypt', 1760),
  ('Mohamed Ehab',        'Cairo, Egypt', 1620),
  ('John Shinoda',        'Cairo, Egypt', 1370),
  ('Ayman Sayed',         'Cairo, Egypt', 1110),
  ('Jana Khaled',         'Cairo, Egypt', 1020);

-- The demo account's scan history: 18 items, 145 points in total. Dates count back from first start.
INSERT INTO scans (id, user_id, item_key, item_name, material, size, points, confidence, length_cm, volume_ml, image_hash, created_at) VALUES
  ('seed-0',  1, 'aluminum-can-large',  'Aluminum Can (500ml)',         'metal',   'medium', 12, 0.95, 17, 500,  NULL, (unixepoch() - 1*86400)  * 1000),
  ('seed-1',  1, 'water-bottle-large',  'Plastic Water Bottle (1.5L)',  'plastic', 'large',  10, 0.93, 31, 1500, NULL, (unixepoch() - 2*86400)  * 1000),
  ('seed-2',  1, 'aluminum-can-small',  'Aluminum Can (330ml)',         'metal',   'small',  8,  0.94, 12, 330,  NULL, (unixepoch() - 3*86400)  * 1000),
  ('seed-3',  1, 'water-bottle-medium', 'Plastic Water Bottle (500ml / 600ml)', 'plastic', 'small',  5,  0.91, 19, 500,  NULL, (unixepoch() - 5*86400)  * 1000),
  ('seed-4',  1, 'tin-can',             'Tin / Steel Food Can',         'metal',   'medium', 10, 0.92, 11, 400,  NULL, (unixepoch() - 7*86400)  * 1000),
  ('seed-5',  1, 'soda-bottle-2l',      'Plastic Soda Bottle (2L)',     'plastic', 'large',  11, 0.96, 33, 2000, NULL, (unixepoch() - 9*86400)  * 1000),
  ('seed-6',  1, 'aluminum-can-small',  'Aluminum Can (330ml)',         'metal',   'small',  8,  0.93, 12, 330,  NULL, (unixepoch() - 11*86400) * 1000),
  ('seed-7',  1, 'water-bottle-small',  'Plastic Water Bottle (330ml)', 'plastic', 'small',  4,  0.89, 16, 330,  NULL, (unixepoch() - 13*86400) * 1000),
  ('seed-8',  1, 'aluminum-can-large',  'Aluminum Can (500ml)',         'metal',   'medium', 12, 0.94, 17, 500,  NULL, (unixepoch() - 16*86400) * 1000),
  ('seed-9',  1, 'water-bottle-medium', 'Plastic Water Bottle (500ml / 600ml)', 'plastic', 'small',  5,  0.90, 19, 500,  NULL, (unixepoch() - 19*86400) * 1000),
  ('seed-10', 1, 'plastic-bag',         'Plastic Bag',                  'plastic', 'medium', 4,  0.88, 40, 0,    NULL, (unixepoch() - 22*86400) * 1000),
  ('seed-11', 1, 'metal-bottle',        'Reusable Metal Bottle',        'metal',   'large',  15, 0.97, 24, 750,  NULL, (unixepoch() - 25*86400) * 1000),
  ('seed-12', 1, 'water-bottle-large',  'Plastic Water Bottle (1.5L)',  'plastic', 'large',  10, 0.92, 31, 1500, NULL, (unixepoch() - 28*86400) * 1000),
  ('seed-13', 1, 'tin-can',             'Tin / Steel Food Can',         'metal',   'medium', 10, 0.91, 11, 400,  NULL, (unixepoch() - 32*86400) * 1000),
  ('seed-14', 1, 'aluminum-can-small',  'Aluminum Can (330ml)',         'metal',   'small',  8,  0.93, 12, 330,  NULL, (unixepoch() - 36*86400) * 1000),
  ('seed-15', 1, 'paper',               'Paper / Cardboard',            'paper',   'small',  3,  0.87, 21, 0,    NULL, (unixepoch() - 41*86400) * 1000),
  ('seed-16', 1, 'water-bottle-small',  'Plastic Water Bottle (330ml)', 'plastic', 'small',  4,  0.89, 16, 330,  NULL, (unixepoch() - 46*86400) * 1000),
  ('seed-17', 1, 'plastic-container',   'Plastic Food Container',       'plastic', 'medium', 6,  0.90, 18, 750,  NULL, (unixepoch() - 55*86400) * 1000);

-- Help Center articles: database/help_articles.sql (loaded right after this file).
