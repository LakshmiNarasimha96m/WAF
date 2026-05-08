import fetch from 'node-fetch';
import { parseJsonBody } from '../utils/parseBody.js';
import { inspectInput } from '../utils/wafRules.js';

const WAF_URL = process.env.WAF_URL || 'https://firewall-o5y1.onrender.com';

const sampleProducts = [
  { title: 'Abstract oil painting',  description: 'A colorful abstract oil painting for modern interiors.' },
  { title: 'Classic sculpture',      description: 'A hand-finished modern sculpture in resin and stone.' },
  { title: 'Contemporary canvas',    description: 'A vibrant canvas print that brightens any room.' },
  { title: 'Minimalist art print',   description: 'A simple, elegant print that works in every home.' }
];

function truncate(value, max) {
  const s = String(value ?? '').trim();
  return s.length > max ? s.slice(0, max) + '...' : s;
}

async function callWaf(payload, source) {
  const res = await fetch(`${WAF_URL}/api/waf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ payload, source })
  });
  return res.json();
}

function sendNotify(WAF_URL, data) {
  fetch(`${WAF_URL}/api/notify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  }).catch(() => {});
}

export default async function handler(req, res) {
  // Support GET ?q=... (sidebar nav) AND POST { searchFor }
  let rawTerm = '';
  if (req.method === 'GET') {
    rawTerm = req.query?.q ?? req.query?.searchFor ?? '';
  } else if (req.method === 'POST') {
    const body = await parseJsonBody(req);
    rawTerm = body?.searchFor ?? body?.q ?? '';
  } else {
    return res.status(405).json({ error: 'Only GET and POST are allowed.' });
  }

  const searchTerm = String(rawTerm).trim();

  // --- CALL AI WAF ---
  try {
    const wafResult = await callWaf(searchTerm, 'search');

    if (wafResult.block === true) {
      console.warn('[WAF][BLOCK][ai] search', {
        attack_type: wafResult.attack_type,
        confidence: wafResult.confidence,
        payload: truncate(searchTerm, 120)
      });

      // Also notify the admin dashboard
      sendNotify(WAF_URL, {
        attack_type: wafResult.attack_type,
        confidence:  wafResult.confidence,
        explanation: wafResult.explanation,
        payload:     searchTerm,
        source:      'search-endpoint'
      });

      return res.status(200).json({
        blocked:     true,
        error:       '\uD83D\uDEA8 Attack Blocked by AI Firewall',
        attack_type: wafResult.attack_type,
        confidence:  wafResult.confidence,
        explanation: wafResult.explanation
      });
    }
  } catch (err) {
    // WAF unreachable — fall back to local signature rules
    console.error('WAF unreachable, using local fallback:', err?.message);
    const local = inspectInput(searchTerm);
    if (local.blocked === true) {
      console.warn('[WAF][BLOCK][fallback] search', { payload: truncate(searchTerm, 120) });
      return res.status(200).json({
        blocked:     true,
        error:       '\uD83D\uDEA8 Attack Blocked by Firewall (local fallback)',
        attack_type: 'XSS / Injection',
        confidence:  1,
        explanation: local.reason || 'Blocked by signature-based rules.'
      });
    }
  }

  // --- NORMAL SEARCH ---
  const results = sampleProducts.filter(item => {
    const lower = searchTerm.toLowerCase();
    return item.title.toLowerCase().includes(lower) ||
           item.description.toLowerCase().includes(lower);
  });

  return res.status(200).json({
    searchTerm,
    results: results.length
      ? results
      : [{ title: 'No matches found', description: `No results for "${searchTerm}".` }]
  });
}
