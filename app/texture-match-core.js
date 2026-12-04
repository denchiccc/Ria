/* ES5: no Node.js dependencies. Used by the BAZIS 2022 script and its tests. */
export const TextureRestoreCore = (function () {
    'use strict';
    var brands = {
        egger: 'egger', эггер: 'egger', еггер: 'egger', arpa: 'arpa', арпа: 'arpa',
        кедр: 'kedr', kedr: 'kedr', увадрев: 'uvadrev', uvadrev: 'uvadrev',
        lamarty: 'lamarty', ламарти: 'lamarty', cleaf: 'cleaf', клиф: 'cleaf',
        agt: 'agt', агт: 'agt', kronospan: 'kronospan', кроношпан: 'kronospan',
        kronostar: 'kronostar', кроностар: 'kronostar', kastamonu: 'kastamonu',
        кастамону: 'kastamonu', slotex: 'slotex', слотекс: 'slotex',
        ral: 'ral', lacobel: 'lacobel', лакобель: 'lacobel', oracal: 'oracal'
    };
    var stop = /^(лдсп|дсп|мдф|лмдф|лхдф|хдф|двп|лдвп|лдф|лп|декор|текст|текстура|текстуры|texture|textures|картинка|материал|материалы|лист|листовой|плита|плитный|пластик|постформинг|столешница|пристенок|панель|щит|мебельный|кромка|мм|mm|арт|артикул|код|тсс|tss|толщина)$/;
    function text(v) { return v === undefined || v === null ? '' : String(v); }
    function trim(v) { return text(v).replace(/^\s+|\s+$/g, ''); }
    function normalize(v) {
        return trim(text(v).toLowerCase().replace(/ё/g, 'е').replace(/\u00a0/g, ' ')
            .replace(/[^a-zа-я0-9]+/g, ' ').replace(/\s+/g, ' '));
    }
    function base(v) { return text(v).replace(/^.*[\\/]/, '').replace(/\.(jpg|jpeg|png|bmp|webp)$/i, ''); }
    function unique(a) {
        var out = [], seen = {}, i, key;
        for (i = 0; i < a.length; i++) { key = '$' + a[i]; if (a[i] && !seen[key]) { seen[key] = true; out.push(a[i]); } }
        return out;
    }
    function code(v) {
        var map = {'а':'a', 'в':'b', 'е':'e', 'к':'k', 'м':'m', 'н':'h', 'о':'o', 'р':'p', 'с':'c', 'т':'t', 'х':'x', 'у':'y'};
        return normalize(v).replace(/[авекмнорстху]/g, function (c) { return map[c]; }).replace(/\s/g, '');
    }
    function brand(v) {
        var a = normalize(v).split(' '), out = [], i;
        for (i = 0; i < a.length; i++) if (brands[a[i]]) out.push(brands[a[i]]);
        return unique(out);
    }
    function removeExplicit(v, article) {
        var a = normalize(article), n = normalize(v);
        if (!a) return n;
        // A manufacturer code or BAZIS database article can contain letters only.
        return trim((' ' + n + ' ').split(' ' + a + ' ').join(' '));
    }
    function describe(name, parent, explicitArticle) {
        var original = base(name), raw = normalize(original), cleaned = original.toLowerCase().replace(/ё/g, 'е');
        // Remove dimensions BEFORE tokenization. Dimensions must never become article matches.
        cleaned = cleaned.replace(/\b\d+(?:[.,]\d+)?\s*[xх*]\s*\d+(?:[.,]\d+)?(?:\s*[xх*]\s*\d+(?:[.,]\d+)?)?\b/g, ' ');
        cleaned = cleaned.replace(/\b\d{3,}(?:[.,]\d+)?\s*-\s*\d{3,}(?:[.,]\d+)?(?:\s*-\s*\d+(?:[.,]\d+)?)?\s*(?:мм|mm)?/g, ' ');
        cleaned = cleaned.replace(/\b\d+(?:[.,]\d+)?\s*(мм|mm)(?=\s|$)/g, ' ');
        cleaned = cleaned.replace(/\b(h|u|f|st|sm|sf|pr|pe|bs|su|se|sx|sn|sd)\s+(?=\d)/g, '$1');
        var tokens = normalize(cleaned).split(' '), nameTokens = removeExplicit(cleaned, explicitArticle).split(' '),
            words = [], codes = [], finishes = [], i, t, c;
        for (i = 0; i < tokens.length; i++) {
            t = tokens[i]; if (!t || stop.test(t) || brands[t]) continue;
            if (/\d/.test(t)) {
                c = code(t);
                if (/^(st|sm|sf|pr|pe|bs|su|se|sx|sn|sd)\d+$/.test(c)) finishes.push(c);
                else if (/\d/.test(c) && c.replace(/[^0-9]/g, '').length >= 3) codes.push(c);
                continue; // NO code token participates in fuzzy text scoring.
            }
            if (nameTokens.indexOf(t) >= 0) words.push(t);
        }
        // Also support short numeric or punctuation-containing EXPLICIT articles.
        if (trim(explicitArticle)) {
            codes.push(code(explicitArticle));
            var articleTokens = normalize(explicitArticle).split(' ');
            for (i = 0; i < articleTokens.length; i++) {
                c = code(articleTokens[i]);
                if (/^(st|sm|sf|pr|pe|bs|su|se|sx|sn|sd)\d+$/.test(c)) finishes.push(c);
                else if (/\d/.test(c) && c.replace(/[^0-9]/g, '').length >= 3) codes.push(c);
            }
        }
        words = unique(words).sort();
        return {raw: raw, words: words, name: words.join(' '), codes: unique(codes),
            finishes: unique(finishes), brands: brand(text(name) + ' ' + text(parent)), article: code(explicitArticle)};
    }
    function intersect(a, b) {
        var i, j;
        for (i = 0; i < a.length; i++) for (j = 0; j < b.length; j++) if (a[i] === b[j]) return true;
        return false;
    }
    function dice(a, b) {
        if (a === b) return 1;
        if (a.length < 2 || b.length < 2) return 0;
        var pairs = {}, hits = 0, i, k;
        for (i = 0; i < a.length - 1; i++) { k = '$' + a.substr(i, 2); pairs[k] = (pairs[k] || 0) + 1; }
        for (i = 0; i < b.length - 1; i++) { k = '$' + b.substr(i, 2); if (pairs[k] > 0) { hits++; pairs[k]--; } }
        return 2 * hits / (a.length + b.length - 2);
    }
    function nameScore(a, b) {
        if (!a.name || !b.name) return 0;
        if (a.name === b.name) return 1;
        var hits = 0, i, j;
        for (i = 0; i < a.words.length; i++) for (j = 0; j < b.words.length; j++) if (a.words[i] === b.words[j]) { hits++; break; }
        return 0.55 * (2 * hits / (a.words.length + b.words.length)) + 0.45 * dice(a.name, b.name);
    }
    function opposite(a, b) {
        var groups = [['светл', 'темн'], ['бел', 'черн'], ['матов', 'глянц']];
        var i, x, y;
        for (i = 0; i < groups.length; i++) {
            x = new RegExp('(^| )' + groups[i][0]); y = new RegExp('(^| )' + groups[i][1]);
            if ((x.test(a.name) && y.test(b.name)) || (y.test(a.name) && x.test(b.name))) return true;
        }
        return false;
    }
    function prepare(files) {
        var out = [], i, f, d, digest, key, seen = {}, existing, candidate;
        for (i = 0; i < files.length; i++) {
            f = files[i];
            if (!/\.(jpe?g|png|bmp|webp)$/i.test(f.path) || Number(f.bytes) <= 0) continue;
            d = describe(f.name || base(f.path), f.relative || f.path, '');
            digest = /^[a-f0-9]{64}$/i.test(text(f.sha256)) ? text(f.sha256).toLowerCase() : '';
            // Keep different manufacturer labels distinct, even for identical pixels.
            key = digest ? '$' + d.raw + '|' + d.brands.slice().sort().join(',') + '|' + digest : '';
            existing = key ? seen[key] : null;
            if (existing) { existing.copies.push(f.path); continue; }
            candidate = {sourceIndex: f.sourceIndex, path: f.path, relative: f.relative || f.name || f.path, bytes: Number(f.bytes),
                d: d, sha256: digest, copies: [f.path]};
            out.push(candidate);
            if (key) seen[key] = candidate;
        }
        return out;
    }
    function match(query, library, options) {
        options = options || {};
        var q = describe(query.name, query.fullName || '', query.article), qPath = normalize(base(query.oldPath)),
            matches = [], i, f, d, rank, score, kind, reasons, brandConflict, finishConflict, codeMatch;
        for (i = 0; i < library.length; i++) {
            f = library[i]; d = f.d; rank = 0; score = 0; kind = ''; reasons = [];
            brandConflict = q.brands.length && d.brands.length && !intersect(q.brands, d.brands);
            finishConflict = q.finishes.length && d.finishes.length && !intersect(q.finishes, d.finishes);
            if (q.raw && q.raw === d.raw) { rank = 5; score = 1; kind = 'Точное имя'; }
            else if (qPath && qPath === d.raw && !/^(none|нет|не установлена|текстура не установлена)$/.test(qPath)) {
                rank = 4; score = 1; kind = 'Имя прежнего файла';
            } else {
                codeMatch = intersect(q.codes, d.codes);
                if (codeMatch && !brandConflict && !finishConflict) {
                    rank = 3; score = nameScore(q, d); kind = 'Точный артикул';
                } else if (q.name && q.name === d.name && !brandConflict && !finishConflict) {
                    rank = 2; score = 1; kind = 'Совпадение названия декора';
                } else if (options.fuzzy !== false) {
                    score = nameScore(q, d);
                    if (score >= 0.35) { rank = 1; kind = 'Похожее название'; }
                }
            }
            if (!rank) continue;
            if (brandConflict) reasons.push('другой производитель');
            if (finishConflict) reasons.push('другая структура поверхности');
            if (opposite(q, d)) reasons.push('различаются светлый/тёмный, белый/чёрный или матовый/глянцевый');
            matches.push({file: f, rank: rank, score: score, kind: kind, reasons: reasons,
                brandFit: intersect(q.brands, d.brands) ? 1 : 0,
                finishFit: intersect(q.finishes, d.finishes) ? 1 : 0});
        }
        matches.sort(function (a, b) {
            return b.rank - a.rank || a.reasons.length - b.reasons.length || b.brandFit - a.brandFit ||
                b.finishFit - a.finishFit || b.score - a.score || (a.file.path < b.file.path ? -1 : 1);
        });
        if (!matches.length) return {status: 'missing', reason: 'Подходящее изображение не найдено', candidates: []};
        var best = matches[0], second = matches[1], limit = Number(options.threshold || 75) / 100;
        var ready = !best.reasons.length;
        if (best.rank === 1 && (best.score < limit || q.name.length < 5)) ready = false;
        // Articles identify a decor, not its finish. Equal-rank alternatives stay explicit.
        if (second && second.rank === best.rank && !second.reasons.length &&
            second.brandFit === best.brandFit && second.finishFit === best.finishFit) {
            if (best.rank > 1 || best.score - second.score < 0.08) ready = false;
        }
        return {status: ready ? 'ready' : 'review', reason: ready ? best.kind :
            (best.reasons.length ? best.reasons.join('; ') : 'Нужен выбор: близкие варианты или слабое совпадение'),
            candidates: matches.slice(0, Math.min(10000,options.candidateLimit || 5)), selected: ready ? best : null};
    }
    return { normalize: normalize, describe: describe, prepare: prepare, match: match, nameScore: nameScore };
}());
