// Testin soruları, metinleri ve sonuç ekranı.
(() => {
  const { lang, t, h, svg, ring, line, save, start } = window.Arac;

  const SORULAR = [
    {
      k: 'focus', yan: t('merak ettiğin', 'what you’re asking about'), h: t('en çok hangisini merak ediyorsun?', 'which one are you wondering about?'), p: t('Testte oraya daha yakından bakarız.', 'We look at that one more closely.'),
      ops: [
        { v: 'urun', h: t('Ürünüm', 'My product'), d: t('Videoyla mı anlatılır, fotoğraf yeter mi?', 'Does it need video, or are photos enough?') },
        { v: 'site', h: t('Web sitem', 'My website'), d: t('Gelen kişi neden almadan çıkıyor?', 'Why do people leave without buying?') },
        { v: 'reklam', h: t('Reklamlarım', 'My ads'), d: t('Yeni video denemenin zamanı mı?', 'Is it time to try new videos?') },
      ],
    },
    {
      k: 'video', yan: t('videoların', 'your videos'), h: t('şu an video kullanıyor musun?', 'do you use video right now?'), p: t('Linkinden her videonu göremeyiz, o yüzden sana soruyoruz.', 'We can’t see all your videos from a link, so we’re asking.'),
      ops: [
        { v: 'yok', h: t('Hiç yok', 'None'), d: t('Fotoğraf ve yazıyla gidiyoruz.', 'We work with photos and text.') },
        { v: 'birkac', h: t('Birkaç tane var', 'A few'), d: t('Arada bir yenisi geliyor.', 'A new one comes now and then.') },
        { v: 'duzenli', h: t('Düzenli deniyoruz', 'We test regularly'), d: t('Her ay yeni reklam videosu çıkıyor.', 'New video ads go out every month.') },
      ],
    },
  ];
  const OLCUT = {
    anlatim: { urun: t('Ürünün videoyla daha iyi anlaşılır mı?', 'Is your product clearer on video?'), hizmet: t('Hizmetin videoyla daha iyi anlaşılır mı?', 'Is your service clearer on video?') },
    kitle: t('Müşterin video izlerken seni bulur mu?', 'Would people find you while watching videos?'),
    eksik: t('Şu an video eksiğin var mı?', 'Are you short on video right now?'),
    yapaya_uygunluk: t('Yapay görüntü bu işe uygun mu?', 'Does AI footage suit this work?'),
    hazirlik: t('Gelen kişi sitende kolay karar verir mi?', 'Can visitors decide easily on your site?'),
  };
  const KARAR = {
    evet: [t('evet, sana uygun.', 'yes, it suits you.'), t('ilk fikri senaryoya çevirelim mi?', 'shall we turn the first idea into a script?')],
    belki: [t('olabilir, küçük başla.', 'maybe, start small.'), t('denemek istersen ilk fikri yazalım.', 'if you want to try, we can write the first idea.')],
    hayir: [t('şimdilik gerek yok.', 'not needed for now.')],
  };
  const YER = { tiktok: t('TikTok ve Reels', 'TikTok and Reels'), shorts: 'YouTube Shorts', youtube: 'YouTube', meta: t('Meta reklamı', 'Meta ad'), site: t('Web sitesi', 'Website'), linkedin: 'LinkedIn' };

  // Örnek sonuçtaki ürün çizimi. Gerçek sonuçta fikrin numarası durur.
  function bottle(n) {
    const ek = n ? [['rect', { x: 21, y: 66, width: 34, height: 6, fill: '#e8196a' }], ['path', { d: 'M38 66q-16-4-12-13t12 13q-4-22 8-19t-8 19', fill: 'none', stroke: '#e8196a', 'stroke-width': 4.5, 'stroke-linejoin': 'round' }]]
      : [['circle', { cx: 57, cy: 40, r: 12, fill: 'none', stroke: '#f2b632', 'stroke-width': 4 }], ['path', { d: 'M57 33v8l5 3', fill: 'none', stroke: '#f2b632', 'stroke-width': 3.5, 'stroke-linecap': 'round' }]];
    return svg(76, 104, [['rect', { x: 26, y: 26, width: 24, height: 17, rx: 5, fill: '#12153d' }], ['path', { d: 'M21 104V52q0-10 10-10h14q10 0 10 10v52z', fill: '#fff' }], ['path', { d: 'M21 104V52q0-10 10-10v62z', fill: '#d9d4f5' }], ['rect', { x: 21, y: 78, width: 34, height: 7, fill: '#12153d' }], ...ek]);
  }

  // Senaryo aracına geçiş: link ve testin numarası # işaretinden sonra gider, hiçbir sunucunun kaydına düşmez. Ad ve e-posta yazılmaz.
  const next = (id, link) => `${window.AYAR.senaryo}?lang=${lang}#${new URLSearchParams({ link: link || '', ...(id ? { test: id } : {}) })}`;

  function result(r, { ornek, id, link, go }) {
    const no = r.verdict === 'hayir', [title, ask] = KARAR[r.verdict];
    const again = (label) => h('button', { type: 'button', class: 'btn gh m20 yazma', onclick: () => go('giris') }, label);
    const ai = h('p', { class: 'sm m14' }, ornek ? t('Örnek markalar gerçek değil.', 'The sample brands aren’t real.') : t('Bu sonucu yapay zeka hazırladı, yanılabilir. Göremediğimiz bir video olabilir.', 'AI prepared this result and it can be wrong. There may be a video we couldn’t see.'));
    const why = h('div', { class: 'card' }, h('h2', {}, t('neden?', 'why?')), r.criteria.map((c) => line(ring(c.puan / 4, 'r46', `${c.puan}/4`), OLCUT[c.key][r.tur] || OLCUT[c.key], c.not)));
    const first = h('div', { class: 'card m14' }, h('h2', {}, t('önce bunu yap', 'do this first')), h('p', { class: 'm8' }, r.once_bunu_yap));
    const ideas = r.fikirler.length ? h('div', { class: 'card m14' }, h('h2', {}, r.fikirler.length === 2 ? t('sana iki fikir', 'two ideas for you') : t('sana bir fikir', 'an idea for you')), r.fikirler.map((f, i) => h('div', { class: 'fikir' }, h('div', { class: `kare k${i * 2}` }, ornek ? bottle(i) : h('b', {}, String(i + 1))), h('div', { class: 'g' }, h('h3', {}, `“${f.kanca}”`), h('p', { class: 'sm m8' }, f.sahne), h('p', { class: 'sm t3 m8' }, YER[f.platform]))))) : null;
    const act = no
      ? [again(ornek ? t('kendi linkimle dene', 'try it with my link') : t('başka bir link dene', 'try another link'))]
      : ornek
        ? [again(t('kendi linkimle dene', 'try it with my link')), h('p', { class: 'ctr m8' }, h('button', { type: 'button', class: 'tx yazma', onclick: () => go('ornek-hayir') }, t('“gerek yok” çıkan örneğe bak', 'see a sample that says “not needed”')))]
        : [h('h2', { class: 'm26 yazma' }, ask), h('p', { class: 'm8 yazma' }, t('Linkin hazır, iki soru daha yeter. O da ücretsiz.', 'Your link is ready, two more questions are enough. That’s free too.')), h('a', { class: 'btn m14', href: next(id, link) }, t('senaryomu ücretsiz yaz', 'write my script for free'))];
    return h('div', { class: 'iki au' },
      h('div', {}, h('div', { class: 'row' }, ring(r.score / 100, 'r92', String(r.score)), h('div', { class: 'g' }, ornek ? h('span', { class: 'tag' }, t('örnek sonuç', 'sample result')) : null, h('p', { class: 'sm' }, t('100 üzerinden uygunluk. 65 ve üstü uygun, 45 altı gerek yok.', 'Fit out of 100. 65 and up suits you, under 45 means no need.')))),
        h('h1', { class: 'm20' }, title), h('p', { class: 'big' }, r.ozet), first),
      h('div', {}, why, ideas, ai, act, ornek ? null : h('p', { class: 'ctr m8' }, save(t('PDF olarak kaydet', 'save as a PDF')))));
  }

  start({
    api: '/api/analyze', sorular: SORULAR, yan: t('testin', 'your test'), ornekYazi: t('örnek sonuca bak', 'see a sample result'),
    kim: { h: t('sonucu kime gösterelim?', 'who should we show the result to?'), p: t('Sonuç bu ekranda açılır, şifre ya da üyelik yok.', 'The result opens on this screen. No password, no sign-up.'), saklar: t('Adını, e-postanı ve linkini testi yapmak için saklarız.', 'We keep your name, email and link to run the test.'), btn: t('sonucumu göster', 'show my result') },
    bekle: { halka: [t('sayfandayız,', 'we’re on your'), t('bakıyoruz', 'page, looking')], h: t('testin sürüyor.', 'your test is running.'), baslik: t('bu beş soruya cevap arıyoruz', 'we’re looking for five answers'), liste: [OLCUT.anlatim.urun, OLCUT.kitle, OLCUT.eksik, OLCUT.yapaya_uygunluk, OLCUT.hazirlik] },
    okunamadi: t('Bilmeden sonuç uydurmak istemedik. Bu deneme hakkından düşmedi.', 'We didn’t want to make up a result without knowing. This try didn’t count.'),
    sonuc: result,
    sinir: (code, sample) => h('div', { class: 'dar' }, ring(1, 'r84', code === 'limit_person' ? '3/3' : ''), h('h1', { class: 'm20' }, t('bugünlük bu kadar.', 'that’s all for today.')),
      h('p', { class: 'big' }, code === 'limit_person' ? t('Günde 3 test yapıyoruz. 24 saat sonra yenisini yapabilirsin.', 'We run 3 tests a day for each person. You can run a new one in 24 hours.') : t('Bugünün ücretsiz testleri doldu. Yarın yeniden açılır.', 'Today’s free tests are gone. They’re back tomorrow.')), sample()),
  });
})();
