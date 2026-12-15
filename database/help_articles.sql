-- Help Center articles (Contact page). The AI helper answers from these too.
-- Loaded into a fresh database after seed.sql, and by the upgrade to schema version 4.
-- question = the article's title, answer = its one-line summary, body = the full article.
-- In body: a blank line starts a new paragraph, "- " starts a bullet, "## " starts a heading.

DELETE FROM help_articles;

INSERT INTO help_articles (slug, category, position, question, answer, body) VALUES

-- ── Getting started ─────────────────────────────────────────────────────────────
('what-is-wastewise', 'getting-started', 1,
 'What is WasteWise?',
 'WasteWise rewards you for recycling: scan an item, earn points, and spend them on rewards from partners in Cairo.',
 'WasteWise is a recycling-rewards website made in Cairo. Every time you recycle a bottle, can, glass bottle or piece of paper, you scan it and earn points.

## How it works
- Scan: take a photo of one recyclable item on the Scan page.
- Confirm: the AI recognises the material and suggests items; you tap the one you have.
- Earn: the item''s points are added to your balance straight away.
- Spend: redeem your points on the Rewards page, for example a free coffee or a tree planted in your name.

Your Dashboard shows everything you have recycled, your achievements and the energy, water and landfill space you have saved. The Leaderboard shows how you compare with other recyclers in Cairo.'),

('create-account', 'getting-started', 2,
 'How do I create an account?',
 'Press Sign in, then Create an account, and enter your name, email and a password of at least 8 characters.',
 'Press Sign in at the top right, then Create an account.

- Name: 2 to 50 characters. This is the name shown on the leaderboard.
- Email: you sign in with it. Each email can have one account.
- Password: at least 8 characters.

## What you can do without an account
Guests can look at the Home, Leaderboard, Rewards, About and Contact pages, ask the AI helper and send a message to support. Scanning, the Dashboard and redeeming rewards need an account, because points belong to a person.'),

('works-offline', 'getting-started', 3,
 'Does WasteWise need the internet?',
 'No. The website, the scanner and the AI helper all run on this computer, so WasteWise works with no internet connection.',
 'No. WasteWise was built to work where there is no internet.

- The website and its database run on this computer.
- The scanner''s image-recognition model runs on this computer.
- The AI helper (a vision-language model called Qwen3-VL) runs on this computer too. It also double-checks scans the scanner is unsure about.

Nothing you type or photograph is sent anywhere else. Because there is no internet, nothing is emailed either: replies to your support tickets and your reward codes appear on the site.'),

-- ── Scanning ────────────────────────────────────────────────────────────────────
('how-to-scan', 'scanning', 1,
 'How do I scan an item?',
 'Open Scan, press Use camera (or Upload photo), photograph one item, then tap the item that matches from the suggestions.',
 'Open the Scan page (you need to be signed in).

- Press Use camera, or Upload photo if you already have a picture.
- Put one item in the middle of the frame and take the photo.
- The AI recognises the material (plastic, metal, glass, paper or cardboard) and lists the items it could be, most likely first.
- Tap the item you actually have. Its points are added to your balance.

## Tips for a good scan
- One item per photo.
- Good light and a plain background.
- Show the whole item, not just the label.'),

('why-pick-item', 'scanning', 2,
 'Why do I have to pick the item myself?',
 'The AI recognises the material, not the exact item or size, so it suggests items and you confirm the right one.',
 'The scanner''s AI was trained to recognise materials: plastic, metal, glass, paper, cardboard, and things that aren''t recyclable. It can''t tell a 330 ml bottle from a 500 ml one in a photo, and some materials look alike: a clear plastic bottle can look like glass.

When the scanner isn''t sure, a second AI (Qwen3-VL, the same model as the AI helper) looks at the photo too. It can read labels and brands, so it knows a Fury or Pepsi bottle is plastic even if it looks like glass. That takes a few extra seconds.

Even so, it never awards points on its own. It shows the items it thinks are most likely, including look-alike materials, and you tap the one you have.

Your choice also helps: the photo is saved with the item you picked, and the team uses these photos to train the AI again so it gets better over time.'),

('item-rejected', 'scanning', 3,
 'Why was my item rejected?',
 'Only items in the catalog earn points: plastic bottles, bags and containers, aluminium and tin cans, metal bottles, paper and glass bottles.',
 'Only items in the WasteWise catalog earn points. If the AI thinks the photo shows something that isn''t recyclable, it says so.

## What to try
- Make sure it''s a catalog item: plastic bottles, bags and food containers, aluminium and tin cans, reusable metal bottles, paper or cardboard, and glass bottles.
- Take a clearer photo of one item, in good light, on a plain background.
- If the AI is wrong, you can choose the item from the full list yourself.

Food waste, food-soiled paper, styrofoam, batteries and electronics are not accepted.'),

('same-photo-twice', 'scanning', 4,
 'Can I scan the same photo twice?',
 'You can, but the same photo only earns points once. A second scan shows the earlier result with 0 new points.',
 'Each photo can earn points only once. If you upload or capture exactly the same photo again, WasteWise shows the earlier result and adds 0 points.

This stops points being collected again and again for one item. To earn points for another item, take a new photo of that item.'),

('scan-expired', 'scanning', 5,
 'What does "This scan has expired" mean?',
 'After a scan, you have 10 minutes to pick the item. After that, scan the item again.',
 'When the AI suggests items, WasteWise keeps your photo waiting for your choice for 10 minutes. If you pick an item after that, you see "This scan has expired". Just scan the item again: nothing was lost and no points were taken.'),

('camera-not-working', 'scanning', 6,
 'The camera doesn''t work. What can I do?',
 'Allow the camera in your browser (camera icon in the address bar), or use Upload photo instead.',
 '- Allow the camera: click the camera or lock icon in the browser''s address bar and allow WasteWise to use it, then reload the page.
- Close other apps that use the camera (video calls, the Camera app).
- Use Upload photo: take the picture with any camera and upload the file. Scanning works the same way.

Browsers only allow the camera on secure addresses. On the computer running WasteWise (localhost) it works; from a phone on the same Wi-Fi it needs HTTPS.'),

('does-it-measure', 'scanning', 7,
 'Does the scanner measure the size of my item?',
 'No. The length and volume shown after a scan are typical values for the item you picked, not measurements from the photo.',
 'No. The scanner recognises what an item is made of; it doesn''t measure it, and the size of the photo makes no difference.

The "typical length" and "typical volume" shown after a scan come from the catalog, for the item you picked. For example, every 500 ml plastic water bottle shows the same values.'),

-- ── Points & rewards ────────────────────────────────────────────────────────────
('points-per-item', 'points-rewards', 1,
 'How many points does each item earn?',
 'From 3 points for paper or cardboard up to 15 for a reusable metal bottle. Metal earns the most.',
 'Every item in the catalog has a fixed number of points:

- Reusable Metal Bottle: 15 points
- Aluminium Can (500 ml): 12 points
- Plastic Soda Bottle (2 L): 11 points
- Plastic Water Bottle (1.5 L): 10 points
- Tin / Steel Food Can: 10 points
- Glass Bottle: 9 points
- Aluminium Can (330 ml): 8 points
- Plastic Food Container: 6 points
- Plastic Water Bottle (500 or 600 ml — the usual size in Egypt): 5 points
- Plastic Water Bottle (330 ml): 4 points
- Plastic Bag: 4 points
- Paper / Cardboard: 3 points'),

('metal-earns-more', 'points-rewards', 2,
 'Why do metal items earn more?',
 'Metal is more valuable to recycle, so metal items earn about twice the points of plastic.',
 'Recycling metal saves the most energy and raw material: making a can from recycled aluminium uses about 95% less energy than making it new. Metal is also worth the most to recyclers. That''s why metal items earn about twice the points of plastic items of a similar size.'),

('redeem-reward', 'points-rewards', 3,
 'How do I redeem a reward?',
 'Open Rewards and press Redeem on a reward you have enough points for. You get a code, and you can redeem the same reward again whenever you have enough points.',
 '- Open the Rewards page while signed in.
- Rewards you have enough points for show a Redeem button.
- Press Redeem: the points are taken from your balance and you get a code like WW-1A2B3C.
- Show the code to the partner to collect your reward. Every code is kept under My rewards (the tab on the Rewards page, or your account menu).

You can redeem the same reward as many times as you like, as long as you have enough points each time; the Rewards page shows how many times you have redeemed it, and **My rewards** keeps every code. Redeeming lowers your points balance, so it can also change your place on the leaderboard.'),

('rewards-list', 'points-rewards', 4,
 'Which rewards can I get?',
 'Six rewards from 50 to 250 points, from a free coffee to an EGP 100 eco voucher.',
 '- Free Coffee from GreenBean Café: 50 points
- Movie Ticket -50% from Cineplex: 80 points
- Eco Tote Bag from EcoStore: 120 points
- Plant a Tree with ForestNow: 150 points
- Bike Rental Day from CityBike Cairo: 200 points
- EGP 100 Eco Voucher from GreenMart: 250 points

On the Rewards page, the ones you can afford now have a Redeem button. To find out how many more points you need for one, ask the AI helper.'),

('how-rank-works', 'points-rewards', 5,
 'How is my rank decided?',
 'The leaderboard ranks everyone in Cairo by their current points balance.',
 'The leaderboard ranks every recycler by their current points balance, highest first. Your own row is highlighted when you are signed in.

Because it uses your current balance, redeeming a reward lowers your points and can move you down. Support staff accounts are not on the leaderboard.'),

('achievements', 'points-rewards', 6,
 'How do achievements work?',
 'Achievements unlock on your Dashboard as you recycle: your first scan, then 10, 25 and 50 scans, and 100 points earned.',
 'Your Dashboard shows five achievements:

- First Snap: scan your first item.
- Eco Starter: 10 successful scans.
- Recycler: 25 successful scans.
- Eco Veteran: 50 successful scans.
- Planet Saver: earn 100 points.

They unlock automatically. They are badges only; they don''t add points.'),

('impact-numbers', 'points-rewards', 7,
 'How is the energy I saved calculated?',
 'Each item''s typical weight is multiplied by published savings per kilogram for its material: about 49.5 kWh for aluminium, 5.8 kWh for plastic, 4.1 kWh for paper.',
 'Making things from recycled material takes much less energy than making them new. For every item you recycle, the Dashboard multiplies the item''s typical empty weight by the energy saved per kilogram of its material.

## Savings per kilogram
- Aluminium: about 49.5 kWh (International Aluminium Institute: recycled aluminium needs 95% less energy).
- Steel (tin cans, metal bottles): about 3.3 kWh (EPA: recycling steel saves 60–74% of the energy).
- Plastic: about 5.8 kWh (5,774 kWh per tonne, the most widely published figure).
- Paper and cardboard: about 4.1 kWh, plus 29 litres of water (EPA: 7,000 gallons of water per ton of paper).
- Glass: about 0.35 kWh (recycled glass melts with about 25% less energy).

## Typical weights
A 500 ml plastic bottle weighs about 12 g, a 330 ml can about 13 g, a steel food can about 50 g, a glass bottle about 300 g and a small box about 100 g. So one aluminium can saves about 0.6 kWh — enough for a 10 W LED bulb for about 60 hours.

## The comparisons
- LED hours assume a 10 W LED bulb, so 1 kWh is 100 hours of light.
- Shower minutes assume about 8 litres per minute (an average 8-minute shower uses about 65 litres). Water is counted for paper only.
- "Kept out of landfill" is the total weight of your items, compared with empty 500 ml plastic bottles (12 g each).

These are estimates based on averages, not measurements of your own items.'),

-- ── Your account ────────────────────────────────────────────────────────────────
('cant-sign-in', 'account', 1,
 'I can''t sign in. What should I do?',
 'Check your email and password. After 10 wrong tries in 15 minutes, sign-in is paused for that email; wait 15 minutes and try again.',
 '- Check the email address for typos, and that Caps Lock is off.
- After 10 wrong passwords for the same email within 15 minutes, signing in is paused for that email. Wait 15 minutes and try again.
- You stay signed in for 7 days on the same browser, unless you sign out.

There is no password-reset email, because WasteWise works without internet. If you have forgotten your password, send a message from the Contact page and the support team will help.'),

('account-safety', 'account', 2,
 'Is my account safe?',
 'Yes. Passwords are stored only as secure hashes, your points live on the server, and nothing is sent over the internet.',
 '- Your password is never stored as it is: only a secure scrypt hash is kept.
- Points are kept on the server. They can''t be changed from the browser; only scanning and redeeming change them.
- Your sign-in session is kept in a protected cookie and ends after 7 days or when you sign out.
- WasteWise runs on this computer and sends nothing over the internet.'),

-- ── Recycling tips ──────────────────────────────────────────────────────────────
('prepare-items', 'recycling', 1,
 'How should I prepare items before recycling?',
 'Empty, rinse and dry bottles and cans, flatten cardboard, and keep food off paper.',
 '- Empty bottles and cans completely, give them a quick rinse and let them dry.
- Flatten cardboard boxes to save space.
- Keep paper and cardboard clean and dry: food-soiled paper, like the greasy part of a pizza box, can''t be recycled.
- Scan each item on its own, then put it in the right recycling bin.'),

('not-accepted', 'recycling', 2,
 'What can''t I recycle with WasteWise?',
 'Food waste, food-soiled paper, styrofoam, batteries, electronics, ceramics and broken glass are not accepted.',
 'WasteWise only accepts the items in its catalog. These are not accepted and earn no points:

- Food waste, and paper or cardboard soiled with food or grease
- Styrofoam (polystyrene) cups and trays
- Batteries and electronics: take them to a special collection point, never the normal bin
- Ceramics, mirrors and broken glass
- Mixed-material packaging such as crisp packets and drink cartons'),

('why-recycle', 'recycling', 3,
 'Why does recycling matter?',
 'Recycling saves energy and raw materials and keeps waste out of landfill. Recycled aluminium uses about 95% less energy than new.',
 'Recycling turns used materials into new products instead of making them from scratch.

- Aluminium can be recycled again and again; a recycled can uses about 95% less energy than a new one.
- Glass can be recycled endlessly without losing quality.
- Recycled plastic and paper save oil, trees and water.

Every item recycled is also one less item in a landfill or on the street.'),

-- ── Tickets & support ───────────────────────────────────────────────────────────
('support-tickets', 'support', 1,
 'How do support tickets work?',
 'Send a message from the Contact page: you get a ticket number and an instant answer, and the team''s reply appears under My tickets.',
 '- Fill in the form at the bottom of the Contact page and send it.
- You get a ticket number straight away, and an instant answer if a help article matches your question.
- The support team replies on the site. Signed-in users see a number badge on the message icon at the top when a reply arrives, and find the conversation under My tickets.
- You can reply to continue the conversation, or close the ticket when you''re done.

Sent a message as a guest? Create an account or sign in with the same email to see the reply.'),

('ai-helper', 'support', 2,
 'What is the AI helper?',
 'A chat assistant that answers from these help articles and your own account data. It runs on this computer and can''t change your points.',
 'The AI helper is the chat bubble at the bottom right of every page. It uses Qwen3-VL, a vision-language model that runs on this computer, so it works without internet. It understands English and Arabic.

- It answers from the WasteWise help articles, the item and reward lists, and, when you are signed in, your own points and rank.
- It shows which help article its answer came from, so you can read more.
- It can''t scan, redeem or change points.

Like any AI it can make mistakes. If an answer looks wrong, check the article it links to, or send a message to the support team.');
