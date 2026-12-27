# Trenio — redoslijed razvoja

Status 29. 10. 2026.: početni MVP i sva četiri proširenja sadržaja završeni su i objavljeni. Korisnik je potvrdio MVP na Samsungu Galaxy S25 Plus i laptopu. UI dorada i pronalaženje spremljenog sadržaja objavljeni su u završnom deploymentu `74ef153f`; provjere produkcijskih datoteka prolaze. Danas uvijek koristi Europe/Zagreb, uključujući putovanja, prema potvrdi korisnika 29. 10. Naknadno je dogovorena ručna rutina na privatnom OneDriveu; svježi izvoz i udaljena provjera prve kopije završeni su. Povijesne bilješke ispod opisuju pojedinačne faze; aktualni status je u CURRENT_STATE.md.

## 0. Odluke i priprema

- [x] Pregledati izvorni prompt i MD predloške.
- [x] Potvrditi naziv Trenio i početni rad uz internet.
- [x] Pripremiti sažetu projektnu dokumentaciju.
- [x] Odobriti granicu početnog MVP-a i tehnički stack.
- [x] Potvrditi računanje dana i ponašanje pri putovanju: uvijek Europe/Zagreb (29. 10.).
- [ ] Završiti korisnički pregled ostalih početnih pravila. Odredište kopija je privatni OneDrive.
- [x] Potvrditi reprezentativni vizualni smjer.
- [x] Odobriti početak implementacije.

Prihvaćanje: odluke su izričito evidentirane, prijedlozi nisu predstavljeni kao odobreni zahtjevi.

## 1. Temelji i sigurno spremanje

- [x] Inicijalizacija odobrenog stacka, provjere kvalitete i osnovna navigacija.
- [x] Osnovne komponente prema design systemu, s mobitelom kao primarnim prikazom.
- [x] Identitet vlasnika, migracije i autorizacija podataka.
- [x] Spremanje, dohvat, vidljive greške i detekcija sukoba verzija.

Prijava, spremanje i sukob verzija provjereni su sa stvarnim vlasnikom u dvije kartice. SQL i javni API provjere prolaze. Korisnik je dodatno 28. 10. potvrdio unos i prijenos izmjena zadatka na dva fizička uređaja (Samsung Galaxy S25 Plus i laptop); sukob verzija na dva fizička uređaja korisnik je potvrdio u trećem krugu MVP provjere.

Prihvaćanje: vlasnik vidi iste testne podatke na oba uređaja; neprijavljen i drugi račun nemaju pristup; zastarjela izmjena ne prepisuje noviju.

## 2. Zadaci i pregled

- [x] Kategorije i unos zadatka samo s nazivom.
- [x] Uređivanje, planirani datum, rok, dovršavanje, arhiva i vraćanje.
- [x] Danas i Trenutno, uz prikvačivanje bez dupliciranja.
- [x] Brisanje i ponašanje pri brisanju kategorije.

Frontend tokovi provjereni su na primjerima u memoriji; zadaci, prikvačivanje, arhiva i vraćanje dodatno su provjereni na stvarnom računu. Kategorije su provjerene u izoliranom UI testu i SQL provjeri; korisnik ih je 28. 10. potvrdio u završnom krugu.

Prihvaćanje: isti zadatak dosljedno se mijenja u svim prikazima; testirani su prijelaz dana, zakašnjeli zadaci i vraćanje iz arhive. Arhiva je dio ove faze, ne kasnijeg poliranja.

## 3. Bilješke i početni MVP

- [x] Jednostavan editor, osnovno formatiranje i pretvaranje retka u checkbox.
- [x] Spremanje, prikvačivanje i ručna arhiva bilješki.
- [x] Izvoz podataka i provjera postupka oporavka u privremenim tablicama.
- [x] Mobilna i desktop provjera ključnih tokova, pristupačnost i greške veze.
- [x] Dogovor hostinga, provjera troška i autorizirani deployment.
- [x] Procjena i dodavanje PWA instalacije ako je odobrena.

Bilješka, checkbox, arhiva i izvoz provjereni su na stvarnom računu. Oporavak je provjeren bez mijenjanja izvornika, u privremenim tablicama. Manifest i ikone su pripremljeni; hosting je postavljen, a fizički mobitel i PWA instalaciju korisnik je potvrdio 28. 10.

27. 10.: prolazi 15 UI provjera na tri veličine zaslona i 6 izoliranih API/UI provjera. Objavljeno je na Cloudflare Pages Free; svih 8 datoteka potvrđeno je na HTTPS adresi. Prijava, spremanje, ponovno učitavanje i arhiva provjereni su u produkciji. Fizička mobilna provjera ostaje otvorena.

Prihvaćanje: zadaci i bilješke pogodni su za svakodnevno korištenje; svi kriteriji početnog MVP-a iz PRODUCT.md provjereni su i dokumentirani.

Tehnički pregled prije korisničkog testiranja proširen je na 27 UI i 10 izoliranih API/UI provjera, uz 13 domenskih testova. Ispravci zaključavanja editora, osvježavanja pri povratku, upozorenja nakon zapisa i dugih naziva objavljeni su i produkcijske datoteke provjerene. Preuzet je svježi izvoz koji prolazi validaciju. README sadrži kratke korisničke provjere i prijedlog rutine kopiranja. Fizičke uređaje i otvorena pravila treba potvrditi korisnik; to se ne zamjenjuje automatizacijom.

## 4. Proširenje sadržaja

28. 10.: planovi su implementirani, automatizirano provjereni i objavljeni Wranglerom nakon zastoja web prijenosa. Migracija je primijenjena; stvarno spremanje, ponovno učitavanje, napredak, arhiva/vraćanje i izvoz provjereni su kroz produkcijski frontend. SQL testovi i oporavak stvarnog izvoza s planom prolaze u privremenim tablicama uz ROLLBACK. Ideje, veze i pretraga nisu dio te promjene.

- [x] Planovi s tekstom i opcionalnim koracima; napredak samo kad postoji osnova.
- [x] Ideje i pretvorba u plan.
- [x] Povezivanje checkboxa i koraka sa zadacima, uključujući dovršavanje i brisanje izvora.
- [x] Pretraga kroz kategorije i sadržaj, s jasnim uključivanjem arhive.

Prihvaćanje: nema dvostrukih zadataka ni proturječnih stanja dovršenosti; veze ostaju dosljedne nakon promjena i brisanja.

Provjere se provode tijekom svake faze. Nema obveznih datuma ni potrebe za infrastrukturom koja nije opravdana stvarnim korištenjem.

28. 10., ideje: implementirane i objavljene na produkciji (d994e9fa). Prolaze 17 domenskih, 33 UI i 13 izoliranih API/UI provjera, lint i TypeScript/build. Migracija i SQL test pretvorbe prošli su na stvarnoj bazi. Produkcijski izvoz prije/poslije potvrđuje isti ID i očuvani sadržaj bez duplikata; oporavak ideje i pretvorenog arhiviranog plana prošao je u privremenim tablicama uz ROLLBACK. Sljedeće je povezivanje koraka/checkboxa sa zadacima, zatim pretraga; fizička provjera novih ideja nije još provedena.

28. 10., veze i pretraga: obje faze implementirane, provjerene i objavljene (35e4d27a). Stvarna baza potvrđuje atomsku vezu, oba smjera dovršavanja, verzije, zabranu duplikata i nekanonskih veza, očuvanje pri brisanju kategorije/zadatka/izvora te zatvoren pristup. Produkcijski frontend potvrđuje povezivanje, neovisan naslov, napredak, vraćanje, arhivu, pretragu teksta bez dijakritike i izričito uključivanje arhive. Povezani izvoz i oporavak u privremenim tablicama prolaze; stari sadržaj je usporedbom potvrđen nepromijenjenim. Prolaze 20 domenskih, 39 UI i 14 izoliranih API/UI provjera; završne male dorade dodatno su ciljano provjerene. Slijedi korisnička provjera novih mogućnosti na Samsungu i odluka o učestalosti/odredištu sigurnosnih kopija. Nema nove automatski odobrene funkcionalne faze.

## 5. Završni pregled i svakodnevna uporaba — 29. 10.

- [x] Objaviti dosljednu vizualnu doradu bez nove navigacije ili promjene baze.
- [x] Ispraviti pronalaženje spremljenog neprikvačenog sadržaja porukom o lokaciji i izravnim otvaranjem kategorije.
- [x] Potvrditi pravilo putovanja: Danas uvijek prati Zagreb.
- [x] Provjeriti build, tipove, lint, tokove rada i greške spremanja te sigurnost javnog API-ja.
- [x] Uvesti ponovljivu usporedbu produkcijskih datoteka s buildom (`npm run check:release`).
- [x] Ponovno validirati postojeću kopiju i pripremiti SQL za probni oporavak bez izmjene baze.
- [ ] Korisnički provjeriti nove tokove i UI na fizičkom Samsungu, uključujući tipkovnicu.
- [x] Odabrati odvojeno odredište i rutinu kopiranja — privatni OneDrive, tjedni izvoz i prije većih promjena (naknadno prihvaćeno 29. 10.).
- [x] Potvrditi svježi izvoz i uspješnu sinkronizaciju prve kopije na privatni OneDrive — kopija preuzeta iz oblaka, validirana i SHA-256 uspoređena s izvornikom (29. 10.).

Unutar dogovorenog funkcionalnog opsega nema preostale planirane razvojne faze. Automatizirane provjere ne zamjenjuju posljednju korisničku provjeru novih tokova. Offline rad, podsjetnici, ponavljanja, privici i automatske kopije zahtijevaju zasebno definiran opseg.

## Kalendar — odobrena prva faza, 25. 12. 2026.

- [x] Lokalno pripremiti prijavu, dva kalendara, odabir kategorija, ručno i pozadinsko jednosmjerno usklađivanje.
- [x] Izraditi projekt i Google OAuth klijenta, objaviti bazu, funkciju, raspored i frontend.
- [x] Potvrditi povratnu adresu i dodati novu tajnu postojećem Google klijentu (26. 12.).
- [x] Spremiti ID klijenta i novu tajnu u Supabase Edge Secrets, uskladiti tajnu za Cron s Vaultom i provjeriti poziv iz baze.
- [x] Povezati stvarni račun i provjeriti oba kalendara s jednom probnom kategorijom. Potvrđeni su ručna i pozadinska sinkronizacija, jednaki datumi, dovršavanje, vraćanje i poveznica na laptopu.
- [x] Na Samsungu potvrditi oba kalendara na popisu, prikaz plana u aplikaciji i widgetu te otvaranje zadatka iz događaja.
- [x] Potvrditi prikaz roka za 28. 12. u Samsung Kalendaru.
- [x] Potvrditi prikaz roka za 28. 12. na widgetu Samsung Kalendara.
- [x] Povezati Dot s Google Kalendarom. Vlasnik je potvrdio da veza radi.
- [x] Potvrditi da Dot čita oba kalendara, „Trenio” i „Trenio – Rokovi”.
- [x] Ukloniti probne zapise i događaje te uključiti planove i rokove svih kategorija, uključujući nove i zadatke bez kategorije.
- [x] Objaviti javne informacije o aplikaciji i prebaciti Google OAuth u produkciju.
- [x] Obnoviti privolu istog Google računa u produkciji i provjeriti nastavak sinkronizacije s oba postojeća kalendara.

### Četiri nadogradnje — produkcijska objava 27. 12. 2026.

- [x] Vrijeme početka, trajanje, cjelodnevni zadaci, ponavljanje i kopije.
- [x] Odabir vanjskih kalendara i prikaz događaja u Danas i Nadolazeće.
- [x] Povratni upis termina s provjerom verzije i očuvanjem zadatka nakon brisanja događaja.
- [x] Dot preko Google Kalendara, unos, uređivanje, odgoda, slobodan termin i pregledi.
- [x] Provjeriti kopiju, migraciju, funkciju, raspored, deklaraciju Google dozvola i frontend. Potvrđeni su pregledi u Google Kalendaru.
- [x] Potvrditi novu privolu, odabir samo glavnog kalendara i prikaz vanjskog događaja za 7 i 30 dana.
- [x] Potvrditi unos iz Dota i čitanje tjednog pregleda, pomicanje na Samsungu, promjenu trajanja iz Trenija i uklanjanje odobrenih probnih zapisa.

### Izbor zadataka za kalendar — 27. 12. 2026.

- [x] Objaviti sinkronizaciju s početne, ručni odabir, plave planove i crvene rokove te preglede samo u Treniju.
- [x] Vlasnik je potvrdio rad prve verzije odabira.
- [x] Odvojiti plan i rok pri unosu, uređivanju i u zajedničkom popisu te objaviti nadogradnju.
- [ ] Provjeriti odvojeni odabir na fizičkom Samsungu i widgetu.

## Za kasniju razradu — 24. 12. 2026.

- [ ] Trenio widget na početnom zaslonu mobitela, poput widgeta za vrijeme ili WhatsApp. Naknadno dogovoriti sadržaj i radnje.
- [ ] Današnji zadaci na zaključanom zaslonu. Istražiti stalno vidljiv gumb koji otvara popis Danas dok mobitel ostaje zaključan. Prije izvedbe provjeriti mogućnosti Samsunga i dogovoriti koji sadržaj smije biti vidljiv bez otključavanja.

## Razvoj nakon objave 17. 12. — implementacija 19. 12. 2026.

Ponavljanje zadataka i tab Nadolazeće za 7 ili 30 dana objavljeni su 17. 12. Produkcijska migracija za nadogradnje u nastavku primijenjena je 19. 12.

- [x] Brza odgoda za sutra ili sedam dana uz očuvanje roka i izvornog rasporeda.
- [x] Datum i vrijeme dovršavanja te kronološka arhiva od najnovijeg zapisa po vrsti.
- [x] Preskakanje termina sa zasebnom oznakom u arhivi.
- [x] Tjedno kopiranje u odabranu sinkroniziranu mapu privatnog OneDrivea dok je aplikacija otvorena na laptopu.
- [x] Centar primljenih obavijesti na uređaju i odgoda za 15 minuta.
- [x] Tjedno ponavljanje odabranim danima.
- [x] Provjera i uvoz kopije u prazan prostor kroz sučelje.
- [x] Pregled i lokalni nacrti bez mreže, uz izričito spremanje nakon povratka veze.
- [x] Provjera veličine konačnog izvoza, verzije pri brisanju kategorija i odjava push pretplate.
- [x] Ispravci povratka u izbrisanu kategoriju, odbačenih nacrta, prazne pretrage, ponovnog pokušaja i prikaza datuma.
- [x] Napraviti i provjeriti svježu kopiju te primijeniti produkcijsku migraciju uz usporedbu izvornih podataka.
- [x] Objaviti frontend i push funkciju te provjeriti javne datoteke, prijavljenu sesiju, prava pristupa i zakazani poziv.
- [ ] Provjeriti stvarni primitak i odgodu obavijesti na Samsungu te udaljenu sinkronizaciju kopija.

### Izostavljeno na zahtjev korisnika

- Podsjetnik za ručni izvoz i probni oporavak.
- Privici uz sadržaj.
- Prijenos iz Samsung Notesa.

## 6. Kategorije i mobilni QA — odobreno 30. 10. 2026.

- [x] Implementirati dvije razine uz očuvanje postojećih podataka, premještanje sadržaja i uređivanje redoslijeda.
- [x] Dodati pretraživ odabir usklađenih ikona i prigušenih boja.
- [x] Stabilizirati konfiguraciju/fokus editora i spriječiti kopiranje veze pri novom checkboxu.
- [x] Ponoviti cjelovite automatizirane i vizualne provjere; nadograditi stvarnu kopiju u izoliranoj bazi i provjeriti očuvanje.
- [x] Preuzeti i validirati svježu produkcijsku kopiju prije migracije.
- [x] Dobiti izričito odobrenje nakon automatske blokade DDL vježbe na stvarnoj bazi, zatim provesti vježbu, migraciju i objavu te provjeriti stvarno spremanje/izvoz.
- [x] Prema korisnikovu dodatnom zahtjevu obrisati sve postojeće kategorije i sadržaj uz prethodnu kopiju, sačuvati račun te provjeriti prazne prikaze i izvoz.
- [ ] Potvrditi ponašanje fizičke Samsung tipkovnice; automatizirani testovi ne mogu dokazati stanje njezina Shift/Caps načina.

Lokalno prolaze 25 domenskih, 54 UI i 16 izoliranih API/UI provjera, lint, tipovi/build i 5 SQL skripti. Produkcijska migracija je primijenjena; deployment 5d3a283f i svih 8 datoteka potvrđeni su. Stvarni SQL/UI tokovi i prazne zbirke nakon odobrenog čišćenja potvrđeni su.

## 7. Paleta i početni fokus — odobreno 1. 11. 2026.

- [x] Primijeniti #2A2A2A / #C0C0C0 / #E10600 uz neutralne površine i diskretne naglaske.
- [x] Ukloniti automatsko fokusiranje tekstualnih polja pri otvaranju svih vrsta sadržaja, kategorija, pretrage i poveznica.
- [x] Provjeriti kontraste, mobilni/desktop raspored, unos, tipkovničku navigaciju i postojeće tokove spremanja/grešaka.
- [x] Nakon korisnikove izričite potvrde commitati, pushati i objaviti frontend na postojeći Pages projekt: `75ffd65`, deployment `0ccd020d`; svih 8 HTTPS datoteka odgovara buildu.
- [ ] Potvrditi ponašanje tipkovnice na fizičkom Samsungu; automatizirano prolaze 63 UI provjere.
