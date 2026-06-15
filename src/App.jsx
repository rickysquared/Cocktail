import { useState, useMemo, useRef, useEffect, useCallback } from "react";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// CONSTANTS & CONFIG
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// Auth helpers
// No pre-seeded super admin — the first account ever registered becomes superadmin automatically.

const C = {
  navyDark: "#0d1b27", navy: "#152433", navyMid: "#1a2d3f", navyLight: "#1f3347",
  accent: "#4a9eca", accentDim: "rgba(74,158,202,0.14)", accentGlow: "rgba(74,158,202,0.3)",
  white: "#ffffff", text: "#cddae8", muted: "#5e7d96", mutedLight: "#8aaabb",
  border: "rgba(255,255,255,0.07)", borderHover: "rgba(255,255,255,0.14)",
  card: "rgba(255,255,255,0.035)", cardHover: "rgba(255,255,255,0.07)",
  green: "#30d158", red: "#ff453a", gold: "#ffd60a", orange: "#ff9f0a",
};

const SUPERADMIN_EMAIL = "ric.oliveira.sousa@gmail.com";

// Default role permissions — superadmin can customise and create new roles
const DEFAULT_ROLES = {
  superadmin: {
    label: "Super Admin",
    protected: true,
    permissions: {
      page_cocktails: true, page_batch: true, page_quiz: true, page_admin: true,
      cocktails_view: true, cocktails_add: true, cocktails_delete: true,
      batch_view: true, quiz_view: true, quiz_leaderboard: true,
      admin_whitelist: true, admin_roles: true, admin_branding: true,
    }
  },
  admin: {
    label: "Admin",
    protected: true,
    permissions: {
      page_cocktails: true, page_batch: true, page_quiz: true, page_admin: true,
      cocktails_view: true, cocktails_add: true, cocktails_delete: true,
      batch_view: true, quiz_view: true, quiz_leaderboard: true,
      admin_whitelist: true, admin_roles: false, admin_branding: true,
    }
  },
  bartender: {
    label: "Bartender",
    protected: false,
    permissions: {
      page_cocktails: true, page_batch: true, page_quiz: true, page_admin: false,
      cocktails_view: true, cocktails_add: false, cocktails_delete: false,
      batch_view: true, quiz_view: true, quiz_leaderboard: true,
      admin_whitelist: false, admin_roles: false, admin_branding: false,
    }
  },
  staff: {
    label: "Staff",
    protected: false,
    permissions: {
      page_cocktails: true, page_batch: false, page_quiz: true, page_admin: false,
      cocktails_view: true, cocktails_add: false, cocktails_delete: false,
      batch_view: false, quiz_view: true, quiz_leaderboard: true,
      admin_whitelist: false, admin_roles: false, admin_branding: false,
    }
  },
};

const PERMISSION_LABELS = {
  page_cocktails: { label: "Cocktails Page", group: "Pages" },
  page_batch: { label: "Batch Calculator Page", group: "Pages" },
  page_quiz: { label: "Intelligence/Quiz Page", group: "Pages" },
  page_admin: { label: "Admin Panel Page", group: "Pages" },
  cocktails_view: { label: "View Cocktail Details", group: "Cocktails" },
  cocktails_add: { label: "Add Custom Cocktails", group: "Cocktails" },
  cocktails_delete: { label: "Delete Cocktails", group: "Cocktails" },
  batch_view: { label: "Use Batch Calculator", group: "Batch" },
  quiz_view: { label: "Take Quiz", group: "Quiz" },
  quiz_leaderboard: { label: "View Leaderboard", group: "Quiz" },
  admin_whitelist: { label: "Manage Users (Whitelist)", group: "Admin" },
  admin_roles: { label: "Manage Roles & Permissions", group: "Admin" },
  admin_branding: { label: "Edit Branding", group: "Admin" },
};

function getRoles() { return ls.get("waves_roles", DEFAULT_ROLES); }
function hasPermission(user, permission) {
  if (!user) return false;
  const roles = getRoles();
  const roleDef = roles[user.role];
  if (!roleDef) return false;
  return !!roleDef.permissions[permission];
}


const INITIAL_COCKTAILS = [
  // ── VODKA ──────────────────────────────────────────────────────
  { id:1, name:"Espresso Martini", spirit:"Vodka", category:"Martini", profile:["Bold","Bitter","Rich"], glass:"Martini", garnish:"3 coffee beans", ingredients:["50ml vodka","30ml fresh espresso","20ml coffee liqueur (Kahlúa)","10ml simple syrup"], steps:["Brew a fresh espresso and allow to cool slightly.","Add vodka, espresso, coffee liqueur and syrup to a shaker with plenty of ice.","Shake vigorously for 15 seconds until very frothy.","Double-strain into a chilled martini glass.","Garnish with 3 coffee beans."], description:"Created by Dick Bradsell in London in 1983 — a velvety caffeinated classic with a legendary crema top." },
  { id:2, name:"Cosmopolitan", spirit:"Vodka", category:"Martini", profile:["Fruity","Tart","Elegant"], glass:"Martini", garnish:"Flamed orange twist", ingredients:["40ml citrus vodka","15ml Cointreau","30ml cranberry juice","15ml fresh lime juice"], steps:["Combine all ingredients in a shaker filled with ice.","Shake hard until well chilled.","Fine-strain into a chilled martini glass.","Garnish with a flamed orange twist."], description:"Popularised in the 1990s and immortalised by Sex and the City — a sophisticated blush-pink classic." },
  { id:3, name:"Moscow Mule", spirit:"Vodka", category:"Highball", profile:["Refreshing","Spicy","Citrusy"], glass:"Copper Mug", garnish:"Lime wedge & mint sprig", ingredients:["50ml vodka","120ml ginger beer","15ml fresh lime juice","Lime wedge to garnish"], steps:["Fill a copper mug with ice cubes.","Add vodka and lime juice.","Top with ginger beer and stir gently.","Garnish with a lime wedge and fresh mint."], description:"Born in 1941 at the Cock 'n' Bull bar in Hollywood — refreshing, spicy, and served in its iconic copper mug." },
  { id:4, name:"Vodka Martini", spirit:"Vodka", category:"Martini", profile:["Boozy","Classic","Elegant"], glass:"Martini", garnish:"Lemon twist or olive", ingredients:["60ml vodka","10ml dry vermouth","Lemon twist or green olive"], steps:["Add vodka and vermouth to a mixing glass filled with ice.","Stir for 30 seconds until well chilled and diluted.","Strain into a chilled martini glass.","Garnish with a lemon twist or olive."], description:"Shaken or stirred — the iconic Bond order. Clean, cold and effortlessly sophisticated." },
  { id:5, name:"Sex on the Beach", spirit:"Vodka", category:"Highball", profile:["Fruity","Sweet","Tropical"], glass:"Highball", garnish:"Orange slice & cherry", ingredients:["40ml vodka","20ml peach schnapps","40ml orange juice","40ml cranberry juice"], steps:["Fill a highball glass with ice.","Add vodka and peach schnapps.","Pour in orange juice and cranberry juice.","Stir gently and garnish with orange slice and cherry."], description:"A global crowd-pleaser from the 1980s — fruity, vivid and unapologetically fun." },
  { id:6, name:"Black Russian", spirit:"Vodka", category:"Stirred", profile:["Bold","Bitter","Rich"], glass:"Old Fashioned", garnish:"None", ingredients:["50ml vodka","25ml coffee liqueur (Kahlúa)"], steps:["Fill an old fashioned glass with ice cubes.","Add vodka then coffee liqueur.","Stir briefly to combine.","Serve as is — no garnish needed."], description:"Created in Brussels in 1949 — a simple, bold two-ingredient classic that paved the way for the White Russian." },

  // ── GIN ────────────────────────────────────────────────────────
  { id:7, name:"Negroni", spirit:"Gin", category:"Stirred", profile:["Bitter","Bold","Complex"], glass:"Old Fashioned", garnish:"Orange peel", ingredients:["30ml gin","30ml sweet vermouth","30ml Campari"], steps:["Add all ingredients to a mixing glass with ice.","Stir for 30 seconds until chilled and diluted.","Strain over a large ice cube in a rocks glass.","Express an orange peel over the glass and use as garnish."], description:"Invented in Florence in 1919 by Count Negroni — a perfectly equal three-way of bittersweet brilliance." },
  { id:8, name:"Gin & Tonic", spirit:"Gin", category:"Highball", profile:["Refreshing","Floral","Light"], glass:"Copa / Balloon", garnish:"Lime wedge & cucumber", ingredients:["50ml premium gin","150ml quality tonic water","Cucumber slices","Lime wedge"], steps:["Fill a large copa glass with ice.","Pour gin over the ice.","Add a squeeze of lime and cucumber slices.","Top with tonic water, pouring gently down the side.","Stir once and garnish."], description:"Born out of the British Empire's need for quinine — gin's most enduring and beloved serve worldwide." },
  { id:9, name:"Tom Collins", spirit:"Gin", category:"Highball", profile:["Citrusy","Refreshing","Effervescent"], glass:"Collins", garnish:"Lemon slice & cherry", ingredients:["45ml London Dry gin","30ml fresh lemon juice","15ml simple syrup","Soda water to top"], steps:["Combine gin, lemon juice and syrup in a shaker with ice.","Shake and strain into a tall glass over fresh ice.","Top with soda water.","Garnish with a lemon slice and maraschino cherry."], description:"A 19th-century British classic — tall, fizzy and refreshingly tart." },
  { id:10, name:"Martini", spirit:"Gin", category:"Martini", profile:["Boozy","Classic","Elegant"], glass:"Martini", garnish:"Lemon twist or olive", ingredients:["60ml London Dry gin","10ml dry vermouth","Lemon twist or green olive"], steps:["Add gin and vermouth to a mixing glass with ice.","Stir for 30 seconds until very cold and properly diluted.","Strain into a chilled martini glass.","Garnish with a lemon twist or a green olive."], description:"The original cocktail sophisticate — the gin martini has shaped bar culture for over a century." },
  { id:11, name:"Gimlet", spirit:"Gin", category:"Martini", profile:["Tart","Citrusy","Classic"], glass:"Coupe", garnish:"Lime wheel", ingredients:["60ml gin","22ml fresh lime juice","15ml simple syrup"], steps:["Combine all ingredients in a shaker with ice.","Shake well until chilled.","Fine-strain into a chilled coupe.","Garnish with a lime wheel."], description:"A Royal Navy classic dating to the 1800s — sharp, clean and supremely elegant." },
  { id:12, name:"Singapore Sling", spirit:"Gin", category:"Sour", profile:["Fruity","Complex","Refreshing"], glass:"Hurricane or Sling", garnish:"Pineapple slice & cherry", ingredients:["30ml gin","15ml Cherry Heering","7.5ml Cointreau","7.5ml Bénédictine","60ml pineapple juice","15ml fresh lime juice","10ml grenadine","Dash Angostura bitters"], steps:["Add all ingredients to a shaker with ice.","Shake well.","Strain into a tall glass over ice.","Garnish with pineapple and a cherry."], description:"Created at the Raffles Hotel in Singapore around 1915 — a complex, fruity icon of cocktail history." },

  // ── RUM ────────────────────────────────────────────────────────
  { id:13, name:"Mojito", spirit:"Rum", category:"Highball", profile:["Refreshing","Minty","Citrusy"], glass:"Highball", garnish:"Mint sprig & lime wheel", ingredients:["50ml white rum","30ml fresh lime juice","2 tsp white sugar","8–10 fresh mint leaves","Soda water to top"], steps:["Gently muddle mint with sugar in a glass — bruise, don't shred.","Fill the glass with crushed ice.","Add rum and lime juice, stir well.","Top with soda water.","Garnish generously with fresh mint and a lime wheel."], description:"Cuba's national cocktail — beloved worldwide for its aromatic freshness and irresistible balance." },
  { id:14, name:"Daiquiri", spirit:"Rum", category:"Sour", profile:["Tart","Refreshing","Classic"], glass:"Coupe", garnish:"Lime wheel", ingredients:["60ml white rum","25ml fresh lime juice","15ml simple syrup"], steps:["Add all ingredients to a shaker with ice.","Shake hard for 10–12 seconds.","Fine-strain into a chilled coupe glass.","Garnish with a lime wheel."], description:"Named after a beach near Santiago de Cuba — the Daiquiri is one of the most perfect cocktails ever conceived." },
  { id:15, name:"Dark & Stormy", spirit:"Rum", category:"Highball", profile:["Spicy","Bold","Warming"], glass:"Highball", garnish:"Lime wedge", ingredients:["60ml dark rum (Goslings)","120ml ginger beer","15ml fresh lime juice"], steps:["Fill a highball glass with ice.","Pour in lime juice and ginger beer.","Float dark rum on top by pouring slowly over the back of a spoon.","Garnish with a lime wedge — do not stir."], description:"Bermuda's national cocktail — dark rum dramatically floated over spicy ginger beer for maximum effect." },
  { id:16, name:"Piña Colada", spirit:"Rum", category:"Frozen / Blended", profile:["Tropical","Sweet","Creamy"], glass:"Hurricane", garnish:"Pineapple wedge & cherry", ingredients:["60ml white rum","60ml coconut cream","120ml pineapple juice","1 cup crushed ice"], steps:["Add all ingredients to a blender with crushed ice.","Blend until completely smooth.","Pour into a hurricane glass.","Garnish with a pineapple wedge and cherry."], description:"The official drink of Puerto Rico since 1978 — tropical, creamy and irresistibly indulgent." },
  { id:17, name:"Mai Tai", spirit:"Rum", category:"Sour", profile:["Tropical","Fruity","Complex"], glass:"Old Fashioned or Tiki", garnish:"Mint sprig & lime shell", ingredients:["40ml aged rum","20ml dark rum","15ml fresh lime juice","15ml orange curaçao","10ml orgeat syrup","10ml simple syrup"], steps:["Add aged rum, lime juice, curaçao, orgeat and syrup to a shaker with ice.","Shake well.","Strain into a glass over crushed ice.","Float dark rum on top.","Garnish with mint and a spent lime shell."], description:"Created by Trader Vic in Oakland in 1944 — the definitive tiki cocktail and a passport to the tropics." },
  { id:18, name:"Rum Old Fashioned", spirit:"Rum", category:"Stirred", profile:["Boozy","Warm","Rich"], glass:"Old Fashioned", garnish:"Orange peel", ingredients:["60ml aged rum","5ml simple syrup","2 dashes Angostura bitters","1 dash orange bitters"], steps:["Add syrup and bitters to a mixing glass.","Add rum and fill with ice.","Stir for 20–25 seconds until chilled.","Strain over a large ice cube.","Express an orange peel and use as garnish."], description:"The classic format applied to aged rum — rich, warming and deeply satisfying." },

  // ── WHISKEY ────────────────────────────────────────────────────
  { id:19, name:"Old Fashioned", spirit:"Whiskey", category:"Stirred", profile:["Boozy","Warm","Classic"], glass:"Old Fashioned", garnish:"Orange peel & cherry", ingredients:["60ml bourbon or rye","1 sugar cube","2–3 dashes Angostura bitters","Dash of water"], steps:["Place sugar cube in glass and saturate with bitters and a dash of water.","Muddle until dissolved.","Add whiskey and a large ice cube.","Stir gently for 20 seconds.","Express orange peel over glass and garnish."], description:"Arguably the world's first cocktail — a simple, perfect serve that has anchored bar menus since the 1880s." },
  { id:20, name:"Manhattan", spirit:"Whiskey", category:"Stirred", profile:["Bold","Bitter","Rich"], glass:"Coupe", garnish:"Maraschino cherry", ingredients:["60ml rye or bourbon","30ml sweet vermouth","2 dashes Angostura bitters"], steps:["Combine all ingredients in a mixing glass with ice.","Stir for 30 seconds.","Strain into a chilled coupe or martini glass.","Garnish with a maraschino cherry."], description:"Created in New York in the 1870s — whiskey at its most refined and cocktail history at its finest." },
  { id:21, name:"Whiskey Sour", spirit:"Whiskey", category:"Sour", profile:["Tart","Smooth","Balanced"], glass:"Coupe or Rocks", garnish:"Maraschino cherry & orange slice", ingredients:["50ml bourbon","25ml fresh lemon juice","20ml simple syrup","1 egg white (optional)"], steps:["If using egg white, dry shake all ingredients first.","Add ice and shake again vigorously.","Strain into a coupe or over ice in a rocks glass.","Garnish with a cherry and orange slice."], description:"One of the world's best-selling cocktails — silky, citrus-forward and endlessly crowd-pleasing." },
  { id:22, name:"Penicillin", spirit:"Whiskey", category:"Sour", profile:["Smoky","Tart","Complex"], glass:"Old Fashioned", garnish:"Candied ginger", ingredients:["60ml blended Scotch whisky","22ml fresh lemon juice","22ml honey-ginger syrup","7.5ml Islay single malt (float)"], steps:["Add Scotch, lemon juice and honey-ginger syrup to a shaker with ice.","Shake well.","Strain over a large ice cube in a rocks glass.","Float Islay Scotch on top.","Garnish with a piece of candied ginger."], description:"Invented by Sam Ross in New York in 2005 — a modern classic that already belongs in the canon." },
  { id:23, name:"Rob Roy", spirit:"Whiskey", category:"Stirred", profile:["Bold","Bitter","Elegant"], glass:"Coupe", garnish:"Maraschino cherry", ingredients:["60ml Scotch whisky","30ml sweet vermouth","2 dashes Angostura bitters"], steps:["Combine all ingredients in a mixing glass with ice.","Stir for 30 seconds.","Strain into a chilled coupe.","Garnish with a maraschino cherry."], description:"A Manhattan made with Scotch — sophisticated, smoky and deeply satisfying." },
  { id:24, name:"Mint Julep", spirit:"Whiskey", category:"Highball", profile:["Minty","Boozy","Refreshing"], glass:"Julep Cup", garnish:"Mint bouquet & powdered sugar", ingredients:["60ml bourbon","10ml simple syrup","8–10 fresh mint leaves","Crushed ice"], steps:["Gently muddle mint with syrup in a julep cup.","Pack the cup tightly with crushed ice.","Pour bourbon over the ice.","Stir until the outside of the cup frosts.","Add more ice and garnish with a generous mint bouquet."], description:"The signature drink of the Kentucky Derby since 1938 — a Southern American icon of elegance." },

  // ── TEQUILA ────────────────────────────────────────────────────
  { id:25, name:"Margarita", spirit:"Tequila", category:"Sour", profile:["Citrusy","Tart","Refreshing"], glass:"Margarita or Coupe", garnish:"Salt rim & lime wheel", ingredients:["50ml blanco tequila","25ml Cointreau","25ml fresh lime juice","Salt for rim"], steps:["Rub a lime wedge around the rim and dip in salt.","Add tequila, Cointreau and lime juice to a shaker with ice.","Shake vigorously.","Strain into glass over ice or straight up.","Garnish with a lime wheel."], description:"Mexico's greatest cocktail export — the world's most ordered cocktail for decades running." },
  { id:26, name:"Paloma", spirit:"Tequila", category:"Highball", profile:["Refreshing","Fruity","Light"], glass:"Highball", garnish:"Salt rim & grapefruit wedge", ingredients:["50ml blanco tequila","120ml grapefruit soda (Jarritos)","15ml fresh lime juice","Pinch of salt"], steps:["Salt the rim of a highball glass.","Fill with ice.","Add tequila, lime juice and a pinch of salt.","Top with grapefruit soda and stir gently.","Garnish with a grapefruit wedge."], description:"Mexico's most popular tequila cocktail at home — refreshing, simple and utterly sessionable." },
  { id:27, name:"Tequila Sunrise", spirit:"Tequila", category:"Highball", profile:["Fruity","Sweet","Tropical"], glass:"Highball", garnish:"Orange slice & cherry", ingredients:["50ml tequila","90ml fresh orange juice","15ml grenadine"], steps:["Fill a highball glass with ice.","Add tequila and pour in orange juice.","Slowly pour grenadine down the inside of the glass — do not stir.","It will sink and create the sunrise gradient.","Garnish with orange slice and cherry."], description:"Made famous by The Rolling Stones' 1972 tour — a vivid, sunrise-coloured worldwide classic." },
  { id:28, name:"Tommy's Margarita", spirit:"Tequila", category:"Sour", profile:["Citrusy","Earthy","Refreshing"], glass:"Rocks", garnish:"Lime wheel", ingredients:["60ml 100% agave tequila","30ml fresh lime juice","15ml agave nectar"], steps:["Add all ingredients to a shaker with ice.","Shake well.","Strain over ice in a rocks glass.","Garnish with a lime wheel."], description:"Created by Julio Bermejo at Tommy's Mexican Restaurant in San Francisco — now recognised by the IBA as a modern classic." },

  // ── BRANDY / COGNAC ────────────────────────────────────────────
  { id:29, name:"Sidecar", spirit:"Brandy", category:"Sour", profile:["Citrusy","Tart","Elegant"], glass:"Coupe", garnish:"Sugared rim & orange twist", ingredients:["50ml Cognac","20ml Cointreau","20ml fresh lemon juice","Sugar for rim"], steps:["Dip the rim of a coupe in sugar.","Add Cognac, Cointreau and lemon juice to a shaker with ice.","Shake well.","Fine-strain into the prepared coupe.","Garnish with an orange twist."], description:"A Prohibition-era classic originating in Paris — elegant, tart and unashamedly sophisticated." },
  { id:30, name:"Brandy Alexander", spirit:"Brandy", category:"Martini", profile:["Creamy","Rich","Sweet"], glass:"Coupe", garnish:"Freshly grated nutmeg", ingredients:["30ml Cognac","30ml crème de cacao (dark)","30ml fresh cream"], steps:["Add all ingredients to a shaker with ice.","Shake well until very cold.","Fine-strain into a chilled coupe glass.","Grate fresh nutmeg generously over the top."], description:"A creamy, indulgent classic that became a 1970s icon — rich, warming and utterly luxurious." },
  { id:31, name:"Between the Sheets", spirit:"Brandy", category:"Martini", profile:["Citrusy","Boozy","Complex"], glass:"Coupe", garnish:"Lemon twist", ingredients:["25ml Cognac","25ml white rum","25ml Cointreau","15ml fresh lemon juice"], steps:["Add all ingredients to a shaker with ice.","Shake well.","Fine-strain into a chilled coupe.","Garnish with a lemon twist."], description:"A 1930s Paris cocktail — a playful, boozy spin on the Sidecar with rum adding tropical depth." },
  { id:32, name:"Vieux Carré", spirit:"Brandy", category:"Stirred", profile:["Bold","Complex","Warm"], glass:"Old Fashioned", garnish:"Lemon twist & cherry", ingredients:["22ml rye whiskey","22ml Cognac","22ml sweet vermouth","1 tsp Bénédictine","2 dashes Peychaud's bitters","2 dashes Angostura bitters"], steps:["Combine all ingredients in a mixing glass with ice.","Stir for 30 seconds.","Strain over ice in a rocks glass.","Garnish with a lemon twist and cherry."], description:"Named after the French Quarter in New Orleans and created at the Hotel Monteleone in the 1930s." },

  // ── AMARETTO ───────────────────────────────────────────────────
  { id:33, name:"Amaretto Sour", spirit:"Amaretto", category:"Sour", profile:["Sweet","Tart","Smooth"], glass:"Rocks", garnish:"Lemon slice & brandied cherry", ingredients:["45ml amaretto","22ml bourbon","30ml fresh lemon juice","15ml simple syrup","1 egg white"], steps:["Dry shake all ingredients without ice.","Add ice and shake again vigorously.","Strain over ice in a rocks glass.","Garnish with a lemon slice and brandied cherry."], description:"Jeffrey Morgenthaler's revived version of the classic — almond sweetness balanced by bright citrus and silky foam." },
  { id:34, name:"Godfather", spirit:"Amaretto", category:"Stirred", profile:["Boozy","Sweet","Warm"], glass:"Old Fashioned", garnish:"None", ingredients:["45ml Scotch whisky","25ml amaretto"], steps:["Fill a rocks glass with a large ice cube.","Add Scotch and amaretto.","Stir briefly to combine.","Serve without garnish."], description:"A simple, bold two-ingredient classic — Scotch softened by the sweet almond warmth of amaretto." },
  { id:35, name:"French Connection", spirit:"Amaretto", category:"Stirred", profile:["Sweet","Warm","Smooth"], glass:"Old Fashioned", garnish:"None", ingredients:["45ml Cognac","25ml amaretto"], steps:["Fill a rocks glass with ice.","Add Cognac and amaretto.","Stir gently to combine.","Serve without garnish."], description:"A two-ingredient classic of elegance — Cognac and amaretto in perfect harmony." },
  { id:36, name:"Alabama Slammer", spirit:"Amaretto", category:"Highball", profile:["Sweet","Fruity","Fun"], glass:"Highball", garnish:"Orange slice", ingredients:["30ml amaretto","30ml Southern Comfort","30ml sloe gin","60ml fresh orange juice"], steps:["Fill a highball glass with ice.","Add all spirits.","Top with orange juice and stir.","Garnish with an orange slice."], description:"An American 1970s classic — sweet, fruity and undeniably good fun." },

  // ── NON-ALCOHOLIC ──────────────────────────────────────────────
  { id:37, name:"Virgin Mojito", spirit:"Non-Alcoholic", category:"Mocktail", profile:["Refreshing","Minty","Citrusy"], glass:"Highball", garnish:"Mint sprig & lime wheel", ingredients:["30ml fresh lime juice","2 tsp caster sugar","10 fresh mint leaves","Soda water","Crushed ice"], steps:["Gently muddle mint with sugar in a glass.","Fill with crushed ice.","Add lime juice.","Top with soda water.","Garnish with mint and lime."], description:"All the aromatic freshness of a Mojito with zero alcohol — a true crowd favourite." },
  { id:38, name:"Shirley Temple", spirit:"Non-Alcoholic", category:"Mocktail", profile:["Sweet","Fruity","Fun"], glass:"Highball", garnish:"Orange slice & cherry", ingredients:["180ml ginger ale","60ml orange juice","20ml grenadine"], steps:["Fill a highball glass with ice.","Add orange juice and grenadine.","Top with ginger ale.","Stir gently and garnish."], description:"Named after the Hollywood child star — a timeless, vivid mocktail loved by all ages since the 1930s." },
  { id:39, name:"Arnold Palmer", spirit:"Non-Alcoholic", category:"Mocktail", profile:["Refreshing","Citrusy","Light"], glass:"Highball", garnish:"Lemon slice & mint", ingredients:["200ml unsweetened iced tea","100ml fresh lemonade","Lemon slice"], steps:["Fill a tall glass with ice.","Pour in iced tea.","Add lemonade and stir gently.","Garnish with a lemon slice and mint."], description:"Named after the legendary golfer who famously ordered this mix — a refreshing American classic." },
  { id:40, name:"Roy Rogers", spirit:"Non-Alcoholic", category:"Mocktail", profile:["Sweet","Fruity","Fun"], glass:"Highball", garnish:"Cherry & orange", ingredients:["Cola to fill","20ml grenadine","Maraschino cherry & orange slice"], steps:["Fill a glass with ice.","Add grenadine.","Top with cola and stir gently.","Garnish with a cherry and orange slice."], description:"The cowboy counterpart to the Shirley Temple — a simple, sweet and cheerful classic." },
  { id:41, name:"Virgin Colada", spirit:"Non-Alcoholic", category:"Frozen / Blended", profile:["Tropical","Sweet","Creamy"], glass:"Hurricane", garnish:"Pineapple & cherry", ingredients:["120ml pineapple juice","60ml coconut cream","60ml coconut milk","1 cup crushed ice"], steps:["Add all ingredients to a blender with crushed ice.","Blend until smooth and creamy.","Pour into a hurricane glass.","Garnish with pineapple and cherry."], description:"Every bit as tropical and indulgent as the original — without the rum." },
];

const SPIRITS_LIST = ["Vodka","Gin","Rum","Whiskey","Tequila","Brandy","Amaretto","Non-Alcoholic","Other"];
const CATEGORIES_LIST = ["Martini","Highball","Sour","Stirred","Frozen / Blended","Mocktail","Shot","Punch","Other"];
const PROFILES_ALL = ["Refreshing","Fruity","Citrusy","Bold","Bitter","Sweet","Spicy","Tropical","Minty","Warm","Light","Rich","Tart","Classic","Complex","Elegant","Creamy","Boozy","Balanced","Floral","Fun"];

const QUESTION_BANK = [
  { q:"What three equal parts make up a classic Negroni?", options:["Gin, Campari, Sweet Vermouth","Gin, Campari, Dry Vermouth","Vodka, Campari, Sweet Vermouth","Gin, Aperol, Sweet Vermouth"], answer:0, fact:"Equal parts is the golden rule — any deviation creates a different drink entirely." },
  { q:"Which country did the Mojito originate from?", options:["Mexico","Brazil","Cuba","Puerto Rico"], answer:2, fact:"The Mojito is a Cuban classic, beloved since at least the 19th century." },
  { q:"What gives an Espresso Martini its frothy top?", options:["Egg white","Cream","Vigorous shaking of espresso","Milk foam"], answer:2, fact:"The crema from fresh espresso, agitated by shaking, creates that iconic froth." },
  { q:"What is the base spirit in a Piña Colada?", options:["Rum","Vodka","Tequila","Gin"], answer:0, fact:"White rum is the traditional base, though coconut rum variations exist." },
  { q:"Which glass is a Moscow Mule traditionally served in?", options:["Highball glass","Copper mug","Martini glass","Coupe"], answer:1, fact:"The copper mug keeps the drink colder longer and adds a subtle metallic note." },
  { q:"What does 'muddling' mean in cocktail making?", options:["Blending at high speed","Gently pressing ingredients to release flavour","Straining a cocktail twice","Heating spirits gently"], answer:1, fact:"A muddler presses herbs, fruits or sugar to release oils and juices without shredding." },
  { q:"What is the correct ratio for a classic Margarita?", options:["2:1:1 (tequila:triple sec:lime)","1:1:1 equal parts","3:1:1 (tequila:triple sec:lime)","2:2:1 (tequila:lime:triple sec)"], answer:0, fact:"2 parts tequila, 1 part triple sec, 1 part lime is the standard benchmark." },
  { q:"Which bitters are used in an Old Fashioned?", options:["Peychaud's Bitters","Orange Bitters","Angostura Bitters","Mole Bitters"], answer:2, fact:"Angostura bitters are the backbone of countless classics." },
  { q:"What does 'dry shake' mean?", options:["Shaking with crushed dry ice","Shaking without ice","Shaking with a dry spirit","Short, sharp shaking technique"], answer:1, fact:"Dry shaking emulsifies egg white better, creating a denser foam." },
  { q:"A Paloma is made with tequila and what?", options:["Orange soda","Cola","Grapefruit soda","Lemon-lime soda"], answer:2, fact:"Grapefruit soda is the iconic mixer in Mexico's most popular tequila drink." },
  { q:"What type of rum is floated on top of a Dark & Stormy?", options:["White rum","Spiced rum","Dark rum","Coconut rum"], answer:2, fact:"Dark rum's weight allows it to float over ginger beer for a dramatic layered effect." },
  { q:"Which spirit is the base of a Manhattan?", options:["Bourbon or Rye Whiskey","Gin","Brandy","Vodka"], answer:0, fact:"Rye gives the Manhattan its spice; bourbon lends sweetness." },
  { q:"What does serving a cocktail 'up' mean?", options:["Blending","Building in glass","Chilling then straining into stemware","Floating spirits"], answer:2, fact:"Serving 'up' means chilled and strained into a stemmed glass — no ice." },
  { q:"What is grenadine made from?", options:["Cherries","Pomegranate","Strawberries","Red grapes"], answer:1, fact:"Real grenadine is a pomegranate syrup — many commercial versions use artificial colouring." },
  { q:"Which cocktail uses sweet vermouth and is stirred?", options:["Old Fashioned","Negroni","Manhattan","Whiskey Sour"], answer:2, fact:"The Manhattan is stirred and strained into stemware, unlike the Old Fashioned on rocks." },
];

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// UTILITIES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const ls = {
  get: (k, d) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const getTodayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
const getCycleStart = () => {
  const epoch = new Date("2024-01-01").getTime(), now = Date.now();
  const cs = new Date(now - (Math.floor((now - epoch) / 86400000) % 30) * 86400000);
  cs.setHours(0, 0, 0, 0); return cs.getTime();
};
const getDailyQs = () => {
  const seed = new Date().toDateString(); let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) & 0xffffffff;
  const idx = []; let n = Math.abs(h);
  while (idx.length < 5) { const i = n % QUESTION_BANK.length; if (!idx.includes(i)) idx.push(i); n = Math.floor(n / QUESTION_BANK.length) + i * 7 + idx.length * 13; if (!n) n = 17; }
  return idx.map(i => QUESTION_BANK[i]);
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
if (typeof document !== "undefined") {
  ["https://fonts.cdnfonts.com/css/neuropol-x", "https://fonts.cdnfonts.com/css/mistral"].forEach(href => {
    if (!document.querySelector('link[href="' + href + '"]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet"; link.href = href;
      document.head.appendChild(link);
    }
  });
}

// LOGO COMPONENT
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function AppLogo({ settings, size = "md" }) {
  const s = { sm: [32, 15, 8], md: [44, 21, 9], lg: [80, 34, 12] }[size];
  const hasName = settings.appName?.trim();
  const hasTagline = settings.appTagline?.trim();

  const imgEl = settings.logoImage
    ? <img src={settings.logoImage} alt={settings.appName} style={{ height: s[0], width: s[0], borderRadius: 8, objectFit: "contain", flexShrink: 0 }} />
    : (
      <div style={{ width: s[0], height: s[0], background: "linear-gradient(140deg,#1d3045,#0d1b27)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, overflow: "hidden" }}>
        <svg width={s[0]} height={s[0]} viewBox="0 0 44 44">
          {[0,1,2,3,4,5].map(i => <path key={i} d={`M${8+i*3},36 C${12+i*3},6 ${16+i*3},4 ${20+i*3},34`} stroke="white" strokeWidth={1.5 - i * 0.15} fill="none" opacity={1 - i * 0.13} />)}
        </svg>
      </div>
    );

  return (
    <div style={{ display: "flex", alignItems: "center", gap: hasName || hasTagline ? 10 : 0 }}>
      {imgEl}
      {(hasName || hasTagline) && (
        <div>
          {hasName && <div style={{ fontSize: s[1], fontWeight: 700, color: C.white, letterSpacing: "-0.4px", lineHeight: 1.1, fontFamily: "'Neuropol X', 'Neuropol', sans-serif", textTransform: "uppercase", letterSpacing: "0.05em" }}>{settings.appName}</div>}
          {hasTagline && <div style={{ fontSize: s[2], color: C.white, letterSpacing: "0.03em", lineHeight: 1.15, fontFamily: "'Mistral', cursive", fontWeight: 400, fontStyle: "normal" }}>{settings.appTagline}</div>}
        </div>
      )}
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SHARED UI
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const Badge = ({ label }) => (
  <span style={{ background: "rgba(255,255,255,0.06)", border: `1px solid ${C.border}`, color: C.text, borderRadius: 20, padding: "3px 10px", fontSize: 11, letterSpacing: "0.04em", textTransform: "uppercase" }}>{label}</span>
);

const FieldLabel = ({ children }) => (
  <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 7, fontWeight: 600 }}>{children}</div>
);

function TextInput({ label, value, onChange, placeholder, type = "text", disabled }) {
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <FieldLabel>{label}</FieldLabel>}
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} disabled={disabled}
        style={{ background: disabled ? "rgba(255,255,255,0.02)" : C.navyLight, border: `1px solid ${C.border}`, borderRadius: 10, padding: "11px 14px", color: disabled ? C.muted : "white", fontSize: 14, width: "100%", fontFamily: "inherit", boxSizing: "border-box", outline: "none", transition: "border 0.2s" }}
        onFocus={e => e.target.style.borderColor = C.accent}
        onBlur={e => e.target.style.borderColor = C.border}
      />
    </div>
  );
}

function Btn({ children, onClick, disabled, variant = "primary", full, style: sx = {} }) {
  const map = {
    primary: { bg: C.accent, col: "#fff", border: "none" },
    ghost: { bg: "rgba(255,255,255,0.06)", col: C.text, border: `1px solid ${C.border}` },
    danger: { bg: "rgba(255,69,58,0.12)", col: C.red, border: "1px solid rgba(255,69,58,0.3)" },
    success: { bg: "rgba(48,209,88,0.12)", col: C.green, border: "1px solid rgba(48,209,88,0.3)" },
  };
  const v = map[variant] || map.primary;
  return (
    <button onClick={onClick} disabled={disabled}
      style={{ background: disabled ? "rgba(255,255,255,0.04)" : v.bg, color: disabled ? C.muted : v.col, border: disabled ? `1px solid ${C.border}` : v.border, borderRadius: 12, padding: "12px 22px", fontSize: 14, fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer", fontFamily: "inherit", transition: "all 0.18s", width: full ? "100%" : undefined, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, ...sx }}>
      {children}
    </button>
  );
}

function Modal({ onClose, children, maxWidth = 560 }) {
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(8,15,24,0.92)", zIndex: 600, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, backdropFilter: "blur(12px)" }}>
      <div onClick={e => e.stopPropagation()} style={{ background: C.navy, border: `1px solid ${C.border}`, borderRadius: 22, width: "100%", maxWidth, maxHeight: "92vh", overflowY: "auto", padding: 28 }}>
        {children}
      </div>
    </div>
  );
}

function FilterDropdown({ label, options, value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h);
  }, []);
  const active = value !== "All";
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button onClick={() => setOpen(o => !o)} style={{ background: active ? C.accent : C.card, border: `1px solid ${active ? C.accent : C.border}`, color: active ? "#fff" : C.text, borderRadius: 10, padding: "8px 13px", fontSize: 13, fontFamily: "inherit", cursor: "pointer", display: "flex", alignItems: "center", gap: 7, whiteSpace: "nowrap", transition: "all 0.18s" }}>
        <span style={{ fontSize: 10, opacity: 0.7, textTransform: "uppercase", letterSpacing: "0.07em" }}>{label}</span>
        <span style={{ fontWeight: 500 }}>{value === "All" ? "Any" : value}</span>
        <span style={{ fontSize: 9, opacity: 0.55 }}>{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, zIndex: 500, background: C.navyMid, border: `1px solid ${C.border}`, borderRadius: 13, minWidth: 185, boxShadow: "0 12px 40px rgba(0,0,0,0.7)", overflow: "hidden" }}>
          {options.map(opt => (
            <button key={opt} onClick={() => { onChange(opt); setOpen(false); }}
              style={{ display: "block", width: "100%", textAlign: "left", background: value === opt ? C.accentDim : "transparent", border: "none", borderLeft: value === opt ? `3px solid ${C.accent}` : "3px solid transparent", color: value === opt ? C.accent : C.text, padding: "10px 16px", fontSize: 13, fontFamily: "inherit", cursor: "pointer" }}
              onMouseEnter={e => { if (value !== opt) e.currentTarget.style.background = "rgba(255,255,255,0.04)"; }}
              onMouseLeave={e => { if (value !== opt) e.currentTarget.style.background = "transparent"; }}>
              {opt === "All" ? `Any ${label}` : opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// LANDING / LOGIN PAGE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function LandingPage({ onLogin, settings }) {
  const [mode, setMode] = useState("login");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [regEmail, setRegEmail] = useState("");
  const [regName, setRegName] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regPassword2, setRegPassword2] = useState("");
  const [regError, setRegError] = useState("");
  const [regLoading, setRegLoading] = useState(false);
  const [showRegPass, setShowRegPass] = useState(false);
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googleEmail, setGoogleEmail] = useState("");
  const [googleError, setGoogleError] = useState("");

  const getWhitelist = () => ls.get("waves_whitelist", []);
  const isFirstUser = () => ls.get("waves_whitelist", []).length === 0;

  function handleLogin() {
    setLoginError(""); setLoginLoading(true);
    setTimeout(() => {
      const e = loginEmail.trim().toLowerCase();
      if (!e || !loginPassword) { setLoginError("Please enter your email and password."); setLoginLoading(false); return; }
      const wl = getWhitelist();
      const user = wl.find(u => u.email.toLowerCase() === e);
      if (!user) { setLoginError("This email is not authorised. Contact your administrator."); setLoginLoading(false); return; }
      if (!user.passwordHash) { setLoginError("No password set for this account. Use 'Create Account' to set one."); setLoginLoading(false); return; }
      if (user.passwordHash !== btoa(loginPassword)) { setLoginError("Incorrect password. Please try again."); setLoginLoading(false); return; }
      // Auto-promote designated superadmin email
      let role = user.role;
      if (e === SUPERADMIN_EMAIL && role !== "superadmin") {
        role = "superadmin";
        const updated = wl.map(u => u.email.toLowerCase() === e ? { ...u, role: "superadmin" } : u);
        ls.set("waves_whitelist", updated);
      }
      const sessionUser = { email: user.email, name: user.name, role, employeeId: user.employeeId, loginAt: Date.now() };
      ls.set("waves_session", sessionUser);
      onLogin(sessionUser);
      setLoginLoading(false);
    }, 600);
  }

  function handleCreateAccount() {
    setRegError(""); setRegLoading(true);
    setTimeout(() => {
      const e = regEmail.trim().toLowerCase();
      const n = regName.trim();
      if (!e || !regPassword) { setRegError("Email and password are required."); setRegLoading(false); return; }
      if (regPassword !== regPassword2) { setRegError("Passwords do not match."); setRegLoading(false); return; }
      if (regPassword.length < 6) { setRegError("Password must be at least 6 characters."); setRegLoading(false); return; }
      const wl = getWhitelist();
      const firstUser = wl.length === 0;
      if (!firstUser) {
        const entry = wl.find(u => u.email.toLowerCase() === e);
        if (!entry) { setRegError("This email is not on the authorised list. Contact your administrator."); setRegLoading(false); return; }
        if (entry.passwordHash) { setRegError("An account already exists for this email. Please sign in."); setRegLoading(false); return; }
        const finalRole = e === SUPERADMIN_EMAIL ? "superadmin" : entry.role;
        const updated = wl.map(u => u.email.toLowerCase() === e ? { ...u, name: n || u.name || e.split("@")[0], passwordHash: btoa(regPassword), role: finalRole } : u);
        ls.set("waves_whitelist", updated);
        const sessionUser = { email: e, name: n || e.split("@")[0], role: finalRole, employeeId: entry.employeeId, loginAt: Date.now() };
        ls.set("waves_session", sessionUser);
        onLogin(sessionUser);
      } else {
        const displayName = n || e.split("@")[0];
        const newUser = { email: e, name: displayName, role: "superadmin", passwordHash: btoa(regPassword), added: Date.now(), authMethod: "email" };
        ls.set("waves_whitelist", [newUser]);
        const sessionUser = { email: e, name: displayName, role: "superadmin", loginAt: Date.now() };
        ls.set("waves_session", sessionUser);
        onLogin(sessionUser);
      }
      setRegLoading(false);
    }, 700);
  }

  function handleGoogleSignIn() {
    const e = googleEmail.trim().toLowerCase();
    if (!e) { setGoogleError("Please enter your Google account email."); return; }
    const wl = getWhitelist();
    const firstUser = wl.length === 0;
    if (!firstUser) {
      const entry = wl.find(u => u.email.toLowerCase() === e);
      if (!entry) { setGoogleError("This Google account is not authorised. Contact your administrator."); return; }
      const finalRole = e === SUPERADMIN_EMAIL ? "superadmin" : entry.role;
      const updated = wl.map(u => u.email.toLowerCase() === e ? { ...u, authMethod: "google", name: u.name || e.split("@")[0], role: finalRole } : u);
      ls.set("waves_whitelist", updated);
      const sessionUser = { email: e, name: entry.name || e.split("@")[0], role: finalRole, employeeId: entry.employeeId, loginAt: Date.now(), authMethod: "google" };
      ls.set("waves_session", sessionUser);
      setShowGoogleModal(false);
      onLogin(sessionUser);
    } else {
      const displayName = e.split("@")[0];
      const newUser = { email: e, name: displayName, role: "superadmin", added: Date.now(), authMethod: "google" };
      ls.set("waves_whitelist", [newUser]);
      const sessionUser = { email: e, name: displayName, role: "superadmin", loginAt: Date.now(), authMethod: "google" };
      ls.set("waves_session", sessionUser);
      setShowGoogleModal(false);
      onLogin(sessionUser);
    }
  }

  const firstTimeSetup = isFirstUser();

  return (
    <div style={{ minHeight: "100vh", background: C.navyDark, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 20, position: "relative", overflow: "hidden" }}>
      {/* Wave bg */}
      <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
        <svg style={{ position: "absolute", bottom: 0, left: 0, width: "100%", opacity: 0.07 }} viewBox="0 0 1440 400" preserveAspectRatio="none">
          <path fill={C.accent} d="M0,200L60,188C120,177,240,155,360,166C480,177,600,222,720,228C840,233,960,200,1080,188C1200,177,1320,188,1380,194L1440,200L1440,400L0,400Z" />
          <path fill={C.accent} fillOpacity="0.6" d="M0,260L60,248C120,237,240,215,360,220C480,226,600,260,720,266C840,271,960,249,1080,237C1200,226,1320,243,1380,251L1440,260L1440,400L0,400Z" />
          <path fill={C.accent} fillOpacity="0.3" d="M0,310L60,305C120,300,240,290,360,292C480,295,600,310,720,315C840,320,960,305,1080,298C1200,291,1320,301,1380,306L1440,310L1440,400L0,400Z" />
        </svg>
        <div style={{ position: "absolute", top: "15%", right: "10%", width: 300, height: 300, borderRadius: "50%", background: "radial-gradient(circle, rgba(74,158,202,0.06) 0%, transparent 70%)" }} />
        <div style={{ position: "absolute", bottom: "20%", left: "5%", width: 200, height: 200, borderRadius: "50%", background: "radial-gradient(circle, rgba(74,158,202,0.04) 0%, transparent 70%)" }} />
      </div>

      {/* Google modal */}
      {showGoogleModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ background: C.navy, border: `1px solid ${C.border}`, borderRadius: 20, padding: 32, maxWidth: 400, width: "100%", boxShadow: "0 24px 80px rgba(0,0,0,0.6)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <svg width="22" height="22" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                <span style={{ fontSize: 16, fontWeight: 600, color: "#e8f0f8" }}>Sign in with Google</span>
              </div>
              <button onClick={() => { setShowGoogleModal(false); setGoogleError(""); setGoogleEmail(""); }} style={{ background: "none", border: "none", color: C.muted, fontSize: 20, cursor: "pointer" }}>×</button>
            </div>
            <p style={{ fontSize: 13, color: C.muted, marginBottom: 18, lineHeight: 1.6 }}>
              {firstTimeSetup ? "No accounts exist yet. Your Google account will become the Super Admin 👑" : "Enter your Google account email. It must be on the authorised list."}
            </p>
            <TextInput label="Google Account Email" value={googleEmail} onChange={setGoogleEmail} placeholder="you@gmail.com" type="email" />
            {googleError && <div style={{ background: "rgba(255,69,58,0.08)", border: "1px solid rgba(255,69,58,0.25)", borderRadius: 10, padding: "10px 14px", marginBottom: 14, color: "#ff7b73", fontSize: 13 }}>⚠️ {googleError}</div>}
            <div style={{ display: "flex", gap: 10 }}>
              <Btn onClick={() => { setShowGoogleModal(false); setGoogleError(""); setGoogleEmail(""); }} variant="ghost" style={{ flex: 1 }}>Cancel</Btn>
              <Btn onClick={handleGoogleSignIn} style={{ flex: 2 }}>Continue →</Btn>
            </div>
          </div>
        </div>
      )}

      {/* Main card */}
      <div style={{ background: "rgba(21,36,51,0.95)", border: `1px solid ${C.border}`, borderRadius: 24, width: "100%", maxWidth: 420, padding: "40px 36px", backdropFilter: "blur(20px)", boxShadow: "0 24px 80px rgba(0,0,0,0.5)", position: "relative", zIndex: 1 }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 28 }}>
          <AppLogo settings={settings} size="lg" />
        </div>

        {firstTimeSetup && (
          <div style={{ background: "rgba(255,214,10,0.07)", border: "1px solid rgba(255,214,10,0.25)", borderRadius: 12, padding: "11px 14px", marginBottom: 20, textAlign: "center" }}>
            <div style={{ fontSize: 13, color: C.gold, fontWeight: 600, marginBottom: 2 }}>👑 First-time Setup</div>
            <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.5 }}>No accounts exist yet. The first person to register will automatically become Super Admin.</div>
          </div>
        )}

        {/* Tab switcher */}
        <div style={{ display: "flex", background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: 4, marginBottom: 22 }}>
          {["login", "create"].map(m => (
            <button key={m} onClick={() => { setMode(m); setLoginError(""); setRegError(""); }} style={{ flex: 1, background: mode === m ? C.accent : "transparent", border: "none", borderRadius: 9, padding: "9px 10px", color: mode === m ? "#fff" : C.muted, fontSize: 13, fontWeight: mode === m ? 700 : 400, cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s" }}>
              {m === "login" ? "Sign In" : "Create Account"}
            </button>
          ))}
        </div>

        {/* Google button */}
        <button onClick={() => { setShowGoogleModal(true); setGoogleError(""); setGoogleEmail(""); }}
          style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, background: "rgba(255,255,255,0.05)", border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 16px", color: C.text, fontSize: 14, fontFamily: "inherit", cursor: "pointer", marginBottom: 16, transition: "all 0.2s" }}
          onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.09)"; e.currentTarget.style.borderColor = C.accentGlow; }}
          onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.05)"; e.currentTarget.style.borderColor = C.border; }}>
          <svg width="18" height="18" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
          Continue with Google
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
          <div style={{ flex: 1, height: 1, background: C.border }} />
          <span style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em" }}>or</span>
          <div style={{ flex: 1, height: 1, background: C.border }} />
        </div>

        {/* SIGN IN FORM */}
        {mode === "login" && (
          <>
            <TextInput label="Email Address" value={loginEmail} onChange={setLoginEmail} placeholder="your@email.com" type="email" />
            <div style={{ marginBottom: 14, position: "relative" }}>
              <FieldLabel>Password</FieldLabel>
              <div style={{ position: "relative" }}>
                <input type={showLoginPass ? "text" : "password"} value={loginPassword} onChange={e => setLoginPassword(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") handleLogin(); }} placeholder="••••••••"
                  style={{ background: C.navyLight, border: `1px solid ${C.border}`, borderRadius: 10, padding: "11px 44px 11px 14px", color: "white", fontSize: 14, width: "100%", fontFamily: "inherit", boxSizing: "border-box", outline: "none" }}
                  onFocus={e => e.target.style.borderColor = C.accent} onBlur={e => e.target.style.borderColor = C.border} />
                <button onClick={() => setShowLoginPass(s => !s)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 14, padding: 0 }}>{showLoginPass ? "🙈" : "👁"}</button>
              </div>
            </div>
            {loginError && <div style={{ background: "rgba(255,69,58,0.08)", border: "1px solid rgba(255,69,58,0.25)", borderRadius: 10, padding: "11px 14px", marginBottom: 14, display: "flex", alignItems: "flex-start", gap: 8 }}><span style={{ fontSize: 14 }}>⚠️</span><span style={{ color: "#ff7b73", fontSize: 13, lineHeight: 1.5 }}>{loginError}</span></div>}
            <Btn onClick={handleLogin} disabled={loginLoading} full>{loginLoading ? "Signing in…" : "Sign In →"}</Btn>
            <div style={{ marginTop: 16, textAlign: "center" }}>
              <p style={{ fontSize: 12, color: C.muted, margin: 0 }}>Don't have an account? <button onClick={() => setMode("create")} style={{ background: "none", border: "none", color: C.accent, cursor: "pointer", fontSize: 12, padding: 0, fontFamily: "inherit" }}>Create one →</button></p>
            </div>
          </>
        )}

        {/* CREATE ACCOUNT FORM */}
        {mode === "create" && (
          <>
            {!firstTimeSetup && <div style={{ background: "rgba(74,158,202,0.07)", border: `1px solid rgba(74,158,202,0.2)`, borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 12, color: C.text, lineHeight: 1.6 }}>🔒 Your email must already be on the authorised list before you can create an account.</div>}
            <TextInput label="Email Address *" value={regEmail} onChange={setRegEmail} placeholder="your@email.com" type="email" />
            <TextInput label="Display Name" value={regName} onChange={setRegName} placeholder="e.g. Jamie Smith" />
            <div style={{ marginBottom: 14, position: "relative" }}>
              <FieldLabel>Password *</FieldLabel>
              <div style={{ position: "relative" }}>
                <input type={showRegPass ? "text" : "password"} value={regPassword} onChange={e => setRegPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  style={{ background: C.navyLight, border: `1px solid ${C.border}`, borderRadius: 10, padding: "11px 44px 11px 14px", color: "white", fontSize: 14, width: "100%", fontFamily: "inherit", boxSizing: "border-box", outline: "none" }}
                  onFocus={e => e.target.style.borderColor = C.accent} onBlur={e => e.target.style.borderColor = C.border} />
                <button onClick={() => setShowRegPass(s => !s)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 14, padding: 0 }}>{showRegPass ? "🙈" : "👁"}</button>
              </div>
            </div>
            <TextInput label="Confirm Password *" value={regPassword2} onChange={setRegPassword2} placeholder="Re-enter password" type="password" />
            {regError && <div style={{ background: "rgba(255,69,58,0.08)", border: "1px solid rgba(255,69,58,0.25)", borderRadius: 10, padding: "11px 14px", marginBottom: 14, display: "flex", alignItems: "flex-start", gap: 8 }}><span style={{ fontSize: 14 }}>⚠️</span><span style={{ color: "#ff7b73", fontSize: 13, lineHeight: 1.5 }}>{regError}</span></div>}
            <Btn onClick={handleCreateAccount} disabled={regLoading} full>{regLoading ? "Creating…" : firstTimeSetup ? "Create Super Admin Account 👑" : "Create Account →"}</Btn>
            <div style={{ marginTop: 16, textAlign: "center" }}>
              <p style={{ fontSize: 12, color: C.muted, margin: 0 }}>Already have an account? <button onClick={() => setMode("login")} style={{ background: "none", border: "none", color: C.accent, cursor: "pointer", fontSize: 12, padding: 0, fontFamily: "inherit" }}>Sign in →</button></p>
            </div>
          </>
        )}
      </div>

      <p style={{ color: C.muted, fontSize: 11, marginTop: 20, position: "relative", zIndex: 1 }}>© {new Date().getFullYear()} The Waves Sports Club</p>
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// COCKTAIL DETAIL MODAL
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function CocktailDetail({ cocktail, onClose, canDelete, onDelete }) {
  const [tab, setTab] = useState("ingredients");
  return (
    <Modal onClose={onClose}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18 }}>
        <div>
          <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
            <span style={{ fontSize: 11, color: C.accent, textTransform: "uppercase", letterSpacing: "0.08em" }}>{cocktail.spirit}</span>
            <span style={{ color: C.muted }}>·</span>
            <span style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em" }}>{cocktail.category}</span>
          </div>
          <h2 style={{ fontSize: 26, fontWeight: 500, margin: 0, color: "#e8f0f8" }}>{cocktail.name}</h2>
        </div>
        <button onClick={onClose} style={{ background: "rgba(255,255,255,0.07)", border: "none", color: C.text, width: 34, height: 34, borderRadius: "50%", cursor: "pointer", fontSize: 18, flexShrink: 0 }}>×</button>
      </div>
      {cocktail.description && <p style={{ color: C.muted, fontSize: 14, lineHeight: 1.6, marginBottom: 16 }}>{cocktail.description}</p>}
      <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 16 }}>
        {cocktail.profile.map(p => <Badge key={p} label={p} />)}
      </div>
      <div style={{ display: "flex", gap: 18, marginBottom: 22, fontSize: 13, color: C.muted }}>
        <span>🥃 {cocktail.glass}</span><span>🌿 {cocktail.garnish}</span>
      </div>
      <div style={{ display: "flex", borderBottom: `1px solid ${C.border}`, marginBottom: 18 }}>
        {["ingredients", "method"].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{ background: "none", border: "none", borderBottom: tab === t ? `2px solid ${C.white}` : "2px solid transparent", color: tab === t ? C.white : C.muted, padding: "8px 20px 12px", cursor: "pointer", fontSize: 13, fontFamily: "inherit", fontWeight: tab === t ? 600 : 400, marginBottom: -1 }}>
            {t === "ingredients" ? "Ingredients" : "Method"}
          </button>
        ))}
      </div>
      {tab === "ingredients" && (
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {cocktail.ingredients.map((ing, i) => (
            <li key={i} style={{ padding: "11px 0", borderBottom: i < cocktail.ingredients.length - 1 ? `1px solid ${C.border}` : "none", display: "flex", alignItems: "center", gap: 10, fontSize: 14, color: C.text }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: C.accent, flexShrink: 0 }} />{ing}
            </li>
          ))}
        </ul>
      )}
      {tab === "method" && (
        <ol style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {cocktail.steps.map((step, i) => (
            <li key={i} style={{ display: "flex", gap: 14, padding: "13px 0", borderBottom: i < cocktail.steps.length - 1 ? `1px solid ${C.border}` : "none", alignItems: "flex-start" }}>
              <span style={{ flexShrink: 0, width: 24, height: 24, borderRadius: "50%", background: C.accentDim, border: `1px solid ${C.accent}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: C.accent, fontWeight: 700 }}>{i + 1}</span>
              <span style={{ fontSize: 14, color: C.text, lineHeight: 1.6 }}>{step}</span>
            </li>
          ))}
        </ol>
      )}
      {canDelete && cocktail.id > 16 && (
        <div style={{ marginTop: 22, paddingTop: 16, borderTop: `1px solid ${C.border}` }}>
          <Btn onClick={() => { onDelete(cocktail.id); onClose(); }} variant="danger" full>Delete this cocktail</Btn>
        </div>
      )}
    </Modal>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ADD COCKTAIL MODAL
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function AddCocktailModal({ onClose, onSave }) {
  const [name, setName] = useState(""); const [spirit, setSpirit] = useState("Vodka");
  const [category, setCategory] = useState("Highball"); const [description, setDescription] = useState("");
  const [glass, setGlass] = useState(""); const [garnish, setGarnish] = useState("");
  const [ings, setIngs] = useState(["", "", ""]); const [steps, setSteps] = useState(["", ""]);
  const [profiles, setProfiles] = useState([]);

  const addL = (s, a) => s([...a, ""]);
  const updL = (s, a, i, v) => { const n = [...a]; n[i] = v; s(n); };
  const remL = (s, a, i) => s(a.filter((_, j) => j !== i));
  const togP = p => setProfiles(ps => ps.includes(p) ? ps.filter(x => x !== p) : ps.length < 4 ? [...ps, p] : ps);
  const valid = name.trim() && ings.some(l => l.trim()) && steps.some(l => l.trim());

  const sel = { background: C.navyLight, border: `1px solid ${C.border}`, borderRadius: 10, padding: "11px 14px", color: "white", fontSize: 14, width: "100%", fontFamily: "inherit", boxSizing: "border-box", outline: "none", marginBottom: 14 };

  return (
    <Modal onClose={onClose} maxWidth={600}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
        <h2 style={{ fontSize: 22, fontWeight: 500, margin: 0, color: "#e8f0f8" }}>Add New Cocktail</h2>
        <button onClick={onClose} style={{ background: "rgba(255,255,255,0.07)", border: "none", color: C.text, width: 32, height: 32, borderRadius: "50%", cursor: "pointer", fontSize: 18 }}>×</button>
      </div>
      <TextInput label="Cocktail Name *" value={name} onChange={setName} placeholder="e.g. French 75" />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div><FieldLabel>Spirit *</FieldLabel><select value={spirit} onChange={e => setSpirit(e.target.value)} style={sel}>{SPIRITS_LIST.map(s => <option key={s}>{s}</option>)}</select></div>
        <div><FieldLabel>Category *</FieldLabel><select value={category} onChange={e => setCategory(e.target.value)} style={sel}>{CATEGORIES_LIST.map(c => <option key={c}>{c}</option>)}</select></div>
      </div>
      <TextInput label="Description" value={description} onChange={setDescription} placeholder="Brief description..." />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <TextInput label="Glass Type" value={glass} onChange={setGlass} placeholder="e.g. Coupe" />
        <TextInput label="Garnish" value={garnish} onChange={setGarnish} placeholder="e.g. Lemon twist" />
      </div>
      <div style={{ marginBottom: 16 }}>
        <FieldLabel>Flavour Profile (up to 4)</FieldLabel>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {PROFILES_ALL.map(p => <button key={p} onClick={() => togP(p)} style={{ background: profiles.includes(p) ? C.accent : "rgba(255,255,255,0.04)", border: `1px solid ${profiles.includes(p) ? C.accent : C.border}`, borderRadius: 20, padding: "4px 12px", fontSize: 12, color: profiles.includes(p) ? "#fff" : C.text, cursor: "pointer", fontFamily: "inherit" }}>{p}</button>)}
        </div>
      </div>
      <div style={{ marginBottom: 16 }}>
        <FieldLabel>Ingredients *</FieldLabel>
        {ings.map((line, i) => (
          <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <input value={line} onChange={e => updL(setIngs, ings, i, e.target.value)} placeholder={`e.g. 50ml vodka`} style={{ flex: 1, background: C.navyLight, border: `1px solid ${C.border}`, borderRadius: 10, padding: "9px 12px", color: "white", fontSize: 13, fontFamily: "inherit", outline: "none" }} />
            {ings.length > 1 && <button onClick={() => remL(setIngs, ings, i)} style={{ background: "rgba(255,69,58,0.1)", border: "none", color: C.red, borderRadius: 8, width: 32, cursor: "pointer" }}>×</button>}
          </div>
        ))}
        <button onClick={() => addL(setIngs, ings)} style={{ background: "none", border: `1px dashed ${C.border}`, borderRadius: 10, padding: "8px 16px", color: C.muted, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>+ Add ingredient</button>
      </div>
      <div style={{ marginBottom: 22 }}>
        <FieldLabel>Method *</FieldLabel>
        {steps.map((step, i) => (
          <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "flex-start" }}>
            <span style={{ width: 24, height: 24, borderRadius: "50%", background: C.accentDim, border: `1px solid ${C.accent}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: C.accent, fontWeight: 700, flexShrink: 0, marginTop: 8 }}>{i + 1}</span>
            <input value={step} onChange={e => updL(setSteps, steps, i, e.target.value)} placeholder={`Step ${i + 1}…`} style={{ flex: 1, background: C.navyLight, border: `1px solid ${C.border}`, borderRadius: 10, padding: "9px 12px", color: "white", fontSize: 13, fontFamily: "inherit", outline: "none" }} />
            {steps.length > 1 && <button onClick={() => remL(setSteps, steps, i)} style={{ background: "rgba(255,69,58,0.1)", border: "none", color: C.red, borderRadius: 8, width: 32, cursor: "pointer" }}>×</button>}
          </div>
        ))}
        <button onClick={() => addL(setSteps, steps)} style={{ background: "none", border: `1px dashed ${C.border}`, borderRadius: 10, padding: "8px 16px", color: C.muted, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>+ Add step</button>
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        <Btn onClick={onClose} variant="ghost" style={{ flex: 1 }}>Cancel</Btn>
        <Btn onClick={() => { onSave({ id: Date.now(), name: name.trim(), spirit, category, description: description.trim(), glass: glass.trim() || "Appropriate glass", garnish: garnish.trim() || "As desired", profile: profiles.length ? profiles : ["Classic"], ingredients: ings.filter(l => l.trim()), steps: steps.filter(l => l.trim()) }); onClose(); }} disabled={!valid} style={{ flex: 2 }}>Save Cocktail ✓</Btn>
      </div>
    </Modal>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// COCKTAILS PAGE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function CocktailsPage({ cocktails, setCocktails, currentUser }) {
  const [spirit, setSpirit] = useState("All"); const [cat, setCat] = useState("All");
  const [prof, setProf] = useState("All"); const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null); const [showAdd, setShowAdd] = useState(false);

  const filtered = useMemo(() => cocktails.filter(c =>
    (spirit === "All" || c.spirit === spirit) && (cat === "All" || c.category === cat) &&
    (prof === "All" || c.profile.includes(prof)) &&
    (!search || c.name.toLowerCase().includes(search.toLowerCase()) || c.description?.toLowerCase().includes(search.toLowerCase()))
  ), [cocktails, spirit, cat, prof, search]);

  const canAdd = hasPermission(currentUser, "cocktails_add");
  const canDelete = hasPermission(currentUser, "cocktails_delete");
  const canViewDetail = hasPermission(currentUser, "cocktails_view");
  const hasFilters = spirit !== "All" || cat !== "All" || prof !== "All";
  const save = c => { const u = [...cocktails, c]; setCocktails(u); ls.set("waves_cocktails", u); };
  const del = id => { const u = cocktails.filter(c => c.id !== id); setCocktails(u); ls.set("waves_cocktails", u); };

  return (
    <div style={{ paddingBottom: 90 }}>
      <div style={{ padding: "18px 18px 0", display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", gap: 10 }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍  Search cocktails…"
            style={{ flex: 1, background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "11px 16px", color: "white", fontSize: 14, outline: "none", fontFamily: "inherit" }} />
          {canAdd && <button onClick={() => setShowAdd(true)} style={{ background: C.accent, border: "none", borderRadius: 12, padding: "11px 18px", color: "white", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>+ Add</button>}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <FilterDropdown label="Spirit" options={["All", ...SPIRITS_LIST]} value={spirit} onChange={setSpirit} />
          <FilterDropdown label="Style" options={["All", ...CATEGORIES_LIST]} value={cat} onChange={setCat} />
          <FilterDropdown label="Flavour" options={["All", ...PROFILES_ALL]} value={prof} onChange={setProf} />
          {hasFilters && <button onClick={() => { setSpirit("All"); setCat("All"); setProf("All"); }} style={{ background: "rgba(255,69,58,0.1)", border: "1px solid rgba(255,69,58,0.2)", color: "#f08080", borderRadius: 10, padding: "8px 13px", fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>Clear ×</button>}
        </div>
        <p style={{ color: C.muted, fontSize: 12, margin: 0 }}>{filtered.length} cocktail{filtered.length !== 1 ? "s" : ""}</p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(275px, 1fr))", gap: 14, padding: 18 }}>
        {filtered.length === 0 && <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "50px 0", color: C.muted }}><div style={{ fontSize: 40, marginBottom: 10 }}>🍹</div><p>No cocktails match your filters.</p></div>}
        {filtered.map(c => (
          <div key={c.id} onClick={() => canViewDetail && setSelected(c)}
            style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: 20, cursor: "pointer", transition: "all 0.18s", position: "relative" }}
            onMouseEnter={e => { e.currentTarget.style.background = C.cardHover; e.currentTarget.style.borderColor = C.borderHover; }}
            onMouseLeave={e => { e.currentTarget.style.background = C.card; e.currentTarget.style.borderColor = C.border; }}>
            {c.id > 16 && <span style={{ position: "absolute", top: 13, right: 13, fontSize: 10, background: C.accentDim, color: C.accent, borderRadius: 6, padding: "2px 7px", fontWeight: 600 }}>Custom</span>}
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ fontSize: 11, color: C.accent, textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 600 }}>{c.spirit}</span>
              <span style={{ fontSize: 11, color: C.muted, background: "rgba(255,255,255,0.03)", border: `1px solid ${C.border}`, borderRadius: 8, padding: "2px 8px" }}>{c.category}</span>
            </div>
            <h2 style={{ fontSize: 18, fontWeight: 500, margin: "0 0 7px", color: "#e8f0f8" }}>{c.name}</h2>
            <p style={{ fontSize: 13, color: C.muted, margin: "0 0 12px", lineHeight: 1.5 }}>{c.description}</p>
            <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 12 }}>
              {c.profile.map(p => <Badge key={p} label={p} />)}
            </div>
            <div style={{ fontSize: 12, color: "#4a7a9a", display: "flex", gap: 12 }}>
              <span>🥃 {c.glass}</span><span>🌿 {c.garnish}</span>
            </div>
          </div>
        ))}
      </div>
      {selected && <CocktailDetail cocktail={selected} onClose={() => setSelected(null)} canDelete={canDelete} onDelete={del} />}
      {showAdd && canAdd && <AddCocktailModal onClose={() => setShowAdd(false)} onSave={save} />}
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// BATCH CALCULATOR PAGE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function BatchPage({ cocktails }) {
  const [selId, setSelId] = useState(""); const [serves, setServes] = useState(10); const [unit, setUnit] = useState("ml");
  const cocktail = cocktails.find(c => c.id === Number(selId));
  const parse = ings => ings.map(line => { const m = line.match(/^([\d.]+)\s*(ml|cl|oz|tsp|tbsp|dash(?:es)?|part(?:s)?)?\s+(.+)$/i); return m ? { amount: parseFloat(m[1]), unit: m[2] || "ml", name: m[3] } : { amount: null, name: line }; });
  const toMl = (a, u) => { if (!a) return null; const r = { cl: 10, oz: 29.5735, tsp: 4.929, tbsp: 14.787, dash: 0.9, dashes: 0.9, part: 30, parts: 30 }; return a * (r[u?.toLowerCase()] || 1); };
  const fmt = (v, u) => { if (v === null) return "—"; if (u === "ml") return `${Math.round(v)}ml`; if (u === "cl") return `${(v/10).toFixed(1)}cl`; if (u === "oz") return `${(v/29.57).toFixed(2)}oz`; if (u === "L") return `${(v/1000).toFixed(2)}L`; return `${v}`; };
  const parsed = cocktail ? parse(cocktail.ingredients) : [];
  const scaled = parsed.map(i => ({ ...i, ml: toMl(i.amount, i.unit), scaledMl: i.amount ? toMl(i.amount, i.unit) * serves : null }));
  const total = scaled.reduce((s, i) => s + (i.scaledMl || 0), 0);

  return (
    <div style={{ paddingBottom: 90, maxWidth: 700, margin: "0 auto" }}>
      <div style={{ padding: "24px 18px 0" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 4 }}>
          <h1 style={{ fontSize: 24, fontWeight: 300, margin: 0, color: "#e8f0f8" }}>Batch Calculator</h1>
          <span style={{ fontSize: 11, color: C.accent, textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 700 }}>Pro</span>
        </div>
        <p style={{ color: C.muted, fontSize: 13, margin: "0 0 22px" }}>Scale any recipe for events, jugs, or large-format service</p>

        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: 20, marginBottom: 18 }}>
          <div style={{ marginBottom: 16 }}>
            <FieldLabel>Select Cocktail</FieldLabel>
            <select value={selId} onChange={e => setSelId(e.target.value)} style={{ background: C.navyLight, border: `1px solid ${C.border}`, borderRadius: 10, padding: "12px 14px", color: "white", fontSize: 14, width: "100%", fontFamily: "inherit", outline: "none" }}>
              <option value="">Choose a cocktail…</option>
              {cocktails.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div>
              <FieldLabel>Number of Serves</FieldLabel>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <button onClick={() => setServes(s => Math.max(1, s - 1))} style={{ width: 36, height: 36, borderRadius: "50%", background: C.navyLight, border: `1px solid ${C.border}`, color: C.white, fontSize: 22, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>−</button>
                <input type="number" value={serves} min={1} max={500} onChange={e => setServes(Math.max(1, Number(e.target.value)))} style={{ flex: 1, background: C.navyLight, border: `1px solid ${C.border}`, borderRadius: 10, padding: "9px 6px", color: "white", fontSize: 18, fontWeight: 700, fontFamily: "inherit", outline: "none", textAlign: "center" }} />
                <button onClick={() => setServes(s => Math.min(500, s + 1))} style={{ width: 36, height: 36, borderRadius: "50%", background: C.navyLight, border: `1px solid ${C.border}`, color: C.white, fontSize: 22, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>+</button>
              </div>
            </div>
            <div>
              <FieldLabel>Output Unit</FieldLabel>
              <div style={{ display: "flex", gap: 6 }}>
                {["ml", "cl", "oz", "L"].map(u => <button key={u} onClick={() => setUnit(u)} style={{ flex: 1, background: unit === u ? C.accent : C.navyLight, border: `1px solid ${unit === u ? C.accent : C.border}`, borderRadius: 8, padding: "9px 4px", color: unit === u ? "#fff" : C.text, fontSize: 13, cursor: "pointer", fontFamily: "inherit", fontWeight: unit === u ? 700 : 400 }}>{u}</button>)}
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
          {[{l:"Jug (6)",v:6},{l:"Table (10)",v:10},{l:"Party (25)",v:25},{l:"Event (50)",v:50},{l:"Bar (100)",v:100}].map(p => (
            <button key={p.v} onClick={() => setServes(p.v)} style={{ background: serves === p.v ? C.accentDim : "rgba(255,255,255,0.03)", border: `1px solid ${serves === p.v ? C.accent : C.border}`, borderRadius: 20, padding: "6px 14px", fontSize: 12, color: serves === p.v ? C.accent : C.muted, cursor: "pointer", fontFamily: "inherit" }}>{p.l}</button>
          ))}
        </div>

        {cocktail ? (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h2 style={{ fontSize: 18, fontWeight: 500, margin: 0, color: "#e8f0f8" }}>{cocktail.name} × {serves}</h2>
              <div style={{ fontSize: 12, color: C.accent, background: C.accentDim, borderRadius: 8, padding: "4px 12px" }}>≈ {fmt(total, unit)} total</div>
            </div>
            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, overflow: "hidden", marginBottom: 18 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 90px 110px", padding: "10px 16px", borderBottom: `1px solid ${C.border}`, background: "rgba(255,255,255,0.02)" }}>
                {["Ingredient", "Per Serve", `× ${serves}`].map(h => <div key={h} style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.07em" }}>{h}</div>)}
              </div>
              {scaled.map((ing, i) => (
                <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 90px 110px", padding: "12px 16px", borderBottom: i < scaled.length - 1 ? `1px solid ${C.border}` : "none", alignItems: "center" }}>
                  <div style={{ fontSize: 14, color: C.text }}>{ing.name}</div>
                  <div style={{ fontSize: 13, color: C.muted }}>{ing.amount ? `${ing.amount}${ing.unit}` : "—"}</div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: ing.scaledMl ? C.accent : C.muted }}>{ing.scaledMl ? fmt(ing.scaledMl, unit) : ing.name}</div>
                </div>
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 18 }}>
              {[{l:"Serves",v:serves,i:"👥"},{l:"Total Volume",v:fmt(total, unit),i:"🫙"},{l:"Per Serve",v:fmt(total/serves, unit),i:"🥃"}].map(c => (
                <div key={c.l} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "14px 10px", textAlign: "center" }}>
                  <div style={{ fontSize: 22, marginBottom: 4 }}>{c.i}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: "#e8f0f8" }}>{c.v}</div>
                  <div style={{ fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: "0.07em" }}>{c.l}</div>
                </div>
              ))}
            </div>
            <div style={{ background: "rgba(74,158,202,0.05)", border: `1px solid rgba(74,158,202,0.15)`, borderRadius: 12, padding: 14 }}>
              <div style={{ fontSize: 12, color: C.accent, fontWeight: 700, marginBottom: 5 }}>💡 Batch Tips</div>
              <p style={{ fontSize: 13, color: C.text, lineHeight: 1.6, margin: 0 }}>For pre-batched cocktails, reduce total volume by 15–20% to account for dilution during service. Add fresh citrus on the day. Store refrigerated for up to 48 hours.</p>
            </div>
          </>
        ) : (
          <div style={{ textAlign: "center", padding: "40px 0", color: C.muted }}><div style={{ fontSize: 48, marginBottom: 10 }}>🫙</div><p>Select a cocktail above to calculate batch quantities</p></div>
        )}
      </div>
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// QUIZ PAGE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function QuizPage({ currentUser }) {
  const todayKey = getTodayKey(); const cycleStart = getCycleStart();
  const dailyQs = useMemo(() => getDailyQs(), []);
  const loadData = () => { const d = ls.get("waves_quiz_v3", { players: [], cycleStart }); return d.cycleStart !== cycleStart ? { players: [], cycleStart } : d; };
  const [data, setData] = useState(loadData);
  const [phase, setPhase] = useState("entry"); const [cq, setCq] = useState(0);
  const [answers, setAnswers] = useState([]); const [chosen, setChosen] = useState(null);
  const [showFact, setShowFact] = useState(false); const [score, setScore] = useState(0);
  const [view, setView] = useState("quiz");

  const playerName = currentUser?.name || currentUser?.email?.split("@")[0] || "Player";
  const existing = data.players.find(p => p.name.toLowerCase() === playerName.toLowerCase());
  const playedToday = existing?.lastPlayed === todayKey;
  const cycleDaysLeft = 30 - Math.floor((Date.now() - cycleStart) / 86400000);
  const cycleEndDate = new Date(cycleStart + 30 * 86400000).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

  function start() { setPhase("quiz"); setCq(0); setAnswers([]); setChosen(null); setShowFact(false); setScore(0); }
  function answer(idx) {
    if (chosen !== null) return;
    setChosen(idx); setShowFact(true);
    if (idx === dailyQs[cq].answer) setScore(s => s + 1);
    setAnswers(a => [...a, { chosen: idx, correct: idx === dailyQs[cq].answer }]);
  }
  function next() {
    if (cq + 1 >= dailyQs.length) {
      const final = answers.filter(a => a.correct).length + (chosen === dailyQs[cq].answer ? 1 : 0);
      const updated = { ...data };
      const ex = updated.players.find(p => p.name.toLowerCase() === playerName.toLowerCase());
      if (ex) { ex.totalCorrect = (ex.totalCorrect || 0) + final; ex.daysPlayed = (ex.daysPlayed || 0) + 1; ex.lastPlayed = todayKey; }
      else updated.players.push({ name: playerName, totalCorrect: final, daysPlayed: 1, lastPlayed: todayKey });
      updated.cycleStart = cycleStart;
      setData(updated); ls.set("waves_quiz_v3", updated);
      setPhase("result"); setView("leaderboard");
    } else { setCq(q => q + 1); setChosen(null); setShowFact(false); }
  }

  const sorted = [...data.players].sort((a, b) => b.totalCorrect - a.totalCorrect || b.daysPlayed - a.daysPlayed);

  return (
    <div style={{ paddingBottom: 90, maxWidth: 640, margin: "0 auto" }}>
      <div style={{ padding: "22px 18px 0" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 4 }}>
          <h1 style={{ fontSize: 24, fontWeight: 300, margin: 0, color: "#e8f0f8" }}>Liquid Intelligence</h1>
          <span style={{ fontSize: 11, color: C.accent, textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 700 }}>Daily</span>
        </div>
        <p style={{ color: C.muted, fontSize: 13, margin: "0 0 18px" }}>5 questions · refreshed daily · resets {cycleEndDate} ({cycleDaysLeft}d)</p>
        <div style={{ display: "flex", borderBottom: `1px solid ${C.border}`, marginBottom: 22 }}>
          {["quiz", "leaderboard"].map(t => (
            <button key={t} onClick={() => setView(t)} style={{ background: "none", border: "none", borderBottom: view === t ? `2px solid ${C.accent}` : "2px solid transparent", color: view === t ? C.accent : C.muted, padding: "8px 20px 11px", cursor: "pointer", fontSize: 13, fontFamily: "inherit", fontWeight: view === t ? 600 : 400, marginBottom: -1, textTransform: "capitalize" }}>
              {t === "quiz" ? "Today's Quiz" : "Leaderboard"}
            </button>
          ))}
        </div>
      </div>

      {view === "quiz" && (
        <div style={{ padding: "0 18px" }}>
          {phase === "entry" && (
            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: 24 }}>
              <p style={{ color: C.text, fontSize: 14, lineHeight: 1.6, margin: "0 0 16px" }}>Playing as <strong style={{ color: C.accent }}>{playerName}</strong>. Test your bar knowledge with 5 daily questions!</p>
              {playedToday
                ? <div style={{ background: C.accentDim, border: `1px solid ${C.accentGlow}`, borderRadius: 10, padding: "12px 16px", color: C.accent, fontSize: 13 }}>✓ You've already completed today's quiz! Check back tomorrow. Cycle total: <strong>{existing.totalCorrect}</strong></div>
                : <Btn onClick={start} full>Begin Today's Quiz →</Btn>}
            </div>
          )}
          {phase === "quiz" && (
            <div>
              <div style={{ display: "flex", gap: 5, marginBottom: 18 }}>
                {dailyQs.map((_, i) => <div key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i < cq ? C.accent : i === cq ? C.accentGlow : "rgba(255,255,255,0.07)", transition: "all 0.3s" }} />)}
              </div>
              <div style={{ fontSize: 12, color: C.muted, marginBottom: 8 }}>Question {cq + 1} of {dailyQs.length}</div>
              <h2 style={{ fontSize: 19, fontWeight: 400, color: "#e8f0f8", lineHeight: 1.5, margin: "0 0 20px" }}>{dailyQs[cq].q}</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 18 }}>
                {dailyQs[cq].options.map((opt, i) => {
                  let bg = C.card, border = C.border, col = C.text;
                  if (chosen !== null) { if (i === dailyQs[cq].answer) { bg = "rgba(48,209,88,0.1)"; border = "rgba(48,209,88,0.5)"; col = C.green; } else if (i === chosen) { bg = "rgba(255,69,58,0.1)"; border = "rgba(255,69,58,0.4)"; col = C.red; } }
                  return <button key={i} onClick={() => answer(i)} style={{ background: bg, border: `1px solid ${border}`, borderRadius: 12, padding: "13px 16px", color: col, fontSize: 14, fontFamily: "inherit", textAlign: "left", cursor: chosen !== null ? "default" : "pointer", transition: "all 0.2s", display: "flex", gap: 12, alignItems: "center" }}><span style={{ width: 26, height: 26, borderRadius: "50%", background: "rgba(255,255,255,0.05)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, flexShrink: 0 }}>{["A","B","C","D"][i]}</span>{opt}</button>;
                })}
              </div>
              {showFact && <div style={{ background: "rgba(74,158,202,0.07)", border: `1px solid rgba(74,158,202,0.2)`, borderRadius: 12, padding: "13px 16px", marginBottom: 16 }}><div style={{ fontSize: 11, color: C.accent, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>🍹 Did you know?</div><p style={{ color: C.text, fontSize: 13, lineHeight: 1.6, margin: 0 }}>{dailyQs[cq].fact}</p></div>}
              {chosen !== null && <Btn onClick={next} full>{cq + 1 < dailyQs.length ? "Next Question →" : "See My Results →"}</Btn>}
            </div>
          )}
          {phase === "result" && (
            <div style={{ textAlign: "center", padding: "20px 0" }}>
              <div style={{ fontSize: 56, marginBottom: 12 }}>{score === 5 ? "🏆" : score >= 3 ? "🥃" : "📚"}</div>
              <h2 style={{ fontSize: 28, fontWeight: 300, margin: "0 0 6px", color: "#e8f0f8" }}>{score} / 5</h2>
              <p style={{ color: C.muted, fontSize: 14, marginBottom: 24 }}>{score === 5 ? "Perfect! You're a true connoisseur." : score >= 3 ? "Solid knowledge — keep it up!" : "Room to grow. Study the menu!"}</p>
              <Btn onClick={() => { setPhase("entry"); setView("leaderboard"); }}>View Leaderboard →</Btn>
            </div>
          )}
        </div>
      )}

      {view === "leaderboard" && (
        <div style={{ padding: "0 18px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div><h3 style={{ margin: 0, fontWeight: 500, color: "#e8f0f8" }}>Monthly Rankings</h3><p style={{ margin: "2px 0 0", fontSize: 12, color: C.muted }}>{cycleDaysLeft} days until reset</p></div>
            <span style={{ fontSize: 11, color: C.accent, background: C.accentDim, borderRadius: 8, padding: "4px 10px" }}>Resets {cycleEndDate}</span>
          </div>
          {sorted.length === 0
            ? <div style={{ textAlign: "center", padding: "40px 0", color: C.muted }}><div style={{ fontSize: 36, marginBottom: 10 }}>🏆</div><p>No scores yet.</p><Btn onClick={() => setView("quiz")}>Take the Quiz</Btn></div>
            : <>
                <div style={{ display: "flex", gap: 10, marginBottom: 22, flexWrap: "wrap" }}>
                  {sorted.slice(0, 3).map((p, i) => (
                    <div key={p.name} style={{ flex: 1, minWidth: 100, background: i === 0 ? "rgba(255,214,10,0.05)" : C.card, border: `1px solid ${i === 0 ? "rgba(255,214,10,0.2)" : C.border}`, borderRadius: 14, padding: "14px 12px", textAlign: "center" }}>
                      <div style={{ fontSize: 26, marginBottom: 4 }}>{"🥇🥈🥉"[i*2]}{"🥇🥈🥉"[i*2+1]}</div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "#e8f0f8", marginBottom: 2 }}>{p.name}</div>
                      <div style={{ fontSize: 20, fontWeight: 700, color: i === 0 ? C.gold : C.accent }}>{p.totalCorrect}</div>
                      <div style={{ fontSize: 11, color: C.muted }}>{p.daysPlayed}d played</div>
                    </div>
                  ))}
                </div>
                <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, overflow: "hidden" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "32px 1fr 70px 56px 56px", padding: "9px 14px", borderBottom: `1px solid ${C.border}`, background: "rgba(255,255,255,0.02)" }}>
                    {["#","Name","✓","Days","Avg"].map(h => <div key={h} style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.07em" }}>{h}</div>)}
                  </div>
                  {sorted.map((p, i) => (
                    <div key={p.name} style={{ display: "grid", gridTemplateColumns: "32px 1fr 70px 56px 56px", padding: "12px 14px", borderBottom: i < sorted.length - 1 ? `1px solid ${C.border}` : "none", alignItems: "center", background: p.lastPlayed === todayKey ? "rgba(74,158,202,0.03)" : "transparent" }}>
                      <div style={{ fontSize: 13, color: ["#ffd60a","#c0c0c0","#cd7f32"][i] || C.muted, fontWeight: 700 }}>{i + 1}</div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ width: 28, height: 28, borderRadius: "50%", background: `hsl(${(p.name.charCodeAt(0) * 47) % 360},40%,35%)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "white", flexShrink: 0 }}>{p.name[0].toUpperCase()}</div>
                        <div><div style={{ fontSize: 13, color: "#e8f0f8", fontWeight: 500 }}>{p.name}</div>{p.lastPlayed === todayKey && <div style={{ fontSize: 10, color: C.accent }}>✓ today</div>}</div>
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: C.accent }}>{p.totalCorrect}</div>
                      <div style={{ fontSize: 13, color: C.text }}>{p.daysPlayed}</div>
                      <div style={{ fontSize: 13, color: C.text }}>{(p.totalCorrect / p.daysPlayed).toFixed(1)}</div>
                    </div>
                  ))}
                </div>
              </>
          }
        </div>
      )}
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// PROFILE MODAL
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function ProfileModal({ currentUser, onClose, onUpdate }) {
  const isAdmin = currentUser?.role === "admin" || currentUser?.role === "superadmin";
  const whitelist = ls.get("waves_whitelist", []);
  const userRecord = whitelist.find(u => u.email === currentUser?.email) || {};

  const [name, setName] = useState(userRecord.name || currentUser?.name || "");
  const [employeeId, setEmployeeId] = useState(userRecord.employeeId || "");
  const [msg, setMsg] = useState(null);

  function save() {
    const wl = ls.get("waves_whitelist", []);
    const updated = wl.map(u =>
      u.email === currentUser.email
        ? { ...u, name: name.trim() || u.name, employeeId: employeeId.trim() }
        : u
    );
    ls.set("waves_whitelist", updated);
    const updatedUser = { ...currentUser, name: name.trim() || currentUser.name, employeeId: employeeId.trim() };
    ls.set("waves_session", updatedUser);
    onUpdate(updatedUser);
    setMsg({ type: "ok", text: "✓ Profile updated successfully." });
    setTimeout(() => setMsg(null), 3000);
  }

  const initials = (name || currentUser?.email || "?").slice(0, 2).toUpperCase();
  const hue = ((currentUser?.email || "").charCodeAt(0) * 47) % 360;

  return (
    <Modal title="My Profile" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 24 }}>
        <div style={{ width: 72, height: 72, borderRadius: "50%", background: `hsl(${hue},45%,35%)`, border: `2px solid ${C.accent}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, fontWeight: 700, color: "white", marginBottom: 10 }}>
          {initials}
        </div>
        <div style={{ fontSize: 11, color: C.accent, background: C.accentDim, borderRadius: 20, padding: "3px 12px", fontWeight: 600, textTransform: "capitalize" }}>
          {currentUser?.role}
        </div>
      </div>

      {/* Read-only info */}
      <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 16px", marginBottom: 16 }}>
        <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 4 }}>Email</div>
        <div style={{ fontSize: 14, color: C.text }}>{currentUser?.email}</div>
      </div>

      {/* Name — editable only by admin */}
      <div style={{ marginBottom: 14 }}>
        <FieldLabel>Display Name</FieldLabel>
        {isAdmin ? (
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Your display name"
            style={{ width: "100%", background: C.navyLight, border: `1px solid ${C.border}`, borderRadius: 10, padding: "11px 14px", color: "white", fontSize: 14, outline: "none", fontFamily: "inherit", boxSizing: "border-box" }}
          />
        ) : (
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "11px 14px", color: C.muted, fontSize: 14 }}>
            {name || "—"}
            <span style={{ marginLeft: 10, fontSize: 11, color: C.muted, opacity: 0.6 }}>(contact admin to change)</span>
          </div>
        )}
      </div>

      {/* Employee ID — editable only by admin */}
      <div style={{ marginBottom: 18 }}>
        <FieldLabel>Employee ID</FieldLabel>
        {isAdmin ? (
          <input
            value={employeeId}
            onChange={e => setEmployeeId(e.target.value)}
            placeholder="e.g. EMP-001"
            style={{ width: "100%", background: C.navyLight, border: `1px solid ${C.border}`, borderRadius: 10, padding: "11px 14px", color: "white", fontSize: 14, outline: "none", fontFamily: "inherit", boxSizing: "border-box" }}
          />
        ) : (
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "11px 14px", color: C.muted, fontSize: 14 }}>
            {employeeId || "—"}
            <span style={{ marginLeft: 10, fontSize: 11, color: C.muted, opacity: 0.6 }}>(contact admin to change)</span>
          </div>
        )}
      </div>

      {!isAdmin && (
        <div style={{ background: "rgba(255,159,10,0.07)", border: "1px solid rgba(255,159,10,0.2)", borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 12, color: C.orange }}>
          🔒 Name and Employee ID can only be changed by an Admin. Contact your manager to update these fields.
        </div>
      )}

      {msg && (
        <div style={{ background: msg.type === "ok" ? "rgba(48,209,88,0.08)" : "rgba(255,69,58,0.08)", border: `1px solid ${msg.type === "ok" ? "rgba(48,209,88,0.3)" : "rgba(255,69,58,0.3)"}`, borderRadius: 10, padding: "10px 14px", marginBottom: 14, color: msg.type === "ok" ? C.green : C.red, fontSize: 13 }}>
          {msg.text}
        </div>
      )}

      {isAdmin && <Btn onClick={save} full>Save Profile</Btn>}
    </Modal>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ADMIN PAGE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function AdminPage({ currentUser, settings, onSettingsChange, onLogout }) {
  const isSuperAdmin = currentUser?.role === "superadmin";
  const [tab, setTab] = useState("whitelist");
  
  // Whitelist state
  const [whitelist, setWL] = useState(() => ls.get("waves_whitelist", []));
  const [newEmail, setNewEmail] = useState(""); const [newName, setNewName] = useState("");
  const [newPassword, setNewPassword] = useState(""); const [newRole, setNewRole] = useState("staff");
  const [newEmployeeId, setNewEmployeeId] = useState("");
  const [wlMsg, setWlMsg] = useState(null);
  const [enrollmentEmail, setEnrollmentEmail] = useState(null);

  // Roles state
  const [roles, setRolesState] = useState(() => getRoles());
  const [editingRole, setEditingRole] = useState(null); // key of role being edited
  const [editRoleLabel, setEditRoleLabel] = useState("");
  const [editRolePerms, setEditRolePerms] = useState({});
  const [newRoleName, setNewRoleName] = useState("");
  const [rolesMsg, setRolesMsg] = useState(null);

  function saveRoles(r) { setRolesState(r); ls.set("waves_roles", r); }
  function startEditRole(key) {
    setEditingRole(key);
    setEditRoleLabel(roles[key].label);
    setEditRolePerms({ ...roles[key].permissions });
  }
  function cancelEditRole() { setEditingRole(null); setEditRoleLabel(""); setEditRolePerms({}); }
  function saveEditRole() {
    if (!editRoleLabel.trim()) { setRolesMsg({ type: "err", text: "Role label is required." }); return; }
    const updated = { ...roles, [editingRole]: { ...roles[editingRole], label: editRoleLabel.trim(), permissions: editRolePerms } };
    saveRoles(updated);
    cancelEditRole();
    setRolesMsg({ type: "ok", text: "✓ Role saved." });
    setTimeout(() => setRolesMsg(null), 3000);
  }
  function togglePerm(perm) { setEditRolePerms(p => ({ ...p, [perm]: !p[perm] })); }
  function createRole() {
    const key = newRoleName.trim().toLowerCase().replace(/\s+/g, "_");
    if (!key) { setRolesMsg({ type: "err", text: "Enter a role name." }); return; }
    if (roles[key]) { setRolesMsg({ type: "err", text: "A role with that name already exists." }); return; }
    const defaultPerms = Object.fromEntries(Object.keys(PERMISSION_LABELS).map(k => [k, false]));
    const updated = { ...roles, [key]: { label: newRoleName.trim(), protected: false, permissions: defaultPerms } };
    saveRoles(updated);
    setNewRoleName("");
    setRolesMsg({ type: "ok", text: `✓ Role "${newRoleName.trim()}" created.` });
    setTimeout(() => setRolesMsg(null), 3000);
    startEditRole(key);
  }
  function deleteRole(key) {
    if (roles[key]?.protected) { setRolesMsg({ type: "err", text: "Built-in roles cannot be deleted." }); return; }
    const inUse = ls.get("waves_whitelist", []).some(u => u.role === key);
    if (inUse) { setRolesMsg({ type: "err", text: "Cannot delete a role that is assigned to users." }); return; }
    const { [key]: _, ...rest } = roles;
    saveRoles(rest);
    setRolesMsg({ type: "ok", text: "Role deleted." });
    setTimeout(() => setRolesMsg(null), 3000);
  }

  // Logo/branding state
  const [appName, setAppName] = useState(settings.appName);
  const [appTagline, setAppTagline] = useState(settings.appTagline || "");
  const [logoImage, setLogoImage] = useState(settings.logoImage || "");
  const [brandMsg, setBrandMsg] = useState(null);
  const logoFileRef = useRef(null);

  function saveWL(wl) { setWL(wl); ls.set("waves_whitelist", wl); }

  function addUser() {
    if (!newEmail.trim()) { setWlMsg({ type: "err", text: "Email is required." }); return; }
    const e = newEmail.trim().toLowerCase();
    if (whitelist.find(u => u.email.toLowerCase() === e)) { setWlMsg({ type: "err", text: "This email is already on the whitelist." }); return; }
    const displayName = newName.trim() || e.split("@")[0];
    const employeeId = newEmployeeId.trim();
    // Password is optional — if set here, store as hash; user can also create account themselves
    const passwordHash = newPassword.trim() ? btoa(newPassword.trim()) : undefined;
    const newEntry = { email: e, role: newRole, name: displayName, employeeId, added: Date.now(), ...(passwordHash ? { passwordHash } : {}) };
    const updated = [...whitelist, newEntry];
    saveWL(updated);
    setNewEmail(""); setNewName(""); setNewPassword(""); setNewRole("staff"); setNewEmployeeId("");
    setEnrollmentEmail({ email: e, name: displayName, role: newRole, employeeId });
    setWlMsg({ type: "ok", text: `✓ ${e} added. They can now create an account using this email.` });
    setTimeout(() => setWlMsg(null), 5000);
  }

  function removeUser(email) {
    const wl = ls.get("waves_whitelist", []);
    const isSA = wl.find(u => u.email === email)?.role === "superadmin";
    const otherSAExists = wl.filter(u => u.role === "superadmin" && u.email !== email).length > 0;
    if (isSA && !otherSAExists) { setWlMsg({ type: "err", text: "Cannot remove the only Super Admin." }); return; }
    saveWL(whitelist.filter(u => u.email !== email));
    setWlMsg({ type: "ok", text: "User removed." });
    setTimeout(() => setWlMsg(null), 3000);
  }

  function handleLogoUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { setBrandMsg({ type: "err", text: "Image must be under 2MB." }); return; }
    const reader = new FileReader();
    reader.onload = ev => { setLogoImage(ev.target.result); setBrandMsg({ type: "ok", text: "Logo loaded — click Save to apply." }); };
    reader.readAsDataURL(file);
  }

  function saveBranding() {
    const updated = { ...settings, appName: appName.trim() || "Waves", appTagline: appTagline.trim(), logoImage };
    onSettingsChange(updated);
    ls.set("waves_settings", updated);
    setBrandMsg({ type: "ok", text: "✓ Branding saved!" });
    setTimeout(() => setBrandMsg(null), 3000);
  }

  function clearLogo() { setLogoImage(""); setBrandMsg({ type: "ok", text: "Logo cleared — click Save to apply." }); }

  const tabs = isSuperAdmin ? ["whitelist", "roles", "branding"] : ["branding"];

  return (
    <div style={{ paddingBottom: 90, maxWidth: 700, margin: "0 auto" }}>
      <div style={{ padding: "22px 18px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18 }}>
          <div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 4 }}>
              <h1 style={{ fontSize: 24, fontWeight: 300, margin: 0, color: "#e8f0f8" }}>Admin Panel</h1>
              <span style={{ fontSize: 11, color: C.green, textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 700 }}>Active</span>
            </div>
            <p style={{ color: C.muted, fontSize: 13, margin: 0 }}>{currentUser?.email} · {currentUser?.role}</p>
          </div>
          <Btn onClick={onLogout} variant="ghost" style={{ fontSize: 12, padding: "8px 14px" }}>Sign Out</Btn>
        </div>

        {/* Sub-tabs */}
        <div style={{ display: "flex", borderBottom: `1px solid ${C.border}`, marginBottom: 24 }}>
          {tabs.map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ background: "none", border: "none", borderBottom: tab === t ? `2px solid ${C.accent}` : "2px solid transparent", color: tab === t ? C.accent : C.muted, padding: "8px 20px 12px", cursor: "pointer", fontSize: 13, fontFamily: "inherit", fontWeight: tab === t ? 600 : 400, marginBottom: -1, textTransform: "capitalize" }}>
              {t === "whitelist" ? "🔐 Access Control" : t === "roles" ? "🎭 Roles & Permissions" : "🎨 Branding"}
            </button>
          ))}
        </div>

        {/* ── WHITELIST TAB ── */}
        {tab === "whitelist" && isSuperAdmin && (
          <div>
            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: 22, marginBottom: 20 }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, color: "#e8f0f8", margin: "0 0 16px" }}>➕ Add New User</h3>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <TextInput label="Email Address *" value={newEmail} onChange={setNewEmail} placeholder="staff@email.com" type="email" />
                <TextInput label="Display Name" value={newName} onChange={setNewName} placeholder="e.g. Jamie Smith" />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <TextInput label="Password (optional — user can set their own)" value={newPassword} onChange={setNewPassword} placeholder="Or leave blank" type="text" />
                <TextInput label="Employee ID" value={newEmployeeId} onChange={setNewEmployeeId} placeholder="e.g. EMP-001" />
              </div>
              <div style={{ marginBottom: 12 }}>
                <FieldLabel>Role</FieldLabel>
                <select value={newRole} onChange={e => setNewRole(e.target.value)} style={{ background: C.navyLight, border: `1px solid ${C.border}`, borderRadius: 10, padding: "11px 14px", color: "white", fontSize: 14, width: "100%", fontFamily: "inherit", outline: "none", boxSizing: "border-box" }}>
                  {Object.entries(roles).filter(([k]) => k !== "superadmin").map(([key, r]) => (
                    <option key={key} value={key}>{r.label}</option>
                  ))}
                </select>
              </div>
              {wlMsg && <div style={{ background: wlMsg.type === "ok" ? "rgba(48,209,88,0.08)" : "rgba(255,69,58,0.08)", border: `1px solid ${wlMsg.type === "ok" ? "rgba(48,209,88,0.3)" : "rgba(255,69,58,0.3)"}`, borderRadius: 10, padding: "10px 14px", marginBottom: 12, color: wlMsg.type === "ok" ? C.green : C.red, fontSize: 13 }}>{wlMsg.text}</div>}
              <Btn onClick={addUser}>Add to Authorised List</Btn>

              {/* Enrollment email preview modal */}
              {enrollmentEmail && (
                <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
                  <div style={{ background: C.navy, border: `1px solid ${C.border}`, borderRadius: 18, padding: 28, maxWidth: 500, width: "100%", boxShadow: "0 24px 60px rgba(0,0,0,0.5)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
                      <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "#e8f0f8" }}>📧 Enrolment Details</h3>
                      <button onClick={() => setEnrollmentEmail(null)} style={{ background: "none", border: "none", color: C.muted, fontSize: 20, cursor: "pointer" }}>×</button>
                    </div>
                    <div style={{ background: C.navyDark, borderRadius: 12, padding: 20, border: `1px solid ${C.border}`, fontSize: 13, lineHeight: 1.8, color: C.text }}>
                      <div style={{ marginBottom: 10 }}>
                        <span style={{ color: C.muted }}>To: </span><span style={{ color: C.accent }}>{enrollmentEmail.email}</span>
                      </div>
                      <div style={{ marginBottom: 14 }}>
                        <span style={{ color: C.muted }}>Subject: </span><span>Welcome to Waves — Your Account Details</span>
                      </div>
                      <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 14, color: C.text }}>
                        <p style={{ margin: "0 0 10px" }}>Hi <strong style={{ color: "#e8f0f8" }}>{enrollmentEmail.name}</strong>,</p>
                        <p style={{ margin: "0 0 10px" }}>You've been authorised to access the <strong style={{ color: C.accent }}>Waves</strong> platform. Visit the app and use <strong>Create Account</strong> with the details below:</p>
                        <div style={{ background: C.navyMid, borderRadius: 8, padding: "12px 16px", margin: "12px 0", fontSize: 13 }}>
                          <div style={{ display: "grid", gridTemplateColumns: "110px 1fr", gap: 6 }}>
                            <span style={{ color: C.muted }}>Email:</span><span>{enrollmentEmail.email}</span>
                            <span style={{ color: C.muted }}>Name:</span><span>{enrollmentEmail.name}</span>
                            <span style={{ color: C.muted }}>Role:</span><span style={{ textTransform: "capitalize" }}>{enrollmentEmail.role}</span>
                            {enrollmentEmail.employeeId && <><span style={{ color: C.muted }}>Employee ID:</span><span>{enrollmentEmail.employeeId}</span></>}
                          </div>
                        </div>
                        <p style={{ margin: "10px 0 0", color: C.muted, fontSize: 12 }}>Please keep your login credentials secure. Contact your manager if you have any questions.</p>
                      </div>
                    </div>
                    <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end" }}>
                      <Btn onClick={() => setEnrollmentEmail(null)}>Close</Btn>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* User list */}
            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, overflow: "hidden" }}>
              <div style={{ padding: "14px 18px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ fontSize: 15, fontWeight: 600, color: "#e8f0f8", margin: 0 }}>Authorised Users</h3>
                <span style={{ fontSize: 12, color: C.muted, background: "rgba(255,255,255,0.04)", borderRadius: 8, padding: "3px 10px" }}>{whitelist.length} users</span>
              </div>
              {whitelist.map((user, i) => (
                <div key={user.email} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 18px", borderBottom: i < whitelist.length - 1 ? `1px solid ${C.border}` : "none" }}>
                  <div style={{ width: 36, height: 36, borderRadius: "50%", background: user.role === "superadmin" ? "rgba(255,214,10,0.15)" : C.accentDim, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, flexShrink: 0 }}>
                    {user.role === "superadmin" ? "👑" : user.role === "admin" ? "🔑" : "👤"}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, color: "#e8f0f8", fontWeight: 500, marginBottom: 2 }}>{user.name || user.email.split("@")[0]}</div>
                    <div style={{ fontSize: 12, color: C.muted, display: "flex", gap: 10 }}>
                      <span>{user.email}</span>
                      <span style={{ background: "rgba(255,255,255,0.05)", borderRadius: 6, padding: "1px 7px", textTransform: "capitalize" }}>{roles[user.role]?.label || user.role}</span>
                    </div>
                  </div>
                  {!(user.role === "superadmin" && whitelist.filter(u => u.role === "superadmin").length === 1) && (
                    <button onClick={() => removeUser(user.email)} style={{ background: "rgba(255,69,58,0.08)", border: "1px solid rgba(255,69,58,0.2)", color: C.red, borderRadius: 8, padding: "6px 12px", fontSize: 12, cursor: "pointer", fontFamily: "inherit", flexShrink: 0 }}>Remove</button>
                  )}
                  {user.role === "superadmin" && whitelist.filter(u => u.role === "superadmin").length === 1 && <span style={{ fontSize: 11, color: C.gold, padding: "4px 10px" }}>Protected</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── ROLES TAB ── */}
        {tab === "roles" && isSuperAdmin && (
          <div>
            {rolesMsg && <div style={{ background: rolesMsg.type === "ok" ? "rgba(48,209,88,0.08)" : "rgba(255,69,58,0.08)", border: `1px solid ${rolesMsg.type === "ok" ? "rgba(48,209,88,0.3)" : "rgba(255,69,58,0.3)"}`, borderRadius: 10, padding: "10px 14px", marginBottom: 14, color: rolesMsg.type === "ok" ? C.green : C.red, fontSize: 13 }}>{rolesMsg.text}</div>}

            {/* Create new role */}
            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: 20, marginBottom: 20 }}>
              <h3 style={{ fontSize: 15, fontWeight: 600, color: "#e8f0f8", margin: "0 0 14px" }}>➕ Create New Role</h3>
              <div style={{ display: "flex", gap: 10 }}>
                <input value={newRoleName} onChange={e => setNewRoleName(e.target.value)}
                  placeholder="e.g. Floor Manager"
                  style={{ flex: 1, background: C.navyLight, border: `1px solid ${C.border}`, borderRadius: 10, padding: "11px 14px", color: "white", fontSize: 14, fontFamily: "inherit", outline: "none", boxSizing: "border-box" }}
                  onFocus={e => e.target.style.borderColor = C.accent}
                  onBlur={e => e.target.style.borderColor = C.border}
                  onKeyDown={e => e.key === "Enter" && createRole()}
                />
                <Btn onClick={createRole}>Create Role</Btn>
              </div>
            </div>

            {/* Role editor — open for a specific role */}
            {editingRole && (
              <div style={{ background: "rgba(74,158,202,0.05)", border: `1px solid rgba(74,158,202,0.25)`, borderRadius: 16, padding: 22, marginBottom: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
                  <div>
                    <div style={{ fontSize: 11, color: C.accent, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>Editing Role</div>
                    <input value={editRoleLabel} onChange={e => setEditRoleLabel(e.target.value)}
                      style={{ background: "transparent", border: "none", borderBottom: `1px solid ${C.accent}`, color: "#e8f0f8", fontSize: 20, fontWeight: 600, fontFamily: "inherit", outline: "none", padding: "2px 4px", width: "100%" }}
                    />
                  </div>
                  <button onClick={cancelEditRole} style={{ background: "rgba(255,255,255,0.07)", border: "none", color: C.muted, width: 32, height: 32, borderRadius: "50%", cursor: "pointer", fontSize: 18 }}>×</button>
                </div>

                {/* Group permissions */}
                {Object.entries(
                  Object.entries(PERMISSION_LABELS).reduce((acc, [key, meta]) => {
                    if (!acc[meta.group]) acc[meta.group] = [];
                    acc[meta.group].push({ key, ...meta });
                    return acc;
                  }, {})
                ).map(([group, perms]) => (
                  <div key={group} style={{ marginBottom: 18 }}>
                    <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 600, marginBottom: 10 }}>{group}</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      {perms.map(({ key, label }) => {
                        const isOn = !!editRolePerms[key];
                        const isLocked = editingRole === "superadmin";
                        return (
                          <div key={key} onClick={() => !isLocked && togglePerm(key)}
                            style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: isOn ? "rgba(74,158,202,0.08)" : "rgba(255,255,255,0.02)", border: `1px solid ${isOn ? "rgba(74,158,202,0.25)" : C.border}`, borderRadius: 10, padding: "11px 14px", cursor: isLocked ? "not-allowed" : "pointer", transition: "all 0.15s", opacity: isLocked ? 0.6 : 1 }}>
                            <span style={{ fontSize: 13, color: isOn ? C.text : C.muted }}>{label}</span>
                            <div style={{ width: 40, height: 22, borderRadius: 11, background: isOn ? C.accent : "rgba(255,255,255,0.08)", border: `1px solid ${isOn ? C.accent : C.border}`, position: "relative", transition: "all 0.2s", flexShrink: 0 }}>
                              <div style={{ position: "absolute", top: 2, left: isOn ? 20 : 2, width: 16, height: 16, borderRadius: "50%", background: isOn ? "white" : C.muted, transition: "all 0.2s" }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}

                {editingRole !== "superadmin" && (
                  <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
                    <Btn onClick={cancelEditRole} variant="ghost" style={{ flex: 1 }}>Cancel</Btn>
                    <Btn onClick={saveEditRole} style={{ flex: 2 }}>Save Permissions ✓</Btn>
                  </div>
                )}
              </div>
            )}

            {/* Role list */}
            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, overflow: "hidden" }}>
              <div style={{ padding: "14px 18px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ fontSize: 15, fontWeight: 600, color: "#e8f0f8", margin: 0 }}>All Roles</h3>
                <span style={{ fontSize: 12, color: C.muted, background: "rgba(255,255,255,0.04)", borderRadius: 8, padding: "3px 10px" }}>{Object.keys(roles).length} roles</span>
              </div>
              {Object.entries(roles).map(([key, role], i, arr) => {
                const permCount = Object.values(role.permissions).filter(Boolean).length;
                const totalPerms = Object.keys(PERMISSION_LABELS).length;
                const isEditing = editingRole === key;
                return (
                  <div key={key} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 18px", borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : "none", background: isEditing ? "rgba(74,158,202,0.04)" : "transparent" }}>
                    <div style={{ width: 36, height: 36, borderRadius: "50%", background: key === "superadmin" ? "rgba(255,214,10,0.15)" : key === "admin" ? "rgba(48,209,88,0.1)" : C.accentDim, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>
                      {key === "superadmin" ? "👑" : key === "admin" ? "🔑" : key === "bartender" ? "🍸" : "🎭"}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14, color: "#e8f0f8", fontWeight: 600, marginBottom: 2 }}>{role.label}</div>
                      <div style={{ fontSize: 12, color: C.muted, display: "flex", gap: 8, alignItems: "center" }}>
                        <span style={{ fontFamily: "monospace", fontSize: 11, color: C.accent, background: C.accentDim, borderRadius: 4, padding: "1px 6px" }}>{key}</span>
                        <span>{permCount}/{totalPerms} permissions</span>
                        {role.protected && <span style={{ color: C.gold }}>· built-in</span>}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                      <button onClick={() => isEditing ? cancelEditRole() : startEditRole(key)}
                        style={{ background: isEditing ? C.accentDim : "rgba(255,255,255,0.06)", border: `1px solid ${isEditing ? C.accent : C.border}`, color: isEditing ? C.accent : C.text, borderRadius: 8, padding: "6px 12px", fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>
                        {isEditing ? "Editing…" : key === "superadmin" ? "View" : "Edit"}
                      </button>
                      {!role.protected && (
                        <button onClick={() => deleteRole(key)} style={{ background: "rgba(255,69,58,0.08)", border: "1px solid rgba(255,69,58,0.2)", color: C.red, borderRadius: 8, padding: "6px 12px", fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>Delete</button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ background: "rgba(74,158,202,0.05)", border: `1px solid rgba(74,158,202,0.15)`, borderRadius: 12, padding: 14, marginTop: 18 }}>
              <div style={{ fontSize: 12, color: C.accent, fontWeight: 700, marginBottom: 5 }}>💡 How Roles Work</div>
              <p style={{ fontSize: 12, color: C.muted, lineHeight: 1.6, margin: 0 }}>Roles control which pages and features each user can access. Assign roles to users in the Access Control tab. Changes take effect at next login. Built-in roles (superadmin, admin) cannot be deleted.</p>
            </div>
          </div>
        )}

        {/* ── BRANDING TAB ── */}
        {tab === "branding" && (
          <div>
            {/* Live Preview */}
            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: 22, marginBottom: 18 }}>
              <FieldLabel>Live Preview</FieldLabel>
              <div style={{ background: C.navy, borderRadius: 12, padding: "16px 20px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <AppLogo settings={{ appName, appTagline, logoImage }} size="md" />
                <span style={{ fontSize: 11, color: C.muted }}>Header preview</span>
              </div>
            </div>

            {/* Logo uploader */}
            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: 22, marginBottom: 18 }}>
              <h3 style={{ fontSize: 15, fontWeight: 600, color: "#e8f0f8", margin: "0 0 16px" }}>🖼 Logo Image</h3>
              {logoImage ? (
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
                  <img src={logoImage} alt="Current logo" style={{ width: 64, height: 64, objectFit: "contain", borderRadius: 10, background: C.navyLight, border: `1px solid ${C.border}`, padding: 4 }} />
                  <div>
                    <div style={{ fontSize: 13, color: C.text, marginBottom: 6 }}>Custom logo active</div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button onClick={() => logoFileRef.current?.click()} style={{ background: C.accentDim, border: `1px solid ${C.accentGlow}`, borderRadius: 8, padding: "6px 12px", color: C.accent, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>Replace</button>
                      <button onClick={clearLogo} style={{ background: "rgba(255,69,58,0.08)", border: "1px solid rgba(255,69,58,0.2)", borderRadius: 8, padding: "6px 12px", color: C.red, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>Remove</button>
                    </div>
                  </div>
                </div>
              ) : (
                <button onClick={() => logoFileRef.current?.click()}
                  style={{ width: "100%", border: `2px dashed ${C.border}`, borderRadius: 12, padding: "28px 20px", background: "transparent", color: C.muted, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, transition: "all 0.2s" }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = C.accent; e.currentTarget.style.background = C.accentDim; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.background = "transparent"; }}>
                  <span style={{ fontSize: 32 }}>📁</span>
                  <span style={{ fontSize: 14, color: C.text }}>Click to upload logo</span>
                  <span style={{ fontSize: 12 }}>PNG, JPG, SVG · Max 2MB</span>
                </button>
              )}
              <input ref={logoFileRef} type="file" accept="image/*" onChange={handleLogoUpload} style={{ display: "none" }} />
            </div>

            {/* App name & tagline */}
            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: 22, marginBottom: 18 }}>
              <h3 style={{ fontSize: 15, fontWeight: 600, color: "#e8f0f8", margin: "0 0 16px" }}>✏️ App Name & Tagline</h3>
              <TextInput label="App Name" value={appName} onChange={setAppName} placeholder="e.g. Waves" />
              <TextInput label="Tagline (shown under name)" value={appTagline} onChange={setAppTagline} placeholder="e.g. sports club" />
            </div>

            {brandMsg && <div style={{ background: brandMsg.type === "ok" ? "rgba(48,209,88,0.08)" : "rgba(255,69,58,0.08)", border: `1px solid ${brandMsg.type === "ok" ? "rgba(48,209,88,0.3)" : "rgba(255,69,58,0.3)"}`, borderRadius: 10, padding: "10px 14px", marginBottom: 14, color: brandMsg.type === "ok" ? C.green : C.red, fontSize: 13 }}>{brandMsg.text}</div>}
            <Btn onClick={saveBranding} full>Save Branding Changes</Btn>
          </div>
        )}
      </div>
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ROOT APP
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export default function App() {
  const [currentUser, setCurrentUser] = useState(() => ls.get("waves_session", null));
  const [page, setPage] = useState("cocktails");
  const [cocktails, setCocktails] = useState(() => ls.get("waves_cocktails", INITIAL_COCKTAILS));
  const [settings, setSettings] = useState(() => ls.get("waves_settings", { appName: "Waves", appTagline: "sports club", logoImage: "" }));
  const [showProfile, setShowProfile] = useState(false);

  // Seed superadmin email into whitelist if not present (without password — they must create account)
  useEffect(() => {
    const wl = ls.get("waves_whitelist", []);
    const exists = wl.find(u => u.email.toLowerCase() === SUPERADMIN_EMAIL.toLowerCase());
    if (!exists) {
      const name = SUPERADMIN_EMAIL.split("@")[0];
      ls.set("waves_whitelist", [{ email: SUPERADMIN_EMAIL, role: "superadmin", name, added: Date.now() }, ...wl]);
    } else if (exists.role !== "superadmin") {
      ls.set("waves_whitelist", wl.map(u => u.email.toLowerCase() === SUPERADMIN_EMAIL.toLowerCase() ? { ...u, role: "superadmin" } : u));
    }
  }, []);

  function handleLogin(user) { setCurrentUser(user); ls.set("waves_session", user); setPage("cocktails"); }
  function handleLogout() { setCurrentUser(null); ls.set("waves_session", null); setPage("cocktails"); }
  function handleProfileUpdate(updated) { setCurrentUser(updated); }

  const isSuperAdmin = currentUser?.role === "superadmin";
  const isAdmin = currentUser?.role === "admin" || currentUser?.role === "superadmin";
  const canSeeAdmin = hasPermission(currentUser, "page_admin");
  const displayName = currentUser?.name || currentUser?.email?.split("@")[0] || "";
  const initials = displayName.slice(0, 2).toUpperCase();
  const avatarHue = ((currentUser?.email || "").charCodeAt(0) * 47) % 360;

  const allNavItems = [
    { id: "cocktails", label: "Cocktails", icon: "🍹", perm: "page_cocktails" },
    { id: "batch", label: "Batch", icon: "🫙", perm: "page_batch" },
    { id: "quiz", label: "Intelligence", icon: "🧠", perm: "page_quiz" },
    { id: "admin", label: "Admin", icon: "🔐", perm: "page_admin" },
  ];
  const navItems = allNavItems.filter(item => hasPermission(currentUser, item.perm));

  if (!currentUser) return <LandingPage onLogin={handleLogin} settings={settings} />;

  return (
    <div style={{ minHeight: "100vh", background: C.navyDark, color: "white", fontFamily: "'Inter', -apple-system, sans-serif" }}>
      {/* Sticky header */}
      <div style={{ background: C.navy, borderBottom: `1px solid ${C.border}`, padding: "13px 18px", position: "sticky", top: 0, zIndex: 200 }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <AppLogo settings={settings} size="md" />
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {canSeeAdmin && (() => {
              const roles = getRoles();
              const roleLabel = roles[currentUser?.role]?.label || currentUser?.role;
              const isSA = currentUser?.role === "superadmin";
              return <span style={{ fontSize: 11, color: isSA ? C.gold : C.green, background: isSA ? "rgba(255,214,10,0.1)" : "rgba(48,209,88,0.1)", border: `1px solid ${isSA ? "rgba(255,214,10,0.25)" : "rgba(48,209,88,0.2)"}`, borderRadius: 20, padding: "3px 10px", fontWeight: 600 }}>{isSA ? "👑 " : ""}{roleLabel}</span>;
            })()}
            {/* Status + name */}
            <div style={{ display: "flex", alignItems: "center", gap: 6, background: C.card, border: `1px solid ${C.border}`, borderRadius: 20, padding: "4px 12px 4px 8px" }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: C.green, display: "inline-block", boxShadow: `0 0 6px ${C.green}` }} />
              <span style={{ fontSize: 12, color: C.text, fontWeight: 500, maxWidth: 120, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {displayName}
              </span>
              <span style={{ fontSize: 10, color: C.muted }}>· Logged in</span>
            </div>
            {/* Profile avatar button */}
            <button
              onClick={() => setShowProfile(true)}
              title="Edit profile"
              style={{ width: 36, height: 36, borderRadius: "50%", background: `hsl(${avatarHue},45%,35%)`, border: `2px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: "white", cursor: "pointer", flexShrink: 0, transition: "border-color 0.2s" }}
              onMouseEnter={e => e.currentTarget.style.borderColor = C.accent}
              onMouseLeave={e => e.currentTarget.style.borderColor = C.border}
            >
              {initials}
            </button>
          </div>
        </div>
      </div>

      {showProfile && (
        <ProfileModal
          currentUser={currentUser}
          onClose={() => setShowProfile(false)}
          onUpdate={handleProfileUpdate}
        />
      )}

      {/* Page */}
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        {page === "cocktails" && hasPermission(currentUser, "page_cocktails") && <CocktailsPage cocktails={cocktails} setCocktails={setCocktails} currentUser={currentUser} />}
        {page === "batch" && hasPermission(currentUser, "page_batch") && <BatchPage cocktails={cocktails} />}
        {page === "quiz" && hasPermission(currentUser, "page_quiz") && <QuizPage currentUser={currentUser} />}
        {page === "admin" && hasPermission(currentUser, "page_admin") && <AdminPage currentUser={currentUser} settings={settings} onSettingsChange={setSettings} onLogout={handleLogout} />}
        {!hasPermission(currentUser, `page_${page}`) && page !== "cocktails" && (
          <div style={{ padding: "80px 20px", textAlign: "center", color: C.muted }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
            <h2 style={{ color: "#e8f0f8", fontWeight: 400 }}>Access Restricted</h2>
            <p>Your role doesn't have permission to view this page.<br/>Contact your administrator.</p>
          </div>
        )}
      </div>

      {/* Bottom tab bar */}
      <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 300, background: C.navy, borderTop: `1px solid ${C.border}`, display: "flex" }}>
        {navItems.map(item => (
          <button key={item.id} onClick={() => setPage(item.id)}
            style={{ flex: 1, background: "none", border: "none", borderTop: page === item.id ? `2px solid ${C.accent}` : "2px solid transparent", color: page === item.id ? C.accent : item.id === "admin" && canSeeAdmin ? C.green : C.muted, padding: "10px 6px 13px", cursor: "pointer", fontFamily: "inherit", display: "flex", flexDirection: "column", alignItems: "center", gap: 3, transition: "all 0.18s" }}>
            <span style={{ fontSize: 20 }}>{item.icon}</span>
            <span style={{ fontSize: 10, fontWeight: page === item.id ? 700 : 400, letterSpacing: "0.04em" }}>{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
