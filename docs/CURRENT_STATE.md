# Trenio — trenutačno stanje

Ažurirano: 27. 12. 2026.

## Zasebni odabiri plana i roka — objavljeno 27. 12. 2026.

Vlasnik je potvrdio rad prethodne verzije. Na trenio.pages.dev objavljena je verzija f624067f. Svih 13 datoteka na obje adrese podudara se s buildom. Supabase je migraciju 20261227201812_calendar_plan_and_deadline.sql zabilježio kao 20261227202303_calendar_plan_and_deadline. Ne primjenjivati je ponovno. Svih pet datoteka aktivne funkcije calendar-sync v7 odgovara lokalnoj izvedbi. U 21:24 po Zagrebu prošlo je prvo redovno usklađivanje bez greške. Otisci izvornih podataka i odabira za postojeće datume ostali su jednaki.

Prošli su lint, TypeScript, build, 44 Vitest testa, 114 UI provjera, 35 provjera sa simuliranim backendom, offline test, Deno provjera, 11 testova kalendara i simulacija prijave, kalendara i Dota. Pregledane su snimke obrasca i zajedničkog popisa na mobitelu i laptopu. U izoliranom PGliteu prošlo je 15 migracija, 12 SQL provjera, oporavak i migracija popunjene baze s povratom transakcije na prethodno provjerenoj lokalnoj kopiji. Anonimni dohvat pet tablica i pozivi bez ovlasti vraćaju 401. Provjereni su RLS, prava pristupa i nepromijenjene vrste i broj sigurnosnih nalaza. Vite i dalje upozorava na glavni paket od 548,15 kB. Pojedinačne kombinacije odabira nisu isprobane na fizičkom Samsungu.

## Ručni odabir zadataka za kalendar — objavljeno 27. 12. 2026.

Objavljena je verzija d7b71020 na trenio.pages.dev. Svih 13 datoteka na obje adrese odgovara buildu. Prije promjena vlasnik je odobrio lokalnu kopiju formata 8 u .local/pre-selection-20261227.json. Kontrolni zbroj, oporavak, migracija popunjene izolirane baze i povrat transakcije prošli su provjeru. Supabase je migraciju 20261227151529_calendar_selection.sql zabilježio kao 20261227153044_calendar_selection. Ne primjenjivati je ponovno. Otisak svih izvornih polja zadataka, kategorija, sadržaja i vlasništva ostao je jednak.

Svih pet datoteka aktivne funkcije calendar-sync v6 odgovara lokalnom kodu. RLS i prava novog RPC-a su provjereni. Vrste i broj sigurnosnih nalaza ostali su jednaki. Anonimni dohvat svih pet tablica te status, sync i run bez ovlasti vraćaju 401. Registracija i anonimna prijava ostaju isključene. U 16:32 po Zagrebu raspored je uspješno preskočio poziv. Veza je aktivna i čeka prvi odabir. Postojeći događaji i pregledi do tada ostaju na mjestu.

Prošli su lint, TypeScript, build, 44 Vitest testa, 114 UI provjera, 32 provjere sa simuliranim backendom i offline test. Pregledane su snimke početne i odabira na mobitelu i laptopu. Nakon zastoja u sandboxu provjere Edgea provedene su izvan njega. Prošli su 14 migracija i 12 SQL provjera u PGliteu, Deno provjera tipova, 10 testova i izolirana simulacija kalendara i Dota. Vite upozorava na glavni paket od 546,64 kB. Stvarni prijenos nakon prvog odabira i boje na fizičkom Samsungu još nisu provjereni.

## Produkcijska objava četiri nadogradnje — 27. 12. 2026.

Nakon naknadnog zahtjeva vlasnika za nastavak objavljena je Cloudflare Pages verzija 8f1967c1. Svih 13 javnih datoteka na glavnoj i zasebnoj adresi objave odgovara provjerenom buildu. Prije promjena napravljena je kopija formata 7 u .local/pre-scheduling-20261227.json. Kontrolni zbroj i lokalna pohrana u mapi privatnog OneDrivea provjereni su. Udaljena sinkronizacija te kopije nije potvrđena. Oporavak je prošao u izoliranoj bazi s novom migracijom.

Nakon transakcijske vježbe s povratom primijenjena je 20261227092954_calendar_scheduling.sql. Supabase je bilježi kao 20261227095248_calendar_scheduling. Ne primjenjivati je ponovno. Otisak svih izvornih polja zadataka, kategorija, sadržaja i vlasništva ostao je jednak. Prava pristupa za novu tablicu i RPC su provjerena. Vrste i broj nalaza sigurnosnog savjetnika nisu se promijenili. Anoniman dohvat svih pet tablica i pozivi funkcije za status i raspored bez ovlasti vraćaju 401. Registracija i anonimna prijava ostaju isključene.

Svih pet datoteka aktivne funkcije calendar-sync v5 odgovara lokalnoj izvedbi. Ažuriran je postojeći raspored svake dvije minute. Osnovno usklađivanje i uključivanje povratnih promjena i Dota završili su bez greške. Potvrđeni su isti račun i oba kalendara, sve kategorije, oba uključena prekidača u produkcijskom sučelju te dnevni i tjedni pregledi u Google Kalendaru u 8 h po Zagrebu. Početno usklađivanje zadržalo je identitete, nazive i datume planova u razdoblju 27. 12.–26. 1.

Google Auth Platform ima dodane calendar.calendarlist.readonly i calendar.events.readonly. Google potonju dozvolu označava kao osjetljivu i neverificiranu. Vlasnik je odobrio čitanje na istom računu. Zbog prekida potvrde u pregledniku odabir je spremljen izravno u postavkama veze tek nakon provjere identiteta glavnog kalendara. Ponovno otvaranje postavki i provjera baze potvrđuju da je odabran samo glavni kalendar. Jedan probni događaj s tog kalendara prikazan je zasebno u rasponima 7 i 30 dana, bez dupliciranja.

Dot je na zahtjev vlasnika stvorio cjelodnevni zahtjev za 45 minuta koji je postao jedan zadatak s terminom 28. 12. od 8:00 do 8:45. Nakon pomicanja istog događaja na Samsungu početak u 9:00 potvrđen je u Google Kalendaru, bazi i sučelju Trenija. Promjena trajanja u Treniju na 30 minuta dala je završetak u 9:30 u Google Kalendaru. Vlasnik je potvrdio da je Dot pročitao termin u tjednom pregledu.

Uz odobrenje vlasnika uklonjeni su samo probni vanjski događaj i probni zadatak nakon provjere identiteta, verzije i veza. Sinkronizacija je uklonila njegov događaj i stavku iz pregleda. Izostanak probnih zapisa provjeren je u aplikaciji, bazi i kalendarima. Neposredno nakon čišćenja otisak izvornih podataka odgovarao je stanju prije migracije. Naknadne promjene korisničkih podataka ostale su sačuvane. U 15:34 po Zagrebu usklađene su revizije 17/17 bez pogreške. Za 27. 12. do 26. 1. podudaraju se identiteti i termini svih 12 planova i 12 rokova, bez duplikata.

## Četiri nadogradnje kalendara i Dota — lokalno, 27. 12. 2026.

Vlasnik je odabrao lokalnu izvedbu i provjere bez objave. Pripremljeni su sat i trajanje zadataka, čitanje odabranih vanjskih kalendara, povratne izmjene termina i Dot preko Google Kalendara. Kod sukoba prednost ima Trenio. Brisanje događaja ne briše zadatak. Zadano planiranje traje 30 minuta unutar 8–20 h. Pregledi su u Treniju i kao događaji u 8 h svakog dana i ponedjeljkom. Dot nema zasebno zakazane poruke.

Prošli su lint, provjera tipova, build, 43 Vitest testa, 114 UI provjera na 320, 390 i 1366 px, 29 provjera s probnim backendom i offline test. Pregledane su snimke unosa i prikaza događaja. Edge je u sandboxu prekidao pokretanje pa je završni prolaz izveden izvan njega. Vite i dalje upozorava na veličinu glavnog paketa (542,23 kB).

U izoliranom PGliteu prošlo je svih 13 migracija, 11 SQL provjera, probni oporavak i vraćanje kopije s ponavljanjem. Prošli su Deno provjera tipova, osam testova kalendara i dodatna simulacija prijave, odbijanja drugog računa, odabira kalendara, planiranja, nedostupnosti zauzetosti i ponavljanja sinkronizacije. Provjere koriste probne podatke. Migracija 20261227092954_calendar_scheduling.sql, nova funkcija, raspored i frontend nisu objavljeni. Stvarna dodatna privola, Samsung, Google i Dot za nove tokove nisu provjereni. Objavljena verzija ostaje ona od 26. 12.

## Produkcijska objava kalendara — 26. 12. 2026.

Google Auth Platform prikazuje In production. Verification Center potvrđuje da odabrane dozvole ne zahtijevaju dodatnu verifikaciju. Vlasnička prijava u Trenio ostaje obavezna. Sve tri izvorne datoteke aktivne funkcije calendar-sync v4 odgovaraju lokalnom kodu. Implementacija je objavljena na `origin/main` u commitu `04e741b`.

Vlasnik je nakon objave obnovio Google privolu. U 22:58 po Zagrebu potvrđeni su isti račun i identifikatori oba postojeća kalendara, uključene sve kategorije te usklađene revizije bez pogreške. Nakon ponovljene sinkronizacije broj planova i rokova u Google Kalendaru za tjedan od 27. 12. do 2. 1. odgovara Treniju, bez duplikata ili probnih događaja. Raspored je aktivan svake dvije minute i zadnje pokretanje je uspjelo.

Po odobrenju vlasnika uklonjeni su samo probni zadatak i njegova kategorija, nakon provjere identiteta, verzija i povezanih zapisa. Uključeni su planovi i rokovi za sve kategorije, uključujući buduće i zadatke bez kategorije. Sinkronizacija je završila bez greške. U proširenom tjednom prikazu Google Kalendara potvrđen je broj događaja za oba kalendara i izostanak oba probna događaja.

Cloudflare Pages objava `a23f83d8` dodaje javne stranice o aplikaciji, privatnosti i uvjetima korištenja. Svih 13 objavljenih datoteka odgovara buildu. Svaka javna stranica vraća HTTP 200 bez prijave. Na 320, 390 i 1366 px provjerene su poveznice, tipkovnica i širina prikaza. Nema učitavanja vanjskih resursa na tim stranicama.

Prošli su lint, TypeScript, build, 42 jedinična testa, 111 UI provjera, 26 provjera s probnim backendom, offline test, Deno provjera, tri testa kalendara i izolirana simulacija prijave. U PGliteu je prošlo 12 migracija, 10 SQL provjera i oporavak. Vite i dalje upozorava na glavni JS paket od 535,15 kB. Provjere u Edgeu, provjera Deno ovisnosti iz predmemorije i provjere produkcije provedene su izvan sandboxa.

## Aktivacija kalendara — 26. 12. 2026.

Ponovno je potvrđena objava svih devet datoteka, aktivna funkcija calendar-sync v1 i uspješno pokretanje rasporeda svake dvije minute. Anonimni dohvat četiriju tablica vraća 401. Prošli su lint, TypeScript i build uz upozorenje o veličini paketa, 42 jedinična testa, tri Deno testa kalendara, izolirana simulacija OAuth prijave i Crona te provjere kalendara na 320, 390 i 1366 px s probnim backendom. U PGliteu su prošle sve migracije, SQL provjere i probni oporavak.

Potvrđena je povratna adresa web-klijenta Trenio Calendar. Uz odobrenje vlasnika dodana je druga tajna. Obje su aktivne. ID klijenta i nova tajna spremljeni su u Supabase Edge Secrets i potvrđeni usporedbom kontrolnih zbrojeva.

Funkcija je vraćala 503 jer je CALENDAR_CRON_SECRET u Edge Secrets imao praznu vrijednost. Popunjena je iz postojećeg Vault zapisa istog projekta i potvrđeno je podudaranje. Objavljena je calendar-sync v3 koja pri pokretanju bilježi samo vrstu pogreške konfiguracije. Prošli su Deno provjera tipova, tri testa kalendara i izolirana simulacija prijave. Izravan probni poziv iz baze s postavkama rasporeda i bez povezanog računa vratio je HTTP 200 i ok=true. Neprijavljeni poziv za status vraća 401.

Vlasnik je odobrio Google pristup. Stvarna razmjena tokena i prvi prijenos su uspjeli. Prema odabiru vlasnika uključena je samo kategorija „Proba kalendara 26. 12. 2026.” s jednim aktivnim zadatkom „Provjera prijenosa iz Trenija”. Google Kalendar u pregledniku prikazuje plan 27. 12. u Trenio i rok 28. 12. u Trenio – Rokovi. Poveznica iz događaja otvorila je ispravan obrazac na laptopu. Kad su se datumi izjednačili, Cron je u 20:08 po Zagrebu ostavio samo rok. Dovršavanje i ručno usklađivanje uklonili su događaj. Nakon vraćanja zadatka i početnih datuma potvrđena su oba događaja bez duplikata. U 20:09 revizije su bile usklađene (5/5), bez greške. Zadatak je ostavljen za provjeru na Samsungu, widgetu i u Dotu.

Vlasnik je potvrdio prikaz plana za 27. 12. i roka za 28. 12. u Samsung Kalendaru i na njegovu widgetu te otvaranje zadatka preko poveznice. U Treniju su uključeni planovi i rokovi samo za probnu kategoriju. Vlasnik je povezao Dot s Google Kalendarom i potvrdio da Dot čita oba kalendara, „Trenio” i „Trenio – Rokovi”.

Prva privola izdana je u načinu Testing sa sedmodnevnim ograničenjem tokena za obnovu. Naknadna objava opisana je na vrhu dokumenta.

## Samsung Kalendar preko Google računa — 25. 12. 2026.

Objavljena je prva faza jednosmjernog prijenosa zadataka i rokova, s potvrdom računa i izborom kategorija. U Google Cloudu izrađen je projekt trenio-518816. Potvrđeni su aktivan Google Calendar API, web-klijent Trenio Calendar s povratkom na calendar-sync, tri dozvole i jedan testni korisnik. OAuth je u načinu Testing. Preuzimanje izvorne tajne nije potvrđeno. Potrebno je spremiti ID klijenta i novu tajnu u Supabase Edge Secrets. Do tada povezivanje nije aktivno. Stvarna razmjena tokena, Samsung, widget i Dot nisu provjereni.

Prije migracije lokalna kopija formata 7 u `.local/pre-calendar.json` provjerena je prema kontrolnom zbroju izvora i vraćena u izoliranu bazu. Automatska provjera nije odobrila prijenos kopije na OneDrive. Nakon vježbe s rollbackom primijenjena je migracija `20261225161316_calendar_sync.sql`, u Supabaseu zabilježena kao `20261225163656_calendar_sync`. Ne primjenjivati je ponovno. Otisak svih izvornih redaka i vlasništva prije i poslije migracije je jednak. Sigurnosni savjetnik prikazuje iste vrste i broj nalaza. Anoniman dohvat sve četiri tablice i neovlašteni pozivi funkcije za status i Cron vraćaju 401.

Edge funkcija calendar-sync v1 aktivna je uz ključ šifriranja i zasebnu tajnu za Cron. Raspored trenio-calendar prošao je s nula zahtjeva dok nema aktivne veze. Cloudflare Pages objava 9f79793b iz lokalnog builda potvrđena je usporedbom svih devet javnih datoteka na trenio.pages.dev. Nema novog Git commita ni pusha.

Prošli su lint, provjera tipova, build uz upozorenje na veličinu paketa, 42 Vitest testa, 111 UI provjera, 26 provjera s probnim backendom i offline test. Pregledane su snimke postavki na 320, 390 i 1366 px. Provjere u Edgeu provedene su izvan sandboxa, uključujući završni prolaz na standardnom portu 4186. Prošli su Deno provjera, tri testa kalendara, dodatna izolirana simulacija OAuth i Cron zahtjeva te svih 12 migracija, 10 SQL provjera i oporavak u PGliteu.

## Brzo dodavanje, potvrde i početna — 24. 12. 2026.

Objavljeni su odabir vrste sadržaja preko gumba +, povratak na Danas preko znaka Trenio i potvrde brzih promjena zadataka. Potvrda obuhvaća i izmjene povezanih zadataka pri spremanju sadržaja, stvaranje veze i pretvorbu ideje u plan. Widget i pristup današnjim zadacima sa zaključanog zaslona zabilježeni su u ROADMAP.md za kasnije.

Prošli su lint, provjera tipova, build, 42 jedinična testa, 111 UI provjera na 320, 390 i 1366 px, 23 provjere sa simuliranim Supabaseom i offline test probnog builda. Pregledane su snimke izbornika na sve tri širine. Provjereni su fokus, Escape, povratak kroz povijest, zadržavanje kategorije i datuma, odustajanje od potvrde te greške spremanja. Edge se nije pokrenuo u sandboxu pa su provjere preglednika provedene izvan njega. Vite upozorava na glavni JS paket od 528,39 kB, a ProseMirror je tijekom UI provjere prijavio upozorenje o CSS svojstvu white-space.

Commit `c8a747c` je na `origin/main`. Cloudflare Pages objava `0ff7d5e9` na https://trenio.pages.dev/ provjerena je usporedbom svih devet datoteka s lokalnim buildom na glavnoj i zasebnoj adresi objave. Anonimni dohvat svih triju tablica vraća 401. Javna registracija i anonimna prijava ostaju isključene. Baza i produkcijski podaci nisu mijenjani. Preostaje provjera na fizičkom Samsungu.

## Zadaci, obavijesti i podaci — 19. 12. 2026.

Objavljeno je 16 odabranih stavki iz pregleda. Izostavljeni su podsjetnik za kopiranje, privici i prijenos iz Samsung Notesa. Detalji ponašanja su u PRODUCT.md i ROADMAP.md.

Cloudflare Pages objavio je commit `56ea183` na `trenio.pages.dev` (objava `7afd2bfb`). Svih devet javnih datoteka odgovara buildu. U prijavljenoj sesiji provjereni su Pregled, Kategorije, Arhiva te Podaci i kopije. Na provjerenim prikazima širine 320, 390 i 1366 px nije bilo vodoravnog prelijevanja ni pogrešaka u konzoli. Javne tablice vraćaju 401 bez prijave. Registracija i anonimna prijava ostaju isključene. Funkcija `dispatch-task-push` v4 odbila je neovlašteni poziv s 401, a zakazani poziv završio je s 200 bez prijavljenih pogrešaka.

Prije produkcijske migracije izvoz formata 6 provjeren je prema kontrolnom zbroju izvora, spremljen lokalno i u mapu privatnog OneDrivea te vraćen u izoliranu bazu. Udaljena sinkronizacija nije potvrđena. Nakon uspješne transakcijske vježbe primijenjena je `20261219091714_task_workflows_and_recovery.sql`. Supabase ju bilježi kao `20261219094537_task_workflows_and_recovery`. Ne primjenjivati je ponovno. Usporedba svih izvornih polja kategorija, zadataka, sadržaja i vlasništva prije i nakon migracije potvrdila je očuvanje podataka. Probni zapisi u završnoj produkcijskoj provjeri poništeni su. RLS ostaje uključen na sve tri javne tablice i nalazi sigurnosnog savjetnika nisu se promijenili.

Prošli su lint, TypeScript, build, Deno provjera, 41 jedinična provjera, 105 UI provjera na 320/390/1366 px, 23 provjere sa simuliranim Supabaseom i zaseban offline test produkcijskog builda s probnim računom. Nakon prekida veze provjereni su ponovno učitavanje, prikaz zadatka, unos bilješke, trajnost lokalnog nacrta i spremanje nakon povratka veze. Pregledane su mobilne i desktop snimke. Vite upozorava na glavni JS paket od 526,04 kB.

U izoliranom PGliteu prošlo je svih 11 migracija i devet SQL skripti, vježba oporavka te oporavak u praznu bazu. Provjerena su prava pristupa, odbijanje zastarjele verzije kategorije, odgoda obavijesti, arhiviranje preskočenog termina, odabrani dani i poništavanje neispravnog uvoza. Sigurnosne kopije provjerene su u probnoj mapi preglednika uz simulaciju gubitka prava pisanja. Stvarna mapa privatnog OneDrivea nije povezana s novom funkcijom. Potrebna je fizička provjera na Samsungu, uključujući push i rad bez mreže.

## Nadolazeće i ponavljanje zadataka — 17. 12. 2026.

U Pregledu je dodan tab Nadolazeće s odabirom 7 ili 30 dana od sutra. Vidljivi su aktivni zadaci s planiranim datumom ili rokom u razdoblju, svaki jednom prema bližem datumu. Novi zadatak iz tog taba predlaže sutrašnji datum.

Izbornik na aktivnom zadatku nudi dnevno, tjedno, mjesečno i godišnje ponavljanje uz pregled sljedećeg termina. Dovršavanje, uključujući povezani checkbox, arhivira izvor i stvara jedan novi zadatak za sljedeći interval bez preskakanja. Pravilo se prenosi samo na novi primjerak. Potvrda sada vodi i do kategorije spremljenog zadatka koji se ne vidi u otvorenom tabu Pregleda.

Prošli su lint, provjera tipova, build, 37 domenskih testova, 99 UI provjera na 320/390/1366 px i 18 provjera sa simuliranim Supabaseom. Nakon dorade opisa ponovljene su tri provjere novog taba. Pregledane su snimke taba i obrasca na sve tri širine. Vite upozorava na veličinu glavnog JS paketa (508,36 kB). U izoliranom PGliteu prošlo je svih deset migracija, osam SQL provjera, vježba oporavka i oporavak sintetičke kopije formata 6 u praznu bazu uz provjeru sljedećeg termina.

Prije migracije spremljena je i validirana privatna kopija formata 5 u .local. Nakon uspješne transakcijske vježbe primijenjena je migracija `20261217170348_recurring_tasks.sql` na produkcijskom Supabase projektu. Usporedba svih izvornih polja zadataka potvrđuje očuvanje podataka. SQL provjera ponavljanja prošla je i nakon migracije uz ROLLBACK probnih izmjena. RLS ostaje uključen, bez promjene nalaza sigurnosnog savjetnika. Fizički Samsung i isporuka push obavijesti za nove primjerke nisu provjereni.

## Automatski push prema roku — 20. 11. 2026.

Zadaci s rokom automatski dobivaju pojedinačne podsjetnike u 9:00 po Zagrebu tri dana prije roka, na dan roka i prvi dan nakon isteka dok su nedovršeni. Rok određuje buduće termine i za postojeće zadatke. Propušteni prethodni dani se preskaču. Push se uključuje jednom kroz Više mogućnosti → Push obavijesti. Postojeći dodatni ručni podsjetnici su očuvani.

Lokalna provjera u PGliteu obuhvaća svih devet migracija i sedam SQL provjera. Novi slučaj pokriva sva tri termina, zimsko i ljetno vrijeme, preklop s ručnim podsjetnikom, promjenu i uklanjanje roka te dovršavanje. Integracijski pregled na mobitelu i desktopu pokriva jednokratno uključivanje, spremanje samo s rokom i prijašnji ručni tijek.

Prolaze lint, TypeScript/build, Deno provjera, 29 Vitest testova, 17 izoliranih integracijskih provjera i svih 87 UI provjera na ponovljenom prolazu. Migracija i ažurirana Edge funkcija su na produkciji. Supabase Cron uspješno je pozvao novu funkciju nakon migracije u 15:24 po Zagrebu. Objavljen je Cloudflare Pages deployment `26aa9b7a` iz commita `29eeac3`. Svih devet HTTPS datoteka odgovara lokalnom buildu, a anonimni pristup je odbijen. Stvarni primitak obavijesti na fizičkom Samsungu nije provjeren.

## Push podsjetnik za zadatak — 20. 11. 2026.

Objavljen je pojedinačni push s nazivom zadatka i ručno odabranim vremenom u zoni Europe/Zagreb. Vlasnik uključuje push na uređaju na kojem želi primati podsjetnike. Na dodir obavijesti otvara se zadatak. Uređivanje može promijeniti ili ukloniti termin, a dovršavanje ga otkazuje.

Prolaze lint, TypeScript, build, Deno provjera Edge funkcije, 29 Vitest testova, 87 UI provjera, 17 provjera sa simuliranim Supabaseom i svih osam migracija sa šest SQL provjera u PGliteu. Na produkcijskom projektu primijenjena je migracija `202611200001_task_push.sql`, objavljena Edge funkcija i aktiviran Cron svake minute. Potvrđeni su uspješan poziv funkcije iz Crona (HTTP 200), odbijanje neovlaštenog poziva (HTTP 401) i ograničenja novog RPC pristupa. Stvarni primitak obavijesti na fizičkom Samsungu ostaje za provjeru nakon uključivanja obavijesti na uređaju.

Cloudflare Pages deployment `56044aa4` objavljen je na https://trenio.pages.dev/ iz commita `1c394f9`. HTTPS provjera potvrđuje jednakost svih devet datoteka s lokalnim buildom, uključujući service worker. Anoniman pristup postojećim tablicama i javna registracija i dalje su odbijeni.

## Poveznice i redoslijed zadataka — 20. 11. 2026.

Zajednički editor bilješki, planova i ideja prikazuje plave, podcrtane poveznice. Klik ili dodir izvan aktivnog uređivanja otvara adresu, dok klik u aktivnom editoru postavlja pokazivač za uređivanje. Aktivni zadaci u Danas, Trenutno, kategorijama i pretrazi sortirani su od najranijeg roka, a zadaci bez roka idu na kraj. Redoslijed se preračunava nakon spremanja i dohvata podataka. Prikaz dovršenih zadataka u arhivi ostaje isti.

Lokalno prolazi 26 domenskih testova, 87 UI provjera na 320/390/1366 px i 16 UI/API provjera sa simuliranim Supabaseom. Promjene su uključene u produkcijsku objavu s push podsjetnicima. Fizička provjera na Samsungu nije izvedena.

## Lokalno pripremljene dorade nakon audita — 18. 11. 2026.

Kategorije traže potvrdu odbacivanja promijenjenih polja. Pozadinski dohvat zasebno prati pogreške. Sukob verzije zadatka ili sadržaja omogućuje pregled spremljenog zapisa i spremanje nacrta kao zasebne kopije. Kopirani checkboxovi čuvaju stanje, a veze ostaju uz izvor. Danas sortira prema isteklim rokovima, današnjim rokovima, ranijem planiranju pa današnjem planiranju. U pretrazi točan naslov dobiva prednost unutar vrste sadržaja.

README sada navodi svih sedam migracija i format kopije 5. Na praznom izoliranom PGliteu provedeni su svih sedam migracija, pet SQL provjera i oporavak sintetičke kopije. Lokalno prolaze 75 UI i 16 izoliranih API/UI provjera. Promjene čekaju objavu.

## Povratak na prethodni prikaz — 10. 11. 2026.

- Na korisnikov zahtjev dodana je povijest navigacije za sistemski Natrag/Naprijed: ekrani, tabovi, kategorije (uključujući Bez kategorije) i otvoreni zapisi. Vraćaju se upit/filtar pretrage, proširene podkategorije, pomicanje i dostupan pokretač fokusa. Izričiti ulazak u Kategorije/Sve kategorije zadržava početno sažimanje.
- Zatvaranje, Escape i uspješno spremanje obrasca vraćaju prethodni korak; iz povezanog zadatka vraća se izvorni zapis s aktualnim podacima. Nespremljeni sadržaj traži potvrdu, a tijekom spremanja povratak je blokiran. Na samom početnom prikazu ostaje normalni izlazak preglednika. Povijest traje do osvježavanja ili odjave; privatni sadržaj nije zapisan u URL ni browser history state.
- Prolaze lint, TypeScript/build, 25 domenskih testova, svih 75 UI provjera na 320/390/1366 px te 16 izoliranih API/UI provjera. Provjereni su Natrag/Naprijed, odbijanje odbacivanja, povratak tijekom sporog/neuspješnog spremanja, povezani zapisi, prazan prikaz, Bez kategorije i vraćanje pomicanja/proširenja. Mobilne i desktop snimke vizualno su pregledane; nema horizontalnog prelijevanja.
- Početni sandbox pokušaj nije imao pristup lokalnom poslužitelju; ponovljene provjere s potrebnim pristupom prolaze. Stari test povezanog zapisa usklađen je s novim vraćanjem na izvor; test dugog popisa otkrio je i potvrdio ispravak pamćenja pomicanja prije skraćivanja DOM-a. Fizička Android/PWA gesta nije dostupna u ovom okruženju. Nema promjene baze ni produkcijskog sadržaja.
- Korisnik je izričito zatražio commit, push i deploy. Implementacija je commitana kao `5143742` i pushana na `origin/main`. Nakon korisničke obnove istekle Cloudflare prijave Wrangler 4.154.0 objavio je deployment https://798fba87.trenio.pages.dev/ na https://trenio.pages.dev/. Završna read-only HTTPS provjera `scripts/verify-release.mjs` potvrđuje jednakost svih 8 produkcijskih datoteka s lokalnim buildom (glavni JS `index-a5POPSq6.js`). Prva provjera zapela je na isteku roka automatskog odobrenja; dopušteni ponovni pokušaj prolazi. Baza i produkcijski sadržaj nisu mijenjani.

## Redoslijed u Trenutno — 6. 11. 2026. (objavljeno)

- Na korisnikov zahtjev sekcije taba Trenutno sada idu redom: zadaci, bilješke, ideje, planovi. Promjena je ograničena na taj tab; prazne sekcije sadržaja i dalje se skrivaju.
- Prolaze lint, TypeScript/build, 25 domenskih testova i privremena UI provjera redoslijeda, tipkovničkog odabira taba, uklanjanja prikvačivanja i skrivanja prazne sekcije na 320/390/1366 px. Mobilna i desktop snimka vizualno su pregledane; nema horizontalnog prelijevanja. Početni sandbox pokušaj zaustavljen je zbog nedostupnosti lokalnog poslužitelja; ponovljena provjera izvan sandboxa prolazi nakon ispravka testne pretpostavke o postojećoj demo bilješci.
- Korisnik je zatražio commit, push i objavu. Implementacija je commitana kao `7cc18b8` i pushana na `origin/main`; mapa lokalnih privitaka isključena je iz verzioniranja. Wrangler 4.154.0 objavio je deployment https://0c222bf5.trenio.pages.dev/ na https://trenio.pages.dev/. `npm run check:release` potvrđuje jednakost svih 8 produkcijskih datoteka s lokalnim buildom. Baza i korisnički sadržaj nisu mijenjani.

## Dorada loga aplikacije — 1. 11. 2026. (objavljeno)

- Na korisnikov zahtjev ažuriran je postojeći SVG znak t: veći, širi potez i izraženija crvena točka, uz paletu #2A2A2A/#E10600 na #F5F5F5. Ponovno su izvezeni PNG-ovi 192/512 px i vizualno pregledana ikona 192 px. Znak ostaje u sigurnoj zoni za maskable izrezivanje.
- Favicon, Apple touch i manifest koriste ?v=2 kako URL nove ikone ne bi bio isti kao prethodni. Identitet i početni URL PWA aplikacije ostaju isti; vrijeme promjene već instalirane ikone ovisi o pregledniku/OS-u i nije potvrđeno na fizičkom Samsungu.
- Prolaze lint, TypeScript/build, provjera PNG dimenzija, postojanja putanja i URL oznaka te git diff --check. Promjena je ograničena na ikone, HTML reference, manifest i dokumentaciju; prethodne domenske/UI testne grupe nisu ponovno pokretane za ovu doradu resursa.
- Korisnik je izričito zatražio commit, push i deploy. Commit `f24bd41` pushan je na `origin/main`; Wrangler je objavio deployment https://5caa4cb3.trenio.pages.dev/ na https://trenio.pages.dev/. `npm run check:release` potvrđuje svih 8 produkcijskih datoteka; dodatna HTTPS usporedba sva tri ?v=2 URL-a potvrđuje novi SVG i oba PNG-a.

## Neutralna paleta i otvaranje bez tipkovnice — 1. 11. 2026. (objavljeno)

- Primijenjena je korisnikova nova paleta: #2A2A2A za tekst, znak i glavne gumbe, #C0C0C0 za diskretne obrube, #E10600 za male naglaske i aktivna stanja. Većina sučelja koristi neutralne #F5F5F5/#FFFFFF površine. Usklađeni su navigacija, obrasci, dijalozi, toolbar, greške, manifest, theme-color i SVG/PNG PWA ikone.
- Otvaranje i ponovno otvaranje zadatka, bilješke, plana, ideje i kategorije te prelazak na povezani zapis fokusira statički naslov dijaloga. Pretraga fokusira naslov ekrana. Nema početnog fokusa tekstualnih polja ni Tiptap editora, uključujući kratkotrajni fokus prije postavljanja na naslov. Dodir polja i tipkovnička navigacija rade; sačuvani su modalnost, Escape i povratak pokretaču.
- Nativni prompt poveznice zamijenjen je ugrađenim obrascem bez autofokusa. Formatiranje ne fokusira neaktivni editor, ali čuva odabir i postojeći fokus pri radu. Enter primjenjuje poveznicu bez spremanja cijele bilješke; Escape zatvara postavke poveznice. Nesigurni URL-ovi se odbijaju. Pohranjene kategorijske boje ostaju iste radi kompatibilnosti baze i kopija; ikone i birač koriste tamnije prikazne tonove.
- Prolaze lint, TypeScript/build, 25 domenskih testova, svih 63 UI provjere na 320/390/1366 px i 16 izoliranih API/UI provjera. Nakon završne dorade Enter/Escape dodatno prolaze ciljane provjere sporog/neuspješnog spremanja i povezivanja. Početni sandbox pokušaji nisu mogli pokrenuti preglednik/lokalnu komunikaciju; ponovljene provjere s potrebnim pristupom prolaze. Nova provjera fokusa prvo je imala neprecizan testni selektor (tri gumba zadatka); selektor je ispravljen i završni komplet prolazi.
- Izračunati kontrasti: glavni tekst 13,17:1 na pozadini, bijeli tekst glavnog gumba 14,35:1, sekundarni tekst na blago naglašenoj površini 5,21:1, crvena na pozadini 4,56:1, rub polja najmanje 3,15:1 i tekst greške 7,49:1. Kategorijske ikone na bijeloj najmanje 5,67:1. Snimke ključnih prikaza na 320/390/800/1366 px nemaju horizontalno prelijevanje; mobilni/desktop Pregled, kategorijski obrazac, editor i PWA ikona vizualno su pregledani.
- Fizička Samsung tipkovnica nije dostupna u ovom okruženju. Testovi dokazuju odsustvo aplikacijskog autofokusa; ne zamjenjuju provjeru stvarnog IME-a i OS-a na uređaju. Baza i korisnički sadržaj nisu mijenjani.
- Nakon početnog odbijanja automatske provjere korisnik je izričito odobrio commit, push i objavu. Implementacija je commitana kao `75ffd65` i pushana na `origin/main`. Wrangler 4.154.0 objavio je frontend na https://trenio.pages.dev/, deployment https://0ccd020d.trenio.pages.dev/. `npm run check:release` potvrđuje da svih 8 HTTPS datoteka odgovara lokalnom buildu: glavni JS `index-Dkj5lM1t.js`, editor `NoteEditor-De1NsSEG.js`, CSS `index-Bqmg0GBs.css`. Baza i korisnički sadržaj nisu mijenjani.

## Checkbox unos i ručno proširivanje kategorija — 31. 10. 2026.

- Korisnik ponovno prijavljuje povremeno uključivanje velikih slova pri tipkanju uz checkbox. Editor sada koristi `autocapitalize=off` umjesto `sentences`, za bilješke, planove i ideje. Provjera pravopisa i ručni Shift ostaju dostupni. To uklanja aplikacijski zahtjev za automatskom kapitalizacijom; fizička Samsung tipkovnica nije dostupna za konačnu potvrdu otklanjanja simptoma.
- Popis Kategorije počinje sa sažetim podkategorijama. Korisnik ih otvara i zatvara zasebnom strelicom; povratak u popis ponovno počinje sa sažetim podkategorijama. Otvaranje roditelja i pristup njegovu sadržaju ostaju zasebne radnje.
- Prolaze lint, TypeScript/build, 25 domenskih testova, 54 UI provjere na 320/390/1366 px i 16 izoliranih API/UI provjera. Provjereni su početno sažimanje, ručno proširivanje mišem i tipkovnicom, povratak u popis, atribut kapitalizacije nakon ponovnog otvaranja te stabilnost fokusa/kursora i unos više checkboxova. Mobilni i desktop prikazi kategorija/editora vizualno su pregledani. Prvi sandbox pokušaji nisu imali pristup lokalnom serveru; provjere ponovljene s potrebnim pristupom prolaze.
- Objavljeno na https://trenio.pages.dev/, deployment https://28c5f55c.trenio.pages.dev/. HTTPS usporedba svih 8 datoteka s buildom prolazi; glavni JS `index-faTgK1O_.js`, editor `NoteEditor-DGk3qkNV.js`. Baza i korisnički sadržaj nisu mijenjani.

## Objavljena hijerarhija i odobreno čišćenje — 30. 10. 2026.

- Korisnik je izričito odobrio produkcijsku transakcijsku vježbu, migraciju i objavu te zatražio brisanje postojećih stvari iz aplikacije. Opseg čišćenja obuhvatio je sve kategorije, zadatke, bilješke, planove i ideje, uključujući arhivu; Auth račun i vlasništvo su sačuvani.
- Prije brisanja preuzet je novi izvoz u `.local/trenio-prije-brisanja-2026-10-30.json`, validiran: 10 kategorija, 8 zadataka i 10 zapisa sadržaja. To je lokalna kopija, bez automatskog slanja na OneDrive.
- Produkcijska migracijska vježba prošla je uz ROLLBACK i potvrdu `migration_rehearsal_passed = true`, `existing_data_preserved = true`. Migracija `202610300001_category_hierarchy.sql` zatim je trajno primijenjena, uz potvrđeno očuvanje svih izvornih podataka. Prvi unos trajnog upita u web SQL editoru zadržao je dio prethodnog dokumenta te je odbijen sintaksnom greškom prije izvođenja; cijeli je dokument potom zamijenjen preko select-all/paste, pročitan kroz clipboard i uspoređen s pripremljenim SQL-om prije uspješne primjene.
- Wrangler 4.154.0 objavio je frontend na https://trenio.pages.dev/, deployment https://5d3a283f.trenio.pages.dev/. Svih 8 HTTPS datoteka odgovara lokalnom buildu. Glavni JS `index-BlcLCLqP.js`, editor `NoteEditor-CS4HwT0R.js`, CSS `index-ZMs_3SPm.css`.
- Na stvarnoj bazi prošla je dodatna transakcijska provjera: vlasnički zapis, ikone i boje, redoslijed djece, premještanje, zabrana treće razine, odbijanje zastarjele verzije, očuvanje sadržaja pri brisanju roditelja/podkategorije te zabrana drugom i anonimnom korisniku. Sve testne promjene te provjere poništene su ROLLBACK-om. Javni API vraća 401 za sve tri tablice; registracija i anonimna prijava ostaju isključene.
- Stvarni frontend potvrdio je novu kategoriju s ikonom Posao i plavom bojom na prvom mjestu, podkategoriju, prikvačeni plan s dva checkboxa i napretkom 1/2, povezani zadatak i očuvanje svega nakon osvježavanja. Izvoz formata 5 `.local/trenio-hijerarhija-produkcija-2026-10-30.json` potvrđuje roditelja, ikonu/boju/redoslijed, kategoriju plana, checked i taskId. Usporedba je potvrdila da izvorni zadaci i sadržaj nisu promijenjeni prije odobrenog brisanja.
- Nakon testova obrisano je svih 12 kategorija, 9 zadataka i 11 zapisa sadržaja (uključujući 2 kategorije, 1 zadatak i 1 plan iz provjere). Brisanje je bilo atomsko, ograničeno na vlasnika i zaštićeno provjerom broja zapisa prema prethodno validiranom izvozu. SQL potvrđuje `categories_remaining = 0`, `tasks_remaining = 0`, `content_remaining = 0`, `owner_preserved = true`. Nije brisan račun, shema, pristup ni sigurnosne kopije.
- Aplikacija nakon osvježavanja potvrđuje prazne Kategorije, Trenutno, Arhivu i pretragu s uključenom arhivom. Završni izvoz `.local/trenio-nakon-ciscenja-2026-10-30.json` validiran je kao format 5 s praznim zbirkama. Snimka produkcije: `.local/trenio-clean-production-2026-10-30.jpg`. U otvorenom SQL editoru destruktivni upit zamijenjen je sigurnim SELECT-om brojeva zapisa.
- Nova verzija je objavljena i aplikacija je spremna za unos novih podataka. Fizička Samsung tipkovnica nije ponovno testirana; povremeni Caps problem ostaje provjera na uređaju, bez tvrdnje da ga automatizacija može konačno potvrditi.

## Povijest lokalne pripreme — 30. 10. 2026. (naknadno objavljeno iznad)

- Korisnik je zatražio dvije razine kategorija, ikone/boje, redoslijed, premještanje sadržaja, pregled checkboxova i cjelovit QA. Implementirani su roditelji/podkategorije, sažimanje/proširivanje, uređivanje roditelja i redoslijeda te pretraživ birač 16 Lucide ikona sa 6 prigušenih boja. Iste oznake koriste popisi, podkategorije, pretraga i metapodaci. Obrasci sadržaja prikazuju puni put kategorije; premještanje čuva ID, arhivu, prikvačivanje i veze.
- Brisanje roditelja čuva djecu kao samostalne kategorije; samo njegov izravni sadržaj prelazi u Bez kategorije. Sudar naziva dobiva kratak ID dodatak. Duplikati naziva dopušteni su pod različitim roditeljima. Novi ekran vraća pomicanje na vrh i fokus na naslov; pretraga zadržava fokus polja.
- Editor sada ima stabilan početni dokument, proširenja i editorProps. Alatna traka pri dodiru ne oduzima fokus aktivnom editoru. Ostaje normalna kapitalizacija rečenica, bez isključivanja mobilnih jezičnih mogućnosti. Instrumentirani testovi potvrđuju nula poziva setOptions i nula blur događaja pri unosu/pretvaranju checkboxova; DOM i položaj teksta ostaju stabilni. Izvorni povremeni Caps problem Samsung tipkovnice nije reproduciran na fizičkom uređaju i ne proglašava se konačno potvrđeno riješenim.
- Dodatno je ispravljen naslijeđeni taskId pri Enteru u povezanom checkboxu (`keepOnSplit: false`). Za kategorije se očekivana verzija pamti pri otvaranju obrasca, pa osvježavanje u pozadini ne može omogućiti prepisivanje novijeg naziva starim nacrtom.
- Migracija `202610300001_category_hierarchy.sql` je pripremljena, ali NIJE primijenjena na produkciji. Dodaje roditelja, ikonu, boju, redoslijed i verzije; ograničava dubinu i vlasništvo, serijalizira operacije postojećim graph lockom te uvodi atomski `save_category`. Prethodno primijenjene migracije nisu mijenjane.
- Format kopije 5 čuva novu strukturu; parser prihvaća stare formate 1–4. Oporavak zahtijeva i novu migraciju. Svježi izvoz postojeće produkcije preuzet je u `.local/trenio-prije-hijerarhije-2026-10-30.json` i validiran. Kopija sadrži 10 kategorija, 8 zadataka i 10 zapisa sadržaja. Nije poslana drugom servisu ni automatski spremljena na OneDrive.
- Provjere: ESLint i TypeScript/build prolaze; 25 Vitest testova, 54 UI provjere na 320/390/1366 px i 16 izoliranih API/UI provjera prolaze. Nakon posljednje zaštite verzije dodatno je ponovljeno svih 12 novih UI provjera i 16 API/UI provjera. Vizualni pregled i odsustvo horizontalnog prelijevanja obuhvaćaju 320/390/800/1366 px, uključujući novi obrazac i editor. Snimke su u `.local/ui-review/`.
- U izoliranom PostgreSQL/PGlite okruženju prošlo je svih 7 migracija i 5 SQL skripti (početna sigurnost, planovi, ideje, veze, hijerarhija). Postojeća produkcijska kopija učitana je u staru shemu, zatim nadograđena i uspoređena: postojeći podaci ostaju jednaki. Prošli su oporavak hijerarhijske kopije u privremenim tablicama i praznoj izoliranoj bazi te oporavak stvarne kopije u izoliranim privremenim tablicama. PGlite je samo privremeni lokalni testni alat u ignoriranoj `.local/sql-validation/`; nema novih projektnih ovisnosti ni infrastrukture.
- Produkcijska transakcijska vježba zaustavljena je prije izvođenja: automatska provjera odobrenja odbila je potvrdu SQL DDL-a na postojećoj bazi, unatoč planiranom ROLLBACK-u. Potrebno je izričito odobrenje za tu konkretnu vježbu, primjenu migracije i objavu frontenda. U SQL editoru ostala je pripremljena vježba s usporedbom postojećih podataka i ROLLBACK-om; upozorenje je otkazano. Produkcija i dalje koristi prethodni frontend i shemu. Provjera novog stvarnog spremanja i nove produkcijske objave nije izvedena. Fizička Samsung tipkovnica ostaje otvorena provjera.

## Sažetak prethodno objavljenog stanja — 29. 10.

- Početni MVP, planovi, ideje, povezani zadaci i pretraga su završeni i objavljeni. Završni UI i dorada pronalaženja spremljenog sadržaja objavljeni su kao `74ef153f`; svih 8 datoteka odgovara lokalnom buildu preko HTTPS-a.
- Korisnik je 29. 10. izričito odobrio objavu i nastavak preostalih poslova unutar dogovorenog proizvoda. Danas uvijek prati Europe/Zagreb, i tijekom putovanja.
- Korisnik je zatim prihvatio privatni OneDrive i ručnu rutinu kopiranja; pohrana i preuzimanje iz oblaka potvrđeni su u posljednjem odjeljku. Automatizirani backup nije uveden.
- Na fizičkom Samsungu preostaje korisnička provjera novih ideja/planova/veza/pretrage i nove UI dorade, uključujući tipkovnicu. Četiri potvrđena kruga odnose se na početni MVP. Sadašnja produkcijska kartica nema aktivnu prijavu; novo stvarno spremanje u ovoj završnoj provjeri nije izvedeno.
- Povijesne bilješke ispod opisuju redoslijed rada; starije rečenice o sljedećim fazama zamjenjuje ovaj sažetak i posljednji odjeljak.

## Potvrđeno

- Naziv Trenio; mobitel je primarni uređaj, laptop sekundarni.
- Početna verzija radi uz internet.
- Korisnik je odobrio MVP, React + TypeScript + Vite + Supabase i početak implementacije.
- Korisnik je odobrio pristup prijavljenoj Supabase nadzornoj ploči i pripremu projekta. Izrađena je osobna organizacija Trenio na Free planu; obrazac projekta `trenio` pripremljen je za Europe, s Data API-jem, automatskim RLS-om i bez automatskog izlaganja novih tablica.
- Supabase projekt `trenio` (`rjjcdcksipfiwhyuxsyl`, eu-west-1) provjeren je u nadzornoj ploči i aktivan je. Uz izričito odobrenje korisnika primijenjena je početna migracija.
- Lokalni `.env` povezuje projektni URL i postojeći javni publishable ključ; datoteka je isključena iz verzioniranja. Administratorski ključ i lozinka baze nisu korišteni.
- Javna registracija je isključena. Korisnik je kreirao Auth račun; uz njegovu izričitu potvrdu postavljen je kao jedini vlasnik u `private.app_owner`. SQL je potvrdio `owner_configured = true`. Lozinka aplikacije nije zatražena niti pohranjena u repozitoriju.
- Prema korisnikovoj doradi `#03313A` je dominantna pozadina aplikacije, a `#8FFFE0` koristi se samo za male naglaske. Tamna tema primijenjena je na navigaciju, obrasce, dijaloge i PWA pozadinu.
- Korisnikov nalog „Kreni dalje” 27. 10., nakon preporuke hostinga, nastavljen je kao odobrenje objave na Cloudflare Pages Free. Nakon korisničke prijave objavljen je Direct Upload projekt `trenio`: https://trenio.pages.dev/. Početni deployment: `598bc3fa-cc68-4684-a39f-29f557ac197c`.

## Implementirano

- React/TypeScript/Vite projekt, zaključane ovisnosti, ESLint, Vitest i Playwright.
- Mobilna donja navigacija, desktop bočna navigacija i Danas/Trenutno.
- Dodavanje, uređivanje i brisanje zadataka; planirani dan i rok; prikvačivanje, dovršavanje, arhiva i vraćanje.
- Stvaranje, preimenovanje i brisanje kategorije uz očuvanje sadržaja u Bez kategorije.
- Tiptap bilješke s formatiranjem, listama, linkovima, pretvaranjem retka u checkbox, prikvačivanjem i arhiviranjem.
- Izvoz JSON podataka uključujući arhivu. Probni prikaz označen je kao demo, bez trajnog spremanja.
- Obrazac prijave i povezan Supabase klijent. Početna migracija ručno je primijenjena kroz SQL Editor: samo vlasnik, RLS na aplikacijskim tablicama i privatnoj tablici vlasnika, verzije zapisa, atomsko brisanje kategorije. Ne pokretati je ponovno na istoj bazi.
- Editor se učitava zasebno radi manjeg početnog preuzimanja.
- Manifest za samostalan prikaz, favicon i PNG ikone 192/512 px pripremljeni su za PWA instalaciju. Aplikacija i dalje traži internet; offline uređivanje i predmemorija podataka nisu uvedeni.
- Ispravljena je poruka nakon uspješnog zapisa i greške naknadnog dohvata: upozorenje o neosvježenom prikazu ostaje vidljivo.
- Izvoz ponovno dohvaća podatke iz baze i provjerava format, datume, identifikatore, veze kategorija i sadržaj bilješki prije preuzimanja. Greška dohvata ne stvara praznu kopiju.
- Dodani su validacija kopije i alat `npm run backup:prepare`: zadano priprema SQL za probni oporavak u privremenim tablicama; stvarni oporavak moguć je samo u praznom prostoru. Privatne datoteke ostaju u ignoriranoj mapi `.local/`.
- Checkboxi u editoru pravilno su poravnati s tekstom i u Tiptapovu aktivnom prikazu.
- Dijalozi zadatka, bilješke i kategorije imaju pristupačne nazive. Pri otvaranju zadatka/kategorije fokus postavlja polje naziva nakon otvaranja modalnog dijaloga.
- Upozorenje o prekidu veze prikazuje se i unutar otvorenog editora/kategorije, gdje ga modalni dijalog ne skriva.
- Pripremljeni su usporedba službenih besplatnih planova i upute za Direct Upload. Na Cloudflare Pages preneseno je svih 8 datoteka iz `.local/trenio-web.zip`, koji sadrži samo produkcijski frontend.

## Provjereno

- Build i TypeScript: prolaze; produkcijski build izrađen.
- ESLint: prolazi.
- Vitest: 13 testova prolazi (datumi, aktivni zadaci, sigurni URL protokoli, izvoz, validacija kopije i priprema oporavka).
- Playwright: 27 provjera prolazi (9 tokova na 320 px, 390 px i desktopu): zadaci/arhiva, bilješke/checkboxi, kategorije/očuvanje sadržaja, nespremljeni unos te nazivi dijaloga, početni fokus, modalnost, Tab/Shift+Tab, Escape i povratak fokusa.
- Vizualno pregledane mobilna i desktop snimka Pregleda.
- Na stvarnoj bazi prošao je `supabase/tests/initial_security.sql`: vlasničko čitanje/pisanje, izolacija privatne tablice, zabrana drugom i neprijavljenom korisniku, odbijanje zastarjelih verzija zadatka i bilješke, zabrana veze s tuđom kategorijom i očuvanje sadržaja pri brisanju kategorije. Sve privremene testne izmjene poništene su transakcijom.
- `npm run check:public-access` prolazi protiv stvarnog API-ja: anonimni dohvat sve tri tablice vraća HTTP 401, javna registracija i anonimna prijava su isključene.
- Stvarna vlasnička prijava potvrđena je kroz aplikaciju. Zadaci i bilješke s checkboxima ostaju spremljeni nakon osvježavanja i u drugoj kartici iste korisničke sesije.
- E2E server izričito isključuje Supabase konfiguraciju; probni testovi su izolirani od stvarne baze.
- Pet dodatnih provjera kroz izolirane, presretnute API odgovore prolazi: ponovno otvaranje i sukob verzija, greška naknadnog dohvata, ponovni pokušaj zapisa, svježi izvoz s arhivom i zabrana prazne kopije kod greške dohvata.
- Na stvarnoj vlasničkoj sesiji potvrđeno je odbijanje zastarjele izmjene iz druge kartice uz očuvan unos. Novija verzija ostaje u bazi. Potvrđeni su dovršavanje, vraćanje zadatka i ručna arhiva bilješke.
- Preuzet je stvarni izvoz s arhiviranim probnim zadatkom i bilješkom. Oporavak je uspješno provjeren u privremenim tablicama iste baze, uključujući sadržaj, korisničke datume, arhivu i verzije, zatim je transakcija poništena. Izvorni podaci nisu zamijenjeni.
- Dvije probne stavke sačuvane su u arhivi, bez trajnog brisanja. Kartica za dodatnu provjeru može se zatvoriti; osnovna prijava ostaje aktivna.
- Nova paleta vizualno je pregledana na mobilnoj i desktop snimci; provjereni su glavni kontrasti. PNG ikone provjerene su kao stvarni PNG-ovi veličine 192/512 px i putanje manifesta postoje.
- Ponovno 27. 10.: lint, TypeScript/build, 13 Vitest testova, 15 UI provjera i 6 izoliranih API/UI provjera prolaze. Šesta izolirana provjera obuhvaća stvarni browser offline/online događaj, simuliranu grešku zapisa, očuvan unos i uspješan ponovni pokušaj bez duplikata. To nije provjera fizičke mobilne mreže.
- Ponovljena provjera stvarnog javnog API-ja prolazi: sve tri tablice vraćaju HTTP 401, registracija i anonimna prijava ostaju isključene. Vizualno pregledane nove snimke Pregleda i dijaloga zadatka na mobitelu i desktopu.

## Tehnički pregled prije korisničkog testiranja — 27. 10.

- Ispravljeno je zaključavanje tipkovničkog unosa u bilješku tijekom spremanja i ponovno omogućavanje nakon greške. Aktivna stanja formatiranja sada prate i promjene položaja kursora/tipkovničke prečace.
- Povratak u vidljivu aplikaciju ponovno dohvaća podatke, uz očuvan otvoreni unos. Greška dohvata nakon uspješnog zapisa kategorije ili brisanja ostavlja upozorenje da prikaz nije osvježen.
- Ispravljen je prijelom dugih naziva kategorija u popisu, naslovu i metapodacima zadatka; vizualno pregledana snimka 320 px.
- Prolaze lint, TypeScript/build, 13 domenskih testova, 27 UI provjera (9 tokova na tri širine) i 10 izoliranih API/UI provjera. Posljednja CSS dorada dodatno je potvrđena trima ciljanim provjerama dugih naziva. Javni API i dalje odbija anonimni pristup; `npm audit --omit=dev` ne nalazi poznate ranjivosti produkcijskih ovisnosti na dan provjere.
- Dodatno su pokriveni zagrebačka ponoć bez promjene korisničkih datuma, očuvanje bilješke nakon brisanja kategorije, povratak arhivirane bilješke, formatiranje tipkovnicom, odbijanje nesigurnog linka, sporo/neuspješno spremanje i sukob verzija bilješke te povratak u vidljivu aplikaciju.
- README sadrži upute za korištenje/Android instalaciju, prijedlog rutine kopiranja i pet kratkih korisničkih provjera. Učestalost i odredište kopija ostaju prijedlog; automatizacija kopiranja nije uvedena.
- Konačni build objavljen je na istoj produkcijskoj adresi; svih 8 datoteka odgovara lokalnom buildu preko HTTPS-a. Glavni JS je `index-Dg__2SrY.js`, editor `NoteEditor-E7A701tx.js`, CSS `index-D_V7Z3BI.css`. U prijavljenoj produkciji potvrđeni su dohvat i otvaranje/zatvaranje bilješke bez lažnih nespremljenih promjena. Postojeći sadržaj nije mijenjan tijekom ovog pregleda.
- Preuzet je svježi produkcijski izvoz i spremljen u `.local/trenio-prije-korisnickog-testa-2026-10-27.json`. Kopija prolazi validaciju; `.local/provjera-kopije-prije-testa.sql` pripremljen je za oporavak u privremenim tablicama. Novi SQL nije izveden na bazi; ranija stvarna vježba oporavka ostaje dokumentirana provjera. Ova lokalna kopija još nije kopija na zasebnom uređaju.

## Preostalo do svakodnevnog korištenja

Korisnička provjera 28. 10.: korisnik je potvrdio sva četiri kruga na Samsungu Galaxy S25 Plus i laptopu: zadaci i sinkronizacija, bilješke i checkboxi, zaštita od istodobnih izmjena te instalacija/pokretanje s početnog zaslona, kategorije i arhiva. Preglednik nije naveden. Nakon uspješne provjere zatražio je nastavak razvoja.

Produkcija 27. 10.: Cloudflare potvrđuje uspješan deployment. Svih 8 javnih datoteka vraća HTTPS 200 i sadržajem odgovara lokalnom buildu (HTML, CSS, glavni JS, editor, manifest i tri ikone). Ekran prijave nema konzolnih grešaka. Korisnik se prijavio; potvrđeni su stvarni dohvat, spremanje i trajnost zadatka te bilješke s označenim checkboxom nakon osvježavanja. Probni zadatak je dovršen, bilješka ručno arhivirana; obje nove stavke ostaju u arhivi uz dvije ranije probne stavke.

1. Četiri korisnička kruga MVP-a su prošla. Sva proširenja su objavljena; preostaje fizička korisnička provjera novih tokova i UI dorade.
2. Danas i putovanja potvrđeni su 29. 10.: uvijek Europe/Zagreb. Ostala početna pravila dostupna su za završnu korisničku ocjenu.
3. Odredište kopija korisnik 29. 10. namjerno ostavlja otvorenim; učestalost ostaje prijedlog. Automatski backup i uvoz kroz UI nisu uvedeni. Stvarno vraćanje u praznu produkcijsku bazu nije izvedeno.

## Planovi — razvoj 28. 10.

- Implementirani su i objavljeni planovi s tekstom i opcionalnim checkbox koracima, napredak prema označenim koracima (bez postotka kada nema koraka), kategorije, prikvačivanje, arhiva i vraćanje. Nema nove glavne navigacijske destinacije. Korak još ne stvara zaseban zadatak.
- Pripremljena je aditivna migracija `202610280001_plans.sql`: dodaje `notes.kind` (`note`/`plan`), uz zadano `note` za postojeće bilješke i postojeće RLS/verzije.
- Izvoz prelazi na format 2 kako stariji alat ne bi tiho izgubio vrstu plana. Novi parser prihvaća i format 1 kao bilješke; oporavak formata 2 čuva vrstu, sadržaj i kategoriju i zahtijeva obje migracije.
- Lint, TypeScript/build i 16 domenskih testova prolaze. Prošlo je 27 postojećih UI provjera te 3 nove ciljane provjere planova na mobilnim/desktop širinama nakon ispravka testnog selektora. Svih 11 izoliranih API/UI provjera prolazi. Mobilna i desktop snimka planova vizualno su pregledane.
- `supabase/tests/plans.sql` prošao je na stvarnoj bazi u vježbi migracije i nakon trajne primjene: vlasnički zapis, verzije, očuvanje plana pri brisanju kategorije i odbijanje nepoznate vrste. Testni sadržaj je poništen ROLLBACK-om.
- Migracija je primijenjena. SQL potvrđuje `plans_enabled = true` i `existing_notes_preserved = true`. Javni API i dalje odbija anonimni pristup; registracija i anonimna prijava ostaju isključene.
- Prije migracije preuzet je i validiran svježi izvoz u `.local/trenio-prije-planova-2026-10-28.json`. Vježba oporavka tog sadržaja s dodanim sintetičkim arhiviranim planom prošla je u privremenim tablicama stvarne baze, uključujući vrstu, korake, verziju i arhivu, uz ROLLBACK. Izvorni podaci nisu zamijenjeni.
- Frontend je objavljen službenim alatom Wrangler 4.154.0 na https://trenio.pages.dev/; deployment https://8ce9a58d.trenio.pages.dev/. Svih 8 datoteka potvrđeno je preko HTTPS-a i odgovara provjerenom buildu. Web Direct Upload je ranije zapeo na 0/8; CLI objava uspjela je.
- Korisnik je izričito odobrio Wrangler OAuth: čitanje računa/korisnika, Pages write i pohranu tokena u Windowsovo spremište vjerodajnica. Za to je izvan projekta dodan `@napi-rs/keyring` 1.3.0; projektne ovisnosti nisu promijenjene. `.wrangler/` je ignoriran, vjerodajnice nisu zapisane u repozitorij.
- Na produkciji su potvrđeni izrada i spremanje plana, ponovni dohvat nakon osvježavanja, prikvačivanje, odsutnost napretka bez koraka, napredak 1/2 (50%) i 2/2 (100%), arhiviranje i vraćanje. Jedan jasno označeni probni plan sačuvan je u arhivi.
- Svježi produkcijski izvoz formata 2 validiran je i spremljen u `.local/trenio-planovi-produkcija-2026-10-28.json`. Čuva vrstu plana, arhivu, verziju i dovršene korake. Njegov oporavak uspješno je provjeren na stvarnoj bazi u privremenim tablicama uz ROLLBACK, bez zamjene izvornika.

Ideje su završene u nastavku ispod; povezivanje koraka sa zadacima i pretraga slijede. Probni prikaz nije trajno spremište osobnih podataka.

## Ideje — objavljeno 28. 10.

- Dodane su ideje s nazivom, opcionalnim formatiranim opisom i kategorijom, bez datuma. Podržane su sekcije u kategoriji/Trenutno/Arhivi, prikvačivanje, arhiva i vraćanje. Nema nove glavne navigacije.
- Spremljena ideja može se pretvoriti u plan jednim UPDATE-om istog ID-a uz provjeru verzije. Čuvaju se i otvorene izmjene; greška ne mijenja vrstu nacrta i ostavlja ponovni pokušaj. Zastarjela pretvorba ne prepisuje noviji zapis.
- Primijenjena je `202610280002_ideas.sql` nakon transakcijske vježbe. Proširuje dopuštene vrste bez mijenjanja postojećih podataka/RLS-a. `supabase/tests/ideas.sql` prolazi u vježbi i nakon primjene: vlasnički pristup, očuvanje identiteta/opisa/kategorije/arhive/prikvačivanja, verzije i očuvanje ideje nakon brisanja kategorije. Testni podaci poništeni su ROLLBACK-om.
- Izvoz je format 3; novi alat prihvaća stare formate 1/2. Ideja u formatu 2 odbija se kako se ne bi izgubila vrsta. Oporavak novim alatom zahtijeva sve tri migracije.
- Prolaze lint, TypeScript/build, 17 Vitest testova, 33 UI provjere na 320/390 px i desktopu te 13 izoliranih API/UI provjera. Dodatno su provjereni naslov bez opisa/datuma, arhiva/vraćanje/pretvorba, očuvanje nespremljenog opisa, kategorije, isti ID i jedan zapis nakon ponovnog pokušaja te odbijanje zastarjele pretvorbe. Mobilna i desktop snimka vizualno su pregledane; podnožje radnji prelama se na uskom zaslonu.
- Javni API nakon migracije odbija anonimni pristup sve tri tablice HTTP-om 401; registracija i anonimna prijava ostaju isključene. Prvi pokušaj te provjere nije imao mrežni pristup u sandboxu (HTTP 0); ponovljena odobrena mrežna provjera prolazi.
- Objavljeno Wranglerom na https://trenio.pages.dev/, deployment https://d994e9fa.trenio.pages.dev/. Svih 8 HTTPS datoteka odgovara lokalnom buildu: glavni JS `index-MzrkpVLv.js`, editor `NoteEditor-CJrSMSAx.js`, CSS `index-Ki-ZMWNX.css`.
- Na produkciji su potvrđeni spremanje ideje, ponovni dohvat, prikvačivanje, kategorija i pretvorba u plan. Izvozi prije/poslije potvrđuju isti ID, naslov, opis, kategoriju i prikvačivanje, bez duplikata, te porast verzije pri pretvorbi/arhiviranju. Usporedba s kopijom prije migracije potvrđuje da postojeći zadaci, bilješke, planovi i kategorije nisu promijenjeni. Jasno označena nova probna stavka „Provjera ideja 28. 10. 2026.” ostaje arhivirana kao plan.
- Prije migracije preuzet je `.local/trenio-prije-ideja-2026-10-28.json`. Produkcijski izvozi `.local/trenio-ideja-prije-pretvorbe-2026-10-28.json` i `.local/trenio-ideje-produkcija-2026-10-28.json` prolaze validaciju i stvarne vježbe oporavka u privremenim tablicama uz ROLLBACK (`oporavak-ideje.sql`, `oporavak-ideje-plana.sql`). Sadržaj kopije uklonjen je iz otvorenog SQL editora nakon provjera. To nisu automatske kopije niti kopije na zasebnom uređaju.
- Snimke produkcijske ideje i pretvorenog plana su `.local/ideas-production.png` i `.local/idea-converted-production.png`. Fizičko testiranje ove nadogradnje na Samsungu još nije provedeno; ranije četiri potvrđene runde odnose se na MVP.

Sljedeća faza: povezivanje checkboxa i koraka sa zadacima, uz jednu vezu po izvoru, atomske izmjene i provjere dovršavanja/brisanja. Nakon toga pretraga s jasnim uključivanjem arhive. Učestalost i odredište sigurnosnih kopija te putovanje između vremenskih zona i dalje traže odluku korisnika.

## Povezani zadaci i pretraga — završeno 28. 10.

- Korisnik je izričito zatražio sljedeće dvije faze: povezivanje checkboxa/koraka sa zadacima i pretragu. Obje su implementirane i objavljene.
- Uvedene su migracije `202610280003_linked_tasks.sql`, `202610280004_content_text.sql` i `202610280005_canonical_links.sql`. Sve su primijenjene; na bazi sada treba svih šest migracija redom. Nisu mijenjane već primijenjene migracije ni postojeći redci, RLS ili vlasništvo.
- Veza je `taskItem.attrs.taskId`. RPC atomski sprema otvoreni nacrt i stvara jedan zadatak, uz provjeru verzije i vlasnika. Okidači sinkroniziraju dovršavanje/vraćanje u oba smjera i podižu verziju promijenjenog zapisa. Naslov zadatka ostaje neovisan. Brisanje zadatka uklanja vezu i čuva lokalni checked; uklanjanje čvora ili izvora čuva zadatak. Transakcijski advisory lock serijalizira pisanja nad sadržajem/zadacima. Kanonski UUID sprječava različite zapise iste reference.
- Sučelje ima odjeljak Zadaci iz checkboxa, stvaranje i otvaranje povezanog zadatka te povratak na izvor. Novi izvor prvo treba spremiti. Greška/sukob čuva unos; sporo povezivanje zaključava editor. Fokus pri prelasku između povezanih zapisa provjeren je i u produkciji. Demo usklađuje i druge izmjene checkboxa unesene prije stvaranja nove veze.
- Pretraga preko povećala obuhvaća nazive, tekst svih sadržaja i kategorije, zanemaruje veličinu slova/dijakritiku (uključujući đ) i traži sve riječi. Riječi podijeljene inline formatiranjem ostaju cijele. Arhiva je zadano isključena, uključuje se izričito i rezultati imaju oznaku Arhivirano; kategorije je moguće izravno otvoriti. Nema nove glavne navigacije, biblioteke ili usluge.
- Prolaze lint, TypeScript/build i 20 Vitest testova. Prošlo je svih 39 UI provjera na 320/390 px i desktopu te 14 izoliranih API/UI provjera. Prvi novi UI test imao je preširok selektor dvaju postotaka (popis i dijalog); selektor je sužen na dijalog, potom je prošla cijela skupina. Nakon malih završnih dorada ponovljeno je 9 ciljanih provjera (fokus/veze/pretraga) i zatim 6 provjera veza/pretrage. Snimke mobilne pretrage i desktop veza vizualno su pregledane.
- `supabase/tests/linked_tasks.sql` prošao je na stvarnoj bazi u migracijskoj vježbi i nakon primjene: vlasničko povezivanje, ista kategorija, stale verzije/bez duplikata, sinkronizacija u oba smjera, neovisan naslov, odbijanje siročadi/duplih referenci, brisanje zadatka, čvora i cijelog izvora, očuvanje pri brisanju kategorije, zabrana anon RPC-a i odbijanje drugog računa. Proširenje s kanonskim UUID-om prošlo je u transakcijskoj vježbi prije primjene završnog okidača. Sve sintetičke izmjene poništene su ROLLBACK-om. Zaseban stres test konkurentnih SQL sesija nije proveden.
- Javni API i dalje odbija anon dohvat svih triju tablica HTTP-om 401; registracija i anonimna prijava su isključene. Privatna shema nije dostupna authenticated ulozi, a novi RPC nema anon/public execute pravo.
- Produkcija https://trenio.pages.dev/, završni deployment https://35e4d27a.trenio.pages.dev/. Svih 8 datoteka preko HTTPS-a odgovara lokalnom buildu: JS `index-BRDTSI-I.js`, editor `NoteEditor-DMSek-cM.js`, CSS `index-BlJXaGH3.css`.
- Na stvarnom računu potvrđeni su stvaranje veze, otvaranje oba zapisa, zasebno preimenovanje zadatka, dovršavanje zadatka uz 100% u planu, vraćanje checkboxom uz ponovnu aktivaciju zadatka, ponovno dovršavanje i arhiva izvora. Probni plan „Provjera veza i pretrage 28. 10. 2026.” i zadatak „Probni zadatak veze 28. 10. 2026.” ostaju arhivirani i povezani. Brisanje je provjereno samo na sintetičkim podacima u poništenoj transakciji/UI testovima.
- Nakon ponovnog učitavanja produkcijska pretraga `povezani korak caj` daje nula rezultata bez arhive i jedan odgovarajući plan s uključenom arhivom. Stvarni tekst koraka sadrži Čaj, čime je potvrđena pretraga tijela i dijakritike.
- Format kopije je 4, stari formati 1/2/3 čitljivi su novim alatom. Parser provjerava jedinstvene veze, postojanje zadatka, kanonski UUID i podudaranje checked/completedAt. Neusklađen snapshot odbija se uz poruku za osvježavanje/ponovni izvoz.
- Svježa kopija prije migracije je `.local/trenio-prije-veza-2026-10-28.json`. Završni izvoz `.local/trenio-veze-produkcija-2026-10-28.json` potvrđuje jednu novu povezanu stavku i plan, istu kategoriju/ID veze i usklađenu arhivu. Usporedba svih ranijih zapisa potvrđuje nepromijenjen postojeći sadržaj. Oporavak (`.local/oporavak-veza.sql`) prošao je na stvarnoj bazi u privremenim tablicama uz ROLLBACK. Konačni parser ponovno prihvaća istu kopiju. Privatni sadržaj uklonjen je iz otvorenog SQL editora nakon vježbe.
- Produkcijske snimke su `.local/linked-task-production.png` i `.local/search-production.png`. Fizička provjera novih ideja, veza i pretrage na Samsungu još nije provedena; ranije četiri potvrđene runde odnose se na početni MVP. Otvorene kartice/PWA treba ponovno učitati prije rada i izvoza novom verzijom.

Sljedeće: korisnička provjera novih tokova na Samsungu Galaxy S25 Plus i laptopu; dogovor učestalosti i odredišta sigurnosnih kopija te ponašanja pri putovanju. Automatske kopije, offline rad, uvoz kroz UI ili nove funkcionalnosti nisu uvedeni. Stavke proširenja sadržaja iz ROADMAP-a su završene.

## Vizualni UI/UX update — 29. 10.

- Usklađene su sekcije zadataka, planova, ideja i bilježaka: izraženiji naslovi s ikonama i brojem stavki, jedna površina po sekciji i separatori između redova. Akcije dodavanja imaju zasebnu responzivnu grupu s izraženijim Dodaj zadatak.
- Dorađeni su razmaci, tabovi, kategorije, pretraga, prazni prikazi, editor i gumbi. Tamna paleta i navigacija ostaju postojeće; nisu mijenjani poslovna logika, baza ni format kopije. Izbornik se zatvara nakon odabira radnje radi sprječavanja prekrivanja tabova.
- Prolaze TypeScript/build, lint, 20 domenskih testova, svih 39 UI provjera na 320/390 px i desktopu te svih 14 izoliranih API/UI provjera, uključujući greške spremanja, prekid veze i sukobe verzija. Prvi UI prolaz otkrio je prekrivanje taba otvorenim izbornikom; nakon ispravka cijela skupina prolazi.
- Dodatne snimke `.local/ui-review/` izrađene su iz sintetičkog demo sadržaja na 320, 390, 800 i 1366 px, uz provjeru bez horizontalnog prelijevanja. Vizualno pregledani mobilni Pregled/kategorije/editor, desktop sekcije sadržaja i prazna pretraga na 800 px. Fizička provjera na Samsungu nije izvedena u ovom koraku.
- Početni pokušaj objave odbila je automatska provjera odobrenja. Korisnik je zatim 29. 10. izričito odobrio objavu i nastavak dovršetka; objava je uspješno izvedena. Konačna verzija zabilježena je u završnom pregledu ispod.

## Završni pregled — 29. 10.

- Objavljen je UI update na `6662670e.trenio.pages.dev`; svih 8 javnih datoteka preko HTTPS-a jednako je provjerenom buildu. Javni API ponovno odbija anonimni dohvat svih triju tablica (HTTP 401), a registracija i anonimna prijava su isključene.
- Dodana je potvrda s nazivom kategorije i radnjom Otvori kategoriju za ideje, planove i bilješke koji nakon spremanja nisu vidljivi u Pregledu. Ne mijenja se filtriranje ni poslovna logika. Neuspješan zapis ne prikazuje novu potvrdu; upozorenje o neuspjelom naknadnom dohvatu ostaje vidljivo.
- Prolaze lint, TypeScript/build, 20 Vitest testova, 42 UI provjere i 15 izoliranih API/UI provjera. Regresijske provjere pokrivaju tri vrste sadržaja bez kategorije te odabranu kategoriju sa simuliranim neuspjelim zapisom i ponovnim pokušajem bez duplikata.
- `npm audit --omit=dev` ne nalazi poznate ranjivosti na dan provjere. Postojeći izvoz formata 4 ponovno je validiran i pripremljen je `.local/rehearse-recovery.sql`; nije ponovno izveden na bazi. Ranije dokumentirane vježbe oporavka ostaju potvrđena provjera oporavka; ovaj korak ne predstavlja novu produkcijsku kopiju.
- Uveden je ponovljivi `npm run check:release` bez novih ovisnosti. README, PRODUCT, TECHNICAL i ROADMAP usklađeni su s implementiranim proširenjima, postupkom objave i korisnikovom odlukom o vremenskoj zoni/kopijama.

- Konačna objava: https://trenio.pages.dev/, deployment https://74ef153f.trenio.pages.dev/. `npm run check:release` potvrđuje HTTPS i jednakost svih 8 datoteka: glavni JS `index-Bvm7YBVR.js`, CSS `index-yMmmUna7.css`, editor `NoteEditor-Cq59R7tV.js`. Produkcijski ekran prijave nakon ponovnog učitavanja nema konzolnih grešaka. Nije korištena vlasnička lozinka niti izveden novi stvarni zapis.
- Završna mobilna provjera potvrdila je potrebu da fokus nakon spremanja prijeđe na Otvori kategoriju, kako potvrda ne bi ostala iznad pomaknutog prikaza. Prolazi dodatnih 6 ciljanih provjera lokacije i tipkovničkog fokusa na 320/390 px i desktopu; nove snimke `.local/ui-review/save-location-*.png` vizualno su pregledane. Lint i TypeScript/build ponovno prolaze. Javni API ponovno potvrđuje zatvoren pristup.
- Preostaje korisnička provjera novih tokova na fizičkom Samsungu i ocjena početnih pravila. Odredište kopija namjerno je otvoreno po korisnikovoj odluci. Nema druge preostale implementacijske stavke u dogovorenom funkcionalnom opsegu.

## Sigurnosne kopije na privatnom OneDriveu — 29. 10., postavljanje

- Korisnik je prihvatio predloženu rutinu: privatni OneDrive, tjedni ručni JSON izvoz i izvoz prije većih promjena, 8 tjednih i 6 mjesečnih kopija, provjera prve kopije i probni oporavak svaka 3 mjeseca. Nisu uvedeni automatski backup, automatsko brisanje ni podsjetnici.
- Privatna lokalna putanja potvrđena je varijablom OneDriveConsumer: `C:\Users\domag\OneDrive`. Opća varijabla OneDrive pokazuje na fakultetski račun i nije korištena.
- Stvorena je mapa `C:\Users\domag\OneDrive\Trenio\Sigurnosne kopije` i u nju pohranjena postojeća kopija `trenio-2026-10-28-201304.json`. Parser i usporedba bajtova potvrđuju jednakost s validiranim izvozom od 28. 10. To nije novi izvoz niti potvrda uspješne sinkronizacije u oblak.
- Dodana je naredba backup:store bez novih ovisnosti. Prolaze 20 domenskih testova, provjera tipova i lint. Izolirano provjereni pohrana, ponovljena pohrana jednake kopije, odbijanje konfliktnog naziva bez prepisivanja, nevaljan sadržaj, demo i nedostajući privatni OneDrive.
- Nakon korisničke prijave preuzet je svježi produkcijski izvoz 29. 10. u 17:03 po Zagrebu. Parser potvrđuje valjanost, a alat pohrane jednakost bajtova u privatnom OneDriveu: `trenio-2026-10-29-170301.json`. Izvoz sadrži 2 kategorije, 5 zadataka i 8 sadržaja, uključujući arhivu i veze. Pripremljen je SQL za probni oporavak u privremenim tablicama; ovaj novi SQL nije izvršen na bazi. Sadržaj nije ispisivan u logove.
- Provjera izvan sandboxa potvrđuje da je privatni OneDrive račun konfiguriran za navedenu putanju i da je OneDrive klijent pokrenut. Početna sandbox provjera nije imala potpun uvid u registry/procese. To i dalje nije dokaz da je datoteka već vidljiva na udaljenom OneDriveu.
- Windowsovi metapodaci za novu kopiju prikazuju `Sharing status: Not shared` i `Availability status: Available on this device`. Nakon korisničke Microsoft prijave udaljeno preuzimanje i usporedba su potvrđeni u nastavku. Microsoft 2FA nije provjeren.

- Završena je i udaljena provjera: u privatnom OneDriveu vidljive su obje kopije u Trenio / Sigurnosne kopije. Svježa `trenio-2026-10-29-170301.json` preuzeta je preko OneDrive web sučelja, parser je ponovno prihvaća, a SHA-256 potpuno odgovara izvornom produkcijskom izvozu. Potvrđeno je da kopija postoji izvan ovog računala; sama lokalna sinkronizirana mapa nije korištena kao dokaz.
- Tjedni izvoz i zadržavanje kopija ostaju ručna rutina. Novi SQL za probni oporavak nije izvršen na bazi; stvarni oporavak u praznu produkciju nije izvođen. Podsjetnici i automatsko kopiranje nisu postavljeni.
- Provjera prava pristupa preko OneDrive web dijaloga nije završena jer je ostao na učitavanju; postavke pristupa nisu mijenjane. Lokalni Windows metapodatak Not shared ostaje provjereni podatak o dijeljenju, a Microsoft 2FA nije provjeren. Nakon ponovnog učitavanja otvorena je ciljana mapa s obje kopije.

## Ideje za budući razvoj — 29. 10.

Na korisnikov zahtjev u ROADMAP.md zabilježene su potencijalne nadogradnje, počevši od podsjetnika koje je izričito naveo. Ostali kandidati su ponavljajući zadaci, automatske kopije, podsjetnik za ručnu rutinu kopiranja, uvoz kroz UI, offline rad, privici i prijenos iz Samsung Notesa. To je popis za budući dogovor, bez početka implementacije, aktiviranja podsjetnika ili promjene dovršenog opsega. Izmijenjena je samo dokumentacija; izvršne provjere nisu potrebne niti su ponovno pokretane.
