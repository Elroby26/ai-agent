/* providers.js: how the app talks to each model provider.
   Every function here performs a real network request. Nothing is simulated. */
(function (global) {
  'use strict';

  var ANTHROPIC_VERSION = '2023-06-01';

  function trimBase(u) {
    return String(u || '').trim().replace(/\/+$/, '');
  }

  async function readBody(res) {
    var raw = '';
    try { raw = await res.text(); } catch (e) { return null; }
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return raw; }
  }

  function providerMessage(data) {
    if (!data) return '';
    if (typeof data === 'string') return data.slice(0, 600);
    if (data.error) {
      if (typeof data.error === 'string') return data.error;
      if (data.error.message) return String(data.error.message);
      return JSON.stringify(data.error).slice(0, 600);
    }
    if (data.message) return String(data.message);
    if (data.detail) return String(data.detail).slice(0, 600);
    return '';
  }

  function fail(status, data, fallback) {
    var e = new Error(providerMessage(data) || fallback || ('HTTP ' + status));
    e.status = status;
    e.payload = data;
    e.fromProvider = true;
    return e;
  }


  function hostOf(u) {
    try { return new URL(u).host; } catch (e) { return ''; }
  }

  /* A named provider's key only ever goes to that provider's own host. */
  function keyAllowed(hosts, base) {
    if (!hosts || !hosts.length) return true;
    var h = hostOf(base);
    return hosts.indexOf(h) !== -1;
  }

  /* Collapse consecutive turns of the same role and drop empties.
     Chat APIs require an alternating transcript that starts with the user. */
  function normalizeMessages(messages) {
    var out = [];
    (messages || []).forEach(function (m) {
      var text = (m && m.text ? String(m.text) : '').trim();
      var images = (m && m.images && m.images.length) ? m.images : null;
      if (!text && !images) return;
      var role = m.role === 'assistant' ? 'assistant' : 'user';
      var last = out[out.length - 1];
      if (last && last.role === role) {
        if (text) last.text = last.text ? last.text + '\n\n' + text : text;
        if (images) last.images = (last.images || []).concat(images);
      } else {
        var entry = { role: role, text: text };
        if (images) entry.images = images.slice();
        out.push(entry);
      }
    });
    while (out.length && out[0].role !== 'user') out.shift();
    return out;
  }

  function usageNumbers(input, output) {
    var i = typeof input === 'number' ? input : null;
    var o = typeof output === 'number' ? output : null;
    return { input: i, output: o, total: (i === null && o === null) ? null : (i || 0) + (o || 0) };
  }


  /* Read an SSE stream and hand each text delta to onDelta. Returns the joined text. */
  async function readSSE(res, onDelta, pick) {
    var reader = res.body && res.body.getReader ? res.body.getReader() : null;
    if (!reader) throw new Error('no stream body');
    var decoder = new TextDecoder('utf-8');
    var buf = '';
    var out = '';
    var meta = { usage: null, model: null, finish: null };
    for (;;) {
      var step = await reader.read();
      if (step.done) break;
      buf += decoder.decode(step.value, { stream: true });
      var idx;
      while ((idx = buf.indexOf('\n\n')) !== -1) {
        var chunk = buf.slice(0, idx);
        buf = buf.slice(idx + 2);
        chunk.split('\n').forEach(function (line) {
          if (line.indexOf('data:') !== 0) return;
          var payload = line.slice(5).trim();
          if (!payload || payload === '[DONE]') return;
          var obj;
          try { obj = JSON.parse(payload); } catch (e) { return; }
          var piece = pick(obj, meta);
          if (piece) { out += piece; if (onDelta) onDelta(piece, out); }
        });
      }
    }
    return { text: out, usage: meta.usage, model: meta.model, finish: meta.finish };
  }


  function splitDataUrl(dataUrl) {
    var m = /^data:([^;]+);base64,(.*)$/.exec(String(dataUrl || ''));
    if (!m) return null;
    return { mime: m[1], data: m[2] };
  }

  function openaiContent(m) {
    var text = m && m.text ? String(m.text) : '';
    var imgs = (m && m.images) || [];
    if (!imgs.length) return text;
    var parts = [];
    if (text) parts.push({ type: 'text', text: text });
    imgs.forEach(function (img) {
      if (img && img.dataUrl) parts.push({ type: 'image_url', image_url: { url: img.dataUrl } });
    });
    return parts.length ? parts : text;
  }

  function anthropicContent(m) {
    var text = m && m.text ? String(m.text) : '';
    var imgs = (m && m.images) || [];
    if (!imgs.length) return text;
    var parts = [];
    imgs.forEach(function (img) {
      var d = splitDataUrl(img && img.dataUrl);
      if (d) parts.push({ type: 'image', source: { type: 'base64', media_type: d.mime, data: d.data } });
    });
    if (text) parts.push({ type: 'text', text: text });
    return parts.length ? parts : text;
  }

  function geminiParts(m) {
    var text = m && m.text ? String(m.text) : '';
    var imgs = (m && m.images) || [];
    var parts = [];
    imgs.forEach(function (img) {
      var d = splitDataUrl(img && img.dataUrl);
      if (d) parts.push({ inline_data: { mime_type: d.mime, data: d.data } });
    });
    if (text) parts.push({ text: text });
    return parts.length ? parts : [{ text: '' }];
  }

  /* ---------------------------------------------------------------- OpenAI shape */
  function openaiBody(model, system, messages) {
    var body = { model: model, messages: [] };
    if (system) body.messages.push({ role: 'system', content: system });
    (messages || []).forEach(function (m) {
      body.messages.push({ role: m.role, content: openaiContent(m) });
    });
    return body;
  }

  function readOpenAI(data, fallbackModel) {
    var choice = data && data.choices && data.choices[0];
    var text = choice && choice.message && choice.message.content;
    if (Array.isArray(text)) {
      text = text.map(function (p) { return p && p.text ? p.text : ''; }).join('');
    }
    var u = (data && data.usage) || {};
    return {
      text: text || '',
      model: (data && data.model) || fallbackModel,
      usage: usageNumbers(u.prompt_tokens, u.completion_tokens),
      finish: choice && choice.finish_reason
    };
  }

  async function openaiChat(o, opts) {
    var base = trimBase(o.baseUrl || opts.base);
    if (!base) throw new Error('No base URL set');
    var headers = { 'Content-Type': 'application/json' };
    if (o.key && keyAllowed(opts.keyHosts, base)) headers.Authorization = 'Bearer ' + o.key;
    if (opts.extraHeaders) {
      Object.keys(opts.extraHeaders).forEach(function (k) { headers[k] = opts.extraHeaders[k]; });
    }
    var res = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(openaiBody(o.model, o.system, o.messages)),
      signal: o.signal
    });
    var data = await readBody(res);
    if (!res.ok) throw fail(res.status, data, opts.label + ' request failed');
    return readOpenAI(data, o.model);
  }

  async function openaiModels(o, opts) {
    var base = trimBase(o.baseUrl || opts.base);
    if (!base) return [];
    var headers = {};
    if (o.key && keyAllowed(opts.keyHosts, base)) headers.Authorization = 'Bearer ' + o.key;
    var res = await fetch(base + '/models', { headers: headers });
    var data = await readBody(res);
    if (!res.ok) throw fail(res.status, data, opts.label + ' rejected the key');
    var list = (data && (data.data || data.models)) || [];
    return list.map(function (m) { return m.id || m.name; }).filter(Boolean);
  }


  async function openaiChatStream(o, opts, onDelta) {
    var base = trimBase(o.baseUrl || opts.base);
    if (!base) throw new Error('No base URL set');
    var headers = { 'Content-Type': 'application/json' };
    if (o.key && keyAllowed(opts.keyHosts, base)) headers.Authorization = 'Bearer ' + o.key;
    if (opts.extraHeaders) {
      Object.keys(opts.extraHeaders).forEach(function (k) { headers[k] = opts.extraHeaders[k]; });
    }
    var body = openaiBody(o.model, o.system, o.messages);
    body.stream = true;
    body.stream_options = { include_usage: true };
    var res = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(body),
      signal: o.signal
    });
    var type = (res.headers && res.headers.get && res.headers.get('content-type')) || '';
    if (!res.ok) {
      var errBody = await readBody(res);
      throw fail(res.status, errBody, opts.label + ' request failed');
    }
    if (type.indexOf('event-stream') === -1) {
      var whole = await readBody(res);
      var out = readOpenAI(whole, o.model);
      if (out.text && onDelta) onDelta(out.text, out.text);
      return out;
    }
    var r = await readSSE(res, onDelta, function (obj, meta) {
      if (obj.usage) meta.usage = usageNumbers(obj.usage.prompt_tokens, obj.usage.completion_tokens);
      if (obj.model) meta.model = obj.model;
      var ch = obj.choices && obj.choices[0];
      if (ch && ch.finish_reason) meta.finish = ch.finish_reason;
      var d = ch && ch.delta && ch.delta.content;
      if (Array.isArray(d)) return d.map(function (p) { return p && p.text ? p.text : ''; }).join('');
      return d || '';
    });
    return { text: r.text, model: r.model || o.model, usage: r.usage, finish: r.finish };
  }

  /* ------------------------------------------------------------------ registry */
  /* Each entry: label, base URL, key page, fallback model list, and how the
     provider behaves when called from a browser page (checked with real requests). */
  var COMPATIBLE = [
    {
      id: 'groq', label: 'Groq',
      base: 'https://api.groq.com/openai/v1',
      vision: 'model',
      keyHosts: ['api.groq.com'],
      keyUrl: 'https://console.groq.com/keys', keyPlaceholder: 'gsk_...',
      fallback: ['llama-3.1-8b-instant', 'llama-3.3-70b-versatile', 'openai/gpt-oss-120b'],
      cors: 'ok'
    },
    {
      id: 'mistral', label: 'Mistral',
      base: 'https://api.mistral.ai/v1',
      vision: 'model',
      keyHosts: ['api.mistral.ai'],
      keyUrl: 'https://console.mistral.ai/api-keys', keyPlaceholder: '...',
      fallback: [],
      cors: 'ok'
    },
    {
      id: 'deepseek', label: 'DeepSeek',
      base: 'https://api.deepseek.com/v1',
      vision: 'model',
      keyHosts: ['api.deepseek.com'],
      keyUrl: 'https://platform.deepseek.com/api_keys', keyPlaceholder: 'sk-...',
      fallback: ['deepseek-flash', 'deepseek-v4-pro'],
      cors: 'ok'
    },
    {
      id: 'xai', label: 'xAI (Grok)',
      base: 'https://api.x.ai/v1',
      vision: 'yes',
      keyHosts: ['api.x.ai'],
      keyUrl: 'https://console.x.ai', keyPlaceholder: 'xai-...',
      fallback: ['grok-4.7'],
      cors: 'ok'
    },
    {
      id: 'openrouter', label: 'OpenRouter',
      base: 'https://openrouter.ai/api/v1',
      vision: 'model',
      keyHosts: ['openrouter.ai'],
      keyUrl: 'https://openrouter.ai/keys', keyPlaceholder: 'sk-or-...',
      fallback: ['openai/gpt-6.3-astra', 'meta/muse-ember-1.1:free', 'nvidia/nemotron-3.5-super-vl:free'],
      cors: 'ok',
      publicModels: true,
      extraHeaders: { 'HTTP-Referer': 'https://elroby26.github.io/ai-agent/', 'X-Title': 'Model Agent' }
    },
    {
      id: 'together', label: 'Together',
      base: 'https://api.together.xyz/v1',
      vision: 'model',
      keyHosts: ['api.together.xyz'],
      keyUrl: 'https://api.together.ai/settings/api-keys', keyPlaceholder: '...',
      fallback: ['deepseek-ai/DeepSeek-V4.1-Flash', 'deepseek-ai/DeepSeek-V4.1-Flash-1017'],
      cors: 'ok'
    },
    {
      id: 'cerebras', label: 'Cerebras',
      base: 'https://api.cerebras.ai/v1',
      vision: 'no',
      keyHosts: ['api.cerebras.ai'],
      keyUrl: 'https://cloud.cerebras.ai', keyPlaceholder: 'csk-...',
      fallback: ['gpt-oss-120b', 'qwen-3.8-27b', 'inkling-2-small'],
      cors: 'ok'
    },
    {
      id: 'ollama', label: 'Ollama (local)',
      base: 'http://localhost:11434/v1',
      vision: 'model',
      keyHosts: ['localhost:11434', '127.0.0.1:11434'],
      keyUrl: 'https://ollama.com/download', keyPlaceholder: '',
      fallback: [],
      cors: 'local',
      keyOptional: true,
      baseEditable: true
    }
  ];

  var PROVIDERS = {};

  COMPATIBLE.forEach(function (c) {
    PROVIDERS[c.id] = {
      id: c.id,
      label: c.label,
      kind: 'openai',
      baseUrl: c.base,
      keyUrl: c.keyUrl,
      keyPlaceholder: c.keyPlaceholder || '',
      keyOptional: !!c.keyOptional,
      fallback: c.fallback || [],
      cors: c.cors || 'unknown',
      publicModels: !!c.publicModels,
      baseEditable: !!c.baseEditable,
      vision: c.vision || 'unknown',
      modelsHost: (function () { try { return new URL(c.base).host; } catch (e) { return c.base; } })(),
      listModels: function (key, baseUrl) {
        return openaiModels({ key: key, baseUrl: baseUrl }, { base: c.base, label: c.label, keyHosts: c.keyHosts });
      },
      chat: function (o) {
        return openaiChat(o, { base: c.base, label: c.label, extraHeaders: c.extraHeaders, keyHosts: c.keyHosts });
      },
      chatStream: function (o, onDelta) {
        return openaiChatStream(o, { base: c.base, label: c.label, extraHeaders: c.extraHeaders, keyHosts: c.keyHosts }, onDelta);
      }
    };
  });

  /* OpenAI itself: browser calls are blocked by CORS on the POST response. */
  PROVIDERS.openai = {
    id: 'openai',
    label: 'OpenAI',
    kind: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    keyUrl: 'https://platform.openai.com/api-keys',
    keyPlaceholder: 'sk-...',
    fallback: ['gpt-6.3-astra', 'gpt-6.2-sol', 'gpt-6.2-astra', 'gpt-6.1-terra'],
    cors: 'blocked',
    modelsHost: 'api.openai.com',
    async listModels(key) {
      var res = await fetch('https://api.openai.com/v1/models', { headers: { Authorization: 'Bearer ' + key } });
      var data = await readBody(res);
      if (!res.ok) throw fail(res.status, data, 'OpenAI rejected the key');
      return ((data && data.data) || []).map(function (m) { return m.id; })
        .filter(function (id) { return /^(gpt-|o[1-9]|chatgpt-)/.test(id); });
    },
    keyHosts: ['api.openai.com'],
    vision: 'yes',
    chat: function (o) {
      return openaiChat(o, { base: 'https://api.openai.com/v1', label: 'OpenAI', keyHosts: ['api.openai.com'] });
    },
    chatStream: function (o, onDelta) {
      return openaiChatStream(o, { base: 'https://api.openai.com/v1', label: 'OpenAI', keyHosts: ['api.openai.com'] }, onDelta);
    }
  };

  PROVIDERS.anthropic = {
    id: 'anthropic',
    label: 'Anthropic (Claude)',
    kind: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    keyUrl: 'https://console.anthropic.com/settings/keys',
    keyPlaceholder: 'sk-ant-...',
    vision: 'yes',
    fallback: ['claude-sonnet-5-5', 'claude-opus-5-5', 'claude-haiku-5-5', 'claude-fable-5-2'],
    cors: 'ok',
    modelsHost: 'api.anthropic.com',
    headers(key, base) {
      var h = {
        'content-type': 'application/json',
        'anthropic-version': ANTHROPIC_VERSION,
        'anthropic-dangerous-direct-browser-access': 'true'
      };
      if (key && keyAllowed(['api.anthropic.com'], base || 'https://api.anthropic.com/v1')) h['x-api-key'] = key;
      return h;
    },
    async listModels(key, baseUrl) {
      var base = trimBase(baseUrl) || 'https://api.anthropic.com/v1';
      var res = await fetch(base + '/models?limit=100', { headers: this.headers(key, base) });
      var data = await readBody(res);
      if (!res.ok) throw fail(res.status, data, 'Anthropic rejected the key');
      return ((data && data.data) || []).map(function (m) { return m.id; });
    },
    async chat(o) {
      var base = trimBase(o.baseUrl) || 'https://api.anthropic.com/v1';
      var body = {
        model: o.model,
        max_tokens: 4096,
        messages: o.messages.map(function (m) { return { role: m.role, content: anthropicContent(m) }; })
      };
      if (o.system) body.system = o.system;
      var res = await fetch(base + '/messages', {
        method: 'POST',
        headers: PROVIDERS.anthropic.headers(o.key, base),
        body: JSON.stringify(body),
        signal: o.signal
      });
      var data = await readBody(res);
      if (!res.ok) throw fail(res.status, data, 'Anthropic request failed');
      var text = ((data && data.content) || [])
        .filter(function (c) { return c.type === 'text'; })
        .map(function (c) { return c.text; })
        .join('\n');
      var u = (data && data.usage) || {};
      return { text: text, model: (data && data.model) || o.model, usage: usageNumbers(u.input_tokens, u.output_tokens), finish: data && data.stop_reason };
    },
    async chatStream(o, onDelta) {
      var base = trimBase(o.baseUrl) || 'https://api.anthropic.com/v1';
      var body = {
        model: o.model,
        max_tokens: 4096,
        stream: true,
        messages: o.messages.map(function (m) { return { role: m.role, content: anthropicContent(m) }; })
      };
      if (o.system) body.system = o.system;
      var res = await fetch(base + '/messages', {
        method: 'POST',
        headers: PROVIDERS.anthropic.headers(o.key),
        body: JSON.stringify(body),
        signal: o.signal
      });
      var type = (res.headers && res.headers.get && res.headers.get('content-type')) || '';
      if (!res.ok) {
        var errBody = await readBody(res);
        throw fail(res.status, errBody, 'Anthropic request failed');
      }
      if (type.indexOf('event-stream') === -1) {
        var whole = await readBody(res);
        var t2 = ((whole && whole.content) || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('\n');
        if (t2 && onDelta) onDelta(t2, t2);
        var u2 = (whole && whole.usage) || {};
        return { text: t2, model: (whole && whole.model) || o.model, usage: usageNumbers(u2.input_tokens, u2.output_tokens), finish: whole && whole.stop_reason };
      }
      var inputTokens = null;
      var outputTokens = null;
      var modelName = o.model;
      var finish = null;
      var r = await readSSE(res, onDelta, function (obj, meta) {
        if (obj.type === 'message_start' && obj.message) {
          if (obj.message.usage) inputTokens = obj.message.usage.input_tokens;
          if (obj.message.model) modelName = obj.message.model;
        }
        if (obj.type === 'content_block_delta' && obj.delta && obj.delta.type === 'text_delta') return obj.delta.text || '';
        if (obj.type === 'message_delta') {
          if (obj.usage && typeof obj.usage.output_tokens === 'number') outputTokens = obj.usage.output_tokens;
          if (obj.delta && obj.delta.stop_reason) finish = obj.delta.stop_reason;
        }
        return '';
      });
      return { text: r.text, model: modelName, usage: usageNumbers(inputTokens, outputTokens), finish: finish };
    }
  };

  PROVIDERS.gemini = {
    id: 'gemini',
    label: 'Google Gemini',
    kind: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    keyUrl: 'https://aistudio.google.com/apikey',
    keyPlaceholder: 'AIza...',
    vision: 'yes',
    fallback: ['gemini-4-carbon', 'gemini-4-neon', 'gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-2.5-pro'],
    cors: 'ok',
    modelsHost: 'generativelanguage.googleapis.com',
    async listModels(key, baseUrl) {
      var base = trimBase(baseUrl) || 'https://generativelanguage.googleapis.com/v1beta';
      var gq = keyAllowed(['generativelanguage.googleapis.com'], base) ? ('&key=' + encodeURIComponent(key)) : '';
      var res = await fetch(base + '/models?pageSize=1000' + gq);
      var data = await readBody(res);
      if (!res.ok) throw fail(res.status, data, 'Gemini rejected the key');
      return ((data && data.models) || [])
        .filter(function (m) { return (m.supportedGenerationMethods || []).indexOf('generateContent') !== -1; })
        .map(function (m) { return String(m.name || '').replace(/^models\//, ''); });
    },
    async chat(o) {
      var base = trimBase(o.baseUrl) || 'https://generativelanguage.googleapis.com/v1beta';
      var body = {
        contents: o.messages.map(function (m) {
          return { role: m.role === 'assistant' ? 'model' : 'user', parts: geminiParts(m) };
        })
      };
      if (o.system) body.systemInstruction = { parts: [{ text: o.system }] };
      var q = keyAllowed(['generativelanguage.googleapis.com'], base) ? ('?key=' + encodeURIComponent(o.key)) : '';
      var url = base + '/models/' + encodeURIComponent(o.model) + ':generateContent' + q;
      var res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: o.signal
      });
      var data = await readBody(res);
      if (!res.ok) throw fail(res.status, data, 'Gemini request failed');
      var cand = data && data.candidates && data.candidates[0];
      var blocked = data && data.promptFeedback && data.promptFeedback.blockReason;
      if (!cand && blocked) throw fail(200, { error: { message: 'Blocked by Gemini safety filter: ' + blocked } }, 'Blocked');
      var text = '';
      if (cand && cand.content && cand.content.parts) {
        text = cand.content.parts.map(function (p) { return p && p.text ? p.text : ''; }).join('');
      }
      var u = (data && data.usageMetadata) || {};
      return { text: text, model: o.model, usage: usageNumbers(u.promptTokenCount, u.candidatesTokenCount), finish: cand && cand.finishReason };
    },
    async chatStream(o, onDelta) {
      var base = trimBase(o.baseUrl) || 'https://generativelanguage.googleapis.com/v1beta';
      var body = {
        contents: o.messages.map(function (m) {
          return { role: m.role === 'assistant' ? 'model' : 'user', parts: geminiParts(m) };
        })
      };
      if (o.system) body.systemInstruction = { parts: [{ text: o.system }] };
      var q2 = keyAllowed(['generativelanguage.googleapis.com'], base) ? ('&key=' + encodeURIComponent(o.key)) : '';
      var url = base + '/models/' + encodeURIComponent(o.model) + ':streamGenerateContent?alt=sse' + q2;
      var res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: o.signal
      });
      var type = (res.headers && res.headers.get && res.headers.get('content-type')) || '';
      if (!res.ok) {
        var errBody = await readBody(res);
        throw fail(res.status, errBody, 'Gemini request failed');
      }
      if (type.indexOf('event-stream') === -1) {
        var whole = await readBody(res);
        var cand0 = whole && whole.candidates && whole.candidates[0];
        var t3 = cand0 && cand0.content && cand0.content.parts ? cand0.content.parts.map(function (p) { return p && p.text ? p.text : ''; }).join('') : '';
        if (t3 && onDelta) onDelta(t3, t3);
        var u3 = (whole && whole.usageMetadata) || {};
        return { text: t3, model: o.model, usage: usageNumbers(u3.promptTokenCount, u3.candidatesTokenCount), finish: cand0 && cand0.finishReason };
      }
      var usage = null;
      var finish = null;
      var r = await readSSE(res, onDelta, function (obj, meta) {
        if (obj.usageMetadata) usage = usageNumbers(obj.usageMetadata.promptTokenCount, obj.usageMetadata.candidatesTokenCount);
        var c = obj.candidates && obj.candidates[0];
        if (c && c.finishReason) finish = c.finishReason;
        if (c && c.content && c.content.parts) {
          return c.content.parts.map(function (p) { return p && p.text ? p.text : ''; }).join('');
        }
        return '';
      });
      return { text: r.text, model: o.model, usage: usage, finish: finish };
    }
  };

  PROVIDERS.custom = {
    id: 'custom',
    label: 'Custom (OpenAI-compatible)',
    kind: 'openai',
    baseUrl: '',
    keyUrl: 'https://openrouter.ai/keys',
    keyPlaceholder: 'optional',
    keyOptional: true,
    fallback: [],
    cors: 'unknown',
    baseEditable: true,
    modelsHost: '',
    keyHosts: [],
    vision: 'unknown',
    listModels: function (key, baseUrl) {
      return openaiModels({ key: key, baseUrl: baseUrl }, { base: '', label: 'Server', keyHosts: [] });
    },
    chat: function (o) {
      return openaiChat(o, { base: '', label: 'Server', keyHosts: [] });
    },
    chatStream: function (o, onDelta) {
      return openaiChatStream(o, { base: '', label: 'Server', keyHosts: [] }, onDelta);
    }
  };

  var ORDER = ['openai', 'anthropic', 'gemini', 'groq', 'mistral', 'deepseek', 'xai',
    'openrouter', 'together', 'cerebras', 'ollama', 'custom'];

  global.MA = {
    PROVIDERS: PROVIDERS,
    PROVIDER_ORDER: ORDER,
    normalizeMessages: normalizeMessages,
    trimBase: trimBase,
    providerMessage: providerMessage
  };
})(window);
