/* Time4line – wersje językowe PL / EN.
   Tłumaczone są wyłącznie elementy aplikacji (przyciski, podpowiedzi, formularze, komunikaty, zapis dat).
   Dane na osi (tytuły, opisy) i nazwy kategorii zawsze zostają po polsku. */
(function () {
  const D = {
    pl: {
      search_ph: 'Szukaj…  ( / )', zout_t: 'Oddal (−)', zin_t: 'Przybliż (+)', zfit_t: 'Pokaż całość (0)', zfit: 'Całość',
      theme_t: 'Jasny / ciemny motyw', settings_t: 'Ustawienia', games_t: 'Gry i zabawy', games_h: 'Gry i zabawy', g_where: 'Gdzie to się działo?', g_where_s: 'Wskaż na mapie z dodatku miejsce lub miasto, 10 rund; im bliżej, tym więcej punktów', g_tf: 'Prawda czy fałsz', g_tf_s: 'Oceń 10 zdań o wydarzeniach, postaciach i księgach; po każdej odpowiedzi zobaczysz wyjaśnienie', g_who: 'Kto to?', g_who_s: 'Zgadnij postać z Biblii po kolejnych podpowiedziach, 10 rund; im mniej podpowiedzi, tym więcej punktów', g_save: 'Zapisuj historię wyników', g_res: 'Moje wyniki', g_res_s: 'Rekordy, średnie i historia gier; tu też wyczyścisz historię', g_when: 'Kiedy to było?', g_when_s: 'Ustaw na osi rok wydarzenia lub początku życia postaci, 10 rund z punktacją', g_order: 'Ułóż w kolejności', g_order_s: 'Pięć wydarzeń lub postaci do ułożenia od najwcześniejszego do najpóźniejszego', extra_t: 'Dodatki', extra_h: 'Dodatki', x_tab_topics: 'Zagadnienia', x_tab_routes: 'Trasy tematyczne', x_tab_misc: 'Miary, pieniądze i czas', calc_n: 'Liczba jednostek', calc_u: 'Jednostka miary', calc_pick: '— wybierz —', calc_g1: 'Miary objętości płynów', calc_g2: 'Miary objętości ciał sypkich', calc_g3: 'Miary długości', calc_g4: 'Pisma Hebrajskie', metal_au: 'złoto', metal_ag: 'srebro', metal_cu: 'miedź', val_none: 'Brak aktualnej ceny tego metalu.', val_note: 'Wartość czystego metalu według ceny rynkowej, bez wartości kolekcjonerskiej.', val_src: 'cena z', calc_g5: 'Chrześcijańskie Pisma Greckie', x_pic_s: 'Grafika z dodatku B (przybliżanie i przesuwanie)', x_tab_maps: 'Mapy', map_ph: 'Wpisz nazwę…', map_also: 'Te same nazwy są też na mapie:', map_only: 'Szukaj tylko na tej mapie', map_missing: 'Na tej mapie nie ma: {n}.', map_see: 'Obie nazwy są razem na mapie:', map_on: 'Ta nazwa jest na mapie:', map_none: 'Żadna mapa nie ma obu tych nazw.', map_places: 'miejsc (miejscowości, góry, akweny)', map_a: 'Miejsce 1', map_b: 'Miejsce 2', map_days: 'To około {n} dni drogi pieszej.', map_days_1: 'To około 1 dnia drogi pieszej.', map_days_lt: 'To mniej niż jeden dzień drogi pieszej.', map_pick: 'Wpisz nazwy dwóch miejsc (lub wybierz z podpowiedzi) albo kliknij punkty na mapie.', map_dist: 'w linii prostej', map_choose: '— wybierz —', x_gen: 'Rodowód Jezusa', x_gen_s: 'Trzy rodowody: 1 Kroniki 1–3, Mateusz 1, Łukasz 3', lang_t: 'Język',
      hint: 'Kółko myszy / szczypanie – przybliżanie i oddalanie · przeciąganie – przesuwanie · kliknięcie – szczegóły · dwuklik – przybliż w tym miejscu · klawisze: + − 0 ← →',
      pzoom: 'Przybliż', pclose: 'Zamknij', expand: 'rozwiń', legend_t: 'Pokaż / ukryj', no_results: 'Brak wyników',
      bce: 'p.n.e.', ce: 'n.e.', svc_t: 'Rozpoczął służbę prorocką: {d}', last_t: 'Ostatnia znana działalność prorocka: {d} – {t}. Niewykluczone, że prorokował jeszcze dłużej.',
      login_sub: 'Zaloguj się, aby zobaczyć oś czasu.', email: 'Adres e-mail', pass: 'Hasło',
      first_rule: 'Przy pierwszym logowaniu wpisz w polu hasła 6-cyfrowy kod z maila.',
      signin: 'Zaloguj', go_request: 'Nie mam dostępu – poproś o dostęp',
      req_h: 'Prośba o dostęp', req_sub: 'Wpisz swój adres e-mail. Po zatwierdzeniu przez administratora dostaniesz wiadomość z kodem do pierwszego logowania.',
      req_send: 'Wyślij prośbę', back_login: 'Wróć do logowania', req_sent: 'Prośba została wysłana. Po zatwierdzeniu dostaniesz wiadomość e-mail z kodem.',
      setpw_h: 'Ustaw hasło', setpw_sub: 'To pierwsze logowanie. Ustaw własne hasło, którego będziesz używać następnym razem.',
      new_pw: 'Nowe hasło', repeat_pw: 'Powtórz hasło', pw_rules: 'Min. 8 znaków, w tym wielka litera, mała litera i cyfra.', setpw_btn: 'Zapisz hasło i wejdź',
      loading: 'Ładowanie…',
      st_h: 'Ustawienia', src_jw: 'Źródło na jw.org', bk_t: 'Księgi biblijne w tym czasie', bk_h: 'Spisane księgi biblijne', bk_all_he: 'wszystkie księgi Pism Hebrajskich', bk_all_gr: 'wszystkie księgi Pism Greckich', bk_none: 'Jeszcze żadna księga biblijna nie została spisana.', bk_all: 'Wszystkie księgi biblijne zostały już spisane.', bk_before: 'Spisane przed tym punktem', bk_during: 'Spisane w trakcie', bk_same: 'Spisane w tym samym czasie', bk_after: 'Spisane po tym punkcie', x_ap: 'Dwunastu apostołów', x_ap_s: 'Imiona, krewni, powołanie i ciekawostki: Mt 10, Łk 6, J 1, Dz 1', x_pt: 'Przybytek i świątynia', x_pt_s: 'Porównanie z ilustracjami z dodatków B5 i B8', x_pw: 'Podróże misjonarskie Pawła', x_pw_s: 'Trzy podróże i podróż do Rzymu: Dz 13–28, z mapą B13', x_pl: 'Plagi egipskie i wyjście z Egiptu', x_pl_s: 'Dziesięć plag, Pascha i trasa do Synaju: Wj 7–19, z mapą B3',  x_dv: 'Rodzina Dawida', x_dv_s: 'Schemat powiązań z kartą osoby: Rut 4, 1 Sm–1 Król 14',  x_mz: 'Rodzina Mojżesza', x_mz_s: 'Schemat powiązań z kartą osoby: Wj 2–Pwt 34',  x_fam: 'Rodzina Abrahama, Izaaka i Jakuba', x_fam_s: 'Schemat powiązań z kartą osoby: Rdz 11–35',  route_on: 'Tryb trasy (wiele punktów)', route_add: 'Dodaj punkt trasy', route_empty: 'Dodaj co najmniej dwa punkty: wpisz nazwę albo kliknij miejsca na mapie.', route_tot: 'Razem', route_d: 'ok. {n} dn.', route_d0: '< 1 dn.', route_walk: 'drogi pieszej', route_clear: 'Wyczyść trasę', route_note: 'Odległości w linii prostej, wg podziałki mapy.', route_up: 'W górę', route_down: 'W dół', route_rm: 'Usuń punkt', route_drop: 'Pominięto punkty spoza tej mapy: {n}.',  pw_btn: 'Zmiana hasła', signed_in: 'Zalogowany: {email}', tab_pass: 'Hasło', tab_req: 'Prośby o dostęp', tab_users: 'Użytkownicy',
      cur_pw: 'Aktualne hasło', repeat_new: 'Powtórz nowe hasło', change_pw: 'Zmień hasło', report_btn: 'Zgłoś błąd lub sugestię', logout: 'Wyloguj', close: 'Zamknij',
      rp_h: 'Zgłoś błąd lub uwagę', rp_sub: 'Wybierz kategorię, której dotyczy zgłoszenie, i opisz problem.', rp_cat: 'Kategoria', rp_pick: 'Wybierz kategorię…',
      ir_item: 'Punkt / pasek', ir_comment: 'Opis błędu/sugestii', ir_ph: 'Co jest nie tak lub co warto zmienić?', pflag_t: 'Zgłoś błąd lub sugestię', rp_comment: 'Komentarz', rp_ph: 'Co jest nie tak? Podaj np. nazwę wydarzenia, datę lub fragment tekstu.', cancel: 'Anuluj', send: 'Wyślij',
      rp_general: 'Uwaga ogólna do aplikacji', rp_need_cat: 'Wybierz kategorię.', rp_need_text: 'Napisz komentarz.', rp_thanks: 'Dziękujemy! Zgłoszenie zostało wysłane.',
      approve: 'Zatwierdź', reject: 'Odrzuć', no_requests: 'Brak próśb.', st_pending: 'oczekuje', st_approved: 'zatwierdzona', st_rejected: 'odrzucona',
      u_admin: 'administrator', u_revoked: 'dostęp cofnięty', u_pending: 'czeka na pierwsze logowanie', u_active: 'aktywny', u_last: 'ostatnio: ',
      revoke: 'Cofnij dostęp', revoke_q: 'Cofnąć dostęp: {email}?',
      pw_changed: 'Hasło zostało zmienione.', pw_wrong_cur: 'Aktualne hasło jest nieprawidłowe.', pw_mismatch: 'Hasła nie są takie same.', pw_mismatch_new: 'Nowe hasła nie są takie same.',
      pw_min: 'Hasło musi mieć co najmniej 8 znaków.', pw_upper: 'Hasło musi zawierać wielką literę.', pw_lower: 'Hasło musi zawierać małą literę.', pw_digit: 'Hasło musi zawierać cyfrę.',
      e_attempts: 'Zbyt wiele prób. Spróbuj za kilka minut.', e_disabled: 'To konto jest nieaktywne.', e_network: 'Brak połączenia z serwerem.',
      e_creds: 'Nieprawidłowy adres e-mail lub hasło.', e_generic: 'Coś poszło nie tak. Spróbuj ponownie.',
      tab_tools: 'Narzędzia', admin_btn: 'Panel administratora', adm_h: 'Panel administratora', adm_sub: 'Prośby o dostęp, użytkownicy, zgłoszenia i edycja danych.', tab_reports: 'Zgłoszenia', tab_data: 'Edycja danych',
      tools_routes: 'Trasy tematyczne', tools_routes_d: 'Gotowe ścieżki po kolejnych punktach z przybliżeniem i opisem.', route_start: 'Start', n_steps: '{n} punktów',
      tour_prev: '‹ Poprzedni', tour_next: 'Następny ›', tour_end: 'Zakończ trasę', tour_of: 'Trasa: {r}', tour_n: '{i} / {n}',
      tools_ruler: 'Miarka odległości', tools_ruler_d: 'Po włączeniu kliknij dwa punkty lub paski na osi – zobaczysz, ile lat je dzieli (od daty punktu lub początku paska).', ruler_on: 'Włącz miarkę',
      ruler_pick0: 'Miarka: kliknij pierwszy punkt lub pasek.', ruler_pick1: 'Miarka: wybrano „{a}”. Kliknij drugi element.', ruler_res: '{a} → {b}: {n}', ruler_note: 'liczone od daty punktu lub początku paska', ruler_off: 'Wyłącz', ruler_same: 'ta sama data',
      u_year: 'rok', u_years2: 'lata', u_years5: 'lat', u_month: 'miesiąc', u_months2: 'miesiące', u_months5: 'miesięcy', u_lt_month: 'mniej niż miesiąc', u_ca: 'ok.',
      tools_rel: 'Powiązania osób', tools_rel_d: 'Po kliknięciu osoby podświetlają się jej rodzice, dzieci i współcześni (w opisie pojawia się lista).', rel_on: 'Pokazuj powiązania',
      rel_parent: 'Rodzic (w rodowodzie)', rel_child: 'Dziecko (w rodowodzie)', rel_twin: 'Ta sama osoba', rel_contemp: 'Współcześni',
      adm_search: 'Szukaj elementu do edycji', adm_search_ph: 'Wpisz tytuł…', adm_f_title: 'Tytuł', adm_f_desc: 'Opis', adm_f_date: 'Data', adm_f_start: 'Początek', adm_f_end: 'Koniec', adm_f_label: 'Własny opis daty (opcjonalnie)',
      adm_date_hint: 'Format: RRRR, RRRR-MM lub RRRR-MM-DD; rok p.n.e. z minusem (np. -2370); daty orientacyjne: a/b (np. -1905/-1895).', adm_save: 'Zapisz', adm_reset: 'Przywróć oryginał', adm_saved: 'Zapisano. Odśwież stronę (Ctrl+F5), aby zobaczyć zmianę.', adm_reset_done: 'Przywrócono. Odśwież stronę (Ctrl+F5).', adm_reset_q: 'Przywrócić oryginalne dane tego elementu?',
      rep_new: 'Nowe', rep_all: 'Wszystkie', rep_done: 'Załatwione', rep_mark: 'Oznacz jako załatwione', rep_unmark: 'Przywróć jako nowe', rep_none: 'Brak zgłoszeń.', u_created: 'dodany: '
    },
    en: {
      search_ph: 'Search…  ( / )', zout_t: 'Zoom out (−)', zin_t: 'Zoom in (+)', zfit_t: 'Show everything (0)', zfit: 'Full',
      theme_t: 'Light / dark theme', settings_t: 'Settings', games_t: 'Games and quizzes', games_h: 'Games and quizzes', g_where: 'Where did it happen?', g_where_s: 'Point to a place on a map from the appendix, 10 rounds; closer is better (game content is in Polish)', g_tf: 'True or false', g_tf_s: '10 statements about events, people and books, with an explanation after each answer (game content is in Polish)', g_who: 'Who is it?', g_who_s: 'Guess the Bible person from revealed hints, 10 rounds; fewer hints, more points (game content is in Polish)', g_save: 'Save results history', g_res: 'My results', g_res_s: 'Records, averages and game history; you can also clear it here', g_when: 'When was it?', g_when_s: 'Place the year of an event or a person on the timeline, 10 scored rounds (game content is in Polish)', g_order: 'Put in order', g_order_s: 'Arrange five events or people from earliest to latest (game content is in Polish)', extra_t: 'Appendices', extra_h: 'Appendices', x_tab_topics: 'Topics', x_tab_routes: 'Themed routes', x_tab_misc: 'Measures, money and time', calc_n: 'Number of units', calc_u: 'Unit of measure', calc_pick: '— choose —', calc_g1: 'Liquid measures', calc_g2: 'Dry measures', calc_g3: 'Length measures', calc_g4: 'Hebrew Scriptures', metal_au: 'gold', metal_ag: 'silver', metal_cu: 'copper', val_none: 'No current price for this metal.', val_note: 'Value of the pure metal at the market price; no collector value.', val_src: 'price from', calc_g5: 'Christian Greek Scriptures', x_pic_s: 'Graphic from Appendix B (zoom and pan; in Polish)', x_tab_maps: 'Maps', map_ph: 'Type a name…', map_also: 'The same names also appear on:', map_only: 'Search only on this map', map_missing: 'Not on this map: {n}.', map_see: 'Both names appear together on:', map_on: 'This name appears on:', map_none: 'No map has both names.', map_places: 'places (towns, mountains, waters)', map_a: 'Place 1', map_b: 'Place 2', map_days: 'That is about {n} days of travel on foot.', map_days_1: 'That is about 1 day of travel on foot.', map_days_lt: 'That is less than one day of travel on foot.', map_pick: 'Type two place names (or pick from the suggestions), or tap points on the map.', map_dist: 'in a straight line', map_choose: '— choose —', x_gen: 'Genealogy of Jesus', x_gen_s: 'Three genealogies: 1 Chronicles 1–3, Matthew 1, Luke 3 (in Polish)', lang_t: 'Language',
      hint: 'Mouse wheel / pinch – zoom in and out · drag – pan · click – details · double-click – zoom in here · keys: + − 0 ← →',
      pzoom: 'Zoom in', pclose: 'Close', expand: 'expand', legend_t: 'Show / hide', svc_t: 'Began serving as a prophet: {d}', last_t: 'Last known prophetic activity: {d} – {t}. He may have served even longer.', no_results: 'No results',
      bce: 'BCE', ce: 'CE',
      login_sub: 'Sign in to view the timeline.', email: 'Email address', pass: 'Password',
      first_rule: 'On your first sign-in, enter the 6-digit code from the email in the password field.',
      signin: 'Sign in', go_request: 'I don’t have access – request it',
      req_h: 'Access request', req_sub: 'Enter your email address. After the administrator approves it, you will receive a message with a code for your first sign-in.',
      req_send: 'Send request', back_login: 'Back to sign-in', req_sent: 'Request sent. After approval you will receive an email with a code.',
      setpw_h: 'Set your password', setpw_sub: 'This is your first sign-in. Set your own password to use next time.',
      new_pw: 'New password', repeat_pw: 'Repeat password', pw_rules: 'At least 8 characters, including an uppercase letter, a lowercase letter and a digit.', setpw_btn: 'Save password and continue',
      loading: 'Loading…',
      st_h: 'Settings', src_jw: 'Source on jw.org', bk_t: 'Bible books written around this time', bk_h: 'Bible books written', bk_all_he: 'all the books of the Hebrew Scriptures', bk_all_gr: 'all the books of the Greek Scriptures', bk_none: 'No Bible book has been written yet.', bk_all: 'All the Bible books have already been written.', bk_before: 'Written before this point', bk_during: 'Written during this period', bk_same: 'Written at the same time', bk_after: 'Written after this point', x_ap: 'The twelve apostles', x_ap_s: 'Names, relatives, calling and trivia: Mt 10, Lk 6, Jn 1, Acts 1 (in Polish)', x_pt: 'Tabernacle and temple', x_pt_s: 'Comparison with the illustrations from appendices B5 and B8 (in Polish)', x_pw: 'Paul’s missionary journeys', x_pw_s: 'Three journeys and the trip to Rome: Acts 13–28, with map B13 (in Polish)', x_pl: 'The Egyptian plagues and the Exodus', x_pl_s: 'Ten plagues, the Passover and the route to Sinai: Ex 7–19, with map B3 (in Polish)',  x_dv: 'The family of David', x_dv_s: 'Family tree with person cards: Ruth 4, 1 Sam–1 Ki 14 (in Polish)',  x_mz: 'The family of Moses', x_mz_s: 'Family tree with person cards: Ex 2–Deut 34 (in Polish)',  x_fam: 'The family of Abraham, Isaac and Jacob', x_fam_s: 'Family tree with person cards: Gen 11–35 (in Polish)',  route_on: 'Route mode (several points)', route_add: 'Add route point', route_empty: 'Add at least two points: type a name or tap places on the map.', route_tot: 'Total', route_d: 'about {n} d', route_d0: '< 1 d', route_walk: 'on foot', route_clear: 'Clear route', route_note: 'Straight-line distances, using the map scale.', route_up: 'Move up', route_down: 'Move down', route_rm: 'Remove point', route_drop: 'Points not on this map were left out: {n}.',  pw_btn: 'Change password', signed_in: 'Signed in as: {email}', tab_pass: 'Password', tab_req: 'Access requests', tab_users: 'Users',
      cur_pw: 'Current password', repeat_new: 'Repeat new password', change_pw: 'Change password', report_btn: 'Report an error or suggestion', logout: 'Sign out', close: 'Close',
      rp_h: 'Report an error or comment', rp_sub: 'Choose the category the report refers to and describe the problem.', rp_cat: 'Category', rp_pick: 'Choose a category…',
      ir_item: 'Point / bar', ir_comment: 'Description of the error/suggestion', ir_ph: 'What is wrong or what could be improved?', pflag_t: 'Report an error or suggestion', rp_comment: 'Comment', rp_ph: 'What is wrong? For example, give the name of the event, the date or a passage of text.', cancel: 'Cancel', send: 'Send',
      rp_general: 'General comment about the app', rp_need_cat: 'Choose a category.', rp_need_text: 'Write a comment.', rp_thanks: 'Thank you! Your report has been sent.',
      approve: 'Approve', reject: 'Reject', no_requests: 'No requests.', st_pending: 'pending', st_approved: 'approved', st_rejected: 'rejected',
      u_admin: 'administrator', u_revoked: 'access revoked', u_pending: 'waiting for first sign-in', u_active: 'active', u_last: 'last: ',
      revoke: 'Revoke access', revoke_q: 'Revoke access for {email}?',
      pw_changed: 'Password changed.', pw_wrong_cur: 'The current password is incorrect.', pw_mismatch: 'The passwords do not match.', pw_mismatch_new: 'The new passwords do not match.',
      pw_min: 'The password must be at least 8 characters long.', pw_upper: 'The password must contain an uppercase letter.', pw_lower: 'The password must contain a lowercase letter.', pw_digit: 'The password must contain a digit.',
      e_attempts: 'Too many attempts. Try again in a few minutes.', e_disabled: 'This account is inactive.', e_network: 'No connection to the server.',
      e_creds: 'Incorrect email address or password.', e_generic: 'Something went wrong. Please try again.',
      tab_tools: 'Tools', admin_btn: 'Administrator panel', adm_h: 'Administrator panel', adm_sub: 'Access requests, users, reports and data editing.', tab_reports: 'Reports', tab_data: 'Edit data',
      tools_routes: 'Themed routes', tools_routes_d: 'Ready-made paths through consecutive points, with zoom and description.', route_start: 'Start', n_steps: '{n} points',
      tour_prev: '‹ Previous', tour_next: 'Next ›', tour_end: 'End route', tour_of: 'Route: {r}', tour_n: '{i} / {n}',
      tools_ruler: 'Distance ruler', tools_ruler_d: 'When on, click two points or bars on the timeline to see how many years separate them (from the point’s date or the bar’s start).', ruler_on: 'Turn the ruler on',
      ruler_pick0: 'Ruler: click the first point or bar.', ruler_pick1: 'Ruler: “{a}” selected. Click a second item.', ruler_res: '{a} → {b}: {n}', ruler_note: 'measured from the date of a point or the start of a bar', ruler_off: 'Turn off', ruler_same: 'the same date',
      u_year: 'year', u_years2: 'years', u_years5: 'years', u_month: 'month', u_months2: 'months', u_months5: 'months', u_lt_month: 'less than a month', u_ca: 'c.',
      tools_rel: 'Relations between people', tools_rel_d: 'When you click a person, their parents, children and contemporaries are highlighted (a list appears in the description).', rel_on: 'Show relations',
      rel_parent: 'Parent (in the genealogy)', rel_child: 'Child (in the genealogy)', rel_twin: 'Same person', rel_contemp: 'Contemporaries',
      adm_search: 'Find an item to edit', adm_search_ph: 'Type a title…', adm_f_title: 'Title', adm_f_desc: 'Description', adm_f_date: 'Date', adm_f_start: 'Start', adm_f_end: 'End', adm_f_label: 'Custom date text (optional)',
      adm_date_hint: 'Format: YYYY, YYYY-MM or YYYY-MM-DD; BCE years with a minus (e.g. -2370); approximate dates: a/b (e.g. -1905/-1895).', adm_save: 'Save', adm_reset: 'Restore original', adm_saved: 'Saved. Refresh the page (Ctrl+F5) to see the change.', adm_reset_done: 'Restored. Refresh the page (Ctrl+F5).', adm_reset_q: 'Restore the original data of this item?',
      rep_new: 'New', rep_all: 'All', rep_done: 'Resolved', rep_mark: 'Mark as resolved', rep_unmark: 'Mark as new', rep_none: 'No reports.', u_created: 'added: '
    }
  };
  /* komunikaty serwera (po polsku) -> angielski */
  const SRV_EN = {
    'Zaloguj się.': 'Please sign in.', 'Brak uprawnień administratora.': 'Administrator permission required.',
    'Podaj poprawny adres e-mail.': 'Enter a valid email address.', 'Spróbuj ponownie później.': 'Please try again later.',
    'Nie ma takiej prośby.': 'There is no such request.', 'Nie można cofnąć dostępu administratora.': 'The administrator’s access cannot be revoked.',
    'Nie ma takiego użytkownika.': 'There is no such user.', 'Hasło zostało już ustawione.': 'The password has already been set.',
    'Hasło musi mieć co najmniej 8 znaków.': D.en.pw_min, 'Hasło jest za długie.': 'The password is too long.',
    'Hasło musi zawierać wielką literę.': D.en.pw_upper, 'Hasło musi zawierać małą literę.': D.en.pw_lower, 'Hasło musi zawierać cyfrę.': D.en.pw_digit,
    'Potwierdź aktualne hasło i spróbuj ponownie.': 'Confirm your current password and try again.', 'Najpierw ustaw hasło.': 'Set your password first.',
    'Konto jest nieaktywne.': 'The account is inactive.', 'Wybierz kategorię.': D.en.rp_need_cat, 'Napisz komentarz.': D.en.rp_need_text,
    'Komentarz jest za długi (maks. 2000 znaków).': 'The comment is too long (max. 2000 characters).',
    'Zbyt wiele zgłoszeń. Spróbuj za godzinę.': 'Too many reports. Try again in an hour.',
    'Tytuł nie może być pusty.': 'The title cannot be empty.', 'Data nie może być pusta.': 'The date cannot be empty.', 'Nie ma takiego elementu.': 'No such item.'
  };
  /* zapis dat: polskie napisy (np. „ok. 586 p.n.e.”, „15 lipca 33 n.e.”) -> angielskie */
  const MONTHS = { stycznia: 'January', styczeń: 'January', lutego: 'February', luty: 'February', marca: 'March', marzec: 'March', kwietnia: 'April', kwiecień: 'April',
    maja: 'May', maj: 'May', czerwca: 'June', czerwiec: 'June', lipca: 'July', lipiec: 'July', sierpnia: 'August', sierpień: 'August',
    września: 'September', wrzesień: 'September', października: 'October', październik: 'October', listopada: 'November', listopad: 'November', grudnia: 'December', grudzień: 'December' };
  const MON_RE = new RegExp(Object.keys(MONTHS).sort((a, b) => b.length - a.length).join('|'), 'g');

  const FLAGS = {
    pl: '<svg viewBox="0 0 16 10" aria-hidden="true"><rect width="16" height="5" fill="#fff"/><rect y="5" width="16" height="5" fill="#dc143c"/></svg>',
    en: '<svg viewBox="0 0 60 30" aria-hidden="true"><clipPath id="CLIP"><path d="M30 15h30v15zv15h-30zh-30v-15zv-15h30z"/></clipPath><path d="M0 0v30h60V0z" fill="#012169"/><path d="M0 0l60 30m0-30L0 30" stroke="#fff" stroke-width="6"/><path d="M0 0l60 30m0-30L0 30" clip-path="url(#CLIP)" stroke="#c8102e" stroke-width="4"/><path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#c8102e" stroke-width="6"/></svg>'
  };

  let lang = 'pl';
  try { lang = localStorage.getItem('tl-lang') || ''; } catch (e) { lang = ''; }
  if (lang !== 'pl' && lang !== 'en') lang = /^pl\b/i.test(navigator.language || '') ? 'pl' : 'en';
  const listeners = []; let uid = 0;

  const t = (k, v) => {
    let s = (D[lang] && D[lang][k]); if (s == null) s = D.pl[k]; if (s == null) s = k;
    return v ? s.replace(/\{(\w+)\}/g, (_, n) => (v[n] != null ? v[n] : '')) : s;
  };
  /* komunikat z serwera w wybranym języku; nieznane komunikaty zastępuje ogólnym */
  const srv = m => (lang === 'pl' ? m : (SRV_EN[m] || D.en.e_generic));
  const date = s => {
    s = String(s == null ? '' : s);
    if (lang === 'pl') return s;
    return s.replace(/p\.n\.e\./g, 'BCE').replace(/\bn\.e\./g, 'CE').replace(MON_RE, m => MONTHS[m])
      .replace(/\bok\. /g, 'c. ').replace(/(^|– )przed /g, '$1before ').replace(/(^|– )po /g, '$1after ').replace(/\bdziś\b/g, 'today');
  };

  function apply(root) {
    root = root || document;
    root.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
    root.querySelectorAll('[data-i18n-ph]').forEach(e => { e.placeholder = t(e.dataset.i18nPh); });
    root.querySelectorAll('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); });
    root.querySelectorAll('[data-i18n-aria]').forEach(e => { e.setAttribute('aria-label', t(e.dataset.i18nAria)); });
    document.documentElement.lang = lang;
    document.querySelectorAll('.lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  }
  function set(l) {
    if ((l !== 'pl' && l !== 'en') || l === lang) return;
    lang = l; try { localStorage.setItem('tl-lang', l); } catch (e) {}
    apply(); listeners.forEach(f => { try { f(l); } catch (e) { console.error(e); } });
  }
  function mount() {
    document.querySelectorAll('.lang').forEach(box => {
      if (box.dataset.ready) return; box.dataset.ready = '1';
      box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Język / Language');
      ['pl', 'en'].forEach(l => {
        const b = document.createElement('button'); b.type = 'button'; b.dataset.lang = l;
        b.title = l === 'pl' ? 'Polski' : 'English';
        b.innerHTML = FLAGS[l].replace(/CLIP/g, 'gb' + (++uid)) + '<span>' + l.toUpperCase() + '</span>';
        b.addEventListener('click', () => set(l));
        box.appendChild(b);
      });
    });
    apply();
  }
  window.I18N = { t, srv, date, set, apply, mount, get lang() { return lang; }, on: f => listeners.push(f) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
