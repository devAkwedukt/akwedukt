# Studio napló — TEST, 2026-12-11

Ez egy tesztelésre előkészített implementáció, NEM éles telepítés.

## Elfogadott terv

Lengyel felület; minden Sanity project administrator; szerveroldali ellenőrzés.
30 napos aktív megőrzés Redis TTL-lel. Megnyitáskor mai lengyel helyi nap.
Dátumtól–ig, felhasználó (Wszyscy), teljes szöveges ékezetfüggetlen keresés a lenyitott és rejtett részletekben.
Egybefüggő cikk/azonos személy módosításai összevonva: 5 perc inaktivitás vagy más szereplő/dokumentum/művelet lezárja. Publikálás, törlés külön esemény.
Pasztellszínek, régi/új mezőértékek, fájlnevek és kép-előnézetek, tartalomlinkek.
Facebook-import eredménye és általános hibaüzenete külön esemény; robotazonosítóhoz AUDIT_ACTOR_LABELS_JSON adhat nevet.

## Határok — ne állítsunk teljes auditot

- Bejelentkezés/kijelentkezés és adminisztrációs szerepkörváltozások még NINCSENEK integrálva. A felület ezt kiírja.
- Szerveroldali webhook minden releváns content módosítást lát, API-n kívül is; nem csak Studio-klikkelést.
- Egy published dokumentum törlése önmagában nem bizonyít teljes törlést: lehet unpublish. A felirat szándékosan egyértelműen kettős.
- Native Studio publishing törölhet draftot; a nyers draft delete külön látható, nem állítjuk hogy a cikk veszett el.
- Egy nagy objektum/Portable Text mező teljes régi és új JSON értéke jelenik meg. Ez teljes, de nem szóról szóra színezett diff.
- Titkosnak jelölt kulcsok, Bearer tokenek, tokenes URL-ek szűrve. Szabad szövegbe kézzel beírt tetszőleges titok felismerése nem garantálható; ilyen adatot nem szabad tartalmi mezőbe írni.
- A felhasználó nevét az AUDIT_ACTOR_LABELS_JSON ellenőrzött adminisztrátori térképe adja; enélkül a hiteles Sanity actor ID látszik, nem kitalált név.
- Projektadmin-jog ellenőrzése minden GET kérésnél a Sanity Projects API-val. Robots és editorok tiltva. Implicit szervezeti admin és cookie-only Studio belépés élő tesztje még szükséges; hiányzó token esetén tiltott hozzáférés, nincs kézi tokenbekérő.
- 20 000 nyers esemény felett a kérés látható hibával rövidebb dátumot kér, soha nem keres csonkolt adathalmazon.
- A TTL az eredeti eseménytől számol, deduplikált retry nem hosszabbítja. A szolgáltató saját infrastruktúra-backupjainak törlési rendje külön feltétel; az adminfelület 30 napnál régebbit nem szolgál ki.

## Elszigetelt tesztkörnyezet

Szükséges: development (vagy külön test) Sanity dataset, külön TEST Studio-host, Vercel Preview endpoint, külön Redis REST adatbázis.
A meglévő production datasetet NE módosítsuk, NE futtassuk a repo `seed` scriptjét (az töröl development adatokat).
A külön Redis REST szolgáltatás még nincs létrehozva/hozzákötve. Infrastruktúra hozzáférés szükséges a folytatáshoz.
Használható például Vercel Marketplace Upstash Redis REST adatbázis. Csomag/ár és adatmegőrzési feltételek ellenőrzése provisioning előtt; nincs fizetős erőforrás automatikus létrehozás.
Ne használjunk böngészőoldali Redis tokent; a Studio csak a saját session tokenjét küldi az explicit konfigurált saját API-nak.

### Backend (csak Preview)

AUDIT_ENABLED=true
AUDIT_MODE=test
AUDIT_SOURCE_DATASET=development
AUDIT_START_AT=<bekapcsolás pillanata UTC ISO>
AUDIT_REDIS_REST_URL=<TEST REST URL>
AUDIT_REDIS_REST_TOKEN=<TEST REST token>
AUDIT_WEBHOOK_SECRET=<új legalább 32 karakteres véletlen titok>
AUDIT_STUDIO_ORIGINS=https://<külön-test-host>.sanity.studio,http://localhost:3333
AUDIT_ACTOR_LABELS_JSON={"<ellenőrzött-user-id>":"Anna","<FB-robot-id>":"Facebook-import"}
AUDIT_SANITY_READ_TOKEN=<opcionális, kizárólag test dataset olvasására; fájlnevekhez>
NEXT_PUBLIC_SANITY_PROJECT_ID=y9ft9x9m

A tokeneket és titkokat csak env-be írjuk; soha nem commitoljuk.
Preview mode + production dataset esetén a backend kikapcsolva marad.

### TEST Studio

SANITY_STUDIO_AUDIT_ENABLED=true
SANITY_STUDIO_AUDIT_MODE=test
SANITY_STUDIO_AUDIT_API_URL=https://<preview-host>.vercel.app
SANITY_STUDIO_DATASET=development
A projekt többi Studio env-je a meglévő konfigurációból származik.
Külön hostot kell választani; nem `akwedukt.sanity.studio` éles deploy.
A Preview védelmének engednie kell a Sanity webhookot és a teszt Studio API-hívását. Ne kapcsoljuk ki az egész production projekt védelmét.

### Webhook (csak development/test dataset)

URL: https://<preview-host>.vercel.app/api/audit/webhook
Trigger: create, update, delete; drafts ÉS versions engedélyezve.
API version: v2025-02-19 vagy újabb.
Secret: AUDIT_WEBHOOK_SECRET.
Filter: !(\_type in ["system.group"])
Projection: a webhook-projection.groq fájl.
Az index/dokumentumok nem Sanityben vannak, ezért nincs önmagát naplózó kör.
1 MB fölötti változásra külön limit/fragmentálás vizsgálata szükséges; határteszt nélkül nem élesíthető.

## Kötelező élő tesztek az élesítés előtt

[ ] TEST admin látja a Dziennik eszközt és a backend is engedi.
[ ] Editor nem látja; közvetlen API hívással sem olvas; robot nem olvas.
[ ] Hiányzó/érvénytelen auth 403; hibás webhook aláírás 401; rossz dataset 403.
[ ] Cikk létrehozás, többszöri módosítás, publikálás, unpublish és törlés.
[ ] Két szerkesztő ugyanazon cikken, külön eseményekkel.
[ ] Hosszú szöveg régi/új tartalma kereshető a rejtett részben is.
[ ] Médiafeltöltés, kép-/fájlcserénél nevek és előnézet; törölt asset nem törli a napló azonosítóit.
[ ] FB tesztimport siker/duplikátum/hiba (csak development, push éles témára nem megy).
[ ] Retry idempotens; sorrenden kívüli szállításnál helyes időrend.
[ ] 30 napos TTL ténylegesen ellenőrizve Redisben; varsói dátumhatárok DST-n is.
[ ] Endpoint elérhetősége védett Preview mellett; hibák észlelhetők.
[ ] Éles és teszt namespace/adatbázis nem keveredik.
[ ] Studio production és web teljes build/ellenőrzések.

Az élesítés külön lépés: új production webhook/start-idő, külön tároló, tesztengedélyezés nélkül.
A múltbeli előzményeket nem töltjük vissza.
