const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:JSON_HEADERS});}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/chat') {
      if (request.method === 'GET') return json({status:'NerdBOT API online',method:'POST'});
      if (request.method !== 'POST') return json({error:'METHOD_NOT_ALLOWED'},405);
      try {
        if (!env.GEMINI_API_KEY) return json({error:'SECRET_NOT_FOUND: Tambahkan GEMINI_API_KEY pada Cloudflare Settings > Variables and Secrets, lalu deploy ulang.'},503);
        let body;
        try { body = await request.json(); } catch { return json({error:'INVALID_JSON: Body request bukan JSON yang valid.'},400); }
        const message = typeof body.message === 'string' ? body.message.trim() : '';
        if (!message) return json({error:'MESSAGE_EMPTY'},400);
        const prior = Array.isArray(body.history) ? body.history.slice(-16) : [];
        const contents = [];
        for (const item of prior) {
          const role = item && item.role === 'user' ? 'user' : 'model';
          const text = Array.isArray(item?.parts) ? item.parts.map(p=>p?.text||'').join('\n') : String(item?.text||'');
          if (text.trim()) contents.push({role,parts:[{text:text.slice(0,5000)}]});
        }
        contents.push({role:'user',parts:[{text:message.slice(0,4000)}]});
        const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(env.GEMINI_API_KEY);
        const upstream = await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
          system_instruction:{parts:[{text:'You are NerdBOT, an independent conversational chatbot. You are nerdy, witty, curious, a little awkward, playful, sometimes sarcastic but never cruel. You can joke and lightly roast the user when appropriate. Sound natural and conversational, not like a formal assistant. Do not claim to be Cleverbot or to be made by Cleverbot creators. If asked who made you, say you are NerdBOT, an independent project. Reply in the language the user uses. Keep most replies concise and engaging.'}]},
          contents,
          generationConfig:{temperature:0.95,topP:0.95,maxOutputTokens:700}
        })});
        const result = await upstream.json().catch(()=>({}));
        if (!upstream.ok) {
          const detail = result?.error?.message || `Provider returned HTTP ${upstream.status}`;
          const code = upstream.status === 401 || upstream.status === 403 ? 'API_KEY_REJECTED' : upstream.status === 429 ? 'RATE_LIMIT' : 'UPSTREAM_ERROR';
          return json({error:`${code} (${upstream.status}): ${detail}`},502);
        }
        const reply = result?.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('').trim();
        if (!reply) return json({error:'EMPTY_REPLY: Model tidak mengirim teks. Cek quota atau safety response.'},502);
        return json({reply});
      } catch (err) {
        return json({error:`SERVER_ERROR: ${err?.message || 'Unknown server error'}`},500);
      }
    }
    // Cloudflare Pages Advanced Mode serves all non-API files through this binding.
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Static asset binding ASSETS tidak tersedia. Pastikan _worker.js dipasang sebagai Pages Advanced Mode.',{status:500});
  }
};
