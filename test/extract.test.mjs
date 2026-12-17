import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {extract} from '../scripts/extract.mjs';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tour-'));fs.writeFileSync(path.join(dir,'a.ts'),'if (x) {\n  go();\n}');
const step=(file,lines)=>[{title:'t',file,lines}];
test('copies the real lines and trims shared indentation',()=>assert.deepEqual(extract(step('a.ts',[[2,2]]),dir)[0].code,[[[2,'go();']]]));
test('refuses a line that does not exist',()=>assert.throws(()=>extract(step('a.ts',[[2,9]]),dir),/no line 4/));
test('refuses a file that does not exist',()=>assert.throws(()=>extract(step('b.ts',[[1,1]]),dir),/ENOENT/));
test('every step in the Shelf tour highlights a line it shows',()=>{for(const s of JSON.parse(fs.readFileSync('tours/shelf-login.json')))for(const m of s.mark)assert.ok(s.code.flat().some(([n])=>n===m),`${s.title}: ${m}`)});
