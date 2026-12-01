const vscode = require('vscode');
const path = require('node:path');
const {candidatePaths} = require('./pairs');

async function switchFile() {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document.uri.scheme !== 'file') {
        vscode.window.showInformationMessage('Откройте сохранённый исходный или заголовочный файл C/C++.');
        return;
    }

    const uri = editor.document.uri;
    const folder = vscode.workspace.getWorkspaceFolder(uri);
    const candidates = candidatePaths(uri.fsPath, folder?.uri.fsPath);
    if (candidates.length === 0) {
        vscode.window.showInformationMessage('Поддерживаются файлы .c, .cpp, .cc, .cxx, .h, .hpp, .hh и .hxx.');
        return;
    }

    try {
        const found = [];
        for (const file of candidates) {
            try {
                const stat = await vscode.workspace.fs.stat(vscode.Uri.file(file));
                if (stat.type & vscode.FileType.File) {
                    found.push(file);
                }
            } catch (error) {
                if (error.code !== 'FileNotFound') {
                    throw error;
                }
            }
        }

        if (found.length === 0) {
            vscode.window.showInformationMessage('Парный файл не найден. Проверьте одинаковое имя и папки src/include.');
            return;
        }

        let selected = found[0];
        if (found.length > 1) {
            const choices = found.map(file => ({
                label: folder ? path.relative(folder.uri.fsPath, file) : path.basename(file),
                file
            }));
            const choice = await vscode.window.showQuickPick(choices, {placeHolder: 'Выберите парный файл'});
            if (!choice) {
                return;
            }
            selected = choice.file;
        }

        await vscode.window.showTextDocument(vscode.Uri.file(selected), {preview: false});
        return selected;
    } catch (error) {
        vscode.window.showErrorMessage('Не удалось открыть парный файл: ' + error.message);
    }
}

function activate(context) {
    context.subscriptions.push(vscode.commands.registerCommand('cppCompanion.switchFile', switchFile));
}

module.exports = {activate};
