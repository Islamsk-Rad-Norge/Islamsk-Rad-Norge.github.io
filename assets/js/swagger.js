import { start, t, lang } from './ui.js';

// Dokumentasjonen finnes på norsk og engelsk. Arabisk side viser den engelske til leseren velger noe annet.
let docs = lang() === 'nb' ? 'no' : 'en';

async function show() {
  for (const b of document.querySelectorAll('[data-docs]')) b.setAttribute('aria-pressed', b.dataset.docs === docs);
  try {
    const r = await fetch(docs === 'en' ? '/api/v3/openapi.en.json' : '/api/v3/openapi.json');
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const spec = await r.json();
    // «Execute» går mot serveren siden ligger på, så en testversjon prøver sine egne filer.
    if (/^https?:$/.test(location.protocol)) spec.servers = [{ url: location.origin }];
    // ?op=getLocation fra forsiden åpner akkurat den adressen.
    const op = new URLSearchParams(location.search).get('op');
    const hit = Object.values(spec.paths).find((p) => p.get.operationId === op);
    if (hit) history.replaceState(null, '', `#/${encodeURIComponent(hit.get.tags[0])}/${op}`);
    window.SwaggerUIBundle({
      spec, dom_id: '#swagger-ui', deepLinking: true, tryItOutEnabled: true, docExpansion: 'list', defaultModelsExpandDepth: 0,
      supportedSubmitMethods: ['get'], validatorUrl: null, displayRequestDuration: true,
      presets: [window.SwaggerUIBundle.presets.apis], layout: 'BaseLayout',
      onComplete: () => { if (hit) document.querySelector(`[id$="-${op}"]`)?.scrollIntoView({ block: 'start' }); },
    });
  } catch {
    document.getElementById('swagger-ui').textContent = t('docsFail');
  }
}

start(() => { const next = lang() === 'nb' ? 'no' : 'en'; if (next !== docs) { docs = next; show(); } });
for (const b of document.querySelectorAll('[data-docs]')) b.addEventListener('click', () => { docs = b.dataset.docs; show(); });
show();
