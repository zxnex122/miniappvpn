Pila VPN Mini App — обновлённая сборка

В архиве: index.html, style.css, app.js, обновлённый vpn.py и эта инструкция. config.py не включён, так как содержит секреты.

Функции: профиль/баланс/подписки; каталог тарифов; покупка с внутреннего баланса в Mini App при BALANCE_ONLY=True; выбор суммы пополнения в Mini App с переходом к существующему платёжному экрану бота; подключение и копирование ссылки; чат поддержки с историей и ответами администратора. API проверяет Telegram initData HMAC-подпись и auth_date.

Установка:
1) В app.js замени https://YOUR_API_DOMAIN на публичный HTTPS-домен API VPS, например https://api.example.ru (без /api).
2) На VPS положи обновлённый vpn.py рядом со своим прежним config.py, сохрани резервную копию старого vpn.py. config.py не заменяй.
3) API слушает 127.0.0.1:8787. Настрой Nginx HTTPS reverse proxy на этот порт. Порт 8787 наружу не открывай.
4) Фронтенд index.html/style.css/app.js загрузи на HTTPS-хостинг. GitHub Pages можно оставить для фронтенда, API должен быть на VPS с отдельным HTTPS-доменом.
5) Перезапусти бота.

Пример Nginx (сертификат TLS должен быть настроен):
server { listen 443 ssl; server_name api.example.ru; location / { proxy_pass http://127.0.0.1:8787; proxy_set_header Host $host; proxy_set_header X-Real-IP $remote_addr; } }

Пополнение намеренно продолжает существующие платёжные интеграции в Telegram-чате; банковские/платёжные данные не вводятся в Mini App. При BALANCE_ONLY=False покупка также передаёт оформление в бота.
