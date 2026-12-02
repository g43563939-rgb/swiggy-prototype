-- ============================================================================
--  Swiggy prototype — seed data
--  Mirrors assets/js/data.js so the UI looks identical after switching to
--  Supabase. Run AFTER schema.sql.
-- ============================================================================

insert into public.restaurants
  (id, name, cuisines, category_ids, rating, rating_count, eta, distance, price_for_two, area, offer, offer_sub, veg, promoted, image_path, emoji)
values
  ('meghana','Meghana Foods',array['Biryani','Andhra','North Indian'],array['biryani','north-indian'],4.5,'12.4K','30–35 mins','2.8 km',350,'Indiranagar','50% OFF','UPTO ₹100',false,true,'restaurants/meghana-foods.jpg','🍛'),
  ('truffles','Truffles',array['Burger','American','Cafe'],array['burger','beverages'],4.6,'18.9K','20–25 mins','1.6 km',300,'Koramangala','BUY 1 GET 1','ON SELECT BURGERS',false,false,'restaurants/truffles.jpg','🍔'),
  ('rameshwaram','The Rameshwaram Cafe',array['South Indian','Beverages'],array['south-indian','beverages'],4.6,'22.1K','25–30 mins','3.4 km',250,'Indiranagar','FLAT ₹75 OFF','ABOVE ₹249',true,true,'restaurants/rameshwaram-cafe.jpg','🥘'),
  ('corner-house','Corner House Ice Cream',array['Ice Cream','Desserts'],array['desserts','ice-cream'],4.7,'9.3K','15–20 mins','1.1 km',200,'Jayanagar','30% OFF','UPTO ₹75',true,false,'restaurants/corner-house.jpg','🍨'),
  ('empire','Empire Restaurant',array['Biryani','North Indian','Mughlai'],array['biryani','north-indian'],4.2,'15.6K','30–35 mins','4.1 km',300,'Frazer Town','₹125 OFF','ABOVE ₹249',false,false,'restaurants/empire.jpg','🍢'),
  ('leon-grill','Leon Grill',array['Burger','Grills','Wraps'],array['burger','rolls','healthy'],4.3,'8.7K','25–30 mins','2.2 km',350,'HSR Layout','20% OFF','UPTO ₹100',false,false,'restaurants/leon-grill.jpg','🍗'),
  ('beijing-bites','Beijing Bites',array['Chinese','Asian'],array['chinese','momos'],4.1,'6.2K','30–35 mins','3.9 km',400,'Whitefield','FLAT 15% OFF','ON ALL ORDERS',false,false,'restaurants/beijing-bites.jpg','🥡'),
  ('naturals','Naturals Ice Cream',array['Ice Cream','Desserts'],array['desserts','ice-cream'],4.6,'11.2K','20–25 mins','2.7 km',180,'Koramangala','FREE DELIVERY','ON ORDERS ABOVE ₹199',true,false,'restaurants/naturals.jpg','🍦'),
  ('udupi-grand','Udupi Grand',array['South Indian','North Indian'],array['south-indian','north-indian','healthy'],4.4,'5.9K','25–30 mins','2.9 km',220,'Malleshwaram','₹50 OFF','ABOVE ₹199',true,false,'restaurants/udupi-grand.jpg','🍽️'),
  ('punjabi-rasoi','Punjabi Rasoi',array['North Indian','Punjabi'],array['north-indian','biryani'],4.3,'7.4K','30–35 mins','4.5 km',320,'Marathahalli','50% OFF','UPTO ₹120',false,false,'restaurants/punjabi-rasoi.jpg','🍲')
on conflict (id) do update set
  name = excluded.name, cuisines = excluded.cuisines, category_ids = excluded.category_ids,
  rating = excluded.rating, rating_count = excluded.rating_count, eta = excluded.eta,
  distance = excluded.distance, price_for_two = excluded.price_for_two, area = excluded.area,
  offer = excluded.offer, offer_sub = excluded.offer_sub, veg = excluded.veg,
  promoted = excluded.promoted, image_path = excluded.image_path, emoji = excluded.emoji;

insert into public.menu_items
  (id, restaurant_id, section, name, description, price, veg, rating, rating_count, emoji, image_path, bestseller, sort_order)
values
  ('meg-1','meghana','Biryani','Chicken Boneless Biryani','Fragrant basmati rice layered with tender boneless chicken, served with raita and mirchi ka salan.',349,false,4.6,'8.2K','🍗','dishes/meg-1.jpg',true,1),
  ('meg-2','meghana','Biryani','Chicken Dum Biryani','Slow-cooked dum biryani with bone-in chicken, saffron and whole spices.',299,false,4.5,'5.1K','🍛','dishes/meg-2.jpg',true,2),
  ('meg-3','meghana','Biryani','Mutton Biryani','Rich mutton biryani cooked on dum with aromatic spices and fried onions.',399,false,4.4,'1.8K','🥘','dishes/meg-3.jpg',false,3),
  ('meg-4','meghana','Biryani','Veg Dum Biryani','Seasonal vegetables and basmati rice slow-cooked with saffron and mint.',229,true,4.1,'920','🍚','dishes/meg-4.jpg',false,4),
  ('meg-5','meghana','Starters','Chicken 65','Crispy fried chicken tossed with curry leaves, red chilli and yoghurt.',259,false,4.5,'2.3K','🍗','dishes/meg-5.jpg',false,5),
  ('meg-6','meghana','Starters','Paneer 65','Golden fried paneer cubes with curry leaf and chilli tempering.',219,true,4.2,'640','🧆','dishes/meg-6.jpg',false,6),
  ('meg-7','meghana','Andhra Meals','Andhra Meal Box','Rice, sambar, rasam, poriyal, curd and appalam — a complete Andhra thali.',249,true,4.3,'1.1K','🍱','dishes/meg-7.jpg',false,7),
  ('meg-8','meghana','Andhra Meals','Curd Rice','Comforting curd rice tempered with mustard, ginger and curry leaves.',149,true,4.2,'480','🍚','dishes/meg-8.jpg',false,8),

  ('tru-1','truffles','Burgers','All American Cheese Burger','Double chicken patty, cheddar, lettuce, tomato and house burger sauce.',249,false,4.7,'6.4K','🍔','dishes/tru-1.jpg',true,1),
  ('tru-2','truffles','Burgers','Crunchy Chicken Burger','Buttermilk-fried chicken thigh with slaw and spicy mayo.',229,false,4.5,'4.2K','🍔','dishes/tru-2.jpg',false,2),
  ('tru-3','truffles','Burgers','Peri Peri Chicken Burger','Grilled chicken patty, peri peri dust and jalapeños.',259,false,4.4,'2.1K','🌶️','dishes/tru-3.jpg',false,3),
  ('tru-4','truffles','Burgers','Veg Cheese Burger','Crunchy veg patty, cheese slice and fresh veggies.',199,true,4.2,'1.3K','🥬','dishes/tru-4.jpg',false,4),
  ('tru-5','truffles','Sides','Peri Peri Fries','Crispy fries tossed in peri peri seasoning.',129,true,4.4,'2.7K','🍟','dishes/tru-5.jpg',true,5),
  ('tru-6','truffles','Sides','Chicken Wings (6 pc)','Sticky barbecue wings with a side of ranch dip.',249,false,4.5,'1.9K','🍗','dishes/tru-6.jpg',false,6),
  ('tru-7','truffles','Shakes & Coffee','Oreo Shake','Thick vanilla shake blended with Oreo crumble and whipped cream.',169,true,4.6,'3.1K','🥤','dishes/tru-7.jpg',false,7),
  ('tru-8','truffles','Shakes & Coffee','Cold Coffee','Chilled brewed coffee with milk and a hint of cocoa.',149,true,4.3,'1.2K','☕','dishes/tru-8.jpg',false,8),

  ('ram-1','rameshwaram','Idli & Dosa','Ghee Podi Idli','Mini idlis tossed in gunpowder podi and generous amounts of ghee.',149,true,4.7,'9.8K','🍥','dishes/ram-1.jpg',true,1),
  ('ram-2','rameshwaram','Idli & Dosa','Butter Masala Dosa','Crisp dosa with potato masala, butter and coconut chutney.',179,true,4.6,'7.2K','🥞','dishes/ram-2.jpg',true,2),
  ('ram-3','rameshwaram','Idli & Dosa','Plain Dosa','Thin, crisp rice crepe served with sambar and chutney.',99,true,4.4,'3.4K','🥞','dishes/ram-3.jpg',false,3),
  ('ram-4','rameshwaram','Idli & Dosa','Rava Idli','Steamed semolina idli with cashews and curry leaves.',129,true,4.3,'1.6K','🍥','dishes/ram-4.jpg',false,4),
  ('ram-5','rameshwaram','Beverages','Filter Coffee','Strong South Indian filter decoction with frothy milk.',59,true,4.7,'5.5K','☕','dishes/ram-5.jpg',true,5),
  ('ram-6','rameshwaram','Beverages','Badam Milk','Chilled almond milk with saffron and cardamom.',89,true,4.4,'1.1K','🥛','dishes/ram-6.jpg',false,6),

  ('cor-1','corner-house','Sundaes','Death By Chocolate','Legendary sundae with chocolate ice cream, fudge, nuts and a brownie.',199,true,4.8,'7.7K','🍫','dishes/cor-1.jpg',true,1),
  ('cor-2','corner-house','Sundaes','Hot Fudge Sundae','Vanilla ice cream drowned in warm chocolate fudge.',179,true,4.6,'2.4K','🍨','dishes/cor-2.jpg',false,2),
  ('cor-3','corner-house','Sundaes','Fruit Salad with Ice Cream','Seasonal fruit bowl topped with vanilla ice cream.',159,true,4.5,'1.5K','🍓','dishes/cor-3.jpg',false,3),
  ('cor-4','corner-house','Cones','Vanilla Cone','Classic vanilla scoop in a crisp waffle cone.',60,true,4.3,'860','🍦','dishes/cor-4.jpg',false,4),
  ('cor-5','corner-house','Cones','Choco Chip Cone','Vanilla ice cream loaded with chocolate chips.',80,true,4.5,'1.2K','🍦','dishes/cor-5.jpg',false,5),

  ('emp-1','empire','Biryani','Chicken Biryani','Late-night favourite biryani with juicy chicken and fragrant rice.',269,false,4.3,'6.8K','🍛','dishes/emp-1.jpg',true,1),
  ('emp-2','empire','Biryani','Egg Biryani','Spiced rice with boiled eggs and caramelised onions.',199,false,4,'1.4K','🥚','dishes/emp-2.jpg',false,2),
  ('emp-3','empire','Kebabs & Starters','Chicken Kabab','Char-grilled chicken kababs with mint chutney.',219,false,4.4,'2.9K','🍢','dishes/emp-3.jpg',true,3),
  ('emp-4','empire','Kebabs & Starters','Gobi Manchurian','Crispy cauliflower tossed in tangy Indo-Chinese sauce.',189,true,4.1,'1.1K','🥦','dishes/emp-4.jpg',false,4),
  ('emp-5','empire','Breads','Butter Naan','Soft tandoori naan brushed with butter.',49,true,4.2,'780','🫓','dishes/emp-5.jpg',false,5),
  ('emp-6','empire','Breads','Tandoori Roti','Whole wheat roti straight from the tandoor.',35,true,4,'410','🫓','dishes/emp-6.jpg',false,6),

  ('leo-1','leon-grill','Grills','Grilled Chicken Burger','Flame-grilled chicken patty with lettuce and smoky mayo.',259,false,4.4,'2.6K','🍔','dishes/leo-1.jpg',true,1),
  ('leo-2','leon-grill','Grills','Chicken Steak','Herb-marinated chicken steak with pepper sauce and veggies.',329,false,4.3,'1.2K','🥩','dishes/leo-2.jpg',false,2),
  ('leo-3','leon-grill','Grills','Peri Peri Chicken','Half chicken grilled with fiery peri peri marinade.',299,false,4.5,'1.9K','🌶️','dishes/leo-3.jpg',true,3),
  ('leo-4','leon-grill','Wraps','Chicken Shawarma Wrap','Pita wrap with shawarma chicken, garlic sauce and pickles.',219,false,4.2,'1.5K','🌯','dishes/leo-4.jpg',false,4),
  ('leo-5','leon-grill','Wraps','Veg Falafel Wrap','Crispy falafel, hummus and fresh salad in a warm wrap.',189,true,4,'620','🌯','dishes/leo-5.jpg',false,5),
  ('leo-6','leon-grill','Sides','Peri Peri Fries','Crispy fries with peri peri seasoning.',129,true,4.3,'1.8K','🍟','dishes/leo-6.jpg',false,6),

  ('bei-1','beijing-bites','Starters','Chilli Chicken','Indo-Chinese chilli chicken with capsicum and spring onion.',269,false,4.2,'2.1K','🍗','dishes/bei-1.jpg',true,1),
  ('bei-2','beijing-bites','Starters','Veg Spring Rolls','Crispy rolls stuffed with shredded vegetables.',179,true,4,'840','🥟','dishes/bei-2.jpg',false,2),
  ('bei-3','beijing-bites','Starters','Chicken Momos (8 pc)','Steamed dumplings with spicy red chutney.',199,false,4.3,'1.6K','🥟','dishes/bei-3.jpg',true,3),
  ('bei-4','beijing-bites','Mains','Schezwan Fried Rice','Wok-tossed rice with schezwan sauce and vegetables.',229,true,4.1,'1.3K','🍚','dishes/bei-4.jpg',false,4),
  ('bei-5','beijing-bites','Mains','Chicken Hakka Noodles','Stir-fried noodles with chicken and crunchy veggies.',219,false,4,'980','🍜','dishes/bei-5.jpg',false,5),
  ('bei-6','beijing-bites','Mains','Chilli Paneer','Paneer cubes in a spicy, glossy chilli sauce.',239,true,4.2,'760','🧆','dishes/bei-6.jpg',false,6),

  ('nat-1','naturals','Scoops','Tender Coconut','Fresh tender coconut scoops made with real fruit.',120,true,4.8,'5.6K','🥥','dishes/nat-1.jpg',true,1),
  ('nat-2','naturals','Scoops','Sitaphal','Seasonal custard apple ice cream, churned fresh.',130,true,4.7,'4.1K','🍨','dishes/nat-2.jpg',true,2),
  ('nat-3','naturals','Scoops','Mango','Alphonso mango scoops with no artificial flavouring.',120,true,4.6,'3.3K','🥭','dishes/nat-3.jpg',false,3),
  ('nat-4','naturals','Scoops','Jackfruit','Sweet jackfruit blended into creamy ice cream.',130,true,4.4,'980','🍈','dishes/nat-4.jpg',false,4),
  ('nat-5','naturals','Family Packs','Tender Coconut 500ml','Take-home tub of the crowd favourite.',349,true,4.7,'1.2K','🥥','dishes/nat-5.jpg',false,5),
  ('nat-6','naturals','Family Packs','Sitaphal 500ml','Family-size sitaphal tub.',379,true,4.6,'860','🍨','dishes/nat-6.jpg',false,6),

  ('udu-1','udupi-grand','Breakfast','Masala Dosa','Crisp dosa with spiced potato filling and chutneys.',109,true,4.5,'2.8K','🥞','dishes/udu-1.jpg',true,1),
  ('udu-2','udupi-grand','Breakfast','Set Dosa (3 pc)','Soft, spongy dosas served with saagu and chutney.',119,true,4.3,'1.4K','🥞','dishes/udu-2.jpg',false,2),
  ('udu-3','udupi-grand','Breakfast','Idli Vada','Two idlis and one medu vada with sambar.',89,true,4.2,'1.1K','🍥','dishes/udu-3.jpg',false,3),
  ('udu-4','udupi-grand','Breakfast','Pongal','Creamy rice and moong dal pongal with ghee and pepper.',99,true,4.3,'720','🍚','dishes/udu-4.jpg',false,4),
  ('udu-5','udupi-grand','Thali','South Indian Thali','Rice, sambar, rasam, poriyal, curd, papad and sweet.',199,true,4.4,'980','🍱','dishes/udu-5.jpg',true,5),
  ('udu-6','udupi-grand','Thali','North Indian Thali','Roti, rice, dal, paneer curry, salad and dessert.',229,true,4.1,'540','🍱','dishes/udu-6.jpg',false,6),

  ('pun-1','punjabi-rasoi','Curries','Butter Chicken','Tandoori chicken simmered in a silky tomato-butter gravy.',329,false,4.6,'3.9K','🍗','dishes/pun-1.jpg',true,1),
  ('pun-2','punjabi-rasoi','Curries','Dal Makhani','Black lentils slow-cooked overnight with butter and cream.',249,true,4.5,'2.2K','🍲','dishes/pun-2.jpg',true,2),
  ('pun-3','punjabi-rasoi','Curries','Paneer Butter Masala','Paneer cubes in a rich, creamy tomato gravy.',289,true,4.4,'1.7K','🧆','dishes/pun-3.jpg',false,3),
  ('pun-4','punjabi-rasoi','Breads & Rice','Butter Naan','Soft naan with a generous brush of butter.',55,true,4.3,'1.1K','🫓','dishes/pun-4.jpg',false,4),
  ('pun-5','punjabi-rasoi','Breads & Rice','Laccha Paratha','Flaky layered whole wheat paratha.',49,true,4.2,'640','🫓','dishes/pun-5.jpg',false,5),
  ('pun-6','punjabi-rasoi','Breads & Rice','Jeera Rice','Basmati rice tempered with cumin and ghee.',149,true,4.1,'520','🍚','dishes/pun-6.jpg',false,6)
on conflict (id) do update set
  section = excluded.section, name = excluded.name, description = excluded.description,
  price = excluded.price, veg = excluded.veg, rating = excluded.rating,
  rating_count = excluded.rating_count, emoji = excluded.emoji,
  image_path = excluded.image_path, bestseller = excluded.bestseller,
  sort_order = excluded.sort_order;

insert into public.instamart_items (id, name, unit, price, mrp, category, emoji, image_path, sort_order) values
  ('ins-1','Amul Taaza Toned Milk','500 ml',27,29,'dairy','🥛','instamart/amul-milk.jpg',1),
  ('ins-2','Britannia Brown Bread','400 g',45,50,'dairy','🍞','instamart/brown-bread.jpg',2),
  ('ins-3','Amul Butter','100 g',62,66,'dairy','🧈','instamart/amul-butter.jpg',3),
  ('ins-4','Farm Eggs','6 pcs',48,54,'dairy','🥚','instamart/eggs.jpg',4),
  ('ins-5','Maggi 2-Minute Noodles','70 g',14,15,'snacks','🍜','instamart/maggi.jpg',5),
  ('ins-6','Lay''s Classic Salted','52 g',20,20,'snacks','🥔','instamart/lays.jpg',6),
  ('ins-7','Coca-Cola','750 ml',40,45,'snacks','🥤','instamart/coca-cola.jpg',7),
  ('ins-8','Aashirvaad Atta','5 kg',279,320,'staples','🌾','instamart/atta.jpg',8),
  ('ins-9','Tata Salt','1 kg',28,30,'staples','🧂','instamart/tata-salt.jpg',9),
  ('ins-10','Fortune Sunflower Oil','1 L',139,160,'staples','🫒','instamart/sunflower-oil.jpg',10),
  ('ins-11','Bananas','6 pcs',60,72,'produce','🍌','instamart/bananas.jpg',11),
  ('ins-12','Tomatoes','500 g',35,42,'produce','🍅','instamart/tomatoes.jpg',12),
  ('ins-13','Onions','1 kg',39,48,'produce','🧅','instamart/onions.jpg',13),
  ('ins-14','Surf Excel Easy Wash','1 kg',129,145,'home','🧴','instamart/surf-excel.jpg',14),
  ('ins-15','Colgate Strong Teeth','100 g',65,72,'home','🪥','instamart/colgate.jpg',15)
on conflict (id) do update set
  name = excluded.name, unit = excluded.unit, price = excluded.price, mrp = excluded.mrp,
  category = excluded.category, emoji = excluded.emoji, image_path = excluded.image_path,
  sort_order = excluded.sort_order;

insert into public.dineout_places (id, name, cuisines, area, rating, price_for_two, offer, emoji, image_path, slots) values
  ('din-1','Toast & Tonic','Modern Indian · Bar','Indiranagar',4.6,1800,'Up to 25% off','🍸','dineout/toast-tonic.jpg',array['12:30 PM','1:00 PM','7:30 PM','8:00 PM','9:00 PM']),
  ('din-2','Byg Brewski Brewing Co.','Microbrewery · Continental','Hennur',4.5,2000,'Flat 20% off','🍺','dineout/byg-brewski.jpg',array['1:00 PM','6:30 PM','7:00 PM','8:30 PM']),
  ('din-3','Spice Terrace','North Indian · Rooftop','MG Road',4.4,2400,'Up to 30% off','🌶️','dineout/spice-terrace.jpg',array['12:00 PM','1:30 PM','7:00 PM','9:00 PM']),
  ('din-4','The Humming Tree','Cafe · Live Music','Indiranagar',4.3,1200,'Flat 15% off','🎶','dineout/humming-tree.jpg',array['11:30 AM','4:00 PM','6:30 PM','8:00 PM']),
  ('din-5','Coorg Cafe','Coastal · South Indian','Jayanagar',4.5,900,'Up to 20% off','☕','dineout/coorg-cafe.jpg',array['12:30 PM','2:00 PM','7:30 PM']),
  ('din-6','ZLB 23','Asian · Sushi','Whitefield',4.2,2200,'Flat 25% off','🍣','dineout/zlb-23.jpg',array['1:00 PM','7:00 PM','8:30 PM','9:30 PM'])
on conflict (id) do update set
  name = excluded.name, cuisines = excluded.cuisines, area = excluded.area,
  rating = excluded.rating, price_for_two = excluded.price_for_two, offer = excluded.offer,
  emoji = excluded.emoji, image_path = excluded.image_path, slots = excluded.slots;

insert into public.coupons (code, kind, value, max_discount, min_order, label) values
  ('WELCOME50','percent',0.5,120,199,'50% off up to ₹120'),
  ('SWIGGYIT','percent',0.2,100,299,'20% off up to ₹100'),
  ('FREEDEL','delivery',0,0,199,'Free delivery'),
  ('INSTA10','percent',0.1,60,149,'10% off up to ₹60')
on conflict (code) do update set
  kind = excluded.kind, value = excluded.value, max_discount = excluded.max_discount,
  min_order = excluded.min_order, label = excluded.label;
