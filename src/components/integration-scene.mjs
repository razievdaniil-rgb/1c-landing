export function integrationScene(href, brain, compact=false){
  const routes=[
    ['site','crm','M124 154 C230 154 218 280 322 280 C420 280 388 122 484 122'],
    ['one','site','M162 418 C162 330 242 280 322 280 C222 280 230 154 124 154'],
    ['one','crm','M162 418 C162 330 242 280 322 280 C420 280 388 122 484 122'],
    ['crm','ai','M484 122 C388 122 420 280 322 280 C424 280 416 390 514 390'],
    ['ai','site','M514 390 C416 390 424 280 322 280 C222 280 230 154 124 154']
  ];
  return `<div class="integration-visual${compact?' integration-visual--compact':''}" data-integration role="img" aria-label="Интеграция сайта на 1С-Битрикс, Битрикс24, учётной системы 1С и ИИ: данные передаются между системами.">
    <div class="integration-stage" aria-hidden="true">
      <div class="integration-atmosphere"></div>
      <svg class="integration-routes" viewBox="0 0 640 560" fill="none">
        <ellipse class="integration-orbit" cx="322" cy="280" rx="264" ry="197" transform="rotate(-22 322 280)"/>
        <ellipse class="integration-orbit orbit-inner" cx="322" cy="280" rx="207" ry="152" transform="rotate(-22 322 280)"/>
        <g class="integration-tracks">${routes.map(([from,to,d])=>`<path data-from="${from}" data-to="${to}" d="${d}"/>`).join('')}</g>
        <g data-streams></g>
        <g class="integration-joints"><circle cx="322" cy="280" r="83"/><circle cx="322" cy="280" r="92"/></g>
      </svg>
      <div class="integration-module module-site" data-module="site"><div class="module-browser"><i></i><i></i><i></i></div><img src="${href('/assets/brands/1c-bitrix.svg')}" width="344" height="67" alt=""><span class="module-caption">Сайт</span><b class="module-port"></b></div>
      <div class="integration-module module-crm" data-module="crm"><img src="${href('/assets/brands/bitrix24.svg')}" width="252" height="46" alt=""><span class="module-caption">Клиенты и сделки</span><b class="module-port"></b></div>
      <div class="integration-module module-one" data-module="one"><img src="${href('/assets/brands/1c.png')}" width="230" height="174" alt=""><span class="module-caption">Учёт и остатки</span><b class="module-port"></b></div>
      <div class="integration-module module-ai" data-module="ai"><div class="module-ai-icon">${brain}</div><span class="module-caption">Искусственный интеллект</span><b class="module-port"></b></div>
      <div class="integration-hub"><div class="hub-surface"><svg viewBox="0 0 48 48" fill="none"><path d="M10 12h14v24h14M10 36h14V12h14"/><circle cx="10" cy="12" r="4"/><circle cx="10" cy="36" r="4"/><circle cx="38" cy="12" r="4"/><circle cx="38" cy="36" r="4"/></svg><span>razievcode</span><div class="hub-indicators"><i></i><i></i><i></i></div></div></div>
      <span class="stream-tag tag-orders">заявки</span><span class="stream-tag tag-stock">остатки</span><span class="stream-tag tag-actions">действия</span>
    </div>
  </div>`;
}
