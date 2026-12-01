const path = require('node:path');

const sources = ['.cpp', '.cc', '.cxx', '.c'];
const headers = ['.h', '.hpp', '.hh', '.hxx'];

function candidatePaths(filePath, workspaceRoot) {
    const extension = path.extname(filePath);
    const normalized = extension.toLowerCase();
    const targetExtensions = sources.includes(normalized) ? headers
        : headers.includes(normalized) ? sources : [];
    if (targetExtensions.length === 0) {
        return [];
    }

    const name = path.basename(filePath, extension);
    const directory = path.dirname(filePath);
    const directories = [directory];

    if (workspaceRoot) {
        const relative = path.relative(workspaceRoot, directory);
        const parts = relative.split(path.sep);
        const inside = !path.isAbsolute(relative) && parts[0] !== '..';
        if (inside && (parts[0] === 'src' || parts[0] === 'include')) {
            parts[0] = parts[0] === 'src' ? 'include' : 'src';
            directories.push(path.join(workspaceRoot, ...parts));
        }
    }

    const result = [];
    for (const folder of directories) {
        for (const suffix of targetExtensions) {
            result.push(path.join(folder, name + suffix));
        }
    }
    return result;
}

module.exports = {candidatePaths};
