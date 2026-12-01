import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {build,output} from './build.mjs';
const config=await build();
const routes=JSON.parse(await readFile(path.join(output,'routes.json'),'utf8'));
const titles=new Set();
const descriptions=new Set();
const base=config.base?'/'+config.base:'';
let linkCount=0;
for(const {route} of routes){
  const html=await readFile(path.join(output,route.slice(1),'index.html'),'utf8');
  assert.equal((html.match(/<h1(?:\s[^>]*)?>/g)||[]).length,1,`${route}: one H1 required`);
  const title=html.match(/<title>(.*?)<\/title>/s)?.[1];
  const description=html.match(/<meta name="description" content="([^"]+)"/)?.[1];
  assert(title&&description,`${route}: metadata required`);
  assert(!titles.has(title),`${route}: duplicate title`);titles.add(title);
  assert(!descriptions.has(description),`${route}: duplicate description`);descriptions.add(description);
  assert(!/Донецк|Макеевк|Мариупол|ДНР|Горловк|Енакиево|Харцызск/i.test(html),`${route}: unwanted location`);
  assert(!/кейсы|наши кейсы|прайс|₽|руб\./i.test(html),`${route}: excluded content`);
  assert(html.includes('https://t.me/razievcode'),`${route}: Telegram link missing`);
  for(const [,raw] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
    if(!raw.startsWith('/'))continue;
    assert(!base||raw.startsWith(base+'/'),`${route}: base path missing in ${raw}`);
    const local=raw.slice(base.length).split(/[?#]/)[0];
    const target=path.join(output,local.slice(1),local.endsWith('/')?'index.html':'');
    await stat(target).catch(()=>assert.fail(`${route}: broken link ${raw}`));linkCount++;
  }
  if(config.origin){
    assert(html.includes('<link rel="canonical"'),`${route}: canonical required`);
    for(const [,json] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs))JSON.parse(json);
  }else assert(!html.includes('<link rel="canonical"'),`${route}: do not invent a domain`);
}
if(config.origin){
  const sitemap=await readFile(path.join(output,'sitemap.xml'),'utf8');
  assert.equal((sitemap.match(/<url>/g)||[]).length,routes.length,'sitemap route count');
}
const notFound=await readFile(path.join(output,'404.html'),'utf8');
assert(notFound.includes('noindex, follow'),'404 must not be indexed');
console.log(`Checked ${routes.length} pages, unique titles/descriptions, ${linkCount} internal links, Telegram and content constraints.`);
