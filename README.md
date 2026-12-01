# C++ Companion

Автор: **Андрей Халтурин, М3110**.

Расширение Visual Studio Code для перехода между исходными и заголовочными файлами C/C++. Лабораторная работа №3 по ИСРПО.

## Возможности

- Команда **C++ Companion: Перейти к парному файлу** и сочетание **Alt+O**.
- Переход в обе стороны для `.c`, `.cpp`, `.cc`, `.cxx` и `.h`, `.hpp`, `.hh`, `.hxx`.
- Поиск файла с тем же именем в текущей папке и в парных корневых папках `src`/`include` открытого проекта с сохранением вложенной структуры.
- При нескольких найденных файлах — выбор из списка. Отмена списка сохраняет текущий редактор.
- Сообщения для неподдерживаемого файла, отсутствующей пары и несохранённого документа.
- Работа с отдельным файлом вне открытой папки: поиск рядом с ним.
- Поддержка пробелов и русских букв в путях. В workspace с несколькими корнями используется корень активного документа.

Расширение только открывает существующие файлы. Оно не создаёт и не изменяет исходники, не обращается к сети, не анализирует директивы `#include` и не ищет по произвольным каталогам. Используется точное совпадение имени без расширения.

## Локальный запуск

Нужен установленный VS Code версии 1.85 или новее. Сторонние npm-пакеты не требуются.

1. Откройте эту папку в VS Code.
2. Нажмите **F5**, выберите «Запустить C++ Companion».
3. В новом окне Extension Development Host откройте `demo/src/main.cpp`.
4. Нажмите **Alt+O**: откроется `demo/include/main.hpp`. Повторное нажатие вернёт к исходнику.

Файл `demo/src/choice.cpp` имеет две пары: `include/choice.h` и `include/choice.hpp`. Он показывает работу списка выбора; Esc отменяет переход.

При запуске из консоли используется тот же механизм:

```console
code --new-window --extensionDevelopmentPath=. demo
```

Команду палитры можно вызвать через **Ctrl+Shift+P**. Если Alt+O назначено другому расширению, выберите команду в палитре.

## Устройство проекта

| Файл | Назначение |
|---|---|
| `package.json` | Описание, совместимость, команда и сочетание клавиш |
| `src/extension.js` | Регистрация команды, чтение активного документа, проверка файлов и открытие пары |
| `src/pairs.js` | Формирование допустимых путей без зависимости от VS Code |
| `test/pairs.test.js` | Автоматические проверки правил построения путей |
| `test/integration.js` | Проверки настоящей команды внутри Extension Development Host |
| `test/pairs_bridge.js` | JSON-мост к настоящей функции JavaScript для Python-тестов |
| `tests/test_pairs.py` | 13 методов Python unittest для ЛР4 |
| `docs/` | План тестирования, ручные сценарии и история проверок |
| `demo/` | Минимальный пример для демонстрации |

`activate(context)` регистрирует команду через API VS Code. Disposable помещается в `context.subscriptions` и освобождается при выгрузке расширения. Команда активируется по запросу, а её код выполняется в Extension Host.

## Проверки

Для независимых тестов нужен Node.js 20 или новее:

```console
node --test test/pairs.test.js
node --check src/extension.js
node --check src/pairs.js
```

Интеграционные проверки запускаются отдельным экземпляром редактора, чтобы не менять рабочий профиль:

```console
code --new-window --disable-extensions --disable-workspace-trust --user-data-dir=.test-profile --extensions-dir=.test-extensions --extensionDevelopmentPath=. --extensionTestsPath=./test/integration.js test/workspace
```

Папки тестового профиля игнорируются Git. Изменения настроек пользователя для работы расширения не нужны.

## ЛР4 — unit-тесты плагина

Для ЛР4 используется тот же C++ Companion, что и в ЛР3. Python-тесты проверяют настоящую `candidatePaths` из `src/pairs.js`: `subprocess` запускает Node.js, небольшой мост принимает JSON и возвращает массив путей. Сам алгоритм на Python не дублируется. Проверки находятся внутри методов `unittest.TestCase` и используют `assertEqual`.

Нужны Python 3 и Node.js 20 или новее. Сторонние пакеты и `npm install` не требуются.

```console
npm test
python -m unittest discover -s tests -v
```

Нативный набор содержит 13 проверок, Python-набор — 13 методов. Это два способа проверить один модуль, а не 26 разных возможностей. 7 интеграционных проверок команды в VS Code сохранены отдельно.

- [План тестирования](docs/test-plan.md)
- [Ручные контрольные сценарии](docs/manual-cases.md)
- [История появления тестов](docs/CHANGELOG.md)

## Источники

- [Extension Host](https://code.visualstudio.com/api/advanced-topics/extension-host)
- [Extension Manifest](https://code.visualstudio.com/api/references/extension-manifest)
- [Testing Extensions](https://code.visualstudio.com/api/working-with-extensions/testing-extension)
