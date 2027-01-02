# the need for zlin™

Hra online: https://mmzlin.github.io/the-need-for-zlin/

Jedna hra, tři místa, kde se hraje. Prohlížeč, Android a iOS berou stejnou složku `public/`.

Dvě časovky a čtyři auta, vybírají se v hlavním menu. **1. Jižní svahy:** z ulice Okružní serpentinami do centra Zlína, cíl u Baťova mrakodrapu, mapa je stylizovaná. **2. Nad Stráněmi:** skutečné ulice 1 : 1 (Nad Stráněmi, Slunečná, Okružní, Družstevní, kolem univerzity zpátky), cíl u č. p. 4686. Obě mají semafor a pět kontrolních bran. Účet, reklama ani měření návštěvnosti tu nejsou.

## Kam s tím

| Kde | Co hráč dostane | Odkud se to bere |
|---|---|---|
| Prohlížeč | stránka, jde přidat na plochu, po prvním načtení jede i bez sítě | statický hosting složky `public/` |
| Android | aplikace v Google Play, soubory hry uvnitř, bez sítě | Capacitor, složka `android/` |
| iOS | aplikace v App Store, soubory hry uvnitř, bez sítě | Capacitor, složka `ios/` |

Aplikace v obchodech nenačítá web za běhu. Apple takovou prázdnou obálku webu vrací (pravidlo 4.2). Hra je v balíčku, vibrace, šířka a úvodní obrazovka jsou nativní. Prohlížeč zůstává stejná hra, jen bez obalu.

Identifikátor aplikace je `cz.needforzlin.game`. Po prvním odeslání do obchodu už nejde změnit. Než ho odešlete, rozhodněte se, že u něj zůstanete.

## Než to uvidí někdo jiný

1. V `public/config.js` vyplňte `publisher` (jméno a adresa) a `contact` (e-mail). Stránky Soukromí a Podpora je samy vypíšou. Bez toho je do obchodu nedávejte.
2. Veřejný web i aplikace berou sdílenou tabulku z `site/config.js` (build ji zkopíruje do `public/config.js`). Pole `anon` je veřejný klíč; mazání drží pravidla na serveru. `publisher` a `contact` doplňte před obchodem.
3. `npm run release:check` sestaví hru, pustí testy a vypíše, co ještě chybí. Teprve potom nahrávejte `public/` nebo balte aplikaci.
4. Název je označení hry, ne zapsaná ochranná známka. Než půjdou ven placené kampaně, projděte si kolizi se známými závodními značkami. Do textu v obchodě tu cizí značku nepište.

Texty k vložení do konzolí jsou v `store/listing.txt`. Obrázky: `assets/icon-only.png` (1024), `assets/feature-graphic.png` (1024×500), `assets/splash.png` (2732). Ikony do webu jsou v `assets/web/` a build je kopíruje do `public/`. Zdroje jsou `assets/icon.svg` (ikona) a `assets/cover.jpg` (snímek ze hry se všemi auty), z nich je i náhled odkazu `assets/web/og.jpg`. Build mu dá jméno podle obsahu, ať messengery nezobrazují starý obrázek z paměti. Znovu: `npm run icons` (potřebuje Playwright s Chromiem).

## Prohlížeč

```
npm start
```

Hra je na `http://localhost:8080`. Na veřejný web nahrajte obsah `public/` (Netlify, Cloudflare Pages nebo jiný https). Prohlížeč ji nabídne k instalaci, když má manifest s ikonou 192 a 512 a běží na https. Ikona je v manifestu schválně jako PNG, samotné SVG Chrome na Androidu nestačí.

`public/config.js` míří na jednu sdílenou tabulku (Supabase, Frankfurt). Každé auto má na každé trati vlastní (`times`, `times_nad`, k nim `_brouk`, `_dodavka` a `_kombi`), telefon, počítač i GitHub Pages vidí stejných deset nejlepších časů. Mezičas v bráně se porovnává s rekordem všech hráčů (`times_splits`, nahrává ho zařízení držitele rekordu). Dokud mezičasy rekordu na serveru nejsou, porovnává se s vlastní nejlepší jízdou a hra to napíše. Bez sítě hra jede dál, zápis do tabulky počká na spojení.

### Vydání na GitHub Pages

```
npm run publish:pages
```

Skript projde kontrolou výš, ukáže změny proti webu a nahraje `public/` na větev `gh-pages`, až když napíšete „ano“. Verzi není potřeba zvyšovat ručně: build ji počítá z obsahu a zapisuje ji do adres skriptů i do `sw.js`.

Zvuk a celá obrazovka na telefonu chtějí https. Místní `localhost` to má taky.

## Android a iOS

Připraveno je to, co jde bez Android Studia a Xcode: konfigurace Capacitoru 8.6.3, pluginy pro úvodní obrazovku, lištu, otočení a vibrace, a skript, který po vygenerování projektu nastaví targetSdk 36.

Na tomhle počítači generování nativních projektů neproběhlo. Není tu JDK, Android SDK ani Xcode, jen Command Line Tools. Node je 22.22. Capacitor 9 (aktuální řada k 6. 12. 2026) chce Node 24, Xcode 27 a Android Studio 2026.1.4, proto je projekt pinned na 8.6.3. Řada 8 je v údržbě do 30. 5. 2027. Před odesláním po tom datu přejděte na 9.

Až nástroje budou:

```
npm run native:add
npm run native:sync
```

`native:sync` sestaví `public/`, zkopíruje ho do projektů a nastaví:

- Android `compileSdk` a `targetSdk` 36. Nové aplikace a aktualizace na Google Play musí od 31. 8. 2026 cílit na Android 16 (API 36). Prodloužení šlo žádat do 1. 11. 2026. `minSdk` nechte na hodnotě šablony, target není nejnižší podporovaný systém.
- iOS na výšku i na šířku, `UIRequiresFullScreen` (hra si při náklonu drží otočení), důvod pro náklon, `ITSAppUsesNonExemptEncryption` false. Hra používá jen běžné https.

V `capacitor.config.json` není `server.url`. Tu adresu nezapínejte. Aplikace by pak byla okno na web a do App Store nepatří.

Podpis Androidu (keystore) a certifikát Apple si nechte u sebe, do projektu je nedávejte. Účty: Google Play Console (jednorázový poplatek) a Apple Developer Program. Sestavení: Android Studio → Generate Signed App Bundle. Xcode → Archive → App Store Connect.

Ikony do šuplíku a úvodní obrazovky po `native:add` vygenerujte z `assets/icon-only.png` a `assets/splash.png` nástrojem `@capacitor/assets`, nebo je vložte v Android Studiu a Xcode. Soubory ve `public/` jsou pro prohlížeč a pro obsah WebView, ne pro ikonu na ploše systému.

### Co v konzoli zaškrtnout

Obchodní formuláře, když `config.js` posílá časy na sdílenou tabulku:

- Cena: zdarma. Bez nákupů v aplikaci a bez reklam.
- Kategorie: závody / racing.
- Věk: bez násilí na postavách, bez strachu, sexu, sprostých slov, drog, hazardu a bez prohlížeče webu.
- Data safety (Play) a privacy nutrition (Apple): hráč může uložit přezdívku a čas jízdy do sdílené tabulky. Jméno vidí ostatní hráči. IP se do tabulky nezapisuje. Šablona Capacitoru má oprávnění INTERNET.
- Odkaz na soukromí: `https://vaše-doména/privacy.html`. Podpora: `https://vaše-doména/support.html`.
- Snímky obrazovky: `assets/store/01-start.jpg` (start, 3840×2160) a `assets/store/02-green-light.jpg` (zelená, užší okno). Jsou ze skutečné hry na tomhle počítači, se zapnutým místním serverem, proto tabulka píše „Sdílená“. Grafika výpisu je `assets/feature-graphic.png`.

Play u nahraného balíčku ještě hlídá zarovnání nativních knihoven na 16 KB stránky. To ověří až sestavený AAB v Android Studiu a předkontrola v Play Console. Tady se balíček nestavěl, tak to za hotové neberte.

## Server se sdílenou tabulkou

Veřejná hra už tabulku sdílí. Níže je volitelný vlastní Node server, kdybyste tabulku hostovali sami a v `site/config.js` dali `api: "/api"`.

```
node server/server.js
```

`PORT` (8080), `DATA_FILE` (`data/times.json`, složka musí zůstat a být zapisovatelná), `ADMIN_TOKEN` (vynulování), `MIN_SECONDS` (20).

```
docker build -t zlin . && docker run -p 8080:8080 -v zlin-data:/data -e ADMIN_TOKEN=... zlin
```

Vynulování: `curl -X DELETE -H "Authorization: Bearer $ADMIN_TOKEN" https://vaše-doména/api/times`

Za reverzní proxy předejte `X-Forwarded-For`, jinak se limit počítá z adresy proxy. Čas měří prohlížeč. Server hlídá meze a četnost, podvodu nezabrání. Pětinásobný Shift maže jen místní tabulku. Tabulku na serveru maže jen příkaz výše.

Veřejný web má v `public/config.js` adresu sdílené tabulky (Supabase, Frankfurt). Strukturu všech čtyř tabulek zakládá `server/times.sql`. Jde pustit opakovaně, existující časy nemění ani nemaže; v každé tabulce zůstává až 1000 časů. Když server některou tabulku nemá, hra časy drží v zařízení a po jejím založení je sama odešle. `anon` je veřejný klíč; přístup k řádkům drží RLS (čtení a vklad platného času, ne mazání).

## Vývoj

`src/` jsou čitelné zdroje. `npm ci` nainstaluje nástroje, `npm run build` z nich udělá `public/` (esbuild, cíl ES2019, Three.js r128 leží v `vendor/`, žádné CDN). `npm test` ověří frontu časů, server, režim bez sítě, návaznost tratí, aut a tabulek a projede obě trati oběma auty bez prohlížeče. `npm run icons` překreslí značku.

Denní dobu a počasí losuje každá jízda. Na zkoušku je zamkne adresa: `?pocasi=` (jasno, polojasno, zatazeno, mlha, mrholeni, dest, bourka) a `?doba=` (rano, dopoledne, poledne, odpoledne, podvecer). `#debug` zpřístupní stav hry v konzoli jako `__g`.

`npm start` čte `site/config.js`, takže i místní hra zapisuje do ostré tabulky. Na zkoušení dejte v `public/config.js` `api: "/api"`, další build to vrátí.

Trať vybírá `src/track.js` podle volby hráče, adresa `?trat=1` nebo `?trat=2` má přednost. Svět se staví jednou při načtení, změna trati stránku načte znovu. Druhá trať: `src/naddata.js` jsou podklady vygenerované z map (ručně neupravovat), `src/nadnet.js` ulice, křižovatky a trasa, `src/nadtex.js` fasády kreslené podle skutečných domů, `src/nadworld.js` domy, Segment, značení a zeleň.

Auta: `src/cars.js` drží jejich seznam, jízdní vlastnosti pro obě tratě, zvuk a názvy tabulek. Vybírají se v hlavním menu a mění se hned, bez načítání stránky (`useCar` v `src/game.js`); adresa `?auto=kupe`, `?auto=brouk`, `?auto=dodavka` nebo `?auto=kombi` má přednost před uloženou volbou, výměna v menu ji z adresy odebere. Nové auto znamená záznam v `CARS`, model a kabinu v `GARAGE` (`src/game.js`), kartu v menu a dvě tabulky v `server/times.sql` a `server/server.js`; test ohlásí, co z toho chybí.

- Kupé V8: `src/carbody.js` tvar, `src/racekit.js` závodní díly a polep (startovní číslo je `RACE_NUMBER`), `src/car.js` sestava, `src/interior.js` kabina.
- Brouk 1500, ročník 1967: `src/broukbody.js` tvar, `src/brouk.js` sestava, závodní díly a polep (`BROUK_NUMBER`), `src/broukin.js` kabina.
- Dodávka TD, ročník 2000: `src/dodavkabody.js` tvar složený z vodorovných řezů, `src/dodavka.js` sestava, závodní díly a polep (`DODAVKA_NUMBER`), `src/dodavkain.js` kabina. Má pohon předních kol (`front` v `src/physics.js`) a kouří saze (`soot` v `src/fx.js`).
- Kombi RS po faceliftu 2009–2013, diesel 125 kW: `src/kombibody.js` tvar, `src/kombi.js` sestava, `src/kombiin.js` kabina. Čistě sériové provedení se stejným výkonem na obou tratích, drobná rez na spodku pátých i bočních dveří a na prazích. Rozměry a polohy dílů jsou změřené z fotek skutečného vozu. Z výfuku nejde nic vidět (`stock` v `src/fx.js`), zvuk je `tdi` v `src/engine.js`. Společný stavitel karoserie z vodorovných řezů je `src/slicebody.js`.

Znaky a jména výrobců na autech ani v textech schválně nejsou.

`src/engine.js` počítá smyčky motorů (V8, boxer a diesel), `src/sound.js` je míchá a přidává turbo.

Hlavní menu: karty tratí jsou v `src/index.html` (obrys trasy je hotová křivka), `show` v `src/track.js` určuje, kde v něm stojí auto. Kamera drží auto v prázdném poli `#stage`, takže se rozvržení dá měnit jen ve stylech. Písmo Saira (licence OFL, `assets/web/saira-OFL.txt`) je osekané na českou sadu a součástí hry.

Podklady druhé trati: © přispěvatelé OpenStreetMap (ODbL) a © ČÚZK, DMR 5G a DMP 1G (CC BY 4.0). Uvedení zdroje na úvodní obrazovce a na stránce Podpora musí zůstat.

Ovládání: šipky nebo WASD, mezerník ruční brzda, C pohled, T tabulka, M zvuk, R nová jízda. P pauza. Na telefonu a tabletu s gyroskopem se zatáčí náklonem (`src/tilt.js`), plyn a brzdy jsou na tlačítkách; bez gyroskopu nebo podle volby hráče i zatáčení na tlačítkách. Na výšku i na šířku.

Na Macu `npm run test:browser` spustí hru ve WebKitu (jádro Safari): 12 velikostí telefonů a tabletů v obou otočeních, dotyky, pauzu, ztrátu grafiky a celou jízdu prsty. Stačí Command Line Tools. Pro Android otevřete hru v Chromu s emulací telefonu (DevTools), vložte do konzole `test/browser/android.js` a spusťte `await checkAndroid()`; stejně jde pustit i ostatní soubory ze složky. Zkouška nenahrazuje skutečný telefon: výkon, zvuk a náklon ověří jen ten.

Cíl: Safari 13+, Chrome/Edge 70+, Firefox 78+, Android WebView. Bez WebGL hra řekne, že scénu nezobrazí. Jádro Safari je vyzkoušené na Macu, Firefox a skutečný telefon při přípravě neběžely. Než to půjde do obchodu, projeďte jednu jízdu na iPhonu a jednom Androidu.
