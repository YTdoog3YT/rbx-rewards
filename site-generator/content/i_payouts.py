D = '<a href="https://discord.gg/ca8a9e33ke" target="_blank" rel="noopener">'

LIVE = """
<div id="pubStats" class="pub-stats"></div>
<div class="pub-table-wrap"><table class="pub-table"><thead><tr><th data-ui="thPlayer"></th><th data-ui="thReward"></th><th data-ui="thDate"></th></tr></thead><tbody id="pubRows"></tbody></table></div>
<p class="pub-more-wrap"><button type="button" id="pubMore" class="pub-more" data-ui="more"></button></p>
"""

INFO = {
'order': 3,
'file': 'payouts.html',
'live': True,
'ui': {
'en': {'paid': 'Paid out to players', 'count': 'Completed payouts', 'month': 'Paid out this month', 'bundles': 'Delivered game bundles', 'thPlayer': 'Player', 'thReward': 'Reward', 'thDate': 'Date', 'more': 'Show older', 'empty': 'No payouts to show yet.', 'bundle': 'Bundle', 'error': 'Could not load the list. Please try again later.'},
'pl': {'paid': 'Wypłacono graczom', 'count': 'Zrealizowane wypłaty', 'month': 'Wypłacono w tym miesiącu', 'bundles': 'Zrealizowane pakiety', 'thPlayer': 'Gracz', 'thReward': 'Nagroda', 'thDate': 'Data', 'more': 'Pokaż starsze', 'empty': 'Na razie brak wypłat do pokazania.', 'bundle': 'Pakiet', 'error': 'Nie udało się wczytać listy. Spróbuj później.'},
'de': {'paid': 'An Spieler ausgezahlt', 'count': 'Abgeschlossene Auszahlungen', 'month': 'Diesen Monat ausgezahlt', 'bundles': 'Gelieferte Spielpakete', 'thPlayer': 'Spieler', 'thReward': 'Belohnung', 'thDate': 'Datum', 'more': 'Ältere anzeigen', 'empty': 'Noch keine Auszahlungen.', 'bundle': 'Paket', 'error': 'Die Liste konnte nicht geladen werden. Bitte später erneut versuchen.'},
'ru': {'paid': 'Выплачено игрокам', 'count': 'Выполненные выплаты', 'month': 'Выплачено в этом месяце', 'bundles': 'Выданные игровые пакеты', 'thPlayer': 'Игрок', 'thReward': 'Награда', 'thDate': 'Дата', 'more': 'Показать старые', 'empty': 'Пока нет выплат.', 'bundle': 'Пакет', 'error': 'Не удалось загрузить список. Попробуйте позже.'},
},
'en': {
'title': 'Payout Proofs',
'desc': 'Real, completed RBX Rewards payouts and game bundle deliveries, loaded live from our database: player nickname, reward and date.',
'lead': 'Below you can see real, completed payouts and game bundle deliveries, loaded live from our database. Every one of them was also announced on our Discord server, so you can check it at the source.',
'body': LIVE + """
<h2>How we check every payout</h2>
<p>Payouts are not sent automatically. Before a payout goes out, someone from our team checks that the tasks behind it were not reversed by the partner and that the account follows our rules (one person, one account, no VPN). Only then do we send the transfer to the player's Revolut account. That is why a payout can take a while, but it also protects the website from fraud and keeps it running for everyone.</p>
<h2>What we show and what we hide</h2>
<p>We show only the player's nickname, the reward and the date. Revtags, payout details and other personal data are never shown publicly.</p>
<p>Want to learn more? Read <a href="/blog/how-rbx-rewards-works.html">how RBX Rewards works</a>, <a href="/about.html">who we are</a>, or join our """ + D + """Discord server</a>, where every completed payout is announced.</p>
"""},
'pl': {
'title': 'Dowody wypłat',
'desc': 'Prawdziwe, zrealizowane wypłaty i pakiety RBX Rewards, wczytywane na żywo z naszej bazy: nick gracza, nagroda i data.',
'lead': 'Poniżej widzisz prawdziwe, zrealizowane wypłaty i pakiety do gier, wczytywane na żywo z naszej bazy. Każda z nich została też ogłoszona na naszym serwerze Discord, więc możesz to sprawdzić u źródła.',
'body': LIVE + """
<h2>Jak sprawdzamy każdą wypłatę</h2>
<p>Wypłaty nie wychodzą automatycznie. Zanim wyślemy pieniądze, ktoś z naszego zespołu sprawdza, czy partner nie cofnął zadań, z których pochodzą punkty, i czy konto przestrzega zasad (jedna osoba, jedno konto, bez VPN). Dopiero wtedy wysyłamy przelew na Revolut gracza. Dlatego wypłata może chwilę potrwać, ale to chroni stronę przed oszustami i pozwala jej działać dla wszystkich.</p>
<h2>Co pokazujemy, a czego nie</h2>
<p>Pokazujemy tylko nick gracza, nagrodę i datę. Revtagi, dane do wypłat i inne dane osobowe nigdy nie są publiczne.</p>
<p>Chcesz wiedzieć więcej? Przeczytaj, <a href="/blog/how-rbx-rewards-works.html">jak działa RBX Rewards</a>, <a href="/about.html">kim jesteśmy</a>, albo dołącz do naszego """ + D + """serwera Discord</a>, gdzie ogłaszamy każdą zrealizowaną wypłatę.</p>
"""},
'de': {
'title': 'Auszahlungsnachweise',
'desc': 'Echte, abgeschlossene Auszahlungen und Paketlieferungen von RBX Rewards, live aus unserer Datenbank geladen: Nickname, Belohnung und Datum.',
'lead': 'Hier siehst du echte, abgeschlossene Auszahlungen und Lieferungen von Spielpaketen, live aus unserer Datenbank geladen. Jede davon wurde auch auf unserem Discord-Server angekündigt, sodass du sie direkt an der Quelle prüfen kannst.',
'body': LIVE + """
<h2>Wie wir jede Auszahlung prüfen</h2>
<p>Auszahlungen werden nicht automatisch gesendet. Bevor eine Auszahlung rausgeht, prüft jemand aus unserem Team, ob der Partner die zugrunde liegenden Aufgaben nicht zurückgebucht hat und ob das Konto unsere Regeln einhält (eine Person, ein Konto, kein VPN). Erst dann senden wir die Überweisung auf das Revolut-Konto des Spielers. Deshalb kann eine Auszahlung etwas dauern, aber das schützt die Website vor Betrug und hält sie für alle am Laufen.</p>
<h2>Was wir zeigen und was nicht</h2>
<p>Wir zeigen nur den Nickname des Spielers, die Belohnung und das Datum. Revtags, Auszahlungsdaten und andere persönliche Daten werden nie öffentlich angezeigt.</p>
<p>Mehr erfahren? Lies, <a href="/blog/how-rbx-rewards-works.html">wie RBX Rewards funktioniert</a>, <a href="/about.html">wer wir sind</a>, oder tritt unserem """ + D + """Discord-Server</a> bei, wo jede abgeschlossene Auszahlung angekündigt wird.</p>
"""},
'ru': {
'title': 'Подтверждения выплат',
'desc': 'Реальные выполненные выплаты и выдачи пакетов RBX Rewards, загружаемые в реальном времени из нашей базы: ник игрока, награда и дата.',
'lead': 'Ниже — реальные выполненные выплаты и выдачи игровых пакетов, загружаемые в реальном времени из нашей базы. Каждая из них также была объявлена на нашем Discord-сервере, так что вы можете проверить это у источника.',
'body': LIVE + """
<h2>Как мы проверяем каждую выплату</h2>
<p>Выплаты не отправляются автоматически. Перед отправкой кто-то из нашей команды проверяет, не списал ли партнёр задания, за которые получены баллы, и соблюдает ли аккаунт наши правила (один человек — один аккаунт, без VPN). Только после этого мы отправляем перевод на Revolut игрока. Поэтому выплата может занять некоторое время, зато это защищает сайт от мошенников и позволяет ему работать для всех.</p>
<h2>Что мы показываем и что скрываем</h2>
<p>Мы показываем только ник игрока, награду и дату. Revtag, данные для выплат и другие личные данные никогда не публикуются.</p>
<p>Хотите узнать больше? Прочитайте, <a href="/blog/how-rbx-rewards-works.html">как работает RBX Rewards</a>, <a href="/about.html">кто мы</a>, или присоединяйтесь к нашему """ + D + """серверу Discord</a>, где объявляется каждая выполненная выплата.</p>
"""},
}
