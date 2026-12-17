// Bundles everything into one HTML file that opens without a server.
import {build} from 'esbuild';import fs from 'node:fs';
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,outdir:'x',loader:{'.woff2':'dataurl'},format:'iife',target:'es2020',legalComments:'none'});
const get=e=>r.outputFiles.find(f=>f.path.endsWith(e)).text;
const html=fs.readFileSync('src/page.html','utf8').replace('/*FONTS*/',()=>get('.css')).replace('/*JS*/',()=>get('.js').replace(/<\/script/g,'<\\/script'));
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/index.html',html);console.log(`dist/index.html (${html.length/1024|0} KB)`);
