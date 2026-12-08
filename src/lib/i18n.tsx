import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from "react";

export type Lang = "ro" | "en" | "fr";
export const LANGS: Lang[] = ["ro", "en", "fr"];
export const DEFAULT_LANG: Lang = "ro";
const STORAGE_KEY = "hts.lang";

// useLayoutEffect warns when it runs during SSR (it can't affect the
// server-rendered output), but on the client it flushes synchronously before
// paint — exactly what we want so a returning EN/FR visitor's saved language
// applies before the browser ever shows the RO-default first frame.
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type Dict = Record<string, string>;

const RO: Dict = {
  // Brand / header
  "brand.title": "Ploieștiul Istoric Digital",
  "brand.tagline": "Memoria orașului în spațiul digital",
  "nav.admin": "Administrare",
  "nav.viewSite": "Vezi site-ul",
  "nav.signOut": "Deconectare",
  "nav.back": "Înapoi",
  "nav.backHome": "Înapoi acasă",
  "nav.backArchive": "Patrimoniu",
  "nav.acasa": "Acasă",
  "nav.locuriDisparute": "Istoria Ploieștiului",
  "nav.patrimoniu": "Patrimoniu",
  "nav.personalitati": "Personalități",
  "nav.harti": "Hărți",
  "nav.trasee": "Trasee",
  "nav.arhiva": "Arhivă",
  "nav.despreProiect": "Despre proiect",
  "nav.contact": "Contact",
  "nav.openMenu": "Deschide meniul",

  // Home
  "home.archive": "Arhiva clădirilor",
  "home.records.one": "înregistrare",
  "home.records.many": "înregistrări",
  "home.loading": "Se răsfoiesc filele arhivei…",
  "home.empty": "Arhiva este încă goală. Autentifică-te ca administrator pentru a adăuga prima cronică.",
  "home.error": "Arhiva nu a putut fi încărcată. Verifică conexiunea și încearcă din nou.",
  "home.pagination.perPage": "Pe pagină",
  "home.pagination.pageOf": "Pagina {page} din {total}",
  "home.pagination.prev": "Înapoi",
  "home.pagination.next": "Înainte",
  "home.pagination.first": "Prima",
  "home.pagination.last": "Ultima",
  "home.footer": "Ploieștiul Istoric Digital · Memoria orașului",
  "field.tags": "Etichete",
  "patrimoniu.filter.label": "Filtrează după etichetă",
  "patrimoniu.filter.all": "Toate",
  "tags.admin.title": "Etichete",
  "tags.admin.new": "Etichetă nouă",
  "tags.admin.edit": "Editează eticheta",
  "tags.admin.manage": "Gestionează etichetele",
  "tags.admin.empty": "Nicio etichetă încă.",
  "tags.admin.error": "Etichetele nu au putut fi încărcate. Verifică conexiunea și încearcă din nou.",
  "tags.admin.count": "Clădiri: {n}",
  "tags.admin.nameTaken": "Există deja o etichetă cu acest nume.",
  "tags.admin.confirmDelete.title": "Ștergi eticheta?",
  "tags.admin.confirmDelete": "Ștergi „{name}”? Clădiri care o au: {n}. Eticheta va fi scoasă de pe ele; clădirile rămân.",
  "patrimoniu.search.placeholder": "Caută o clădire…",
  "patrimoniu.search.empty": "Nicio clădire găsită",

  // Building page
  "building.chronicle": "Cronica clădirii",
  "building.gallery": "Galerie",
  "building.image.one": "imagine",
  "building.image.many": "imagini",
  "building.notFound.title": "Clădirea nu a fost găsită",
  "building.notFound.desc": "Acest cod QR ar putea fi învechit.",
  "building.error.title": "Pagina nu a putut fi încărcată",

  // Root fallbacks
  "root.404.title": "Pagina nu a fost găsită",
  "root.404.desc": "Pagina pe care o cauți nu există sau a fost mutată.",
  "root.404.back": "Înapoi la pagina principală",
  "root.error.title": "Această pagină nu s-a încărcat",
  "root.error.desc": "Ceva nu a mers bine. Poți încerca să reîncarci sau să te întorci la pagina principală.",
  "root.error.retry": "Încearcă din nou",

  // Auth
  "auth.admin": "Administrare",
  "auth.signin": "Autentificare",
  "auth.signup": "Creează un cont",
  "auth.register": "Înregistrare",
  "auth.email": "Email",
  "auth.password": "Parolă",
  "auth.help": "Accesul de administrator se acordă separat. Contactează proprietarul site-ului dacă ai nevoie.",
  "auth.toSignup": "Nu ai cont? Înregistrează-te",
  "auth.toSignin": "Ai deja cont? Autentifică-te",
  "auth.error.generic": "Ceva nu a mers bine",
  "auth.forgot": "Ai uitat parola?",
  "auth.reset.title": "Resetează parola",
  "auth.reset.desc": "Introdu adresa de email a contului de administrare și îți trimitem un link de resetare.",
  "auth.reset.send": "Trimite linkul de resetare",
  "auth.reset.sent": "Am trimis un email cu linkul de resetare. Verifică inboxul.",
  "auth.reset.back": "Înapoi la autentificare",
  "auth.newPassword.title": "Setează o parolă nouă",
  "auth.newPassword.desc": "Alege o parolă nouă pentru contul de administrare.",
  "auth.newPassword.field": "Parolă nouă",
  "auth.newPassword.confirm": "Confirmă parola",
  "auth.newPassword.save": "Salvează parola",
  "auth.newPassword.mismatch": "Parolele nu coincid",
  "auth.newPassword.done": "Parola a fost schimbată.",
  "auth.newPassword.invalidLink": "Link invalid sau expirat. Cere un link nou de resetare.",

  // Admin
  "admin.title": "Administrare clădiri",
  "admin.all": "Toate clădirile",
  "admin.new": "Clădire nouă",
  "admin.empty": "Nicio clădire încă. Creează prima.",
  "admin.error": "Lista clădirilor nu a putut fi încărcată. Verifică conexiunea și încearcă din nou.",
  "admin.loading": "Se încarcă…",
  "admin.copyUrl": "Copiază URL",
  "admin.copied": "Copiat!",
  "admin.viewPublic": "Vezi pagina publică",
  "admin.view": "Vezi",
  "admin.edit": "Editează",
  "admin.editBuilding": "Editează clădirea",
  "admin.delete": "Șterge",
  "admin.deleteBuilding": "Șterge clădirea",
  "admin.confirmDelete.title": "Ștergi clădirea?",
  "admin.confirmDelete": "Ștergi „{name}”? Această acțiune este ireversibilă.",
  "admin.hint": "Sfat: copiază URL-ul public al fiecărei clădiri și inserează-l în orice generator de coduri QR (de exemplu qrcode-monkey.com) pentru a produce un abțibild QR de pus pe perete.",
  "admin.unauthorized.title": "Neautorizat",
  "admin.unauthorized.desc": "Contul tău este autentificat, dar nu are drepturi de administrator. Contactează proprietarul site-ului pentru acces.",
  "admin.dragToReorder": "Trage pentru a reordona",
  "common.cancel": "Anulează",
  "common.confirm": "Confirmă",
  "common.delete": "Șterge",

  // New / Edit
  "form.newBuilding": "Clădire nouă",
  "form.create": "Creează",
  "form.save": "Salvează modificările",
  "form.saving": "Se salvează…",
  "form.createFailed": "Crearea a eșuat",
  "form.saveFailed": "Salvarea a eșuat",

  // Building form fields
  "field.name": "Nume *",
  "field.slug": "Identificator URL * (folosit în adresa: /b/<slug>)",
  "field.slug.hint": "Doar litere mici, cifre și cratime. Ex: casa-batllo",
  "field.address": "Adresă",
  "field.year": "Anul construcției",
  "field.year.hint": "Acceptă orice format: an exact, interval sau aproximativ.",
  "field.year.placeholder": "ex: 1904, 1940-1942 sau c. 1900",
  "field.architect": "Arhitect",
  "err.year.max": "Anul poate avea cel mult 50 de caractere.",
  "err.name.required": "Numele este obligatoriu.",
  "err.name.min": "Numele trebuie să aibă cel puțin 2 caractere.",
  "err.name.max": "Numele poate avea cel mult 150 de caractere.",
  "err.slug.required": "Identificatorul URL este obligatoriu.",
  "err.slug.min": "Identificatorul trebuie să aibă cel puțin 2 caractere.",
  "err.slug.max": "Identificatorul poate avea cel mult 100 de caractere.",
  "err.slug.format": "Folosește doar litere mici, cifre și cratime.",
  "field.cover": "Imagine principală",
  "field.uploadCover": "Încarcă imagine",
  "field.short": "Descriere scurtă",
  "field.history": "Istoric",


  "err.short.max": "Descrierea scurtă este prea lungă (max. 500 caractere).",
  
  "form.checkOne": "Verifică câmpul marcat înainte de salvare.",
  "form.checkMany": "Verifică cele {n} câmpuri marcate înainte de salvare.",

  // Gallery on edit
  "gallery.title": "Galerie",
  "gallery.empty": "Nicio imagine în galerie încă.",
  "gallery.urlPlaceholder": "URL imagine (https://…) sau folosește butonul de încărcare",
  "gallery.uploadLabel": "Încarcă din galerie",
  "gallery.captionPlaceholder": "Descriere (opțional)",
  "gallery.captionPlaceholder.en": "Descriere EN (opțional)",
  "gallery.captionPlaceholder.fr": "Descriere FR (opțional)",
  "gallery.edit": "Editează descrierea",
  "gallery.saveCaptions": "Salvează",
  "gallery.captionSaved": "Descriere salvată",
  "gallery.cancel": "Anulează",
  "gallery.add": "Adaugă imagine",
  "gallery.deleteImage": "Șterge imaginea",
  "gallery.confirmDelete.title": "Ștergi imaginea?",
  "gallery.confirmDelete": "Această imagine va fi eliminată din galerie definitiv.",

  // Image uploader
  "upload.default": "Încarcă imagine",
  "upload.uploading": "Se încarcă…",
  "upload.formatHelp": "PNG, JPG, WEBP sau GIF · max. {mb} MB",
  "upload.err.type": "Format neacceptat{parens}. Sunt permise doar PNG, JPG, WEBP sau GIF.",
  "upload.err.empty": "Fișierul este gol.",
  "upload.err.size": "Imaginea este prea mare ({size}). Dimensiunea maximă este {mb} MB.",
  "upload.err.generic": "Încărcarea a eșuat. Încearcă din nou.",

  // QR
  "qr.title": "Cod QR",
  "qr.hint": "Se generează pe baza identificatorului URL. Scanează pentru a testa:",
  "qr.downloadPng": "Descarcă PNG",
  "qr.downloadPdf": "Descarcă PDF",
  "qr.downloading": "Se descarcă…",
  "qr.generating": "Se generează…",
  "qr.open": "Deschide",
  "qr.autoSave": "Fiecare descărcare este salvată automat în istoricul clădirii.",
  "qr.afterSave": "Istoricul descărcărilor este disponibil după ce salvezi clădirea.",
  "qr.saveFailed": "Descărcarea a reușit, dar nu a putut fi salvată în istoric.",
  "qr.needSlug": "Completează identificatorul URL pentru a genera codul QR.",
  "qr.altFor": "Cod QR pentru {url}",
  "qr.history": "Istoric descărcări",
  "qr.history.loading": "Se încarcă…",
  "qr.history.empty": "Descărcările salvate vor apărea aici.",
  "qr.history.download": "Descarcă",
  "qr.history.delete": "Șterge",
  "qr.history.confirmDelete.title": "Ștergi exportul?",
  "qr.history.confirmDelete": "Fișierul salvat va fi eliminat definitiv din istoric.",

  // Language switcher
  "lang.label": "Limbă",
  "lang.ro": "Română",
  "lang.en": "Engleză",
  "lang.fr": "Franceză",

  // Translate (AI)
  "translate.toEn": "Traduceți în engleză",
  "translate.toRo": "Traduceți în română",
  "translate.toFr": "Traduceți în franceză",
  "translate.fillFr": "Completează FR",
  "translate.fillFr.done": "{n} câmpuri completate în franceză",
  "translate.fillEn": "Completează EN",
  "translate.fillEn.done": "{n} câmpuri completate în engleză",
  "translate.loading": "Se traduce…",
  "translate.error": "Traducerea a eșuat",
  "translate.empty": "Nu există text de tradus",

  // Cookie consent banner
  "cookieBanner.title": "Consimțământ pentru cookie-uri",
  "cookieBanner.text": "Folosim cookie-uri de analiză (Google Analytics) pentru a înțelege cum este folosit site-ul. Le activăm doar cu acordul tău. Detalii în",
  "cookieBanner.accept": "Accept",
  "cookieBanner.decline": "Refuz",

  // Cookie policy
  "cookiePolicy.title": "Politica de cookie-uri",
  "cookiePolicy.updated": "Ultima actualizare: 3 septembrie 2026",
  "cookiePolicy.intro": "Acest site folosește cookie-uri de analiză (Google Analytics) doar cu acordul tău. Mai jos explicăm exact ce date stochează browserul tău atunci când vizitezi acest site și de ce.",
  "cookiePolicy.analytics.title": "Cookie-uri de analiză (Google Analytics)",
  "cookiePolicy.analytics.body": "Folosim Google Analytics pentru a înțelege cum este folosit site-ul (de exemplu, ce pagini sunt vizitate). Aceste cookie-uri sunt încărcate doar dacă apeși „Accept” în bannerul de consimțământ afișat la prima vizită; dacă apeși „Refuz” sau ignori bannerul, nu se încarcă niciun cookie de analiză. Poți afla mai multe despre modul în care Google prelucrează aceste date în politica de confidențialitate Google.",
  "cookiePolicy.stored.title": "Ce stochează acest site în browserul tău",
  "cookiePolicy.stored.intro": "Pe lângă cookie-urile de analiză de mai sus (dacă le-ai acceptat), site-ul stochează date direct în browserul tău, nu cookie-uri, în trei scopuri:",
  "cookiePolicy.stored.lang.title": "Preferința de limbă",
  "cookiePolicy.stored.lang.body": "Reținem limba aleasă (română, engleză sau franceză) pentru a-ți afișa site-ul în limba preferată la vizitele următoare.",
  "cookiePolicy.stored.session.title": "Sesiunea de administrator",
  "cookiePolicy.stored.session.body": "Dacă te autentifici în zona de administrare (/admin), datele sesiunii tale sunt stocate local pentru a rămâne autentificat între vizite. Acest lucru nu se aplică vizitatorilor obișnuiți ai arhivei publice.",
  "cookiePolicy.stored.consent.title": "Alegerea ta privind cookie-urile",
  "cookiePolicy.stored.consent.body": "Reținem dacă ai acceptat sau refuzat cookie-urile de analiză, pentru a nu-ți mai afișa bannerul de consimțământ la fiecare vizită.",
  "cookiePolicy.manage.title": "Cum ștergi aceste date",
  "cookiePolicy.manage.body": "Poți șterge datele stocate local oricând din setările browserului tău (de obicei sub „Confidențialitate” sau „Date site”). Ștergerea lor te va deconecta din contul de administrator (dacă erai autentificat), va reseta limba site-ului la română și va afișa din nou bannerul de consimțământ pentru cookie-uri.",
  "cookiePolicy.contact.body": "Pentru întrebări despre această politică, contactează proprietarul site-ului.",

  // Landing page
  "landing.description": "Descoperă istoria Ploieștiului prin clădiri, oameni, hărți și documente, într-o călătorie digitală prin trecutul unui oraș cu o moștenire remarcabilă.",
  "landing.atomCaption": "INIȚIATORUL PROIECTULUI",
  "landing.heroPhotoCaption": "Ploiești, 1902",
  "landing.cta": "Explorează Ploieștiul de altădată",
  "landing.partners.title": "Parteneri",
  "landing.partnersMedia.title": "Parteneri media",

  "landing.categories.eyebrow": "Descoperă Ploieștiul de altădată",
  "landing.categories.title.a": "Clădiri care nu mai există.",
  "landing.categories.title.b": "Oameni care au schimbat orașul.",
  "landing.categories.lead": "Fotografii, documente și povești păstrate în timp, pentru ca memoria Ploieștiului să rămână vie.",
  "landing.categories.cta": "Explorează patrimoniul",
  "landing.categories.card1.title": "Locuri care au dispărut",
  "landing.categories.card1.desc": "Fotografii și povești ale unor locuri pierdute.",
  "landing.categories.card2.title": "Oameni și povești",
  "landing.categories.card2.desc": "Personaje care au dat identitate orașului.",
  "landing.categories.card3.title": "Documente din arhivă",
  "landing.categories.card3.desc": "Fotografii, hărți și documente originale.",

  "landing.compare.eyebrow": "Ploieștiul atunci și acum",
  "landing.compare.title.a": "Același oraș,",
  "landing.compare.title.b": "alte vremuri.",
  "landing.compare.lead": "Compară fotografiile de epocă cu imaginile actuale și descoperă cum s-a schimbat Ploieștiul de-a lungul timpului.",
  "landing.compare.then": "Atunci",
  "landing.compare.now": "Acum",
  "landing.compare.now.comingSoon": "Fotografie modernă în curând",

  "landing.story.eyebrow": "O poveste din oraș",
  "landing.story.cta": "Citește povestea",
  "landing.compare.prev": "Perechea anterioară",
  "landing.compare.next": "Perechea următoare",
  "landing.story.prev": "Povestea anterioară",
  "landing.story.next": "Povestea următoare",

  "landing.map.eyebrow": "Explorează harta",
  "landing.map.title": "Ploieștiul, pas cu pas",
  "landing.map.lead": "Descoperă clădirile, monumentele și locurile importante din istoria orașului, pe o hartă interactivă.",
  "landing.map.cta": "Vezi harta interactivă",

  // Despre proiect
  "despreProiect.org.title": "Asociația Societatea Culturală ATOM Ploiești",
  "despreProiect.org.body":
    "Asociația Societatea Culturală ATOM Ploiești este inițiatoarea proiectului Ploieștiul Istoric Digital, dedicat promovării patrimoniului istoric și cultural al orașului Ploiești.",
  "despreProiect.org.websiteLink": "Vizitează site-ul asociației",
  "despreProiect.contact.title": "Contactează-ne",
  "despreProiect.contact.intro": "Ai o întrebare, o sugestie sau informații despre o clădire istorică? Scrie-ne.",
  "despreProiect.contact.name": "Nume",
  "despreProiect.contact.email": "Email",
  "despreProiect.contact.message": "Mesaj",
  "despreProiect.contact.submit": "Trimite mesajul",
  "despreProiect.contact.sending": "Se trimite…",
  "despreProiect.contact.success": "Mesajul a fost trimis. Îți mulțumim!",
  "despreProiect.contact.error": "Mesajul nu a putut fi trimis. Încearcă din nou mai târziu.",
  "despreProiect.contact.file": "Atașează un fișier (opțional)",
  "despreProiect.contact.file.hint": "Maxim {mb} MB.",
  "despreProiect.contact.file.tooLarge": "Fișierul este prea mare (maxim {mb} MB).",

  // Coming soon
  "comingSoon.body": "Această secțiune este în lucru. Revino în curând.",

  // Heritage items (public listing/detail pages)
  "heritageItems.category.locuri_disparute": "Locuri care au dispărut",
  "heritageItems.category.oameni_povesti": "Oameni și povești",
  "heritageItems.category.documente_arhiva": "Documente din arhivă",
  "heritageItems.category.poveste_din_oras": "O poveste din oraș",
  "heritageItems.istoriaPloiestiului.intro": "Fotografii și povești ale unor locuri și clădiri care nu mai există în Ploiești.",
  "heritageItems.personalitati.intro": "Oameni și povești care au dat identitate orașului Ploiești.",
  "heritageItems.arhiva.intro": "Fotografii, hărți și documente originale din arhiva Ploieștiului.",
  "heritageItems.empty": "Nu există încă niciun conținut publicat în această categorie.",
  "heritageItems.error": "Conținutul nu a putut fi încărcat. Verifică conexiunea și încearcă din nou.",

  // Heritage items (admin)
  "heritageItems.admin.title": "Povești",
  "heritageItems.admin.all": "Toate elementele",
  "heritageItems.admin.new": "Element nou",
  "heritageItems.admin.edit": "Editează elementul",
  "heritageItems.admin.empty": "Niciun element încă. Creează primul.",
  "heritageItems.field.category": "Categorie",
  "heritageItems.admin.istoriaTitle": "Ploieștiul istoric",
  "istoria.article.title": "Istoria Ploieștiului",
  "istoria.admin.articleSection": "Istoria Ploieștiului",
  "istoria.admin.saved": "Salvat",
  "heritageItems.field.images": "Imagini",
  "heritageItems.field.imagesAdd": "Adaugă imagine",
  "heritageItems.field.imageMoveUp": "Mută mai sus",
  "heritageItems.field.imageMoveDown": "Mută mai jos",
  "heritageItems.field.imageRemove": "Șterge imaginea",
  "heritageItems.field.description": "Descriere",
  "heritageItems.field.sortOrder": "Ordine afișare",
  "heritageItems.field.sortOrder.hint": "Valoarea mai mică apare prima; elementul cu cea mai mică valoare per categorie apare pe pagina principală.",

  // Antiteza (before/after photo pairs)
  "antiteza.admin.title": "Atunci și acum",
  "antiteza.admin.all": "Toate perechile",
  "antiteza.admin.new": "Pereche nouă",
  "antiteza.admin.edit": "Editează perechea",
  "antiteza.admin.empty": "Nicio pereche încă. Creează prima.",
  "antiteza.admin.confirmDelete.title": "Ștergi perechea?",
  "antiteza.admin.confirmDelete": "Ștergi această pereche de imagini? Această acțiune este ireversibilă.",
  "antiteza.field.beforeImage": "Fotografie „atunci”",
  "antiteza.field.afterImage": "Fotografie „acum”",
  "antiteza.field.beforeCaption": "Descriere „atunci”",
  "antiteza.field.afterCaption": "Descriere „acum”",
  "antiteza.field.sortOrder": "Ordine afișare",
  "antiteza.field.sortOrder.hint": "Valoarea mai mică apare prima în rotația de pe pagina principală.",
  "antiteza.err.beforeImage.required": "Fotografia „atunci” este obligatorie.",
  "antiteza.err.afterImage.required": "Fotografia „acum” este obligatorie.",
  "about.admin.title": "Despre proiect",
  "about.admin.contentSection": "Conținut pagină",
  "about.admin.teamSection": "Echipa",
  "about.team.title": "Echipa de proiect",
  "about.admin.addMember": "Adaugă membru",
  "about.admin.editMember": "Editează membru",
  "about.admin.empty": "Niciun membru încă. Adaugă primul.",
  "about.admin.confirmDelete.title": "Ștergi membrul?",
  "about.admin.confirmDelete": "Ștergi „{name}” din echipă? Această acțiune este ireversibilă.",
  "about.admin.saved": "Salvat.",
  "about.field.title": "Titlu",
  "about.field.description": "Descriere",
  "about.field.memberName": "Nume *",
  "about.field.memberRole": "Rol / descriere",
  "about.field.memberPhoto": "Fotografie",
  "about.err.memberName.required": "Numele este obligatoriu.",
};

const EN: Dict = {
  "brand.title": "Digital Historic Ploiești",
  "brand.tagline": "The city's memory in digital space",
  "nav.admin": "Admin",
  "nav.viewSite": "View site",
  "nav.signOut": "Sign out",
  "nav.back": "Back",
  "nav.backHome": "Back home",
  "nav.backArchive": "Heritage",
  "nav.acasa": "Home",
  "nav.locuriDisparute": "History of Ploiești",
  "nav.patrimoniu": "Heritage",
  "nav.personalitati": "Personalities",
  "nav.harti": "Maps",
  "nav.trasee": "Trails",
  "nav.arhiva": "Archive",
  "nav.despreProiect": "About the project",
  "nav.contact": "Contact",
  "nav.openMenu": "Open menu",

  "home.archive": "Building archive",
  "home.records.one": "record",
  "home.records.many": "records",
  "home.loading": "Turning the pages of the archive…",
  "home.empty": "The archive is still empty. Sign in as admin to add the first chronicle.",
  "home.error": "The archive could not be loaded. Check your connection and try again.",
  "home.pagination.perPage": "Per page",
  "home.pagination.pageOf": "Page {page} of {total}",
  "home.pagination.prev": "Previous",
  "home.pagination.next": "Next",
  "home.pagination.first": "First",
  "home.pagination.last": "Last",
  "home.footer": "Digital Historic Ploiești · The city's memory",
  "field.tags": "Tags",
  "patrimoniu.filter.label": "Filter by tag",
  "patrimoniu.filter.all": "All",
  "tags.admin.title": "Tags",
  "tags.admin.new": "New tag",
  "tags.admin.edit": "Edit tag",
  "tags.admin.manage": "Manage tags",
  "tags.admin.empty": "No tags yet.",
  "tags.admin.error": "The tags could not be loaded. Check your connection and try again.",
  "tags.admin.count": "Buildings: {n}",
  "tags.admin.nameTaken": "A tag with this name already exists.",
  "tags.admin.confirmDelete.title": "Delete tag?",
  "tags.admin.confirmDelete": "Delete \"{name}\"? Buildings carrying it: {n}. It will be removed from them; the buildings stay.",
  "patrimoniu.search.placeholder": "Search for a building…",
  "patrimoniu.search.empty": "No buildings found",

  "building.chronicle": "Building chronicle",
  "building.gallery": "Gallery",
  "building.image.one": "image",
  "building.image.many": "images",
  "building.notFound.title": "Building not found",
  "building.notFound.desc": "This QR code may be out of date.",
  "building.error.title": "This page couldn't be loaded",

  "root.404.title": "Page not found",
  "root.404.desc": "The page you're looking for doesn't exist or has been moved.",
  "root.404.back": "Back to home page",
  "root.error.title": "This page didn't load",
  "root.error.desc": "Something went wrong. Try reloading or head back to the home page.",
  "root.error.retry": "Try again",

  "auth.admin": "Admin",
  "auth.signin": "Sign in",
  "auth.signup": "Create an account",
  "auth.register": "Register",
  "auth.email": "Email",
  "auth.password": "Password",
  "auth.help": "Admin access is granted separately. Contact the site owner if you need it.",
  "auth.toSignup": "No account? Sign up",
  "auth.toSignin": "Already have an account? Sign in",
  "auth.error.generic": "Something went wrong",
  "auth.forgot": "Forgot your password?",
  "auth.reset.title": "Reset password",
  "auth.reset.desc": "Enter the email of your admin account and we will send you a reset link.",
  "auth.reset.send": "Send reset link",
  "auth.reset.sent": "We sent an email with the reset link. Check your inbox.",
  "auth.reset.back": "Back to sign in",
  "auth.newPassword.title": "Set a new password",
  "auth.newPassword.desc": "Choose a new password for your admin account.",
  "auth.newPassword.field": "New password",
  "auth.newPassword.confirm": "Confirm password",
  "auth.newPassword.save": "Save password",
  "auth.newPassword.mismatch": "Passwords do not match",
  "auth.newPassword.done": "Your password has been changed.",
  "auth.newPassword.invalidLink": "Invalid or expired link. Request a new reset link.",

  "admin.title": "Manage buildings",
  "admin.all": "All buildings",
  "admin.new": "New building",
  "admin.empty": "No buildings yet. Create the first one.",
  "admin.error": "The building list could not be loaded. Check your connection and try again.",
  "admin.loading": "Loading…",
  "admin.copyUrl": "Copy URL",
  "admin.copied": "Copied!",
  "admin.viewPublic": "View public page",
  "admin.view": "View",
  "admin.edit": "Edit",
  "admin.editBuilding": "Edit building",
  "admin.delete": "Delete",
  "admin.deleteBuilding": "Delete building",
  "admin.confirmDelete.title": "Delete building?",
  "admin.confirmDelete": "Delete \"{name}\"? This action cannot be undone.",
  "admin.hint": "Tip: copy the public URL of each building and paste it into any QR code generator (e.g. qrcode-monkey.com) to print a QR sticker for the wall.",
  "admin.unauthorized.title": "Not authorized",
  "admin.unauthorized.desc": "Your account is signed in but has no admin rights. Contact the site owner for access.",
  "admin.dragToReorder": "Drag to reorder",
  "common.cancel": "Cancel",
  "common.confirm": "Confirm",
  "common.delete": "Delete",

  "form.newBuilding": "New building",
  "form.create": "Create",
  "form.save": "Save changes",
  "form.saving": "Saving…",
  "form.createFailed": "Creation failed",
  "form.saveFailed": "Save failed",

  "field.name": "Name *",
  "field.slug": "URL identifier * (used in the address: /b/<slug>)",
  "field.slug.hint": "Lowercase letters, digits and dashes only. E.g. casa-batllo",
  "field.address": "Address",
  "field.year": "Year built",
  "field.year.hint": "Accepts any format: exact year, range or approximate.",
  "field.year.placeholder": "e.g. 1904, 1940-1942 or c. 1900",
  "field.architect": "Architect",
  "err.year.max": "Year can be at most 50 characters.",
  "err.name.required": "Name is required.",
  "err.name.min": "Name must be at least 2 characters.",
  "err.name.max": "Name can be at most 150 characters.",
  "err.slug.required": "URL identifier is required.",
  "err.slug.min": "Identifier must be at least 2 characters.",
  "err.slug.max": "Identifier can be at most 100 characters.",
  "err.slug.format": "Use lowercase letters, digits and dashes only.",
  "field.cover": "Cover image",
  "field.uploadCover": "Upload image",
  "field.short": "Short description",
  "field.history": "History",
  "err.short.max": "Short description is too long (max 500 characters).",
  
  "form.checkOne": "Fix the highlighted field before saving.",
  "form.checkMany": "Fix the {n} highlighted fields before saving.",

  "gallery.title": "Gallery",
  "gallery.empty": "No images in the gallery yet.",
  "gallery.urlPlaceholder": "Image URL (https://…) or use the upload button",
  "gallery.uploadLabel": "Upload to gallery",
  "gallery.captionPlaceholder": "Caption (optional)",
  "gallery.captionPlaceholder.en": "Caption EN (optional)",
  "gallery.captionPlaceholder.fr": "Caption FR (optional)",
  "gallery.edit": "Edit caption",
  "gallery.saveCaptions": "Save",
  "gallery.captionSaved": "Caption saved",
  "gallery.cancel": "Cancel",
  "gallery.add": "Add image",
  "gallery.deleteImage": "Delete image",
  "gallery.confirmDelete.title": "Delete image?",
  "gallery.confirmDelete": "This image will be permanently removed from the gallery.",

  "upload.default": "Upload image",
  "upload.uploading": "Uploading…",
  "upload.formatHelp": "PNG, JPG, WEBP or GIF · max {mb} MB",
  "upload.err.type": "Unsupported format{parens}. Only PNG, JPG, WEBP or GIF are allowed.",
  "upload.err.empty": "The file is empty.",
  "upload.err.size": "The image is too large ({size}). Maximum size is {mb} MB.",
  "upload.err.generic": "Upload failed. Try again.",

  "qr.title": "QR code",
  "qr.hint": "Generated from the URL identifier. Scan to test:",
  "qr.downloadPng": "Download PNG",
  "qr.downloadPdf": "Download PDF",
  "qr.downloading": "Downloading…",
  "qr.generating": "Generating…",
  "qr.open": "Open",
  "qr.autoSave": "Each download is automatically saved to the building's history.",
  "qr.afterSave": "Download history is available after you save the building.",
  "qr.saveFailed": "The download succeeded, but it couldn't be saved to the history.",
  "qr.needSlug": "Fill in the URL identifier to generate the QR code.",
  "qr.altFor": "QR code for {url}",
  "qr.history": "Download history",
  "qr.history.loading": "Loading…",
  "qr.history.empty": "Saved downloads will appear here.",
  "qr.history.download": "Download",
  "qr.history.delete": "Delete",
  "qr.history.confirmDelete.title": "Delete export?",
  "qr.history.confirmDelete": "The saved file will be permanently removed from history.",

  "lang.label": "Language",
  "lang.ro": "Romanian",
  "lang.en": "English",
  "lang.fr": "French",

  "translate.toEn": "Translate to English",
  "translate.toRo": "Translate to Romanian",
  "translate.toFr": "Translate to French",
  "translate.fillFr": "Fill French",
  "translate.fillFr.done": "{n} fields filled in French",
  "translate.fillEn": "Fill English",
  "translate.fillEn.done": "{n} fields filled in English",
  "translate.loading": "Translating…",
  "translate.error": "Translation failed",
  "translate.empty": "No text to translate",

  // Cookie consent banner
  "cookieBanner.title": "Cookie consent",
  "cookieBanner.text": "We use analytics cookies (Google Analytics) to understand how the site is used. We only enable them with your consent. Details in the",
  "cookieBanner.accept": "Accept",
  "cookieBanner.decline": "Decline",

  // Cookie policy
  "cookiePolicy.title": "Cookie Policy",
  "cookiePolicy.updated": "Last updated: September 3, 2026",
  "cookiePolicy.intro": "This site uses analytics cookies (Google Analytics) only with your consent. Below we explain exactly what your browser stores when you visit this site, and why.",
  "cookiePolicy.analytics.title": "Analytics cookies (Google Analytics)",
  "cookiePolicy.analytics.body": "We use Google Analytics to understand how the site is used (for example, which pages are visited). These cookies are only loaded if you click \"Accept\" on the consent banner shown on your first visit; if you click \"Decline\" or ignore the banner, no analytics cookies are loaded. You can learn more about how Google processes this data in Google's privacy policy.",
  "cookiePolicy.stored.title": "What this site stores in your browser",
  "cookiePolicy.stored.intro": "Besides the analytics cookies above (if you accepted them), the site stores data directly in your browser, not cookies, for three purposes:",
  "cookiePolicy.stored.lang.title": "Language preference",
  "cookiePolicy.stored.lang.body": "We remember your chosen language (Romanian, English, or French) so the site displays in your preferred language on future visits.",
  "cookiePolicy.stored.session.title": "Admin session",
  "cookiePolicy.stored.session.body": "If you sign in to the admin area (/admin), your session data is stored locally to keep you signed in between visits. This doesn't apply to regular visitors browsing the public archive.",
  "cookiePolicy.stored.consent.title": "Your cookie choice",
  "cookiePolicy.stored.consent.body": "We remember whether you accepted or declined analytics cookies, so we don't show the consent banner again on every visit.",
  "cookiePolicy.manage.title": "How to clear this data",
  "cookiePolicy.manage.body": "You can clear locally stored data at any time from your browser settings (usually under \"Privacy\" or \"Site data\"). Clearing it will sign you out of the admin account (if you were signed in), reset the site's language to Romanian, and show the cookie consent banner again.",
  "cookiePolicy.contact.body": "For questions about this policy, contact the site owner.",

  // Landing page
  "landing.description": "Discover the history of Ploiești through buildings, people, maps and documents, in a digital journey through the past of a city with a remarkable heritage.",
  "landing.atomCaption": "PROJECT INITIATOR",
  "landing.heroPhotoCaption": "Ploiești, 1902",
  "landing.cta": "Explore Ploiești of old",
  "landing.partners.title": "Partners",
  "landing.partnersMedia.title": "Media partners",

  "landing.categories.eyebrow": "Discover the Ploiești of yesteryear",
  "landing.categories.title.a": "Buildings that no longer exist.",
  "landing.categories.title.b": "People who shaped the city.",
  "landing.categories.lead": "Photographs, documents and stories preserved through time, so that Ploiești's memory stays alive.",
  "landing.categories.cta": "Explore the heritage catalogue",
  "landing.categories.card1.title": "Places that vanished",
  "landing.categories.card1.desc": "Photos and stories of places that were lost.",
  "landing.categories.card2.title": "People and stories",
  "landing.categories.card2.desc": "The figures who gave the city its identity.",
  "landing.categories.card3.title": "Archive documents",
  "landing.categories.card3.desc": "Original photographs, maps and documents.",

  "landing.compare.eyebrow": "Ploiești then and now",
  "landing.compare.title.a": "The same city,",
  "landing.compare.title.b": "different times.",
  "landing.compare.lead": "Compare vintage photographs with present-day images and discover how Ploiești has changed over time.",
  "landing.compare.then": "Ploiești, interwar period",
  "landing.compare.now": "Today",
  "landing.compare.now.comingSoon": "Modern photo coming soon",

  "landing.story.eyebrow": "A story from the city",
  "landing.story.cta": "Read the story",
  "landing.compare.prev": "Previous pair",
  "landing.compare.next": "Next pair",
  "landing.story.prev": "Previous story",
  "landing.story.next": "Next story",

  "landing.map.eyebrow": "Explore the map",
  "landing.map.title": "Ploiești, step by step",
  "landing.map.lead": "Discover the buildings, monuments and landmarks from the city's history on an interactive map.",
  "landing.map.cta": "View the interactive map",

  // Despre proiect
  "despreProiect.org.title": "Asociația Societatea Culturală ATOM Ploiești",
  "despreProiect.org.body":
    "Asociația Societatea Culturală ATOM Ploiești is the initiator of the Digital Historic Ploiești project, dedicated to promoting the historic and cultural heritage of the city of Ploiești.",
  "despreProiect.org.websiteLink": "Visit the association's website",
  "despreProiect.contact.title": "Contact us",
  "despreProiect.contact.intro": "Have a question, a suggestion, or information about a historic building? Write to us.",
  "despreProiect.contact.name": "Name",
  "despreProiect.contact.email": "Email",
  "despreProiect.contact.message": "Message",
  "despreProiect.contact.submit": "Send message",
  "despreProiect.contact.sending": "Sending…",
  "despreProiect.contact.success": "Your message has been sent. Thank you!",
  "despreProiect.contact.error": "The message couldn't be sent. Please try again later.",
  "despreProiect.contact.file": "Attach a file (optional)",
  "despreProiect.contact.file.hint": "Max {mb} MB.",
  "despreProiect.contact.file.tooLarge": "The file is too large (max {mb} MB).",

  // Coming soon
  "comingSoon.body": "This section is coming soon. Check back later.",

  // Heritage items (public listing/detail pages)
  "heritageItems.category.locuri_disparute": "Places that vanished",
  "heritageItems.category.oameni_povesti": "People and stories",
  "heritageItems.category.documente_arhiva": "Archive documents",
  "heritageItems.category.poveste_din_oras": "A story from the city",
  "heritageItems.istoriaPloiestiului.intro": "Photos and stories of places and buildings that no longer exist in Ploiești.",
  "heritageItems.personalitati.intro": "People and stories who shaped the identity of Ploiești.",
  "heritageItems.arhiva.intro": "Original photographs, maps and documents from the Ploiești archive.",
  "heritageItems.empty": "No content has been published in this category yet.",
  "heritageItems.error": "The content could not be loaded. Check your connection and try again.",

  // Heritage items (admin)
  "heritageItems.admin.title": "Stories",
  "heritageItems.admin.all": "All items",
  "heritageItems.admin.new": "New item",
  "heritageItems.admin.edit": "Edit item",
  "heritageItems.admin.empty": "No items yet. Create the first one.",
  "heritageItems.field.category": "Category",
  "heritageItems.admin.istoriaTitle": "Historic Ploiești",
  "istoria.article.title": "History of Ploiești",
  "istoria.admin.articleSection": "History of Ploiești",
  "istoria.admin.saved": "Saved",
  "heritageItems.field.images": "Images",
  "heritageItems.field.imagesAdd": "Add image",
  "heritageItems.field.imageMoveUp": "Move up",
  "heritageItems.field.imageMoveDown": "Move down",
  "heritageItems.field.imageRemove": "Remove image",
  "heritageItems.field.description": "Description",
  "heritageItems.field.sortOrder": "Display order",
  "heritageItems.field.sortOrder.hint": "Lower values show first; the lowest-value item per category is featured on the homepage.",

  // Antiteza (before/after photo pairs)
  "antiteza.admin.title": "Then & now",
  "antiteza.admin.all": "All pairs",
  "antiteza.admin.new": "New pair",
  "antiteza.admin.edit": "Edit pair",
  "antiteza.admin.empty": "No pairs yet. Create the first one.",
  "antiteza.admin.confirmDelete.title": "Delete this pair?",
  "antiteza.admin.confirmDelete": "Delete this image pair? This action is irreversible.",
  "antiteza.field.beforeImage": "\"Then\" photo",
  "antiteza.field.afterImage": "\"Now\" photo",
  "antiteza.field.beforeCaption": "\"Then\" caption",
  "antiteza.field.afterCaption": "\"Now\" caption",
  "antiteza.field.sortOrder": "Display order",
  "antiteza.field.sortOrder.hint": "Lower values show first in the homepage rotation.",
  "antiteza.err.beforeImage.required": "The \"then\" photo is required.",
  "antiteza.err.afterImage.required": "The \"now\" photo is required.",
  "about.admin.title": "About project",
  "about.admin.contentSection": "Page content",
  "about.admin.teamSection": "Team",
  "about.team.title": "Project team",
  "about.admin.addMember": "Add team member",
  "about.admin.editMember": "Edit team member",
  "about.admin.empty": "No team members yet. Add the first one.",
  "about.admin.confirmDelete.title": "Delete team member?",
  "about.admin.confirmDelete": "Delete \"{name}\" from the team? This action is irreversible.",
  "about.admin.saved": "Saved.",
  "about.field.title": "Title",
  "about.field.description": "Description",
  "about.field.memberName": "Name *",
  "about.field.memberRole": "Role / description",
  "about.field.memberPhoto": "Photo",
  "about.err.memberName.required": "Name is required.",
};

const FR: Dict = {
  "brand.title": "Ploiești Historique Numérique",
  "brand.tagline": "La mémoire de la ville dans l'espace numérique",
  "nav.admin": "Administration",
  "nav.viewSite": "Voir le site",
  "nav.signOut": "Se déconnecter",
  "nav.back": "Retour",
  "nav.backHome": "Retour à l'accueil",
  "nav.backArchive": "Patrimoine",
  "nav.acasa": "Accueil",
  "nav.locuriDisparute": "Histoire de Ploiești",
  "nav.patrimoniu": "Patrimoine",
  "nav.personalitati": "Personnalités",
  "nav.harti": "Cartes",
  "nav.trasee": "Itinéraires",
  "nav.arhiva": "Archives",
  "nav.despreProiect": "À propos du projet",
  "nav.contact": "Contact",
  "nav.openMenu": "Ouvrir le menu",

  "home.archive": "Archive des bâtiments",
  "home.records.one": "fiche",
  "home.records.many": "fiches",
  "home.loading": "Ouverture des pages de l'archive…",
  "home.empty": "L'archive est encore vide. Connectez-vous en tant qu'administrateur pour ajouter la première chronique.",
  "home.error": "Impossible de charger l'archive. Vérifiez votre connexion et réessayez.",
  "home.pagination.perPage": "Par page",
  "home.pagination.pageOf": "Page {page} sur {total}",
  "home.pagination.prev": "Précédent",
  "home.pagination.next": "Suivant",
  "home.pagination.first": "Première",
  "home.pagination.last": "Dernière",
  "home.footer": "Ploiești Historique Numérique · La mémoire de la ville",
  "field.tags": "Étiquettes",
  "patrimoniu.filter.label": "Filtrer par étiquette",
  "patrimoniu.filter.all": "Tous",
  "tags.admin.title": "Étiquettes",
  "tags.admin.new": "Nouvelle étiquette",
  "tags.admin.edit": "Modifier l'étiquette",
  "tags.admin.manage": "Gérer les étiquettes",
  "tags.admin.empty": "Aucune étiquette.",
  "tags.admin.error": "Les étiquettes n'ont pas pu être chargées. Vérifiez votre connexion et réessayez.",
  "tags.admin.count": "Bâtiments : {n}",
  "tags.admin.nameTaken": "Une étiquette portant ce nom existe déjà.",
  "tags.admin.confirmDelete.title": "Supprimer l'étiquette ?",
  "tags.admin.confirmDelete": "Supprimer « {name} » ? Bâtiments concernés : {n}. Elle leur sera retirée ; les bâtiments restent.",
  "patrimoniu.search.placeholder": "Rechercher un bâtiment…",
  "patrimoniu.search.empty": "Aucun bâtiment trouvé",

  "building.chronicle": "Chronique du bâtiment",
  "building.gallery": "Galerie",
  "building.image.one": "image",
  "building.image.many": "images",
  "building.notFound.title": "Bâtiment introuvable",
  "building.notFound.desc": "Ce code QR est peut-être obsolète.",
  "building.error.title": "Impossible de charger cette page",

  "root.404.title": "Page introuvable",
  "root.404.desc": "La page que vous cherchez n'existe pas ou a été déplacée.",
  "root.404.back": "Retour à l'accueil",
  "root.error.title": "Cette page ne s'est pas chargée",
  "root.error.desc": "Une erreur est survenue. Essayez de recharger ou de revenir à l'accueil.",
  "root.error.retry": "Réessayer",

  "auth.admin": "Administration",
  "auth.signin": "Connexion",
  "auth.signup": "Créer un compte",
  "auth.register": "S'inscrire",
  "auth.email": "E-mail",
  "auth.password": "Mot de passe",
  "auth.help": "L'accès administrateur est accordé séparément. Contactez le propriétaire du site si nécessaire.",
  "auth.toSignup": "Pas de compte ? Inscrivez-vous",
  "auth.toSignin": "Vous avez déjà un compte ? Connectez-vous",
  "auth.error.generic": "Une erreur est survenue",
  "auth.forgot": "Mot de passe oublié ?",
  "auth.reset.title": "Réinitialiser le mot de passe",
  "auth.reset.desc": "Saisissez l'e-mail de votre compte administrateur et nous vous enverrons un lien de réinitialisation.",
  "auth.reset.send": "Envoyer le lien",
  "auth.reset.sent": "Nous avons envoyé un e-mail avec le lien de réinitialisation.",
  "auth.reset.back": "Retour à la connexion",
  "auth.newPassword.title": "Définir un nouveau mot de passe",
  "auth.newPassword.desc": "Choisissez un nouveau mot de passe pour votre compte administrateur.",
  "auth.newPassword.field": "Nouveau mot de passe",
  "auth.newPassword.confirm": "Confirmer le mot de passe",
  "auth.newPassword.save": "Enregistrer le mot de passe",
  "auth.newPassword.mismatch": "Les mots de passe ne correspondent pas",
  "auth.newPassword.done": "Votre mot de passe a été modifié.",
  "auth.newPassword.invalidLink": "Lien invalide ou expiré. Demandez un nouveau lien.",

  "admin.title": "Gérer les bâtiments",
  "admin.all": "Tous les bâtiments",
  "admin.new": "Nouveau bâtiment",
  "admin.empty": "Aucun bâtiment. Créez le premier.",
  "admin.error": "La liste des bâtiments n'a pas pu être chargée. Vérifiez votre connexion et réessayez.",
  "admin.loading": "Chargement…",
  "admin.copyUrl": "Copier l'URL",
  "admin.copied": "Copié !",
  "admin.viewPublic": "Voir la page publique",
  "admin.view": "Voir",
  "admin.edit": "Modifier",
  "admin.editBuilding": "Modifier le bâtiment",
  "admin.delete": "Supprimer",
  "admin.deleteBuilding": "Supprimer le bâtiment",
  "admin.confirmDelete.title": "Supprimer le bâtiment ?",
  "admin.confirmDelete": "Supprimer « {name} » ? Cette action est irréversible.",
  "admin.hint": "Astuce : copiez l'URL publique de chaque bâtiment et collez-la dans un générateur de code QR (par ex. qrcode-monkey.com) pour produire un autocollant à poser sur le mur.",
  "admin.unauthorized.title": "Non autorisé",
  "admin.unauthorized.desc": "Votre compte est connecté mais n'a pas de droits d'administrateur. Contactez le propriétaire du site pour obtenir l'accès.",
  "admin.dragToReorder": "Faites glisser pour réorganiser",
  "common.cancel": "Annuler",
  "common.confirm": "Confirmer",
  "common.delete": "Supprimer",

  "form.newBuilding": "Nouveau bâtiment",
  "form.create": "Créer",
  "form.save": "Enregistrer les modifications",
  "form.saving": "Enregistrement…",
  "form.createFailed": "La création a échoué",
  "form.saveFailed": "L'enregistrement a échoué",

  "field.name": "Nom *",
  "field.slug": "Identifiant URL * (utilisé dans l'adresse : /b/<slug>)",
  "field.slug.hint": "Lettres minuscules, chiffres et tirets uniquement. Ex. casa-batllo",
  "field.address": "Adresse",
  "field.year": "Année de construction",
  "field.year.hint": "Accepte tout format : année exacte, intervalle ou approximatif.",
  "field.year.placeholder": "ex. 1904, 1940-1942 ou v. 1900",
  "field.architect": "Architecte",
  "err.year.max": "L'année ne peut dépasser 50 caractères.",
  "err.name.required": "Le nom est obligatoire.",
  "err.name.min": "Le nom doit contenir au moins 2 caractères.",
  "err.name.max": "Le nom ne peut dépasser 150 caractères.",
  "err.slug.required": "L'identifiant URL est obligatoire.",
  "err.slug.min": "L'identifiant doit contenir au moins 2 caractères.",
  "err.slug.max": "L'identifiant ne peut dépasser 100 caractères.",
  "err.slug.format": "Utilisez uniquement des lettres minuscules, chiffres et tirets.",
  "field.cover": "Image principale",
  "field.uploadCover": "Téléverser une image",
  "field.short": "Description courte",
  "field.history": "Histoire",
  "err.short.max": "La description courte est trop longue (max. 500 caractères).",

  "form.checkOne": "Corrigez le champ signalé avant d'enregistrer.",
  "form.checkMany": "Corrigez les {n} champs signalés avant d'enregistrer.",

  "gallery.title": "Galerie",
  "gallery.empty": "Aucune image dans la galerie pour l'instant.",
  "gallery.urlPlaceholder": "URL de l'image (https://…) ou utilisez le bouton de téléversement",
  "gallery.uploadLabel": "Téléverser dans la galerie",
  "gallery.captionPlaceholder": "Légende (facultatif)",
  "gallery.captionPlaceholder.en": "Légende EN (facultatif)",
  "gallery.captionPlaceholder.fr": "Légende FR (facultatif)",
  "gallery.edit": "Modifier la légende",
  "gallery.saveCaptions": "Enregistrer",
  "gallery.captionSaved": "Légende enregistrée",
  "gallery.cancel": "Annuler",
  "gallery.add": "Ajouter une image",
  "gallery.deleteImage": "Supprimer l'image",
  "gallery.confirmDelete.title": "Supprimer l'image ?",
  "gallery.confirmDelete": "Cette image sera définitivement retirée de la galerie.",

  "upload.default": "Téléverser une image",
  "upload.uploading": "Téléversement…",
  "upload.formatHelp": "PNG, JPG, WEBP ou GIF · max. {mb} Mo",
  "upload.err.type": "Format non pris en charge{parens}. Seuls PNG, JPG, WEBP ou GIF sont acceptés.",
  "upload.err.empty": "Le fichier est vide.",
  "upload.err.size": "L'image est trop grande ({size}). Taille maximale : {mb} Mo.",
  "upload.err.generic": "Le téléversement a échoué. Réessayez.",

  "qr.title": "Code QR",
  "qr.hint": "Généré à partir de l'identifiant URL. Scannez pour tester :",
  "qr.downloadPng": "Télécharger en PNG",
  "qr.downloadPdf": "Télécharger en PDF",
  "qr.downloading": "Téléchargement…",
  "qr.generating": "Génération…",
  "qr.open": "Ouvrir",
  "qr.autoSave": "Chaque téléchargement est enregistré automatiquement dans l'historique du bâtiment.",
  "qr.afterSave": "L'historique des téléchargements sera disponible après avoir enregistré le bâtiment.",
  "qr.saveFailed": "Le téléchargement a réussi, mais il n'a pas pu être enregistré dans l'historique.",
  "qr.needSlug": "Renseignez l'identifiant URL pour générer le code QR.",
  "qr.altFor": "Code QR pour {url}",
  "qr.history": "Historique des téléchargements",
  "qr.history.loading": "Chargement…",
  "qr.history.empty": "Les téléchargements enregistrés apparaîtront ici.",
  "qr.history.download": "Télécharger",
  "qr.history.delete": "Supprimer",
  "qr.history.confirmDelete.title": "Supprimer l'export ?",
  "qr.history.confirmDelete": "Le fichier enregistré sera définitivement retiré de l'historique.",

  "lang.label": "Langue",
  "lang.ro": "Roumain",
  "lang.en": "Anglais",
  "lang.fr": "Français",

  "translate.toEn": "Traduire en anglais",
  "translate.toRo": "Traduire en roumain",
  "translate.toFr": "Traduire en français",
  "translate.fillFr": "Remplir FR",
  "translate.fillFr.done": "{n} champs remplis en français",
  "translate.fillEn": "Remplir EN",
  "translate.fillEn.done": "{n} champs remplis en anglais",
  "translate.loading": "Traduction…",
  "translate.error": "La traduction a échoué",
  "translate.empty": "Aucun texte à traduire",

  // Cookie consent banner
  "cookieBanner.title": "Consentement aux cookies",
  "cookieBanner.text": "Nous utilisons des cookies d'analyse (Google Analytics) pour comprendre comment le site est utilisé. Nous les activons uniquement avec votre accord. Détails dans la",
  "cookieBanner.accept": "Accepter",
  "cookieBanner.decline": "Refuser",

  // Cookie policy
  "cookiePolicy.title": "Politique de cookies",
  "cookiePolicy.updated": "Dernière mise à jour : 3 septembre 2026",
  "cookiePolicy.intro": "Ce site utilise des cookies d'analyse (Google Analytics) uniquement avec votre consentement. Nous expliquons ci-dessous exactement ce que votre navigateur stocke lorsque vous visitez ce site, et pourquoi.",
  "cookiePolicy.analytics.title": "Cookies d'analyse (Google Analytics)",
  "cookiePolicy.analytics.body": "Nous utilisons Google Analytics pour comprendre comment le site est utilisé (par exemple, quelles pages sont visitées). Ces cookies ne sont chargés que si vous cliquez sur « Accepter » dans le bandeau de consentement affiché lors de votre première visite ; si vous cliquez sur « Refuser » ou ignorez le bandeau, aucun cookie d'analyse n'est chargé. Vous pouvez en savoir plus sur la façon dont Google traite ces données dans la politique de confidentialité de Google.",
  "cookiePolicy.stored.title": "Ce que ce site stocke dans votre navigateur",
  "cookiePolicy.stored.intro": "Outre les cookies d'analyse ci-dessus (si vous les avez acceptés), le site stocke des données directement dans votre navigateur, et non des cookies, à trois fins :",
  "cookiePolicy.stored.lang.title": "Préférence de langue",
  "cookiePolicy.stored.lang.body": "Nous mémorisons la langue choisie (roumain, anglais ou français) afin d'afficher le site dans votre langue préférée lors de vos prochaines visites.",
  "cookiePolicy.stored.session.title": "Session d'administration",
  "cookiePolicy.stored.session.body": "Si vous vous connectez à l'espace d'administration (/admin), les données de votre session sont stockées localement pour vous maintenir connecté entre les visites. Cela ne concerne pas les visiteurs habituels de l'archive publique.",
  "cookiePolicy.stored.consent.title": "Votre choix concernant les cookies",
  "cookiePolicy.stored.consent.body": "Nous mémorisons si vous avez accepté ou refusé les cookies d'analyse, afin de ne pas réafficher le bandeau de consentement à chaque visite.",
  "cookiePolicy.manage.title": "Comment supprimer ces données",
  "cookiePolicy.manage.body": "Vous pouvez supprimer les données stockées localement à tout moment depuis les paramètres de votre navigateur (généralement sous « Confidentialité » ou « Données du site »). Leur suppression vous déconnectera du compte administrateur (si vous étiez connecté), réinitialisera la langue du site en roumain et réaffichera le bandeau de consentement aux cookies.",
  "cookiePolicy.contact.body": "Pour toute question concernant cette politique, contactez le propriétaire du site.",

  // Landing page
  "landing.description": "Découvrez l'histoire de Ploiești à travers ses bâtiments, ses habitants, ses cartes et ses documents, dans un voyage numérique à travers le passé d'une ville au patrimoine remarquable.",
  "landing.atomCaption": "INITIATEUR DU PROJET",
  "landing.heroPhotoCaption": "Ploiești, 1902",
  "landing.cta": "Explorez le Ploiești d'antan",
  "landing.partners.title": "Partenaires",
  "landing.partnersMedia.title": "Partenaires médias",

  "landing.categories.eyebrow": "Découvrez le Ploiești d'antan",
  "landing.categories.title.a": "Des bâtiments qui n'existent plus.",
  "landing.categories.title.b": "Des gens qui ont changé la ville.",
  "landing.categories.lead": "Photographies, documents et récits préservés dans le temps, pour que la mémoire de Ploiești reste vivante.",
  "landing.categories.cta": "Explorer le patrimoine",
  "landing.categories.card1.title": "Des lieux disparus",
  "landing.categories.card1.desc": "Photos et récits de lieux perdus.",
  "landing.categories.card2.title": "Des gens et des histoires",
  "landing.categories.card2.desc": "Les personnages qui ont donné son identité à la ville.",
  "landing.categories.card3.title": "Documents d'archive",
  "landing.categories.card3.desc": "Photographies, cartes et documents originaux.",

  "landing.compare.eyebrow": "Ploiești, hier et aujourd'hui",
  "landing.compare.title.a": "La même ville,",
  "landing.compare.title.b": "une autre époque.",
  "landing.compare.lead": "Comparez les photographies d'époque avec les images actuelles et découvrez comment Ploiești a changé au fil du temps.",
  "landing.compare.then": "Ploiești, période de l'entre-deux-guerres",
  "landing.compare.now": "Aujourd'hui",
  "landing.compare.now.comingSoon": "Photo actuelle bientôt disponible",

  "landing.story.eyebrow": "Une histoire de la ville",
  "landing.story.cta": "Lire l'histoire",
  "landing.compare.prev": "Paire précédente",
  "landing.compare.next": "Paire suivante",
  "landing.story.prev": "Histoire précédente",
  "landing.story.next": "Histoire suivante",

  "landing.map.eyebrow": "Explorer la carte",
  "landing.map.title": "Ploiești, pas à pas",
  "landing.map.lead": "Découvrez les bâtiments, monuments et lieux importants de l'histoire de la ville sur une carte interactive.",
  "landing.map.cta": "Voir la carte interactive",

  // Despre proiect
  "despreProiect.org.title": "Asociația Societatea Culturală ATOM Ploiești",
  "despreProiect.org.body":
    "Asociația Societatea Culturală ATOM Ploiești est l'initiatrice du projet Ploieștiul Istoric Digital, dédié à la promotion du patrimoine historique et culturel de la ville de Ploiești.",
  "despreProiect.org.websiteLink": "Visitez le site de l'association",
  "despreProiect.contact.title": "Contactez-nous",
  "despreProiect.contact.intro": "Une question, une suggestion, ou des informations sur un bâtiment historique ? Écrivez-nous.",
  "despreProiect.contact.name": "Nom",
  "despreProiect.contact.email": "Email",
  "despreProiect.contact.message": "Message",
  "despreProiect.contact.submit": "Envoyer le message",
  "despreProiect.contact.sending": "Envoi en cours…",
  "despreProiect.contact.success": "Votre message a été envoyé. Merci !",
  "despreProiect.contact.error": "Le message n'a pas pu être envoyé. Veuillez réessayer plus tard.",
  "despreProiect.contact.file": "Joindre un fichier (facultatif)",
  "despreProiect.contact.file.hint": "Maximum {mb} Mo.",
  "despreProiect.contact.file.tooLarge": "Le fichier est trop volumineux (maximum {mb} Mo).",

  // Coming soon
  "comingSoon.body": "Cette section arrive bientôt. Revenez plus tard.",

  // Heritage items (public listing/detail pages)
  "heritageItems.category.locuri_disparute": "Lieux disparus",
  "heritageItems.category.oameni_povesti": "Gens et histoires",
  "heritageItems.category.documente_arhiva": "Documents d'archive",
  "heritageItems.category.poveste_din_oras": "Une histoire de la ville",
  "heritageItems.istoriaPloiestiului.intro": "Photos et histoires de lieux et bâtiments qui n'existent plus à Ploiești.",
  "heritageItems.personalitati.intro": "Des gens et des histoires qui ont donné son identité à la ville de Ploiești.",
  "heritageItems.arhiva.intro": "Photographies, cartes et documents originaux de l'archive de Ploiești.",
  "heritageItems.empty": "Aucun contenu publié dans cette catégorie pour l'instant.",
  "heritageItems.error": "Impossible de charger le contenu. Vérifiez votre connexion et réessayez.",

  // Heritage items (admin)
  "heritageItems.admin.title": "Histoires",
  "heritageItems.admin.all": "Tous les éléments",
  "heritageItems.admin.new": "Nouvel élément",
  "heritageItems.admin.edit": "Modifier l'élément",
  "heritageItems.admin.empty": "Aucun élément pour l'instant. Créez le premier.",
  "heritageItems.field.category": "Catégorie",
  "heritageItems.admin.istoriaTitle": "Ploiești historique",
  "istoria.article.title": "Histoire de Ploiești",
  "istoria.admin.articleSection": "Histoire de Ploiești",
  "istoria.admin.saved": "Enregistré",
  "heritageItems.field.images": "Images",
  "heritageItems.field.imagesAdd": "Ajouter une image",
  "heritageItems.field.imageMoveUp": "Monter",
  "heritageItems.field.imageMoveDown": "Descendre",
  "heritageItems.field.imageRemove": "Supprimer l'image",
  "heritageItems.field.description": "Description",
  "heritageItems.field.sortOrder": "Ordre d'affichage",
  "heritageItems.field.sortOrder.hint": "Une valeur plus basse apparaît en premier ; l'élément avec la valeur la plus basse par catégorie est mis en avant sur la page d'accueil.",

  // Antiteza (before/after photo pairs)
  "antiteza.admin.title": "Avant/Après",
  "antiteza.admin.all": "Toutes les paires",
  "antiteza.admin.new": "Nouvelle paire",
  "antiteza.admin.edit": "Modifier la paire",
  "antiteza.admin.empty": "Aucune paire pour l'instant. Créez la première.",
  "antiteza.admin.confirmDelete.title": "Supprimer cette paire ?",
  "antiteza.admin.confirmDelete": "Supprimer cette paire d'images ? Cette action est irréversible.",
  "antiteza.field.beforeImage": "Photo « avant »",
  "antiteza.field.afterImage": "Photo « après »",
  "antiteza.field.beforeCaption": "Légende « avant »",
  "antiteza.field.afterCaption": "Légende « après »",
  "antiteza.field.sortOrder": "Ordre d'affichage",
  "antiteza.field.sortOrder.hint": "Une valeur plus basse apparaît en premier dans la rotation de la page d'accueil.",
  "antiteza.err.beforeImage.required": "La photo « avant » est obligatoire.",
  "antiteza.err.afterImage.required": "La photo « après » est obligatoire.",
  "about.admin.title": "À propos du projet",
  "about.admin.contentSection": "Contenu de la page",
  "about.admin.teamSection": "Équipe",
  "about.team.title": "Équipe du projet",
  "about.admin.addMember": "Ajouter un membre",
  "about.admin.editMember": "Modifier le membre",
  "about.admin.empty": "Aucun membre pour l'instant. Ajoutez le premier.",
  "about.admin.confirmDelete.title": "Supprimer le membre ?",
  "about.admin.confirmDelete": "Supprimer « {name} » de l'équipe ? Cette action est irréversible.",
  "about.admin.saved": "Enregistré.",
  "about.field.title": "Titre",
  "about.field.description": "Description",
  "about.field.memberName": "Nom *",
  "about.field.memberRole": "Rôle / description",
  "about.field.memberPhoto": "Photo",
  "about.err.memberName.required": "Le nom est obligatoire.",
};

const DICTS: Record<Lang, Dict> = { ro: RO, en: EN, fr: FR };

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  locale: string;
};

const I18nContext = createContext<Ctx | null>(null);

function interpolate(str: string, vars?: Record<string, string | number>) {
  if (!vars) return str;
  return str.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(DEFAULT_LANG);

  useIsomorphicLayoutEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "ro" || saved === "en" || saved === "fr") setLangState(saved);
    } catch {}
  }, []);

  useIsomorphicLayoutEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      window.localStorage.setItem(STORAGE_KEY, l);
    } catch {}
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      const dict = DICTS[lang];
      if (import.meta.env.DEV && !(key in dict)) {
        console.warn(
          `[i18n] Missing "${lang}" translation for key "${key}"` +
            (key in RO ? " — falling back to RO" : " — missing in RO too, falling back to the key itself"),
        );
      }
      const raw = dict[key] ?? RO[key] ?? key;
      return interpolate(raw, vars);
    },
    [lang],
  );

  const locale = lang === "ro" ? "ro-RO" : lang === "fr" ? "fr-FR" : "en-US";

  return <I18nContext.Provider value={{ lang, setLang, t, locale }}>{children}</I18nContext.Provider>;
}

export function useI18n(): Ctx {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    // Safe fallback so components used outside a provider still render.
    return {
      lang: DEFAULT_LANG,
      setLang: () => {},
      t: (k, v) => interpolate(RO[k] ?? k, v),
      locale: "ro-RO",
    };
  }
  return ctx;
}

export function useT() {
  return useI18n().t;
}

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t("lang.label")}
      className={`inline-flex shrink-0 items-center rounded-md border border-border/70 bg-background overflow-hidden text-xs uppercase tracking-widest ${className}`}
    >
      {LANGS.map((l) => {
        const active = l === lang;
        return (
          <button
            key={l}
            type="button"
            onClick={() => setLang(l)}
            aria-pressed={active}
            className={`min-h-9 px-2.5 py-1.5 font-semibold transition-colors ${
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-accent/40"
            }`}
          >
            {l}
          </button>
        );
      })}
    </div>
  );
}
