# the need for zlin™

Hra online: https://mmzlin.github.io/the-need-for-zlin/

Jedna hra, tři místa, kde se hraje. Prohlížeč, Android a iOS berou stejnou složku `public/`.

Časovka z ulice Okružní po Jižních svazích do centra Zlína. Semafor, pět kontrolních bran, cíl u Baťova mrakodrapu. Mapa je stylizovaná, není to navigace. Účet, reklama ani měření návštěvnosti tu nejsou.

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
2. `api` nechte `"/api"`, dokud nechcete tabulku na cizí adrese. V aplikaci z obchodu takový požadavek zůstane v telefonu. Adresa začínající na `https://` posílá jméno a čas ven i z aplikace. Pak upravte `site/privacy.html`, datum, a formuláře obchodů.
3. `npm run build` a teprve potom nahrávejte `public/` nebo balíte aplikaci.
4. Název je označení hry, ne zapsaná ochranná známka. Než půjdou ven placené kampaně, projděte si kolizi se známými závodními značkami. Do textu v obchodě tu cizí značku nepište.

Texty k vložení do konzolí jsou v `store/listing.txt`. Obrázky: `assets/icon-only.png` (1024), `assets/feature-graphic.png` (1024×500), `assets/splash.png` (2732). Ikony do webu jsou v `assets/web/` a build je kopíruje do `public/`. Znovu: `npm run icons` (potřebuje ImageMagick).

## Prohlížeč

```
npm start
```

Hra je na `http://localhost:8080`. Na veřejný web nahrajte obsah `public/` (Netlify, Cloudflare Pages nebo jiný https). Prohlížeč ji nabídne k instalaci, když má manifest s ikonou 192 a 512 a běží na https. Ikona je v manifestu schválně jako PNG, samotné SVG Chrome na Androidu nestačí.

`public/config.js` s `api: "/api"` patří k serveru níže. Když server na hostingu není, tabulka spadne zpátky do zařízení a hra jede dál.

Zvuk a celá obrazovka na telefonu chtějí https. Místní `localhost` to má taky.

## Android a iOS

Připraveno je to, co jde bez Android Studia a Xcode: konfigurace Capacitoru 8.6.3, pluginy pro úvodní obrazovku, lištu, šířku a vibrace, a skript, který po vygenerování projektu nastaví targetSdk 36.

Na tomhle počítači generování nativních projektů neproběhlo. Není tu JDK, Android SDK ani Xcode, jen Command Line Tools. Node je 22.22. Capacitor 9 (aktuální řada k 6. 12. 2026) chce Node 24, Xcode 27 a Android Studio 2026.1.4, proto je projekt pinned na 8.6.3. Řada 8 je v údržbě do 30. 5. 2027. Před odesláním po tom datu přejděte na 9.

Až nástroje budou:

```
npm run native:add
npm run native:sync
```

`native:sync` sestaví `public/`, zkopíruje ho do projektů a nastaví:

- Android `compileSdk` a `targetSdk` 36. Nové aplikace a aktualizace na Google Play musí od 31. 8. 2026 cílit na Android 16 (API 36). Prodloužení šlo žádat do 1. 11. 2026. `minSdk` nechte na hodnotě šablony, target není nejnižší podporovaný systém.
- iOS jen na šířku, `UIRequiresFullScreen` (iPad se čtyřmi orientacemi jinak store nevezme), důvod pro náklon, `ITSAppUsesNonExemptEncryption` false. Hra používá jen běžné https.

V `capacitor.config.json` není `server.url`. Tu adresu nezapínejte. Aplikace by pak byla okno na web a do App Store nepatří.

Podpis Androidu (keystore) a certifikát Apple si nechte u sebe, do projektu je nedávejte. Účty: Google Play Console (jednorázový poplatek) a Apple Developer Program. Sestavení: Android Studio → Generate Signed App Bundle. Xcode → Archive → App Store Connect.

Ikony do šuplíku a úvodní obrazovky po `native:add` vygenerujte z `assets/icon-only.png` a `assets/splash.png` nástrojem `@capacitor/assets`, nebo je vložte v Android Studiu a Xcode. Soubory ve `public/` jsou pro prohlížeč a pro obsah WebView, ne pro ikonu na ploše systému.

### Co v konzoli zaškrtnout

Obchodní formuláře podle výchozího balíčku, ve kterém `api` není cizí https adresa:

- Cena: zdarma. Bez nákupů v aplikaci a bez reklam.
- Kategorie: závody / racing.
- Věk: bez násilí na postavách, bez strachu, sexu, sprostých slov, drog, hazardu a bez prohlížeče webu. Hráči si v aplikaci navzájem jména nevidí.
- Data safety (Play) a privacy nutrition (Apple): data se nesbírají a nesdílejí. Jméno a časy zůstávají v zařízení. Šablona Capacitoru má oprávnění INTERNET. Samo nic neposílá. Formulář se ptá na údaje, ne na tohle oprávnění.
- Jakmile `api` ukazuje na https server, už to neplatí. Sbírá se jméno, které hráč sám napíše, a čas jízdy. IP se na serveru drží jen v paměti kvůli limitu jeden zápis za 8 sekund a do tabulky se nezapisuje. Formulář upravte před vydáním té verze. Na webu se serverem to platí hned, stránka Soukromí to říká.
- Odkaz na soukromí: `https://vaše-doména/privacy.html`. Podpora: `https://vaše-doména/support.html`.
- Snímky obrazovky: `assets/store/01-start.jpg` (start, 3840×2160) a `assets/store/02-green-light.jpg` (zelená, užší okno). Jsou ze skutečné hry na tomhle počítači, se zapnutým místním serverem, proto tabulka píše „Sdílená“. Grafika výpisu je `assets/feature-graphic.png`.

Play u nahraného balíčku ještě hlídá zarovnání nativních knihoven na 16 KB stránky. To ověří až sestavený AAB v Android Studiu a předkontrola v Play Console. Tady se balíček nestavěl, tak to za hotové neberte.

## Server se sdílenou tabulkou

Volitelný. Bez něj má každý hráč tabulku u sebe.

```
node server/server.js
```

`PORT` (8080), `DATA_FILE` (`data/times.json`, složka musí zůstat a být zapisovatelná), `ADMIN_TOKEN` (vynulování), `MIN_SECONDS` (20).

```
docker build -t zlin . && docker run -p 8080:8080 -v zlin-data:/data -e ADMIN_TOKEN=... zlin
```

Vynulování: `curl -X DELETE -H "Authorization: Bearer $ADMIN_TOKEN" https://vaše-doména/api/times`

Za reverzní proxy předejte `X-Forwarded-For`, jinak se limit počítá z adresy proxy. Čas měří prohlížeč. Server hlídá meze a četnost, podvodu nezabrání. Pětinásobný Shift maže jen místní tabulku. Tabulku na serveru maže jen příkaz výše.

Když hra a API nejsou na stejné doméně, dejte do `config.js` celou adresu `https://…`. Výchozí server posílá CORS `*`. Na GitHub Pages tabulka zůstane v zařízení: statický hosting `/api` nemá.

## Vývoj

`src/` jsou čitelné zdroje. `npm run build` z nich udělá `public/` (esbuild, cíl ES2019, Three.js r128 leží v `vendor/`, žádné CDN). `npm run icons` překreslí značku.

Ovládání: šipky nebo WASD, mezerník ruční brzda, C pohled, T tabulka, M zvuk, R nová jízda. Na telefonu tlačítka, případně náklon. Nejlépe na šířku.

Cíl: Safari 13+, Chrome/Edge 70+, Firefox 78+, Android WebView. Bez WebGL hra řekne, že scénu nezobrazí. Firefox, Safari a skutečný telefon tu při přípravě vydání neběžely. Než to půjde do obchodu, projeďte jednu jízdu na iPhonu a jednom Androidu.
