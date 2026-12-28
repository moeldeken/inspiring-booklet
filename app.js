/* كتيب الملهم التربوي — منصّة الطالب */
(function () {
  'use strict';
  const BOOK = window.BOOK;
  const QS = BOOK.questions;
  const KEY = 'booklet.v1';
  const $ = (id) => document.getElementById(id);

  let st = { name: '', cls: '', a: {}, g: {}, i: 0 };
  const GQ = [
    { id: 'g_consent', p: 2, r: [10, 15.7, 42, 3.2], s: '', label: 'الموافقة' },
    { id: 'g_name', p: 2, r: [33.0, 43.2, 52, 3.4], s: '', label: 'اسم ولي الأمر' },
    { id: 'g_msg', p: 3, r: [12.0, 48.0, 74, 31], s: '', label: 'رسالة ولي الأمر' }
  ];
  const demo = new URLSearchParams(location.search).has('demo');

  /* ---------------- storage ---------------- */
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && d.a) st = { name: d.name || '', cls: d.cls || '', a: d.a || {}, g: d.g || {}, i: d.i || 0 };
      }
    } catch (e) { /* ignore */ }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ name: st.name, cls: st.cls, a: st.a, g: st.g || {}, i: st.i })); } catch (e) {}
    queueCloud();
  }

  /* ---------------- cloud save (Google Sheet via Apps Script) ---------------- */
  const CLOUD = 'https://script.google.com/macros/s/AKfycby9n1oXWcQqfHNOy-hK2hqAJMBSLjp9G6KDfridkxj7yv1OOQlfvAZZafADhouNt8XK/exec';
  let cloudTimer = null, cloudBusy = false, cloudAgain = false, cloudBadge = null;

  function badge(text, ok) {
    if (!cloudBadge) {
      cloudBadge = document.createElement('div');
      cloudBadge.id = 'cloudBadge';
      cloudBadge.setAttribute('dir', 'rtl');
      cloudBadge.style.cssText = 'position:fixed;bottom:14px;left:14px;z-index:9999;font:600 13px/1.4 "IBM Plex Sans Arabic",Tajawal,system-ui,sans-serif;padding:7px 13px;border-radius:999px;background:#ffffff;color:#0f3d2e;box-shadow:0 4px 16px rgba(15,61,46,.18);border:1px solid rgba(15,61,46,.12);opacity:0;transition:opacity .25s;pointer-events:none;';
      document.body.appendChild(cloudBadge);
    }
    cloudBadge.textContent = text;
    cloudBadge.style.borderColor = ok ? 'rgba(15,61,46,.18)' : 'rgba(180,60,40,.35)';
    cloudBadge.style.color = ok ? '#0f3d2e' : '#8a2f1d';
    cloudBadge.style.opacity = '1';
    clearTimeout(cloudBadge._t);
    cloudBadge._t = setTimeout(function () { cloudBadge.style.opacity = '0'; }, 2200);
  }

  function cloudPayload() {
    return { name: st.name, cls: st.cls, answers: st.a || {}, guardian: st.g || {}, progress: (st.i || 0) + '/' + QS.length };
  }

  function cloudPush() {
    if (demo || !st.name) return;
    cloudAgain = true;
    if (cloudBusy) return;
    cloudBusy = true;
    cloudAgain = false;
    badge('جارٍ الحفظ في السحابة…', true);
    fetch(CLOUD, { method: 'POST', body: JSON.stringify(cloudPayload()), redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (d) { badge(d && d.ok ? 'محفوظ في السحابة ✓' : 'تعذّر الحفظ', !!(d && d.ok)); })
      .catch(function () { badge('تعذّر الحفظ — تحقّق من الاتصال', false); })
      .then(function () { cloudBusy = false; if (cloudAgain) cloudPush(); });
  }

  function queueCloud() {
    if (demo || !st.name) return;
    clearTimeout(cloudTimer);
    cloudTimer = setTimeout(cloudPush, 800);
  }

  function cloudPull(name, cls) {
    const u = CLOUD + '?name=' + encodeURIComponent(name) + '&cls=' + encodeURIComponent(cls) + '&t=' + Date.now();
    return fetch(u, { redirect: 'follow' }).then(function (r) { return r.json(); });
  }

  function applyCloud(d) {
    let a = d.answers, g = d.guardian;
    if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { a = null; } }
    if (typeof g === 'string') { try { g = JSON.parse(g); } catch (e) { g = null; } }
    if (a && typeof a === 'object') st.a = a;
    if (g && typeof g === 'object') st.g = g;
    const m = String(d.progress || '').match(/^(\d+)/);
    st.i = m ? Math.min(parseInt(m[1], 10), QS.length - 1) : firstUnanswered();
  }

  /* ---------------- Arabic polishing ---------------- */
  const FIX = [
    [/\bانا\b/g, 'أنا'], [/\bانني\b/g, 'أنني'], [/\bانى\b/g, 'أنّي'], [/\bانت\b/g, 'أنت'],
    [/\bهاذا\b/g, 'هذا'], [/\bهاذه\b/g, 'هذه'], [/\bلاكن\b/g, 'لكن'], [/\bالذى\b/g, 'الذي'],
    [/\bعلى\s+ال\b/g, 'على ال'], [/\bاكثر\b/g, 'أكثر'], [/\bاحب\b/g, 'أحب'], [/\bاريد\b/g, 'أريد'],
    [/\bاستطيع\b/g, 'أستطيع'], [/\bاجيد\b/g, 'أجيد'], [/\bافضل\b/g, 'أفضل'], [/\bاهم\b/g, 'أهم'],
    [/\bاول\b/g, 'أول'], [/\bاحيانا\b/g, 'أحيانًا'], [/\bايضا\b/g, 'أيضًا'], [/\bالان\b/g, 'الآن'],
    [/\bممكن\s+ان\b/g, 'ممكن أن'], [/\bان\s+ا\b/g, 'أن أ'], [/\bانشاء\s+الله\b/g, 'إن شاء الله'],
    [/\bإن\s+شاء\s+الله\b/g, 'إن شاء الله'], [/\s+([،.!؟])/g, '$1'], [/([،.!؟])\1+/g, '$1'],
    [/\s{2,}/g, ' '], [/ـ{2,}/g, '']
  ];

  function tidy(t) {
    t = String(t || '').replace(/[\u0640]/g, '').replace(/[ \t]+/g, ' ').trim();
    FIX.forEach(([re, to]) => { t = t.replace(re, to); });
    t = t.replace(/\s*[\n\r]+\s*/g, '\n').trim();
    return t;
  }

  function sentence(t) {
    t = tidy(t);
    if (!t) return '';
    t = t.replace(/[.،,;؛\s]+$/g, '');
    if (!/[.!؟…]$/.test(t)) t += '.';
    return t;
  }

  function hasStem(text, starter) {
    if (!starter) return false;
    const head = tidy(starter).replace(/[.،]+$/, '').split(' ')[0];
    return head.length > 1 && tidy(text).startsWith(head);
  }

  function polish(q, raw) {
    const t = tidy(raw);
    if (!t) return '';
    if (q.k === 'list') {
      const items = t.split(/\n|،|;|؛|\u060c/).map((x) => tidy(x).replace(/^[-•*\d.\s]+/, '')).filter(Boolean);
      return items.map((x) => sentence(x)).join('\n');
    }
    if (q.s) {
      const stem = tidy(q.s);
      const label = tidy(q.q || '').replace(/[\s.،:؟!]+$/, '');
      let prefix = stem;
      if (label && stem.indexOf(label) === 0) prefix = stem.slice(label.length);
      prefix = prefix.replace(/^[\s:،]+/, '').replace(/[\s.،:؟!]+$/, '');
      if (prefix && !hasStem(t, prefix)) {
        const glue = /ـ$/.test(prefix) || /^ـ/.test(t) ? '' : ' ';
        return sentence(prefix + glue + t.replace(/[.،]+$/, ''));
      }
    }
    return sentence(t);
  }

  /* ---------------- navigation ---------------- */
  function show(id) {
    ['scr-welcome', 'scr-quiz', 'scr-review', 'scr-book'].forEach((s) => { $(s).hidden = (s !== id); });
    $('btnBook').hidden = !(id === 'scr-quiz' || id === 'scr-review');
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  const answered = (q) => !!(st.a[q.id] && st.a[q.id].txt);
  const required = QS.filter((q) => q.req);
  const doneCount = () => required.filter(answered).length;

  /* ---------------- welcome ---------------- */
  function initWelcome() {
    load();
    if (st.name) {
      $('resume').hidden = false;
      $('resumeName').textContent = ' باسم ' + st.name;
      $('inName').value = st.name;
      $('inClass').value = st.cls || 'الرابع أ';
    }
    $('formStart').addEventListener('submit', (e) => {
      e.preventDefault();
      const prevName = st.name, prevCls = st.cls;
      st.name = $('inName').value.trim();
      st.cls = $('inClass').value;
      if (!st.name) return;
      if (prevName !== st.name || prevCls !== st.cls) { st.a = {}; st.g = {}; st.i = 0; try { localStorage.removeItem(KEY); } catch (e) {} }
      const btn = e.target.querySelector('button[type="submit"]');
      const label = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = 'جارٍ التحقق من تقدّمك…'; }
      const done = function (restored) {
        if (btn) { btn.disabled = false; btn.textContent = label; }
        save();
        openQuiz();
        if (restored) badge('تم استرجاع تقدّمك من السحابة ✓', true);
        else cloudPush();
      };
      cloudPull(st.name, st.cls).then(function (d) {
        if (d && d.found) { applyCloud(d); done(true); }
        else { st.i = firstUnanswered(); done(false); }
      }).catch(function () {
        st.i = st.i || firstUnanswered();
        done(false);
        badge('تعذّر الوصول للسحابة — سنحفظ على هذا الجهاز', false);
      });
    });
    $('btnResume').addEventListener('click', () => {
      st.i = Math.min(st.i || 0, QS.length - 1);
      openQuiz();
      if (!demo && st.name) {
        cloudPull(st.name, st.cls).then(function (d) {
          if (d && d.found) {
            applyCloud(d);
            renderQ();
            badge('تم استرجاع تقدّمك من السحابة ✓', true);
          }
        }).catch(function () {});
      }
    });
    $('btnFresh').addEventListener('click', () => {
      if (!confirm('سيُحذف الكتيب المحفوظ على هذا الجهاز. متابعة؟')) return;
      st = { name: '', cls: '', a: {}, g: {}, i: 0 };
      localStorage.removeItem(KEY);
      $('resume').hidden = true;
      $('inName').focus();
    });
  }

  function firstUnanswered() {
    const k = QS.findIndex((q) => q.req && !answered(q));
    return k < 0 ? QS.length - 1 : k;
  }

  /* ---------------- quiz ---------------- */
  let rec = null;

  function openQuiz() {
    show('scr-quiz');
    renderQ();
  }

  function renderQ() {
    const q = QS[st.i];
    const sec = BOOK.sections.find((s) => s.id === q.sec);
    $('secName').textContent = sec ? sec.title : '';
    $('pgChip').textContent = 'صفحة ' + q.p;
    $('qText').textContent = q.q;
    $('qHint').textContent = q.h || '';
    $('qHint').hidden = !q.h;
    const val = st.a[q.id] ? (st.a[q.id].raw || st.a[q.id].txt) : '';
    $('inAns').value = val;
    $('qCount').textContent = 'السؤال ' + (st.i + 1) + ' من ' + QS.length + ' · أجبت ' + doneCount() + ' من ' + required.length;
    const pct = Math.round((doneCount() / required.length) * 100);
    $('bar').style.width = pct + '%';
    $('btnPrev').style.visibility = st.i === 0 ? 'hidden' : 'visible';
    const last = st.i === QS.length - 1;
    $('btnNext').textContent = last ? 'حفظ' : 'التالي';
    $('btnFinish').hidden = !(doneCount() === required.length);
    updatePreview();
    stopMic();
  }

  function updatePreview() {
    const q = QS[st.i];
    const raw = $('inAns').value;
    const out = polish(q, raw);
    const box = $('preview');
    if (!out) { box.hidden = true; return; }
    box.hidden = false;
    $('pvText').textContent = out;
  }

  function commitCurrent() {
    const q = QS[st.i];
    const raw = $('inAns').value.trim();
    if (!raw) {
      if (q.req) { $('inAns').focus(); return false; }
      delete st.a[q.id];
      save();
      return true;
    }
    st.a[q.id] = { raw: raw, txt: polish(q, raw) };
    save();
    return true;
  }

  function go(d) {
    if (d > 0 && !commitCurrent()) return;
    if (d < 0) commitCurrent();
    const n = st.i + d;
    if (n < 0) return;
    if (n >= QS.length) { openReview(); return; }
    st.i = n; save(); renderQ();
  }

  /* ---------------- voice ---------------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  function stopMic() {
    if (rec) { try { rec.stop(); } catch (e) {} rec = null; }
    $('btnMic').classList.remove('on');
    $('micState').hidden = true;
  }

  function toggleMic() {
    if (!SR) {
      $('micState').hidden = false;
      $('micState').textContent = 'المتصفح لا يدعم الإدخال الصوتي. اكتب إجابتك، أو افتح الصفحة في Chrome.';
      return;
    }
    if (rec) { stopMic(); return; }
    rec = new SR();
    rec.lang = 'ar-SA';
    rec.continuous = true;
    rec.interimResults = true;
    const base = $('inAns').value ? $('inAns').value.trim() + ' ' : '';
    let final = '';
    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) final += r[0].transcript + ' ';
        else interim += r[0].transcript;
      }
      $('inAns').value = (base + final + interim).replace(/\s+/g, ' ').trim();
      updatePreview();
    };
    rec.onerror = (e) => {
      $('micState').hidden = false;
      $('micState').textContent = e.error === 'not-allowed'
        ? 'لم يُسمح باستخدام الميكروفون. اسمح به من إعدادات المتصفح ثم جرّب مرة أخرى.'
        : 'تعذّر التقاط الصوت الآن. جرّب مرة أخرى أو اكتب إجابتك.';
      stopMic();
    };
    rec.onend = () => { if (rec) { rec = null; $('btnMic').classList.remove('on'); } };
    rec.start();
    $('btnMic').classList.add('on');
    $('micState').hidden = false;
    $('micState').textContent = 'أتكلم… اضغط الميكروفون مرة أخرى للتوقف.';
  }

  /* ---------------- review ---------------- */
  function openReview() {
    show('scr-review');
    const missing = required.filter((q) => !answered(q));
    $('revLead').textContent = missing.length
      ? 'باقي ' + missing.length + ' سؤالًا. الكتيب لا يكتمل إلا بكل الإجابات.'
      : 'كل الإجابات جاهزة. راجعها ثم افتح كتيبك.';
    const list = $('revList');
    list.innerHTML = '';
    QS.forEach((q, idx) => {
      const a = st.a[q.id];
      const div = document.createElement('div');
      div.className = 'rev-item' + (!a && q.req ? ' rev-missing' : '');
      const sec = BOOK.sections.find((s) => s.id === q.sec);
      const rl = document.createElement('div'); rl.className = 'rl';
      const rv = document.createElement('div'); rv.className = 'rv';
      const bt = document.createElement('button'); bt.type = 'button'; bt.textContent = 'تعديل';
      div.appendChild(rl); div.appendChild(rv); div.appendChild(bt);
      div.querySelector('.rl').textContent = (sec ? sec.title + ' · ' : '') + 'صفحة ' + q.p + ' — ' + q.q;
      div.querySelector('.rv').textContent = a ? a.txt : (q.req ? 'لم تُجب بعد' : 'اختياري — فارغ');
      div.querySelector('button').addEventListener('click', () => { st.i = idx; save(); openQuiz(); });
      list.appendChild(div);
    });
    $('btnOpenBook').disabled = missing.length > 0;
    $('btnOpenBook').textContent = missing.length ? 'أكمل الإجابات أولًا' : 'افتح كتيبي';
  }

  /* ---------------- book ---------------- */
  function openBook() {
    show('scr-book');
    $('bookName').textContent = st.name;
    $('bookMeta').textContent = ' · ' + st.cls + ' · ' + doneCount() + ' من ' + required.length + ' إجابة';
    const host = $('bookPages');
    host.innerHTML = '';
    const only = parseInt(new URLSearchParams(location.search).get('only') || '0', 10);
    const maxPage = 40;
    for (let p = 1; p <= maxPage; p++) {
      if (only && p !== only) continue;
      const items = QS.filter((q) => q.p === p && st.a[q.id] && st.a[q.id].txt)
        .concat(GQ.filter((q) => q.p === p && st.g[q.id]).map((q) => ({ id: q.id, p: q.p, r: q.r, _g: true })));
      const el = document.createElement('div');
      el.className = 'page';
      el.dataset.page = p;
      const sheet = document.createElement('div');
      sheet.className = 'sheet';
      const img = document.createElement('img');
      img.src = 'p' + String(p).padStart(2, '0') + '.jpg';
      img.alt = 'صفحة ' + p;
      sheet.appendChild(img);
      el.appendChild(sheet);
      items.forEach((q) => {
        const r = q.r;
        const span = document.createElement('div');
        span.className = 'ans' + (r[3] <= 5 ? ' line' : '');
        span.style.left = r[0] + '%';
        span.style.top = r[1] + '%';
        span.style.width = r[2] + '%';
        span.style.height = r[3] + '%';
        span.textContent = q._g ? st.g[q.id] : st.a[q.id].txt;
        sheet.appendChild(span);
      });
      host.appendChild(el);
    }
    requestAnimationFrame(() => {
      document.querySelectorAll('.page').forEach((pg) => {
        pg.querySelectorAll('.ans').forEach((a) => fit(a, pg));
      });
    });
  }

  function fit(el, page) {
    const pw = page.clientWidth || 700;
    let fs = pw * 0.026;
    const min = pw * 0.011;
    el.style.fontSize = fs.toFixed(1) + 'px';
    let guard = 40;
    while (guard-- > 0 && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) && fs > min) {
      fs *= 0.92;
      el.style.fontSize = fs.toFixed(1) + 'px';
    }
  }

  /* ---------------- guardian ---------------- */
  let gConsent = '';

  function openGuardian() {
    show('scr-guardian');
    $('gName').value = (st.g.g_name || '');
    $('gMsg').value = (st.g.g_msg || '');
    gConsent = st.g.g_consent || '';
    $('gYes').classList.toggle('primary', /مع ملاحظة/.test(gConsent) === false && !!gConsent);
    $('gNo').classList.toggle('primary', /مع ملاحظة/.test(gConsent));
    gPreview();
  }

  function gPreview() {
    const t = tidy($('gMsg').value);
    $('gPreview').hidden = !t;
    $('gPv').textContent = t ? sentence(t) : '';
  }

  function saveGuardian() {
    const name = $('gName').value.trim();
    const msg = tidy($('gMsg').value);
    if (!gConsent) { alert('اختر الموافقة أولًا.'); return; }
    if (!name) { $('gName').focus(); return; }
    if (!msg) { $('gMsg').focus(); return; }
    st.g = {
      g_consent: gConsent,
      g_name: name,
      g_msg: sentence(msg)
    };
    save();
    openReview();
  }

  let gRec = null;
  function gToggleMic() {
    if (!SR) { $('gMicState').hidden = false; $('gMicState').textContent = 'المتصفح لا يدعم الإدخال الصوتي. اكتب الرسالة.'; return; }
    if (gRec) { try { gRec.stop(); } catch (e) {} gRec = null; $('gMic').classList.remove('on'); $('gMicState').hidden = true; return; }
    gRec = new SR(); gRec.lang = 'ar-SA'; gRec.continuous = true; gRec.interimResults = true;
    const base = $('gMsg').value ? $('gMsg').value.trim() + ' ' : '';
    let fin = '';
    gRec.onresult = (e) => {
      let it = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) fin += r[0].transcript + ' '; else it += r[0].transcript;
      }
      $('gMsg').value = (base + fin + it).replace(/\s+/g, ' ').trim();
      gPreview();
    };
    gRec.onerror = () => { $('gMicState').hidden = false; $('gMicState').textContent = 'تعذّر التقاط الصوت. جرّب مرة أخرى أو اكتب.'; gRec = null; $('gMic').classList.remove('on'); };
    gRec.onend = () => { if (gRec) { gRec = null; $('gMic').classList.remove('on'); } };
    gRec.start(); $('gMic').classList.add('on');
    $('gMicState').hidden = false; $('gMicState').textContent = 'أتكلم… اضغط الميكروفون مرة أخرى للتوقف.';
  }

  /* ---------------- demo ---------------- */
  function fillDemo() {
    const sample = {
      bio0: 'محمد', bio1: 'عشر سنوات', bio2: 'الرابع أ', bio3: 'مدارس إتقان',
      bio4: 'القراءة وكرة القدم', bio5: 'الضجيج', bio6: 'كبسة الدجاج', bio7: 'الأزرق',
      bio8: 'سلمان', bio9: 'أصبح مهندسًا', bio10: 'أرسم جيدًا', bio11: 'أشاهد مباراة مع أصدقائي',
      bio12: 'الظلام', self_1: 'سعيد ومتحمس', self_2: 'أشعر بالسعادة عندما ألعب مع أصدقائي',
      self_3: 'يُزعجني عندما يرفع أحد صوته عليّ', self_4: 'أشعر بالخوف عندما أكون وحدي في البيت',
      self_5: 'أغضب فأتوضأ وأجلس مع نفسي', self_6: 'سعيد\nهادئ\nقلق\nمتحمس',
      self_7: 'أول يوم في المدرسة\nفوز فريقي في الدوري', self_8: 'تعلمت من خسارة المباراة أن أحاول مرة أخرى',
      self_9: 'أقول لنفسي إنني أستطيع', self_10: 'أجتهد وأحب مساعدة غيري',
      tr_1: 'أنجحت في الاختبار', tr_2: 'ساعدت أمي في البيت', tr_3: 'كسبت صديقًا جديدًا',
      tr_4: 'قدمت عرضًا أمام صفي', tr_5: 'تجربة الطبخ', tr_6: 'البداية أصعب من الفكرة نفسها',
      tr_7: 'سأشارك في المسابقة', tr_8: 'أرفع يدي في الحصة', tr_9: 'شهادة التفوق\nحفظ قصيدة',
      tr_10: 'أحاول دائمًا ولا أستسلم', tr_11: 'لا بأس لو أخطأت، حاول مرة أخرى ولا تخجل.',
      fl_1: 'عندما ساعدت صديقي في يومه الصعب', fl_2: 'إلى وقت أهدأ فيه وأقرأ',
      fl_3: 'أحب أن أكون قريبًا من أصدقائي وأخاف من أن أتأخر عن النجاح',
      fl_4: 'مرّ بي يوم صعب عندما فهمت أنني لم أنجح', fl_5: 'أهدأ عندما أقرأ أو أصلي',
      fl_6: 'أريد أن يقول لي أحد إنك بخير',
      ac_1: 'فريق الكرة المدرسي\nنشاط الرسم', ac_2: 'حملة تنظيف الصف', ac_3: 'المركز الأول في القراءة',
      jr_1: 'تعلمت أن أسأل عن الأشياء التي لا أعرفها\nتعلمت أن أهدأ قبل أن أغضب',
      jr_2: 'ألهمتني الصبر والهدوء', jr_3: 'أكثر شيء أحببته هو لقاء الملهم كل أسبوع',
      tl_1: 'الرسم', tl_2: 'الرسم\nالقصص المصورة', tl_3: 'أبدأ بالتجربة ثم أتطور بالممارسة',
      tl_4: 'بدأت بالرسم على الدفاتر ثم صرت أشارك في المعرض المدرسي',
      tl_5: 'أول رسمة عرضتها أمام الجميع', tl_6: 'أتعلم كل أسبوع شيئًا جديدًا',
      tl_7: 'أتمنى أن أصبح رسامًا',
      ch_1: 'التركيز في الحصص', ch_2: 'نعم، أكملت واجباتي كل أسبوع', ch_3: 'القراءة كل يوم',
      ch_4: 'أحاول، وأكتب كل مساء', ch_2b: 'تعلمت أن أرتب وقتي', ch_4b: 'تعلمت أن أقرأ قليلًا كل يوم', ch_5: 'تحسين خطي', ch_6: 'سأعرف أنني نجحت عندما أقرأ صفحة بلا توقف',
      va_1: 'الصدق', va_2: 'الاجتهاد', va_3: 'الاحترام', va_4: 'في موقف اعترفت فيه بخطئي',
      va_5: 'أصدق في القول وأحترم معلمي وأساعد من يحتاج',
      va_6: 'أساعد زميلي\nأحافظ على نظافة الصف', va_7: 'أساعد أمي\nأحترم أخي الكبير'
    };
    st.g = { g_consent: 'أوافق على مشاركة ابني في مبادرة الملهم التربوي.', g_name: 'أحمد محمد', g_msg: sentence('أتمنى أن يجد ابني في هذه المبادرة من يأخذ بيده، وأن يتعلم أن يعبر عن مشاعره بثقة، وأنا معكم في كل خطوة.') };
    st.name = st.name || 'طالب تجريبي';
    st.cls = st.cls || 'الرابع أ';
    Object.keys(sample).forEach((k) => {
      const q = QS.find((x) => x.id === k);
      if (q) st.a[k] = { raw: sample[k], txt: polish(q, sample[k]) };
    });
    save();
  }

  /* ---------------- boot ---------------- */
  function boot() {
    initWelcome();
    if (demo) {
      fillDemo(); st.i = 0;
      const usp = new URLSearchParams(location.search);
      if (usp.has('book')) {
        openBook();
      } else openQuiz();
    }
    $('btnNext').addEventListener('click', () => go(1));
    $('btnPrev').addEventListener('click', () => go(-1));
    $('btnMic').addEventListener('click', toggleMic);
    $('inAns').addEventListener('input', () => { updatePreview(); });
    $('inAns').addEventListener('blur', () => { if (commitCurrent()) updatePreview(); });
    $('btnFinish').addEventListener('click', () => { if (commitCurrent()) openReview(); });
    $('btnBook').addEventListener('click', () => { commitCurrent(); openReview(); });
    $('btnBackQuiz').addEventListener('click', openQuiz);
    $('btnGuardian').addEventListener('click', openGuardian);
    $('gSave').addEventListener('click', saveGuardian);
    $('gBack').addEventListener('click', openReview);
    $('gYes').addEventListener('click', () => { $('gYes').classList.add('primary'); $('gNo').classList.remove('primary'); gConsent = 'أوافق على مشاركة ابني في مبادرة الملهم التربوي.'; });
    $('gNo').addEventListener('click', () => { $('gNo').classList.add('primary'); $('gYes').classList.remove('primary'); gConsent = 'أوافق على مشاركة ابني في مبادرة الملهم التربوي مع ملاحظة.'; });
    $('gMsg').addEventListener('input', gPreview);
    $('gMic').addEventListener('click', gToggleMic);
    $('btnOpenBook').addEventListener('click', openBook);
    $('btnEdit').addEventListener('click', () => { st.i = firstUnanswered(); openQuiz(); });
    $('btnPrint').addEventListener('click', () => {
      document.querySelectorAll('.page').forEach((pg) => pg.querySelectorAll('.ans').forEach((a) => fit(a, pg)));
      window.print();
    });
    window.addEventListener('pagehide', () => { if (!demo && st.name) cloudPush(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && !demo && st.name) cloudPush(); });
    window.addEventListener('resize', () => {
      document.querySelectorAll('.page').forEach((pg) => pg.querySelectorAll('.ans').forEach((a) => fit(a, pg)));
    });
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
