const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const vscode = require('vscode');

async function run() {
    const extension = vscode.extensions.getExtension('kotoden.cpp-companion');
    assert.ok(extension, 'Расширение найдено');
    await extension.activate();
    const root = path.join(__dirname, 'workspace');
    const results = [];
    const command = 'cppCompanion.switchFile';
    const open = async relative => vscode.window.showTextDocument(vscode.Uri.file(path.join(root, relative)));
    const bytes = await Promise.all(['src/main.cpp', 'include/main.hpp', 'same/value.c', 'same/value.h']
        .map(relative => fs.readFile(path.join(root, relative), 'utf8')));

    await open('src/main.cpp');
    assert.equal(await vscode.commands.executeCommand(command), path.join(root, 'include/main.hpp'));
    assert.equal(vscode.window.activeTextEditor.document.uri.fsPath, path.join(root, 'include/main.hpp'));
    results.push('Исходник src/main.cpp → include/main.hpp');

    assert.equal(await vscode.commands.executeCommand(command), path.join(root, 'src/main.cpp'));
    results.push('Заголовок include/main.hpp → src/main.cpp');

    await open('same/value.c');
    assert.equal(await vscode.commands.executeCommand(command), path.join(root, 'same/value.h'));
    results.push('Поиск .c → .h в одной папке');

    await open('none/missing.cpp');
    assert.equal(await vscode.commands.executeCommand(command), undefined);
    assert.equal(vscode.window.activeTextEditor.document.uri.fsPath, path.join(root, 'none/missing.cpp'));
    results.push('Отсутствующая пара сохраняет текущий файл');

    await open('notes.txt');
    assert.equal(await vscode.commands.executeCommand(command), undefined);
    assert.equal(vscode.window.activeTextEditor.document.uri.fsPath, path.join(root, 'notes.txt'));
    results.push('Неподдерживаемое расширение не открывает другой файл');

    const unsaved = await vscode.workspace.openTextDocument({language: 'cpp', content: 'int value = 1;'});
    await vscode.window.showTextDocument(unsaved);
    assert.equal(await vscode.commands.executeCommand(command), undefined);
    assert.equal(vscode.window.activeTextEditor.document.uri.scheme, 'untitled');
    results.push('Несохранённый документ не вызывает поиск');
    await vscode.commands.executeCommand('workbench.action.closeActiveEditor');

    const after = await Promise.all(['src/main.cpp', 'include/main.hpp', 'same/value.c', 'same/value.h']
        .map(relative => fs.readFile(path.join(root, relative), 'utf8')));
    assert.deepEqual(after, bytes);
    results.push('Все исходные файлы сохранены побайтно');

    for (const message of results) {
        console.log('PASS: ' + message);
    }
    console.log('Интеграционные проверки: ' + results.length + ' PASS, 0 FAIL');
    const artifacts = path.join(__dirname, '..', '.test-artifacts');
    await fs.mkdir(artifacts, {recursive: true});
    await fs.writeFile(path.join(artifacts, 'integration-results.json'),
        JSON.stringify({vscode: vscode.version, passed: results.length, failed: 0, cases: results}, null, 2) + '\n');
    return results;
}

module.exports = {run};
