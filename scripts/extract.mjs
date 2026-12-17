// Reads the real code lines a tour points at. Fails if a file or line doesn't exist, so a tour can't invent code.
import fs from 'node:fs';import path from 'node:path';

export function extract(steps,root){return steps.map(({lines,...s})=>{
  const src=fs.readFileSync(path.join(root,s.file),'utf8').split('\n');
  const code=lines.map(([a,b])=>{const ls=[];
    for(let n=a;n<=b;n++){if(src[n-1]===undefined)throw Error(`${s.file} has no line ${n}`);ls.push([n,src[n-1]])}
    const ind=Math.min(...ls.filter(l=>l[1].trim()).map(l=>l[1].match(/^ */)[0].length));
    return ls.map(([n,t])=>[n,t.slice(ind)])});
  return {...s,code}})}
if(process.argv[1]===import.meta.filename){
  const name=process.argv[2]??'shelf-login',{steps,root}=await import(`../tours/${name}.mjs`);
  fs.writeFileSync(`tours/${name}.json`,JSON.stringify(extract(steps,root),null,1)+'\n');console.log(`tours/${name}.json updated`)}
