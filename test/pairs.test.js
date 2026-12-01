const assert = require('node:assert/strict');
const path = require('node:path');
const {test} = require('node:test');
const {candidatePaths} = require('../src/pairs');

const root = path.resolve('example-project');
const file = (...parts) => path.join(root, ...parts);

test('исходник ищет все поддерживаемые заголовки в своей папке', () => {
    assert.deepEqual(candidatePaths(file('main.cpp')), [
        file('main.h'), file('main.hpp'), file('main.hh'), file('main.hxx')
    ]);
});

test('заголовок ищет все поддерживаемые исходники', () => {
    assert.deepEqual(candidatePaths(file('main.hpp')), [
        file('main.cpp'), file('main.cc'), file('main.cxx'), file('main.c')
    ]);
});

test('для вложенного src сохраняется структура папок в include', () => {
    const result = candidatePaths(file('src', 'math', 'vector.cpp'), root);
    assert.equal(result.length, 8);
    assert.deepEqual(result.slice(4), [
        file('include', 'math', 'vector.h'), file('include', 'math', 'vector.hpp'),
        file('include', 'math', 'vector.hh'), file('include', 'math', 'vector.hxx')
    ]);
});

test('из include выполняется обратный поиск в src', () => {
    const result = candidatePaths(file('include', 'math', 'vector.hxx'), root);
    assert.equal(result[4], file('src', 'math', 'vector.cpp'));
});

test('неподдерживаемый тип не даёт кандидатов', () => {
    for (const name of ['main.py', 'README.md', 'main', '.gitignore']) {
        assert.deepEqual(candidatePaths(file(name), root), []);
    }
});

test('верхний регистр расширения исходника распознаётся', () => {
    assert.equal(candidatePaths(file('MAIN.CPP'))[0], file('MAIN.h'));
});

test('несколько точек в имени сохраняются', () => {
    assert.equal(candidatePaths(file('data.reader.cpp'))[0], file('data.reader.h'));
});

test('пробелы и кириллица в пути поддерживаются', () => {
    const project = path.resolve('Пример проекта');
    assert.ok(candidatePaths(path.join(project, 'src', 'число.cpp'), project)
        .includes(path.join(project, 'include', 'число.hpp')));
});

test('для файла вне корня не строятся зеркальные пути', () => {
    const external = path.resolve('other', 'src', 'main.cpp');
    assert.equal(candidatePaths(external, root).length, 4);
});

test('имя src в середине пути не считается корневой папкой', () => {
    assert.equal(candidatePaths(file('vendor', 'src', 'main.cpp'), root).length, 4);
});

test('без workspace остаётся локальный поиск', () => {
    assert.equal(candidatePaths(file('src', 'main.cpp')).length, 4);
});

test('каждое расширение исходника распознаётся', () => {
    for (const suffix of ['.c', '.cc', '.cpp', '.cxx']) {
        assert.equal(candidatePaths(file('sample' + suffix)).length, 4);
    }
});

test('каждое расширение заголовка распознаётся', () => {
    for (const suffix of ['.h', '.hh', '.hpp', '.hxx']) {
        assert.equal(candidatePaths(file('sample' + suffix)).length, 4);
    }
});
