// Publishes the feature video series from posts.json through Zernio. Run daily at 12:00 Europe/Riga by the n8n
// workflow "Latvia Weather feature series" (Code node):
//
//   const loadFresh = require('/home/node/tmp/load-fresh.js');
//   return await loadFresh('/home/node/tmp/feature-series/feature-series-publish.js').call(this, items, $env, {});
//
// On an episode's date it posts:
//   - the Latvian explainer as a Reel to Facebook and TikTok, with the caption;
//   - the 4:5 teaser to X with the X copy;
//   - stills of the Latvian explainer as an Instagram post (1080×1350) and a Facebook feed post (1440×1800), with the caption;
//   - stills of the English explainer to LinkedIn, with the apps page in the first comment;
//   - the English 16:9 explainer to YouTube, with an English title and description;
//   - the 9:16 teaser to Instagram and Facebook Stories.
// Two days later it posts the teaser to Stories again as a reminder.
//
// Options: { date: 'YYYY-MM-DD' } to act as if it were that day, { dryRun: true } to only report what it would do,
// { only: ['linkedin'] } to run just the steps whose key ends in one of these (reel, igpost, fbpost, x, linkedin, youtube, story, reminder).
// Each step is written to feature-series-published.json once it succeeds, so a re-run after a failure only retries
// the steps that failed. The files come from the Mac: videos/feature-series/schedule.mjs --deploy.
module.exports = async function (items, env, opts = {}) {
  const fs = require('fs');
  const path = require('path');
  const https = require('https');
  const { URL } = require('url');

  const DIR = '/home/node/tmp/feature-series';
  const ledgerPath = path.join(DIR, 'feature-series-published.json');
  // The apps page links to both stores and picks the right one for the visitor's phone.
  const APPS_PAGE = 'https://latvia-weather.com/get-app';

  const rigaDate = (d) =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Riga', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const today = opts.date || rigaDate(new Date());
  const addDays = (iso, n) => {
    const d = new Date(iso + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  };

  const { posts } = JSON.parse(fs.readFileSync(path.join(DIR, 'posts.json'), 'utf8'));
  const episode = posts.find((p) => p.date === today);
  const reminder = posts.find((p) => p.date && addDays(p.date, 2) === today);
  if (!episode && !reminder) return [{ json: { today, action: 'none' } }];

  const file = (p, cut, lang = 'lv') => path.join(DIR, 'renders', `${p.id}-${lang}-${cut}.mp4`);
  // Facebook takes at most 10 images in a post.
  const stills = (p, lang) => Array.from({ length: Math.min(p.stills || 0, 10) }, (_, k) => path.join(DIR, 'stills', `${p.id}-${lang}-${k + 1}.jpg`));
  const cover = (p, cut = '') => path.join(DIR, 'covers', `${p.id}${cut ? '-' + cut : ''}.jpg`);
  for (const p of [episode, reminder].filter(Boolean)) {
    if (p === episode && !p.stills) throw new Error(`Feature post ${p.n} (${p.id}) has no stills (run schedule.mjs --deploy on the Mac)`);
    if (!p.ready) throw new Error(`Feature post ${p.n} (${p.id}) on ${p.date} has no rendered video yet`);
    for (const f of [file(p, 'vertical'), file(p, 'promo-vertical'), file(p, 'promo-feed'), file(p, 'wide', 'en'), cover(p), cover(p, 'en-wide'), ...stills(p, 'en'), ...stills(p, 'ig'), ...stills(p, 'fb')]) {
      if (!fs.existsSync(f)) throw new Error('Missing ' + f + ' (run schedule.mjs --deploy on the Mac)');
    }
  }

  const ids = {
    instagram: env.ZERNIO_IG_ACCOUNT_ID,
    facebook: env.ZERNIO_FB_ACCOUNT_ID,
    tiktok: env.ZERNIO_TT_ACCOUNT_ID,
    twitter: env.ZERNIO_X_ACCOUNT_ID,
    linkedin: env.ZERNIO_LI_ACCOUNT_ID,
    // The YouTube channel has no variable in the container yet; the id is not a secret.
    youtube: env.ZERNIO_YT_ACCOUNT_ID || '6b0f3e1f1c284f200961d0c2',
  };
  if (!opts.dryRun) {
    if (!env.ZERNIO_API_KEY) throw new Error('ZERNIO_API_KEY is missing');
    for (const [k, v] of Object.entries(ids)) if (!v) throw new Error(`Zernio ${k} account id is missing`);
  }

  const loadLedger = () => {
    try { return JSON.parse(fs.readFileSync(ledgerPath, 'utf8')); } catch (err) { return {}; }
  };
  const remember = (key, info) => {
    const ledger = loadLedger();
    ledger[key] = { at: new Date().toISOString(), ...info };
    fs.writeFileSync(ledgerPath + '.tmp', JSON.stringify(ledger, null, 2));
    fs.renameSync(ledgerPath + '.tmp', ledgerPath);
  };

  const base = 'https://zernio.com/api/v1';
  const api = (method, p, body) => this.helpers.httpRequest({
    method,
    url: base + p,
    headers: { Authorization: `Bearer ${env.ZERNIO_API_KEY}`, 'Content-Type': 'application/json' },
    body,
    json: true,
  });
  const put = (target, buffer, contentType) => new Promise((resolve, reject) => {
    const u = new URL(target);
    const req = https.request({
      method: 'PUT', hostname: u.hostname, port: u.port || undefined, path: u.pathname + u.search,
      headers: { 'Content-Type': contentType, 'Content-Length': String(buffer.length) },
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => (res.statusCode >= 200 && res.statusCode < 300
        ? resolve()
        : reject(new Error(`Zernio upload ${res.statusCode}: ${Buffer.concat(chunks).toString().slice(0, 300)}`))));
    });
    req.on('error', reject);
    req.end(buffer);
  });
  const uploaded = {};
  const upload = async (filePath, contentType) => {
    if (uploaded[filePath]) return uploaded[filePath];
    const buffer = fs.readFileSync(filePath);
    const signed = await api('POST', '/media/presign', { filename: path.basename(filePath), contentType, size: buffer.length });
    const uploadUrl = signed.uploadUrl || (signed.data && signed.data.uploadUrl);
    const publicUrl = signed.publicUrl || (signed.data && signed.data.publicUrl);
    if (!uploadUrl || !publicUrl) throw new Error('Zernio presign gave no uploadUrl/publicUrl');
    await put(uploadUrl, buffer, contentType);
    uploaded[filePath] = publicUrl;
    return publicUrl;
  };
  // Captions: the copy from SOCIAL.md without its one-line store mention, then the apps page, then the hashtags.
  // Instagram captions can't hold working links, so there the address is written out to type in.
  const texts = (p) => {
    const lines = p.caption.split('\n').filter((l) => !/App Store|Google Play/.test(l));
    const tags = lines.filter((l) => /^#/.test(l.trim())).join(' ');
    const body = lines.filter((l) => !/^#/.test(l.trim())).join('\n').trim();
    const withLinks = [
      body,
      `📲 Lejupielādē lietotni „Latvia Weather" iPhone vai Android telefonam:\n${APPS_PAGE}`,
      tags,
    ].filter(Boolean).join('\n\n');
    const instagram = [
      body,
      `📲 Lejupielādē lietotni „Latvia Weather" iPhone vai Android telefonam:\n${APPS_PAGE.replace(/^https:\/\//, '')}`,
      tags,
    ].filter(Boolean).join('\n\n');
    const xBody = p.x.replace(/\s*„Latvia Weather" App Store un Google Play\.?\s*$/, '').trim();
    const x = `${xBody}\n\n📲 Lejupielādē „Latvia Weather": ${APPS_PAGE}`;
    // LinkedIn is English like the daily reels, and keeps the URL out of the post (LinkedIn holds back posts with
    // links); the link goes in the first comment.
    const linkedin = p.en.replace(/\s*Get "Latvia Weather" on the App Store or Google Play\.?\s*$/, '').trim() +
      '\n\nLatvia Weather is free for iPhone and Android. Link in the first comment.' +
      '\n\n#Latvia #Weather #Riga #iOS #Android';
    const linkedinComment = `Download Latvia Weather for iPhone or Android: ${APPS_PAGE}`;
    // YouTube: the English hook as the title, the English copy with the link as the description.
    const enBody = p.en.replace(/\s*Get "Latvia Weather" on the App Store or Google Play\.?\s*$/, '').trim();
    const hook = enBody.split(/(?<=[?.!])\s/)[0].replace(/[^\p{L}\p{N}\p{P}\s]/gu, '').trim();
    const youtubeTitle = `${hook} | Latvia Weather app`.slice(0, 100);
    const youtube = `${enBody}\n\nDownload Latvia Weather for iPhone or Android: ${APPS_PAGE}\n\n#Latvia #Weather #Riga`;
    return { withLinks, instagram, x, linkedin, linkedinComment, youtubeTitle, youtube, story: p.caption.split('\n')[0].slice(0, 80) };
  };
  const postId = (res) => {
    const post = res && (res.post || (res.data && res.data.post));
    return (post && (post._id || post.id)) || (res && (res._id || res.id)) || '';
  };

  const steps = [];
  if (episode) {
    const p = episode;
    steps.push({
      key: `${p.id}:reel`,
      what: 'Reel to Facebook and TikTok',
      run: async () => {
        const video = await upload(file(p, 'vertical'), 'video/mp4');
        const thumb = await upload(cover(p), 'image/jpeg');
        const t = texts(p);
        return api('POST', '/posts', {
          content: t.withLinks,
          publishNow: true,
          mediaItems: [{ type: 'video', url: video }],
          platforms: [
            {
              platform: 'facebook', accountId: ids.facebook,
              customMedia: [{ type: 'video', url: video, thumbnail: thumb }],
              platformSpecificData: { contentType: 'reel', title: p.caption.split('\n')[0].slice(0, 100) },
            },
            { platform: 'tiktok', accountId: ids.tiktok },
          ],
          tiktokSettings: {
            privacy_level: 'PUBLIC_TO_EVERYONE',
            content_preview_confirmed: true,
            express_consent_given: true,
            allow_comment: true,
            allow_duet: true,
            allow_stitch: true,
            video_cover_image_url: thumb,
          },
        });
      },
    });
    for (const [kind, platform, set] of [['igpost', 'instagram', 'ig'], ['fbpost', 'facebook', 'fb']]) {
      steps.push({
        key: `${p.id}:${kind}`,
        what: `Stills to ${platform === 'instagram' ? 'Instagram' : 'the Facebook feed'}`,
        run: async () => {
          const images = [];
          for (const f of stills(p, set)) images.push({ type: 'image', url: await upload(f, 'image/jpeg') });
          const t = texts(p);
          return api('POST', '/posts', {
            content: platform === 'instagram' ? t.instagram : t.withLinks,
            publishNow: true,
            mediaItems: images,
            platforms: [{ platform, accountId: ids[platform] }],
          });
        },
      });
    }
    steps.push({
      key: `${p.id}:x`,
      what: 'Teaser (4:5) to X',
      run: async () => {
        const video = await upload(file(p, 'promo-feed'), 'video/mp4');
        return api('POST', '/posts', {
          content: texts(p).x,
          publishNow: true,
          mediaItems: [{ type: 'video', url: video }],
          platforms: [{ platform: 'twitter', accountId: ids.twitter }],
        });
      },
    });
    steps.push({
      key: `${p.id}:linkedin`,
      what: 'Stills of the English explainer to LinkedIn',
      run: async () => {
        const images = [];
        for (const f of stills(p, 'en')) images.push({ type: 'image', url: await upload(f, 'image/jpeg') });
        const t = texts(p);
        return api('POST', '/posts', {
          content: t.linkedin,
          publishNow: true,
          mediaItems: images,
          platforms: [{ platform: 'linkedin', accountId: ids.linkedin, platformSpecificData: { firstComment: t.linkedinComment } }],
        });
      },
    });
  }
  if (episode) {
    const p = episode;
    steps.push({
      key: `${p.id}:youtube`,
      what: 'English explainer (16:9) to YouTube',
      run: async () => {
        const video = await upload(file(p, 'wide', 'en'), 'video/mp4');
        const thumb = await upload(cover(p, 'en-wide'), 'image/jpeg');
        const t = texts(p);
        return api('POST', '/posts', {
          content: t.youtube,
          publishNow: true,
          mediaItems: [{ type: 'video', url: video, thumbnail: thumb }],
          platforms: [{
            platform: 'youtube', accountId: ids.youtube,
            platformSpecificData: {
              title: t.youtubeTitle, visibility: 'public', madeForKids: false, categoryId: '28',
              defaultLanguage: 'en', tags: ['Latvia Weather', 'Latvia', 'weather', 'Riga', 'weather app', 'forecast'],
            },
          }],
        });
      },
    });
  }
  for (const [p, kind] of [[episode, 'story'], [reminder, 'reminder']]) {
    if (!p) continue;
    steps.push({
      key: `${p.id}:${kind}`,
      what: `Teaser (9:16) to Instagram and Facebook Stories${kind === 'reminder' ? ', reminder' : ''}`,
      run: async () => {
        const video = await upload(file(p, 'promo-vertical'), 'video/mp4');
        return api('POST', '/posts', {
          content: texts(p).story,
          publishNow: true,
          mediaItems: [{ type: 'video', url: video }],
          platforms: [
            { platform: 'instagram', accountId: ids.instagram, platformSpecificData: { contentType: 'story' } },
            { platform: 'facebook', accountId: ids.facebook, platformSpecificData: { contentType: 'story' } },
          ],
        });
      },
    });
  }

  const ledger = loadLedger();
  const results = [];
  const failures = [];
  const wanted = (key) => !opts.only || opts.only.some((k) => key.endsWith(':' + k));
  for (const step of steps.filter((st) => wanted(st.key))) {
    if (ledger[step.key]) {
      results.push({ step: step.key, what: step.what, skipped: 'already published', at: ledger[step.key].at });
      continue;
    }
    if (opts.dryRun) {
      const p = step.key.startsWith(episode ? episode.id + ':' : '\0') ? episode : reminder;
      results.push({ step: step.key, what: step.what, dryRun: true, texts: texts(p) });
      continue;
    }
    try {
      const res = await step.run();
      remember(step.key, { postId: postId(res) });
      results.push({ step: step.key, what: step.what, postId: postId(res) });
    } catch (err) {
      const message = String((err && (err.message || err.description)) || err).slice(0, 400);
      failures.push(`${step.key}: ${message}`);
      results.push({ step: step.key, what: step.what, error: message });
    }
  }
  if (failures.length) throw new Error('Feature series: ' + failures.join(' | '));
  return results.map((r) => ({
    json: { today, episode: episode ? episode.id : null, reminder: reminder ? reminder.id : null, ...r },
  }));
};
