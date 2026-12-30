/**
 * Pure cross-site text similarity utilities:
 * - Paragraph SHA-256 exact hash deduplication
 * - CJK/Unicode character shingle (n-gram) Jaccard similarity
 * - TF-IDF cosine similarity
 */
import crypto from 'node:crypto';

export function normalizeText(raw) {
  return String(raw || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/<[^>]+>/g, ' ')
    .replace(/[\s\u3000]+/g, '')
    .replace(/[，。！？、；：“”‘’（）()\[\]【】,.!?;:"'`]/g, '');
}

export function paragraphHashes(paragraphs = []) {
  const map = new Map();
  for (const p of paragraphs) {
    const n = normalizeText(p);
    if (n.length < 20) continue;
    const h = crypto.createHash('sha256').update(n).digest('hex');
    map.set(h, n.slice(0, 60));
  }
  return map;
}

export function charShingles(text, k = 4) {
  const n = normalizeText(text);
  const set = new Set();
  if (n.length < k) {
    if (n) set.add(n);
    return set;
  }
  for (let i = 0; i <= n.length - k; i++) set.add(n.slice(i, i + k));
  return set;
}

export function jaccardSimilarity(setA, setB) {
  if (!setA.size && !setB.size) return 0;
  let inter = 0;
  for (const v of setA) if (setB.has(v)) inter++;
  const union = setA.size + setB.size - inter;
  return union === 0 ? 0 : inter / union;
}

export function tfidfCosine(textA, textB, k = 2) {
  const tokenize = (t) => {
    const n = normalizeText(t);
    const counts = new Map();
    for (let i = 0; i <= n.length - k; i++) {
      const g = n.slice(i, i + k);
      counts.set(g, (counts.get(g) || 0) + 1);
    }
    return counts;
  };
  const a = tokenize(textA);
  const b = tokenize(textB);
  const vocab = new Set([...a.keys(), ...b.keys()]);
  if (!vocab.size) return 0;
  let dot = 0, normA = 0, normB = 0;
  for (const term of vocab) {
    const df = (a.has(term) ? 1 : 0) + (b.has(term) ? 1 : 0);
    const idf = Math.log(1 + 2 / df);
    const wa = (a.get(term) || 0) * idf;
    const wb = (b.get(term) || 0) * idf;
    dot += wa * wb;
    normA += wa * wa;
    normB += wb * wb;
  }
  return normA && normB ? dot / (Math.sqrt(normA) * Math.sqrt(normB)) : 0;
}
