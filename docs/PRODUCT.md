# Trenio — proizvod

## Kalendar i Dot — objavljeno 27. 12. 2026.

- Gumb Sinkroniziraj u Pregledu izravno pokreće usklađivanje. Prvi put otvara odabir postojećih zadataka. Do potvrde postojeći događaji ostaju na mjestu, a prijenos zadataka u oba smjera i obrada zahtjeva Dota čekaju.
- Samo ručno označeni zadaci s datumom ulaze u kalendar. Novi zadaci u Treniju zadano su isključeni. Plan (plavo) i rok (crveno) označavaju se zasebno u obrascu zadatka ili zajedničkom popisu, uz postojeće filtre vrsta i kategorija. Uklanjanje pojedine oznake ili datuma uklanja samo odgovarajući događaj. Ponavljanje prenosi oba odabira. Izričit unos preko Dota u kalendaru označava samo plan.
- Zadaci s planiranim datumom mogu imati početak po Zagrebu i trajanje od 1 do 1440 minuta. Bez vremena ostaju cjelodnevni. Rok je uvijek cjelodnevan. Ako su označeni i plan i rok, oba se prikazuju čak i istog dana, s vremenom ili bez njega.
- Danas i Nadolazeće prikazuju vanjske događaje iz najviše deset odabranih Google kalendara. Potrebna je dodatna privola istog računa. Događaji se ne spremaju kao zadaci, a dva Trenio kalendara izostavljena su iz izbora.
- Povratni prijenos posebno se uključuje. Pomicanje plana prenosi datum, početak i trajanje, a pomicanje roka prenosi datum. Kod sukoba vrijedi verzija iz Trenija. Brisanje događaja ne briše zadatak. Aktivni događaj ponovno nastaje pri usklađivanju. Nevaljan raspon ponavljanja ostaje kakav je u Treniju.
- Dot koristi račun vlasnika i kalendar Trenio. Potrebni su aktivni planovi, prijenos promjena i uključena kategorija Bez kategorije. Jednostavan događaj vlasnika bez gostiju ili ponavljanja s naslovom „Trenio: Kupnja” stvara zadatak Kupnja. Promjena naziva plana mijenja zadatak. Za odgodu bez izmjene izvornog rasporeda treba pomaknuti plan i u istoj izmjeni dodati „Odgodi:” ispred naslova.
- Cjelodnevni „Planiraj: Kupnja” traži 30 minuta, a „Planiraj 45: Kupnja” traži 45 minuta. Prvi slobodan termin između 8 i 20 h traži se u koracima od pet minuta na dan zahtjeva, od danas do 30 dana unaprijed. Računaju se i neoznačeni planovi s vremenom u uključenim kategorijama i zauzetost odabranih kalendara. Ako nema mjesta ili dohvat zauzetosti ne uspije, zahtjev ostaje u kalendaru.
- Danas s uključenim Dotom sadrži sažetke aktivnih planova i rokova za danas i tekući tjedan. Pregledi uključuju i neoznačene zadatke iz odabranih kategorija. Ostaju samo u Treniju. Vanjski događaji ne ulaze u sažetke. Slanje poruka u aplikaciji Dot nije uključeno.

## Kalendar — odobrena prva faza, 25. 12. 2026.

Korisnik radi u Samsung Kalendaru. Google račun na mobitelu povezuje dva kalendara, Trenio za planirane dane i Trenio – Rokovi za krajnje rokove. Prijenos je jednosmjeran. Korisnik bira vrste i kategorije. Šalju se naziv, datumi i poveznica na zadatak. Cjelodnevni događaji ostavljaju vrijeme slobodnim i nemaju dodatne podsjetnike. Kod istog datuma prednost ima rok ako je uključen.

Odgoda mijenja planirani dan, a rok ostaje. Arhiviranje, preskakanje i brisanje uklanjaju povezane događaje. Vraćanje zadatka vraća događaje. Za ponavljanje se prikazuje samo aktivni primjerak. Promjene iz kalendara ne mijenjaju zadatke. Prekid veze ostavlja postojeće događaje u Google računu.

Status: početni MVP i stack odobreni 25. 10. 2026. Prijava vlasnika, spremanje i sukob verzija provjereni su kroz stvarnu aplikaciju. Izvoz i probni oporavak podataka prolaze. Hosting je postavljen na https://trenio.pages.dev/; korisnik je potvrdio sva četiri kruga na Samsungu Galaxy S25 Plus i laptopu.

## Svrha i potvrđeni zahtjevi

Osobna aplikacija za jednog primarnog korisnika, kao zamjena za organizaciju obaveza u Samsung Notesu. Mobitel je primarni uređaj: sučelje se prvo oblikuje za dodir, mali zaslon i mobilnu tipkovnicu. Laptop je sekundarni prikaz istih podataka.

Naziv je Trenio. Korisnik je potvrdio da je za početak dovoljan rad uz internet. Uređivanje bez interneta nije zahtjev prve verzije.

Glavna navigacija: Pregled, Kategorije i brzo dodavanje. Pregled ima tabove Danas, Trenutno i Nadolazeće. Arhiva i pretraga dostupne su kao pomoćne radnje. Planovi i ideje ne dobivaju zasebne glavne navigacijske ekrane.

## Sadržaj i ponašanje

- Kategorije korisnik stvara i uređuje. Mogu sadržavati različite vrste sadržaja; prikaz prati sadržaj i skriva prazne sekcije.
- Zadatak ima naziv, opcionalni planirani datum i zaseban opcionalni rok. Podržava uređivanje, brisanje, dovršavanje, arhivu, vraćanje i prikvačivanje.
- Aktivni zadaci s rokom automatski šalju pojedinačne push podsjetnike u 9:00 po Zagrebu tri dana prije roka, na dan roka i prvi dan nakon isteka. Termin se računa iz aktualnog roka, a nadoknada prethodnih dana se preskače. Dodatni ručni podsjetnik po zadatku i dalje je dostupan. Push se uključuje jednom na uređaju kroz izbornik Više mogućnosti. Obavijest prikazuje naziv zadatka i otvara njegov obrazac.
- Naziv je dovoljan za unos zadatka. Predloženo razrješenje kategorije: neobavezna kategorija, prikaz Bez kategorije, a pri unosu unutar kategorije ona je unaprijed odabrana.
- Danas prikazuje aktivne zadatke planirane za danas, s današnjim rokom i s isteklim rokom. Jedan zadatak prikazuje se samo jednom unutar tog taba.
- Nadolazeće prikazuje aktivne zadatke koji imaju planirani datum ili rok od sutra do uključivo sedmog ili tridesetog dana po Zagrebu. Početni izbor je 7 dana. Zadatak se prikazuje jednom prema najbližem datumu u razdoblju. Već započeti zadatak s budućim rokom može biti i u Danas. Novi zadatak iz ovog taba predlaže sutrašnji datum. Buduća ponavljanja ulaze u popis nakon dovršetka prethodnog primjerka.
- Trenutno prikazuje ručno prikvačeni sadržaj redom: zadaci, bilješke, ideje, planovi. Uklanjanje prikvačivanja ne briše izvornu stavku. Prikazi referenciraju isti zapis.
- Dovršeni zadaci nestaju iz aktivnih prikaza i dostupni su u arhivi. Vraćanje ponovno aktivira isti zapis.
- Aktivni zadaci u Danas, Trenutno, kategorijama i pretrazi idu kronološki po roku, od isteklih prema nadolazećima. Zadaci bez roka su na kraju. U Danas se oni dalje redaju po planiranom datumu. U pretrazi naslov odlučuje kod jednakog roka, uz prednost točnog naslova.
- Bilješke podržavaju tekst, naslove, osnovno formatiranje, liste, linkove i checkliste. Postojeći redak može se pretvoriti u checkbox i označiti dovršenim.
- Checkbox nije automatski samostalan zadatak. Može izričito stvoriti povezani zadatak.
- Planovi kombiniraju tekst i korake. Napredak ima smisla samo kada postoje strukturirani koraci. Koraci se mogu povezati sa zadacima.
- Ideje imaju naziv, opis i opcionalnu kategoriju, bez obveznih datuma; mogu se pretvoriti u plan.
- Bilješke i planovi mogu se ručno arhivirati. Pretraga obuhvaća kategorije i sadržaj prema pravilima niže.

## Odobrena granica početnog MVP-a

Prva svakodnevno upotrebljiva verzija uključuje:

1. Prijavu vlasnika, spremanje i dohvat podataka na oba uređaja.
2. Kategorije i zadatke, s brzim unosom, datumima, arhivom i vraćanjem.
3. Pregled Danas i Trenutno.
4. Jednostavne bilješke s osnovnim editorom i pretvaranjem retka u checkbox.
5. Responzivno sučelje, jasne greške spremanja i osnovni izvoz podataka.

Nadogradnje objavljene 28. 10.: planovi, ideje, povezivanje checkboxa i koraka sa zadacima, pretvorba ideje u plan i pretraga.

Izvan prve verzije ostaju AI asistent, timska suradnja, napredna analitika, gamifikacija, složene integracije, sinkronizacija offline izmjena, privici i automatski uvoz iz Samsung Notesa.

Korisnik je 29. 10. zatražio bilježenje mogućih nadogradnji za kasnije i posebno izdvojio podsjetnike. Kandidati i pitanja za definiranje opsega nalaze se u odjeljku Potencijalne nadogradnje za kasnije u ROADMAP.md. Popis nije odobrenje implementacije.

## Brzi unos i potvrde — 24. 12. 2026.

- Gumb + nudi zadatak, bilješku, plan i ideju. Odabir zadržava otvorenu kategoriju. Za zadatak u prikazu Danas predlaže se današnji datum, a u Nadolazeće sutrašnji. Izravne radnje za pojedine vrste sadržaja ostaju dostupne.
- Trenio otvara Pregled na tabu Danas. Gumb Pregled i dalje pamti zadnji odabrani tab.
- Dovršavanje, vraćanje iz arhive, prikvačivanje i uklanjanje iz Trenutno, odgoda, uklanjanje odgode i preskakanje iz popisa traže potvrdu s nazivom zadatka. Dovršavanje ponavljajućeg zadatka prikazuje i sljedeći termin.
- Spremanje koje mijenja stanje povezanih zadataka traži jednu zajedničku potvrdu. Odustajanje čuva otvoreni nacrt. Stvaranje povezanog zadatka i pretvaranje ideje u plan traže potvrdu jer odmah spremaju otvorene izmjene.

## Nadogradnja 19. 12. 2026.

- Izbornik uz aktivni zadatak nudi odgodu do sutra ili za sedam dana od danas po Zagrebu. Odgoda zamjenjuje planirani dan u filtrima Pregleda. Izvorni datum, krajnji rok, podsjetnici i slijed ponavljanja ostaju isti. Dospjeli rok ostaje u Danas. Odgoda se može ukloniti, a promjena planiranog datuma je poništava.
- Tjedni zadatak može imati više odabranih dana. Prvi primjerak zadržava zadane datume. Sljedeći počinje prvog odabranog dana nakon planiranog datuma ili roka ako planirani datum nedostaje. Pomak oba datuma je jednak.
- Preskakanje arhivira taj primjerak kao Preskočeno bez označavanja izvornog checkboxa. Sljedeći primjerak nastaje po izvornom rasporedu. Vraćanje preskočenog zadatka ne pokreće novi niz. Arhiva unutar svake vrste prikazuje najnovije promjene arhiviranja prve.
- Centar obavijesti u postavkama za push prikazuje do 50 zadnjih primljenih obavijesti na ovom uređaju. Radnja Odgodi 15 min otvara aplikaciju i sprema novi termin uz postojeći ručni podsjetnik. Dostupnost gumba u samoj obavijesti ovisi o uređaju. Odjava vrijedi za ovaj uređaj i isključuje njegovu pretplatu.
- Više mogućnosti → Podaci i kopije omogućuje pregled i uvoz provjerene kopije u prazan prostor, odabir privatne mape za tjedno kopiranje i uključivanje rada bez mreže. Kopiranje se pokreće na laptopu s odabranom mapom. Starije datoteke ostaju sačuvane. OneDrive sinkronizira mapu zasebno.
- Rad bez mreže uključuje se na privatnom uređaju dok postoji veza. Uz važeću sesiju dostupan je posljednji pregled i unos zadataka, bilješki, planova i ideja. Radnja Na uređaj čuva nacrt. Za prijenos nakon povratka mreže treba ga otvoriti i pritisnuti Spremi. Sukob verzije čuva lokalni nacrt. Odjava uklanja lokalne podatke, nacrte i odabir mape. Kopije na disku ostaju.

## Ponavljanje zadataka — 17. 12. 2026.

Aktivnom zadatku s planiranim datumom, rokom ili oboma može se odabrati dnevno, tjedno, mjesečno ili godišnje ponavljanje. Ako su zadana oba datuma, rok mora biti na dan planiranja ili kasnije. Bez ponavljanja ostaje zadana opcija.

Dovršavanje sprema trenutačni primjerak u arhivu i odmah stvara jedan novi zadatak. Oba datuma pomiču se za jedan interval. Zadaci idu redom čak i kad kasne. Za 1.–10. siječnja slijedi 1.–10. veljače i ako je siječanjski zadatak dovršen u ožujku. U kraćem mjesecu vrijedi zadnji dostupan dan, zatim se vraća izvorni dan kad je dostupan. Isto vrijedi za 29. veljače pri godišnjem ponavljanju.

Novi primjerak nasljeđuje naziv, kategoriju i prikvačivanje. Automatski podsjetnici prate novi rok. Ručni podsjetnik vrijedi za pojedini primjerak. Veza s checkboxom ostaje na izvornom zadatku, a dovršavanje checkboxom također stvara sljedeći primjerak. Vraćanje iz arhive otvara samo taj stari zadatak bez ponavljanja. Za zaustavljanje niza na aktivnom zadatku odaberi Bez ponavljanja i spremi.

## Planovi — prva nadogradnja

Nakon uspješnog korisničkog testiranja 28. 10. korisnik je zatražio nastavak. Prva nadogradnja obuhvaća plan s nazivom, slobodnim tekstom i opcionalnim checkbox koracima. Napredak se računa iz označenih koraka; bez koraka nema postotka. Plan pripada kategoriji ili Bez kategorije, može se prikvačiti u Trenutno, ručno arhivirati i vratiti. Nema nove glavne navigacije. Koraci se mogu izričito povezati sa samostalnim zadacima prema pravilima niže. Ideje i pretraga također su implementirane.

## Početne pretpostavke ponašanja

Pravila kategorija, kalendarskih dana i prikvačivanja ispod koriste se u probnom prikazu kao dokumentirane početne pretpostavke. Njihov detaljan korisnički pregled još nije proveden. Pravila povezanih zadataka implementirana su u nadogradnji ispod; ponašanje pri putovanju potvrđeno je 29. 10.

- Nedovršeni zadatak s prošlim planiranim datumom ostaje u Danas u skupini Ranije planirano. Ne mijenjati mu automatski datum.
- Datumi planiranja i roka predstavljaju kalendarski dan, bez sata. Danas se uvijek računa u zoni Europe/Zagreb, i tijekom putovanja u drugu vremensku zonu (izričita potvrda korisnika 29. 10. 2026.).
- Dovršavanje skriva i prikvačeni zadatak. Prikvačenost se zadržava pa se vraćanjem ponovno pojavljuje u Trenutno.
- Arhiviranje bilješke ili plana skriva ih iz Trenutno uz očuvano prikvačivanje.
- Brisanje kategorije ne briše sadržaj; sadržaj prelazi u Bez kategorije.
- Povezani zadatak upravlja stanjem dovršenosti izvornog checkboxa ili koraka. Oba prikaza mijenjaju isto stanje, a naslov zadatka nakon pretvorbe uređuje se zasebno.
- Brisanje povezanog zadatka prekida vezu i ostavlja lokalni korak s posljednjim stanjem. Brisanje izvora ostavlja samostalni zadatak bez veze. Promjene veze moraju biti atomske.
- Pretvorba ideje u plan mijenja vrstu istog sadržaja i čuva identitet umjesto stvaranja kopije.

## Kriteriji prihvaćanja MVP-a

- Sam naziv dovoljan je za zadatak; isti zapis može biti u kategoriji, Danas i Trenutno bez dupliciranja.
- Dovršavanje i vraćanje dosljedno ažuriraju sve prikaze.
- Bilješka se može urediti, spremiti i ponovno otvoriti na drugom uređaju; redak se može pretvoriti u checkbox.
- Neuspješno spremanje ne prikazuje uspjeh niti briše korisnikov unos.
- Zastarjela izmjena s drugog uređaja ne prepisuje noviju bez upozorenja.
- Privatnim podacima ne može pristupiti neprijavljena ili druga osoba.
- Ključni tokovi rade na mobitelu, laptopu i tipkovnicom.
- Izvoz sadrži i arhivirane podatke; postupak oporavka provjeren je prije oslanjanja na aplikaciju.

Oporavak iz JSON kopije priprema se lokalnim alatom i izvodi kroz SQL Editor, uz provjeru da je odredišni prostor prazan. Postojeći podaci ne brišu se ni prepisuju. Zadani način alata služi vježbi oporavka u privremenim tablicama. Od 19. 12. dostupan je i uvoz kroz sučelje.

## Ideje — nadogradnja 28. 10.

Ideja se dodaje radnjom Nova ideja; dovoljan je naziv, opis i kategorija su opcionalni, datumi se ne traže. Koristi postojeći editor, prikvačivanje, arhivu i vraćanje te zasebnu nepraznu sekciju unutar kategorije, Trenutno i Arhive. Pretvori u plan dostupno je spremljenoj ideji: jednim spremanjem mijenja vrstu istog zapisa i čuva sadržaj (uključujući otvorene izmjene), kategoriju, arhivu i prikvačivanje. Greška ili sukob verzija ostavlja ideju i lokalni unos otvorenima. Veze sa zadacima i pretraga implementirane su prema pravilima niže.

## Povezani zadaci i pretraga — 28. 10.

Spremljeni checkbox bilješke/ideje ili korak plana može izričito stvoriti jedan povezani zadatak. Radnja atomski sprema otvorene izmjene izvora i stvara zadatak u istoj kategoriji, s nazivom iz teksta koraka, bez zadanih datuma ili prikvačivanja. Prazan checkbox ne stvara zadatak. Uređivanje naslova zadatka ne mijenja tekst izvora. Checkbox primjenjuje stanje pri spremanju; dovršavanje i vraćanje zadatka odmah mijenjaju isti checkbox i napredak plana. Brisanje zadatka čuva lokalni checkbox s posljednjim stanjem, a uklanjanje checkboxa ili cijelog izvora čuva samostalni zadatak. Arhiva izvora sama ne dovršava zadatke. Pogreška ili sukob verzije čuva otvoreni unos; nema tihog prepisivanja.

Pretraga je pomoćna radnja povećala, bez nove glavne navigacije. Pretražuje sve kategorije, nazive zadataka i svih vrsta sadržaja te tekst editora. Sve upisane riječi moraju se pojaviti; veličina slova i hrvatska dijakritika ne mijenjaju rezultat. Prazan upit prikazuje aktivni sadržaj. Arhiva je isključena dok korisnik ne uključi Uključi arhivu; dovršeni zadaci i arhivirani sadržaj tada imaju oznaku Arhivirano. Kategorije koje odgovaraju upitu mogu se izravno otvoriti.

## Pronalaženje spremljenog sadržaja i kopije — 29. 10.

Ideje, planovi i bilješke uvijek se nalaze u odabranoj kategoriji ili Bez kategorije. Danas prikazuje samo zadatke, a Trenutno samo prikvačene stavke. Ako spremljeni sadržaj nije vidljiv u trenutačnom Pregledu, potvrda spremanja navodi kategoriju i nudi Otvori kategoriju. Filtriranje, prikvačivanje i navigacija ostaju postojeći; greška spremanja ne prikazuje uspjeh ni novu poveznicu, a upozorenje o grešci naknadnog dohvata ima prednost pred potvrdom.

Korisnik je 29. 10. prihvatio rutinu kopiranja na privatni OneDrive, u mapu Trenio / Sigurnosne kopije; fakultetski račun se ne koristi. Ručni izvoz radi se jednom tjedno i prije većeg brisanja ili reorganizacije. Čuva se 8 posljednjih tjednih kopija i po jedna mjesečna za posljednjih 6 mjeseci. Prva kopija se validira, a probni oporavak provjerava svaka 3 mjeseca. Nadogradnja od 19. 12. dodaje opcionalno tjedno kopiranje i uvoz. Odabir verzija za brisanje ostaje ručan.

## Kategorije — odobrena nadogradnja 30. 10. 2026.

Od 31. 10. popis Kategorije otvara se sa sažetim podkategorijama. Korisnik ih zasebno proširuje ili sažima strelicom uz roditelja; otvaranje roditelja ostaje zasebna radnja.

Najviše dvije razine: kategorija može imati svoj sadržaj i podkategorije. Naziv mora biti jedinstven među kategorijama istog roditelja. Uređivanje uključuje naziv, roditelja, redoslijed, odabranu Lucide ikonu i boju. Kategorija s djecom ne može postati podkategorija dok djeca nisu premještena. Sadržaj se premješta odabirom punog puta kategorije u postojećem obrascu, bez kopiranja zapisa.

Brisanje podkategorije čuva njezin sadržaj u Bez kategorije. Brisanje roditelja čuva njegove podkategorije kao samostalne kategorije sa svojim sadržajem; samo izravni sadržaj roditelja prelazi u Bez kategorije. Ako naziv promovirane kategorije već postoji, dodaje se kratak ID dodatak. Redoslijed se bira pristupačnim poljem u obrascu; povlačenje nije potrebno za uporabu na mobitelu.

Nadogradnja je nakon izričitog odobrenja primijenjena i objavljena 30. 10. 2026. Korisnik je zatim zatražio čišćenje postojećeg sadržaja: svi zapisi i kategorije obrisani su uz prethodno validiranu lokalnu kopiju, a račun i prijava su sačuvani.

## Vizualna paleta i početni fokus — 1. 11. 2026.

Korisnik je zatražio primarnu #2A2A2A, sekundarnu #C0C0C0 i naglasnu #E10600, uz neutralne površine i štedljivo korištenje naglasaka. Otvaranje sadržaja, kategorija, pretrage i obrazaca ne aktivira tekstualno polje; korisnik sam bira polje za unos. Tipkovnička navigacija ostaje dostupna. Detalji su u DESIGN_SYSTEM.md.

## Povratak unutar aplikacije — 10. 11. 2026.

Tipka/gesta Natrag prati prethodne prikaze, tabove, kategorije i otvorene zapise unutar te sesije aplikacije. Povratak čuva upit i filtar pretrage, proširene podkategorije te položaj pomicanja. Zatvaranje ili uspješno spremanje povezanog zapisa vraća prethodno otvoreni zapis; obični obrazac vraća polazni popis. Nespremljene promjene sadržaja traže potvrdu odbacivanja, a povratak tijekom spremanja ostaje blokiran. Na početnom prikazu, bez prethodnih koraka, preglednik zadržava svoje normalno ponašanje izlaska. Osvježavanje ili odjava završavaju memorijsku povijest aplikacije.
