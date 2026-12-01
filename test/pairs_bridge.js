const fs = require('node:fs');
const {candidatePaths} = require('../src/pairs');

const {filePath, workspaceRoot} = JSON.parse(fs.readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify(candidatePaths(filePath, workspaceRoot)));
