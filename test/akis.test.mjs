import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeServices, call, FORM } from './ortak.mjs';
import { readFile } from 'node:fs/promises';
import handler, { decide, CRITERIA } from '../api/analyze.js';

const output = (points = 3, extra = {}) => ({
  site_read: true, marka: 'Marka', tur: 'urun', ozet: 'Özet.',
  puanlar: Object.fromEntries(CRITERIA.map((k) => [k, { puan: points, not: 'Not' }])),
  fikirler: [1, 2, 3].map((n) => ({ platform: 'youtube', sahne: 'S', kanca: `K${n}` })),
  once_bunu_yap: 'Adım', ...extra,
});
const p = (...n) => Object.fromEntries(CRITERIA.map((k, i) => [k, n[i]]));

test('karar kuralı: hayır diyebilir ve yapay görüntü uygun değilse evet demez', () => {
  assert.deepEqual(decide(p(4, 4, 4, 4, 4)), { score: 100, verdict: 'evet' });
  assert.equal(decide(p(2, 3, 2, 3, 1)).verdict, 'belki');
  assert.equal(decide(p(1, 1, 2, 2, 2)).verdict, 'hayir');
  assert.equal(decide(p(4, 4, 4, 0, 4)).verdict, 'hayir');
  assert.equal(decide(p(0, 4, 4, 4, 4)).verdict, 'hayir');
  assert.equal(decide(p(4, 4, 4, 1, 4)).verdict, 'belki');
  assert.equal(decide(p(4, 4, 4, 4, 0)).verdict, 'belki');
});

test('test çalışır, form ve sonuç kaydedilir, ad ve e-posta yapay zekaya gitmez', async () => {
  const calls = fakeServices({ output: output() });
  const r = await call(handler, { ...FORM, focus: 'reklam', video: 'duzenli', lang: 'en' });
  assert.equal(r.status, 200);
  assert.equal(r.body.result.score, 75);
  assert.equal(r.body.result.fikirler.length, 2);
  const kayit = calls.start[0].p_kayit;
  assert.equal(kayit.email, 'ayse@marka.com');
  assert.equal(kayit.link, 'https://marka.com/urun?id=4');
  assert.equal(kayit.consent, false);
  assert.equal(kayit.consent_text, null);
  assert.ok(!JSON.stringify(kayit).includes('203.0.113.7'));
  assert.equal(calls.finish[0].p_durum, 'tamam');
  assert.equal(calls.finish[0].p_kullanim.input_tokens, 100);
  assert.deepEqual(kayit.options, { lang: 'en', focus: 'reklam', video: 'duzenli' });
  assert.match(calls.claude[0].messages[0].content, /merak ettiği: reklamları\nŞu an kullandığı video: her ay düzenli[^\n]*\nKullanıcı dili: en$/);
  const sent = JSON.stringify(calls.claude[0]);
  assert.ok(!/ayse|Ayşe/i.test(sent));
  assert.ok(sent.includes('https://marka.com/urun?id=4'));
});

test('ziyaretçi istemi, modeli ya da ayarları değiştiremez', async () => {
  const calls = fakeServices({ output: output() });
  await call(handler, { ...FORM, focus: 'KÖTÜ', video: 'KÖTÜ', lang: 'KÖTÜ', test: 'KÖTÜ', model: 'baska', system: 'KÖTÜ', max_tokens: 99999, messages: [{ role: 'user', content: 'KÖTÜ' }], tools: [] });
  assert.equal(calls.claude[0].model, 'claude-sonnet-5-6');
  assert.equal(calls.claude[0].max_tokens, 10000);
  assert.ok(!JSON.stringify(calls.claude[0]).includes('KÖTÜ'));
});

test('e-posta izni yalnızca kutu işaretliyse ve metniyle kaydedilir', async () => {
  const calls = fakeServices({ output: output() });
  await call(handler, { ...FORM, consent: true });
  assert.equal(calls.start[0].p_kayit.consent, true);
  assert.match(calls.start[0].p_kayit.consent_text, /^Seekerz \(Moment Dijital Reklam Ticaret Limited Şirketi\) bana kampanya/);
  await call(handler, { ...FORM, consent: 'true' });
  assert.equal(calls.start[1].p_kayit.consent, false);
});

test('başka siteden ya da kaynağı belirsiz istek geri çevrilir', async () => {
  const calls = fakeServices({ output: output() });
  for (const headers of [{ origin: 'https://baska.com' }, { origin: undefined }, { origin: 'null' }, { origin: 'https://arac.seekerz.app.baska.com' }, { 'content-type': 'text/plain' }]) {
    const r = await call(handler, FORM, { headers });
    assert.ok([403, 415].includes(r.status));
    assert.equal(r.headers['access-control-allow-origin'], undefined);
  }
  assert.equal((await call(handler, null, { method: 'GET' })).status, 405);
  assert.equal((await call(handler, null, { method: 'OPTIONS' })).status, 405);
  assert.equal(calls.start.length + calls.claude.length, 0);
});

test('kayıt başarısızsa ücretli çağrı yapılmaz ve ziyaretçiye söylenir', async () => {
  const calls = fakeServices({ output: output(), startStatus: 500 });
  const r = await call(handler, FORM);
  assert.deepEqual([r.status, r.body.error, calls.claude.length], [503, 'save', 0]);
});

test('sınır dolunca ücretli çağrı yapılmaz', async () => {
  for (const [limit, code] of [['kisi', 'limit_person'], ['gun', 'limit_day']]) {
    const calls = fakeServices({ output: output(), start: { limit } });
    const r = await call(handler, FORM);
    assert.deepEqual([r.status, r.body.error, calls.claude.length], [429, code, 0]);
  }
});

test('site okunamadıysa sonuç uydurulmaz', async () => {
  const calls = fakeServices({ output: { site_read: false } });
  const r = await call(handler, FORM);
  assert.deepEqual([r.status, r.body.error, calls.finish[0].p_durum], [422, 'unreadable', 'okunamadi']);
});

test('yapay zeka hatası içeriği dışarı sızdırmaz ve kayda geçer', async () => {
  for (const claude of [() => [401, { error: { type: 'authentication_error', message: 'gizli ayrıntı' } }], () => [200, { stop_reason: 'refusal', content: [] }], () => [200, { stop_reason: 'max_tokens', content: [{ type: 'text', text: '{' }] }], () => [200, { stop_reason: 'pause_turn', content: [] }]]) {
    const calls = fakeServices({ claude });
    const r = await call(handler, FORM);
    assert.deepEqual([r.status, r.body], [502, { error: 'ai' }]);
    assert.equal(calls.finish[0].p_durum, 'hata');
    assert.ok(calls.claude.length <= 3);
  }
});

test('eksik ayarda kapalı kalır', async () => {
  const calls = fakeServices({ output: output() });
  const old = process.env.TOOL_DB_TOKEN;
  delete process.env.TOOL_DB_TOKEN;
  const r = await call(handler, FORM);
  process.env.TOOL_DB_TOKEN = old;
  assert.deepEqual([r.status, r.body.error, calls.claude.length], [503, 'setup', 0]);
});

test('gerek yok diyorsak fikir göstermeyiz', async () => {
  fakeServices({ output: output(1) });
  const { result } = (await call(handler, FORM)).body;
  assert.deepEqual([result.verdict, result.fikirler], ['hayir', []]);
});

test('sayfadaki örnekler gerçek puanlama kuralıyla aynı', async () => {
  for (const ad of ['ornek-tr', 'ornek-en', 'ornek-hayir-tr', 'ornek-hayir-en']) {
    const { result } = JSON.parse(await readFile(new URL(`../public/${ad}.json`, import.meta.url)));
    assert.deepEqual(decide(Object.fromEntries(result.criteria.map((c) => [c.key, c.puan]))), { score: result.score, verdict: result.verdict });
  }
});

test('sayfadaki izin cümlesi kaydedilen cümleyle aynı', async () => {
  const sayfa = await readFile(new URL('../public/config.js', import.meta.url), 'utf8');
  for (const lang of ['tr', 'en']) {
    const calls = fakeServices({ output: output() });
    await call(handler, { ...FORM, lang, consent: true });
    assert.ok(sayfa.includes(calls.start[0].p_kayit.consent_text));
  }
});
