import {mkdir,readFile,writeFile,cp,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createHash} from 'node:crypto';

export const root=path.resolve(fileURLToPath(new URL('../',import.meta.url)));
export const output=path.resolve(root,'dist');
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export async function build(){
  const {services,groups,telegram}=await import('../src/data/services.mjs?build='+Date.now());
  try{
    const env=await readFile(path.join(root,'.env'),'utf8');
    for(const line of env.split(/\r?\n/)){const m=line.match(/^\s*(SITE_URL|BASE_PATH)\s*=\s*(.*?)\s*$/);if(m&&!process.env[m[1]])process.env[m[1]]=m[2].replace(/^['"]|['"]$/g,'');}
  }catch(error){if(error.code!=='ENOENT')throw error;}
  const base=(process.env.BASE_PATH||'').replace(/^\/+|\/+$/g,'');
  if(base&&!/^[a-zA-Z0-9_/-]+$/.test(base))throw new Error('BASE_PATH must be a URL path.');
  const href=p=>(base?'/'+base:'')+p;
  const assetVersions=new Map(await Promise.all(['styles.css','integration-scene.css','main.js','ambient.js'].map(async name=>[name,createHash('sha256').update(await readFile(path.join(root,'src/assets',name))).digest('hex').slice(0,10)])));
  const asset=name=>href('/assets/'+name)+'?v='+assetVersions.get(name);
  let origin='';
  if(process.env.SITE_URL){const parsed=new URL(process.env.SITE_URL);if(parsed.username||parsed.password||parsed.search||parsed.hash||!['https:','http:'].includes(parsed.protocol)||parsed.pathname!=='/')throw new Error('SITE_URL must be an origin such as https://example.com. Put a subpath in BASE_PATH.');origin=parsed.origin;}
  const absolute=p=>origin+href(p);
  if(output!==path.join(root,'dist')||path.dirname(output)!==root)throw new Error('Unsafe output directory');
  await rm(output,{recursive:true,force:true});
  await mkdir(output,{recursive:true});
  await cp(path.join(root,'src','assets'),path.join(output,'assets'),{recursive:true});

  const contact=(label='Обсудить задачу',className='button')=>`<a class="${className}" href="${telegram}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  const brand=`<a class="brand" href="${href('/')}" aria-label="Razievcode — главная"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 7h8v18h10M7 25h8V7h10" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="7" cy="7" r="3"/><circle cx="7" cy="25" r="3"/><circle cx="25" cy="7" r="3"/><circle cx="25" cy="25" r="3"/></svg><span>raziev<span class="brand-code">code</span></span></a>`;
  const nav=current=>`<header class="header"><div class="container header-inner">${brand}<nav class="desktop-nav" aria-label="Основная навигация"><a href="${href('/uslugi/')}" ${current==='/uslugi/'?'aria-current="page"':''}>Услуги</a>${groups.map(g=>`<a href="${href(g.path)}" ${current===g.path?'aria-current="page"':''}>${g.title}</a>`).join('')}</nav>${contact('Написать в Telegram','header-contact')}<button class="menu-toggle" aria-label="Открыть меню" aria-expanded="false" aria-controls="mobile-menu"><span></span><span></span></button></div><nav id="mobile-menu" class="mobile-nav container" aria-label="Мобильная навигация" hidden><a href="${href('/uslugi/')}">Все услуги</a>${groups.map(g=>`<a href="${href(g.path)}">${g.title}</a>`).join('')}${contact('Telegram','mobile-contact')}</nav></header>`;
  const footer=()=>`<footer class="footer"><div class="container footer-inner">${brand}<p>Интеграции для бизнеса</p><a href="${telegram}" target="_blank" rel="noopener noreferrer">@razievcode</a></div></footer>`;
  const cta=(heading='Какие системы<br>нужно связать?')=>`<section class="contact-section"><div class="container contact-inner"><h2>${heading}</h2>${contact()}</div></section>`;
  const backdrop='<canvas class="ambient-backdrop" data-ambient aria-hidden="true"></canvas>';
  function shell({route,title,description,content,service=false,noindex=false}){
    const canonical=origin&&!noindex?absolute(route):'';
    const schema=canonical?{'@context':'https://schema.org','@graph':[
      {'@type':'WebSite','@id':absolute('/')+'#website',url:absolute('/'),name:'Razievcode',inLanguage:'ru'},
      ...(service?[{'@type':'Service',name:title,description,url:canonical,provider:{'@type':'Person',name:'razievcode',sameAs:[telegram]}},{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Главная',item:absolute('/')},{'@type':'ListItem',position:2,name:'Услуги',item:absolute('/uslugi/')},{'@type':'ListItem',position:3,name:title,item:canonical}]}]:[])
    ]}:null;
    return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#f6f9fc"><title>${esc(title)}${noindex?'':' | Razievcode'}</title><meta name="description" content="${esc(description)}"><meta name="robots" content="${noindex?'noindex, follow':'index, follow'}">${canonical?`<link rel="canonical" href="${esc(canonical)}"><meta property="og:url" content="${esc(canonical)}">`:''}<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="website"><meta property="og:locale" content="ru_RU"><meta property="og:site_name" content="Razievcode"><link rel="icon" type="image/svg+xml" href="${href('/assets/favicon.svg')}"><link rel="preload" href="${href('/assets/fonts/golos-cyrillic.woff2')}" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${asset('styles.css')}"><link rel="stylesheet" href="${asset('integration-scene.css')}">${schema?`<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script>`:''}<script type="module" src="${asset('main.js')}"></script><script type="module" src="${asset('ambient.js')}"></script></head><body>${backdrop}<a class="skip-link" href="#main">К содержанию</a>${nav(route)}<main id="main">${content}</main>${footer()}</body></html>`;
  }
  const cards=(list,compact=false)=>`<div class="service-list ${compact?'compact':''}">${list.map(s=>`<a class="service-item" href="${href(s.path)}"><span class="service-item-title">${s.title}</span><span class="service-item-description">${s.short}</span><span class="item-plus" aria-hidden="true">+</span></a>`).join('')}</div>`;
  const steps=()=>`<section class="process-section section"><div class="container"><div class="section-heading"><p class="eyebrow">Процесс</p><h2>От задачи<br>до работающей связи.</h2></div><ol class="steps"><li><span class="step-marker" aria-hidden="true"></span><h3>Разбираемся</h3><p>Какие системы у вас есть и что между ними должно передаваться.</p></li><li><span class="step-marker" aria-hidden="true"></span><h3>Настраиваем</h3><p>Согласовываем правила и подключаем нужные данные и действия.</p></li><li><span class="step-marker" aria-hidden="true"></span><h3>Проверяем</h3><p>Тестируем обмен на ваших сценариях и показываем, как с ним работать.</p></li></ol></div></section>`;

  const {integrationScene}=await import('../src/components/integration-scene.mjs?build='+Date.now());
  const brain=await readFile(path.join(root,'src/assets/icons/brain-circuit.svg'),'utf8');
  const diagram=(_mode='all',small=false)=>integrationScene(href,brain,small);

  const pages=[];
  const homeContent=`<section class="hero"><div class="container hero-grid"><div class="hero-copy"><p class="eyebrow">Интеграции для бизнеса</p><h1>Цифровизация<br><span class="heading-soft">бизнеса.</span></h1><p class="hero-lead">Связываем 1С, Битрикс24, сайт и ИИ.<br>Автоматизируем работу с данными.</p><div class="hero-cta">${contact()}</div></div>${diagram()}</div></section><section class="section services-section" id="services"><div class="container"><div class="section-heading service-heading"><div><p class="eyebrow">Услуги</p><h2>Системы связаны.<br>Работа становится проще.</h2></div><a class="text-link" href="${href('/uslugi/')}">Все услуги</a></div><div class="directions">${groups.map(g=>`<div class="direction"><a href="${href(g.path)}" class="direction-title"><span class="direction-mark">${g.mark}</span><h3>${g.title}</h3></a><p>${g.short}</p><div class="direction-links">${services.filter(s=>s.group===g.id).slice(0,3).map(s=>`<a href="${href(s.path)}">${s.title}</a>`).join('')}</div></div>`).join('')}</div></div></section>${steps()}${cta()}`;
  pages.push({route:'/',title:'Цифровизация бизнеса — интеграция 1С, Битрикс24 и ИИ',description:'Интеграция 1С с Битрикс24 и сайтом, внедрение CRM и ИИ для бизнеса. Настройка обмена данными и автоматизация процессов.',content:homeContent});
  pages.push({route:'/uslugi/',title:'Услуги интеграции и автоматизации бизнеса',description:'Интеграция и доработка 1С, настройка Битрикс24, разработка сайтов и внедрение ИИ. Отдельные решения под задачи бизнеса.',content:`<section class="page-intro container"><p class="eyebrow">Услуги</p><h1>Связать системы.<br>Упростить процессы.</h1><p class="page-lead">Выберите направление или напишите, какую задачу нужно решить.</p></section><section class="catalog-section container">${groups.map(g=>`<div class="catalog-group"><a href="${href(g.path)}" class="catalog-heading"><h2>${g.title}</h2><span>${g.short}</span></a>${cards(services.filter(s=>s.group===g.id))}</div>`).join('')}</section>${cta()}`});
  for(const g of groups)pages.push({route:g.path,title:g.heading,description:g.description,content:`<section class="page-intro container"><nav class="breadcrumbs" aria-label="Хлебные крошки"><a href="${href('/')}">Главная</a><span>/</span><a href="${href('/uslugi/')}">Услуги</a></nav><p class="eyebrow">${g.title}</p><h1>${g.heading}</h1><p class="page-lead">${g.description}</p>${contact()}</section><section class="catalog-section container">${cards(services.filter(s=>s.group===g.id))}</section>${cta()}`});
  for(const s of services){
    const g=groups.find(g=>g.id===s.group);
    const related=s.related.map(slug=>services.find(s=>s.slug===slug)).filter(Boolean);
    pages.push({route:s.path,title:s.title,description:s.description,service:true,content:`<section class="service-hero container"><div class="service-hero-copy"><nav class="breadcrumbs" aria-label="Хлебные крошки"><a href="${href('/uslugi/')}">Услуги</a><span>/</span><a href="${href(g.path)}">${g.title}</a></nav><p class="eyebrow">${s.tag}</p><h1>${s.title}</h1><p class="page-lead">${s.lead}</p>${contact()}</div>${diagram(s.mode,true)}</section><section class="section service-scope"><div class="container"><div class="section-heading"><p class="eyebrow">Задачи</p><h2>Что можно настроить</h2></div><div class="scope-grid">${s.tasks.map(([title,text])=>`<div class="scope-item"><h3>${title}</h3><p>${text}</p></div>`).join('')}</div></div></section><section class="section"><div class="container approach-grid"><h2>Сначала —<br>ваш рабочий процесс.</h2><div><p class="approach-text">${s.detail}</p><p class="approach-note">Для первого разговора достаточно описать задачу и назвать системы, с которыми вы работаете.</p></div></div></section><section class="section faq-section"><div class="container faq-grid"><div><p class="eyebrow">Подробности</p><h2>Частые вопросы</h2></div><div class="faq-list">${s.faq.map(([q,a])=>`<details><summary>${q}<span class="faq-mark" aria-hidden="true">+</span></summary><p>${a}</p></details>`).join('')}</div></div></section><section class="section related-section"><div class="container"><div class="section-heading"><h2>Связанные услуги</h2></div>${cards(related,true)}</div></section>${cta('Обсудим<br>вашу задачу?')}`});
  }
  pages.push({route:'/404/',title:'Страница не найдена',description:'Перейдите на главную страницу или выберите нужную услугу.',noindex:true,content:`<section class="page-intro container error-page"><p class="eyebrow">404</p><h1>Эта связь<br>пока не настроена.</h1><p class="page-lead">Такой страницы нет. Нужное направление можно найти в каталоге услуг.</p><a href="${href('/uslugi/')}" class="button">Выбрать услугу</a></section>`});

  for(const page of pages){const directory=path.join(output,...page.route.split('/').filter(Boolean));await mkdir(directory,{recursive:true});await writeFile(path.join(directory,'index.html'),shell(page),'utf8');}
  await cp(path.join(output,'404','index.html'),path.join(output,'404.html'));
  await writeFile(path.join(output,'robots.txt'),`User-agent: *\nAllow: /\n${origin?'Sitemap: '+absolute('/sitemap.xml')+'\n':''}`);
  if(origin)await writeFile(path.join(output,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.filter(p=>!p.noindex).map(p=>`<url><loc>${esc(absolute(p.route))}</loc></url>`).join('')}</urlset>`);
  await writeFile(path.join(output,'routes.json'),JSON.stringify(pages.filter(p=>!p.noindex).map(p=>({route:p.route,title:p.title})),null,2));
  console.log(`Built ${pages.length-1} pages in ${output}`);
  if(!origin)console.log('SITE_URL is not set: canonical URLs and sitemap will be generated when the production origin is configured.');
  return {pages:pages.length-1,base,origin};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await build();
