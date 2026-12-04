# Folytatási állapot — 2026-12-04

## Aktív feladat

GA4 bevezetése a weboldalba, a Vercel Analytics megtartásával. A felhasználó jóváhagyta a megvalósítást, először TEST előnézetben; az élesítés csak sikeres teszt után következik. A jelen csomag nem módosít Sanity-adatokat vagy éles környezeti változókat.

Webrepo: devAkwedukt/akwedukt. Kiindulási main: 120eeb738553ed88c4614b2c2f23059a7c5f18c0. Felhasználó gépén: /home/bus/akwedukt-survival-guide.VE5sCD. Vercel: devakwedukts-projects/akwedukt-web. Studio: https://akwedukt.sanity.studio/.

A produkciós GA4 Firebase-integráció engedélyezett, meglévő Firebase: akwedukt-bf41c. Webes éles ID: G-1D58316L6W. Külön Akwedukt TEST tulajdon, webes ID: G-S8EE9Y25J3. A konzolbeli keresés- és űrlapmérés, illetve előzményalapú automatikus oldalmegtekintés kikapcsolását kértük; valódi előnézeti eseményekkel még ellenőrizni kell.

## Elkészült helyben

- GA4 csak analitikai beleegyezés után indul, reklámengedélyek megtagadva.
- Klaro helyi, lockfile-ban rögzített csomagja; új hozzájárulás kérése, visszavonás, láblécgomb.
- Egyedi Next útvonalanként egyszeri page_view; query és hash kihagyása.
- TEST/éles mérési azonosító és host védelmek.
- Tartalomnyelv Sanity locale alapján a cikkekben; a külön SG cikkeknél nincs ilyen mező, ezért unknown.
- Android WebView kizárása a webes mérésből a későbbi natív adatfolyam miatt.
- Külön lengyel adatvédelmi szövegtervezet, nem publikálva.

## Következő lépések

1. A patch alkalmazása a felhasználó gépén új fejlesztési ágra, CI és push.
2. Vercel Preview: NEXT_PUBLIC_GA_MEASUREMENT_ID=G-S8EE9Y25J3, Sanity dataset production; előnézet újraépítése. Production GA-változó egyelőre ne legyen beállítva.
3. A GA4.md ellenőrzőlista szerint valódi böngészős Network + Realtime teszt. A helyi DOM-teszt nem bizonyítja a Google-kérések vagy az újratöltés hálózati viselkedését.
4. Telefonos Google Analytics appban helyes tulajdon és adatok ellenőrzése.
5. Adatvédelmi tájékoztató véglegesítése: KRS-eltérés, Vercel/levelezés hosting, adatmegőrzés és adattovábbítás tisztázása. Tervezet csak jóváhagyás után kerülhet Sanitybe.
6. Sikeres teszt és jóváhagyás után kód élesítése, production ID beállítása és ismételt ellenőrzés.
7. Android GA4 integráció a második fázisban, külön hozzájárulás és eseményterv alapján.

## Android és korábbi dokumentáció

Android: Buszter/akwedukt-android, feature/news-media-update-reminders. A korábbi központi dokumentáció a docs/handover alatt van; offline csomag: Akwedukt-dokumentacio-2026-12-02.zip. Az 1.0.7 (9) AAB elkészült és a felhasználó feltöltötte a Playbe, de a tényleges megjelenés még nincs ebben a munkamenetben igazolva. Csak megjelenés után legyen a Sanity android-app-release értéke versionCode=9, versionName=1.0.7 és a tényleges megjelenési dátum.

Kulcsok: Biztonságosan mentve a felhasználó által. Jelszókezelő neve és titkos értékek nem kerülnek dokumentációba.
