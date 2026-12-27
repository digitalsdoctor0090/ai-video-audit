(() => {
  const A = window.AYAR;
  const $ = (id) => document.getElementById(id);

  const HATA = {
    link: 'Bu linki açamıyoruz. Herkese açık bir site adresi gir, örneğin markan.com.',
    link_long: 'Link çok uzun. Ana sayfanın ya da ürünün kısa linkini dene.',
    name: 'Adını yazar mısın?',
    email: 'E-posta adresini kontrol eder misin?',
    unreadable: 'Siteni okuyamadık, bu yüzden sonuç uydurmak istemedik. Başka bir sayfanın linkini dener misin? Bu deneme hakkından düşmedi.',
    limit_person: 'Bugünkü test hakkın doldu. 24 saat sonra tekrar deneyebilirsin.',
    limit_day: 'Bugünkü ücretsiz testler doldu. Yarın tekrar bekleriz.',
    save: 'Bilgilerini şu an kaydedemedik, bu yüzden testi başlatmadık. Biraz sonra tekrar dene.',
    setup: 'Test şu an kapalı. Kısa süre sonra tekrar dene.',
    ai: 'Test yarıda kaldı. Biraz sonra tekrar dene, bu deneme hakkından düşmedi.',
    ag: 'Bağlantı koptu. İnternetini kontrol edip tekrar dene.',
  };
  const ALAN = { link: 'website', link_long: 'website', unreadable: 'website', name: 'name', email: 'email' };

  const KARAR = {
    evet: 'Evet, AI video sana uygun görünüyor',
    belki: 'Olabilir, ama önce bir eksiği tamamla',
    hayir: 'Şimdilik AI videoya gerek görünmüyor',
  };
  const OLCUT = {
    anlatim: 'Videoyla anlatmaya uygunluk',
    kitle: 'Müşterinin video izlediği yerler',
    eksik: 'Video eksiği',
    yapaya_uygunluk: 'Yapay görüntüye uygunluk',
    hazirlik: 'Sitenin satışa hazırlığı',
  };
  const GORUNEN = { site_videosu: 'Sitede video', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube' };

  // Sayfaya her metin textContent ile girer; okunan siteden gelen HTML çalışmaz.
  function el(tag, props = {}, ...kids) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) k in node ? (node[k] = v) : node.setAttribute(k, v);
    node.append(...kids.filter((x) => x !== null && x !== undefined));
    return node;
  }

  function show(name) {
    for (const s of ['form', 'bekle', 'sonuc']) $(`ekran-${s}`).hidden = s !== name;
    window.scrollTo(0, 0);
    if (name !== 'form') $(`ekran-${name}`).querySelector('[tabindex]').focus();
  }

  function fail(code) {
    show('form');
    const p = $('hata');
    p.textContent = HATA[code] || HATA.ai;
    p.hidden = false;
    const field = ALAN[code] && $(ALAN[code]);
    if (field) {
      field.setAttribute('aria-invalid', 'true');
      field.focus();
    } else p.scrollIntoView({ block: 'center' });
  }

  function linkButton(label, href, second) {
    return el('a', { className: second ? 'dugme ikinci' : 'dugme', href, target: '_blank', rel: 'noopener', textContent: label });
  }

  function callToAction(verdict) {
    if (verdict === 'hayir') {
      return el('section', { className: 'kart cagri' },
        el('h2', { textContent: 'Yine de bir fikrin mi var?' }),
        el('p', { textContent: 'Videonun kağıt üzerinde nasıl duracağını görmek istersen ücretsiz script aracımızla deneyebilirsin.' }),
        linkButton('Ücretsiz script çıkar', A.scriptAraci, true));
    }
    return el('section', { className: 'kart cagri' },
      el('h2', { textContent: 'Bu videoyu kim üretecek?' }),
      el('p', { textContent: "Seekerz'da AI video üreticileri var. İlanını aç, fikrini yaz, sana uyan üreticiyle çalış." }),
      linkButton("Seekerz'da ilan aç", A.seekerzIlan),
      linkButton('Önce ücretsiz script çıkar', A.scriptAraci, true));
  }

  function detailedReport(id) {
    const d = A.detayliRapor;
    if (!d) return null;
    const url = new URL(d.link, location.href);
    url.searchParams.set('basvuru', id);
    return el('section', { className: 'kart cagri', id: 'detayli-rapor' },
      el('h2', { textContent: d.baslik }), el('p', { textContent: d.metin }), linkButton(d.buton, url.href));
  }

  function renderResult({ id, result: r }) {
    const box = $('ekran-sonuc');
    const parts = [
      el('section', { className: 'karar' },
        el('p', { className: 'marka', textContent: r.marka }),
        el('h1', { tabIndex: -1, textContent: KARAR[r.verdict] }),
        el('p', { className: 'ozet', textContent: r.ozet }),
        el('p', { className: 'puan' }, el('b', { textContent: r.score }), el('span', { textContent: '/ 100 uygunluk puanı' }))),
      el('section', { className: 'kart' },
        el('h2', { textContent: 'Neden bu sonuç?' }),
        ...r.criteria.map((c) => el('div', { className: 'olcut' },
          el('div', {}, el('h3', { textContent: OLCUT[c.key] }), el('p', { textContent: c.not })),
          el('div', { className: 'olcek', role: 'img', 'aria-label': `4 üzerinden ${c.puan}` },
            ...[1, 2, 3, 4].map((n) => el('i', { className: n <= c.puan ? 'dolu' : '' })))))),
      el('section', { className: 'kart adim' },
        el('h2', { textContent: 'Önce bunu yap' }), el('p', { textContent: r.once_bunu_yap })),
    ];
    if (r.verdict !== 'hayir') {
      parts.push(
        el('section', { className: 'kart' },
          el('h2', { textContent: `Sana uygun format: ${r.format}` }),
          el('p', { textContent: r.format_neden }),
          ...r.fikirler.map((f, i) => el('div', { className: 'fikir' },
            el('h3', { textContent: `${i + 1}. ${f.baslik}` }),
            el('p', { className: 'yer', textContent: f.platform }),
            el('p', { className: 'kanca', textContent: f.kanca }),
            el('p', { textContent: f.sahne })))));
    }
    parts.push(
      el('section', { className: 'kart' },
        el('h2', { textContent: 'Okuduğumuz sayfalarda gördüklerimiz' }),
        el('ul', { className: 'gorunen' }, ...Object.entries(GORUNEN).map(([k, label]) =>
          el('li', {}, label, r.gorunen?.[k] === 'var' ? el('b', { textContent: 'Gördük' }) : el('span', { className: 'yok', textContent: 'Görmedik' })))),
        el('p', { className: 'kucuk', textContent: 'Bu sonucu yapay zeka hazırladı ve yanılabilir. Göremediğimiz bir video ya da hesap olabilir.' })),
      detailedReport(id),
      callToAction(r.verdict),
      el('div', { className: 'alt' },
        el('button', { className: 'link', type: 'button', textContent: 'PDF olarak kaydet', onclick: () => window.print() }),
        el('button', { className: 'link', type: 'button', textContent: 'Kendi linkini dene', onclick: () => { show('form'); $('website').select(); } })));
    box.replaceChildren(...parts.filter(Boolean));
    show('sonuc');
  }

  $('kvkk').href = A.kvkk;
  $('ornek').addEventListener('click', async () => {
    try {
      renderResult(await (await fetch('/ornek.json')).json());
    } catch {
      fail('ag');
    }
  });
  $('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('hata').hidden = true;
    for (const id of ['website', 'name', 'email']) $(id).removeAttribute('aria-invalid');
    const body = { website: $('website').value.trim(), name: $('name').value.trim(), email: $('email').value.trim(), consent: $('consent').checked };
    if (!body.website) return fail('link');
    if (!body.name) return fail('name');
    if (!body.email.includes('@')) return fail('email');
    show('bekle');
    let res;
    try {
      res = await fetch('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    } catch {
      return fail('ag');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.result) return fail(data.error || 'ai');
    renderResult(data);
  });
})();
