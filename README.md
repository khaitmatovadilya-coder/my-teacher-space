# My Teacher Space

*Everything you need to teach smarter.* Платформа учителя английского: ученики и группы, домашние задания, тесты (в том числе онлайн-сессии для группы), игры, отчёты для родителей, планировщик уроков и библиотека материалов.

Технологии: React + Vite, Firebase (Authentication, Firestore, Storage), публикация через GitHub Pages и GitHub Actions.

---

## 1. Запуск на своём компьютере
1. Установите Node.js (версия LTS): https://nodejs.org
2. Откройте терминал в папке проекта (в Проводнике зайдите в папку, где лежит `package.json`, в адресной строке напишите `cmd` и нажмите Enter).
3. Один раз: `npm install`
4. Запуск: `npm run dev` → откройте http://localhost:5173
5. Проверка сборки: `npm run build`

## 2. Настройка Firebase (один раз)
1. https://console.firebase.google.com → создайте проект, добавьте веб-приложение (`</>`).
2. Скопируйте `.env.example` в `.env.local` и впишите шесть значений из `firebaseConfig`. Файл `.env.local` не попадает в GitHub.
3. **Authentication** → Sign-in method: включите **Email/Password** и **Anonymous** (анонимный вход нужен ученикам, которые проходят тест по ссылке).
4. **Firestore Database** → создайте базу (Production mode). Вкладка **Rules**: вставьте содержимое `firebase/firestore.rules` → **Publish**.
5. (Для загрузки файлов в библиотеку) **Storage** → Get started, вкладка **Rules**: вставьте `firebase/storage.rules` → **Publish**. Ссылки на материалы работают и без Storage.
6. **Правила нужно публиковать заново** каждый раз, когда обновляется файл `firebase/firestore.rules` или `firebase/storage.rules`.

## 3. Публикация на GitHub Pages
1. Создайте на GitHub **публичный** репозиторий (Pages в бесплатном тарифе работает для публичных). В коде нет паролей и ключей: настройки Firebase хранятся в Secrets.
2. Загрузите проект в репозиторий (удобнее всего через GitHub Desktop: File → Add local repository → Publish repository). Убедитесь, что `.env.local` и `node_modules` не загружены (они в `.gitignore`).
3. Репозиторий → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Репозиторий → **Settings → Secrets and variables → Actions → New repository secret**. Создайте шесть секретов с именами из `.env.example` (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`) и значениями из `.env.local`.
5. Вкладка **Actions** → workflow *Deploy to GitHub Pages* запускается при каждой загрузке изменений в ветку `main` (или вручную: Run workflow). Адрес сайта: `https://ИМЯ.github.io/ИМЯ-РЕПОЗИТОРИЯ/`.
6. Firebase Console → **Authentication → Settings → Authorized domains → Add domain**: добавьте `ИМЯ.github.io`.
7. Откройте сайт и войдите. Ссылки для учеников выглядят как `https://ИМЯ.github.io/ИМЯ-РЕПОЗИТОРИЯ/#/join/КОД`.

Адреса вида `/#/…` (HashRouter) работают на GitHub Pages без дополнительных настроек. Путь `base` подставляется автоматически из имени репозитория.

## 4. Безопасность (кратко)
- Пароли хранит только Firebase Authentication, в Firestore их нет.
- Все права проверяются **правилами Firebase** (`firebase/*.rules`), а не интерфейсом: данные разных школ разделены по `schoolId`, учитель видит и меняет только свою школу.
- Ключ ответов теста отделён от вопросов и открывается ученику только после отправки его попытки. Официальный результат считает учитель.
- Ключи `firebaseConfig` не секретны по замыслу Firebase (они попадают в сайт), защиту обеспечивают правила. Дополнительно (по желанию): в Google Cloud Console → APIs & Services → Credentials ограничьте API-ключ адресами `ИМЯ.github.io` и `localhost`.
- Не загружайте в репозиторий файлы учеников и защищённые авторским правом тесты и учебники.

## 5. Структура проекта
- `src/pages` — разделы (Dashboard, Students, Homework, Tests, Join, Games, Reports, Planner, Library, Settings)
- `src/components`, `src/layouts`, `src/styles` — дизайн-система и общие компоненты
- `src/services` — работа с Firebase (по разделам), `src/hooks`, `src/contexts`, `src/utils`
- `firebase/` — правила безопасности Firestore и Storage
- `.github/workflows/deploy.yml` — автоматическая публикация

## 6. Резервные копии
Firestore → вкладка Data не делает резервных копий сама. Периодически сохраняйте отчёты в PDF, а важные тесты и материалы держите у себя в исходных файлах.
