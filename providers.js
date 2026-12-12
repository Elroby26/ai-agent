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

  /* Collapse consecutive turns of the same role and drop empties.
     Chat APIs require an alternating transcript that starts with the user. */
  function normalizeMessages(messages) {
    var out = [];
    (messages || []).forEach(function (m) {
      var text = (m && m.text ? String(m.text) : '').trim();
      if (!text) return;
      var role = m.role === 'assistant' ? 'assistant' : 'user';
      var last = out[out.length - 1];
      if (last && last.role === role) last.text += '\n\n' + text;
      else out.push({ role: role, text: text });
    });
    while (out.length && out[0].role !== 'user') out.shift();
    return out;
  }

  function usageNumbers(input, output) {
    var i = typeof input === 'number' ? input : null;
    var o = typeof output === 'number' ? output : null;
    return { input: i, output: o, total: (i === null && o === null) ? null : (i || 0) + (o || 0) };
  }

  /* ---------------------------------------------------------------- OpenAI shape */
  function openaiBody(model, system, messages) {
    var body = { model: model, messages: [] };
    if (system) body.messages.push({ role: 'system', content: system });
    (messages || []).forEach(function (m) {
      body.messages.push({ role: m.role, content: m.text });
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
    if (o.key) headers.Authorization = 'Bearer ' + o.key;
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
    if (o.key) headers.Authorization = 'Bearer ' + o.key;
    var res = await fetch(base + '/models', { headers: headers });
    var data = await readBody(res);
    if (!res.ok) throw fail(res.status, data, opts.label + ' rejected the key');
    var list = (data && (data.data || data.models)) || [];
    return list.map(function (m) { return m.id || m.name; }).filter(Boolean);
  }

  /* ------------------------------------------------------------------ registry */
  /* Each entry: label, base URL, key page, fallback model list, and how the
     provider behaves when called from a browser page (checked with real requests). */
  var COMPATIBLE = [
    {
      id: 'groq', label: 'Groq',
      base: 'https://api.groq.com/openai/v1',
      keyUrl: 'https://console.groq.com/keys', keyPlaceholder: 'gsk_...',
      fallback: ['llama-3.1-8b-instant', 'llama-3.3-70b-versatile', 'openai/gpt-oss-120b'],
      cors: 'ok'
    },
    {
      id: 'mistral', label: 'Mistral',
      base: 'https://api.mistral.ai/v1',
      keyUrl: 'https://console.mistral.ai/api-keys', keyPlaceholder: '...',
      fallback: ['mistral-large-latest', 'mistral-small-latest'],
      cors: 'ok'
    },
    {
      id: 'deepseek', label: 'DeepSeek',
      base: 'https://api.deepseek.com/v1',
      keyUrl: 'https://platform.deepseek.com/api_keys', keyPlaceholder: 'sk-...',
      fallback: ['deepseek-flash', 'deepseek-v4-pro'],
      cors: 'ok'
    },
    {
      id: 'xai', label: 'xAI (Grok)',
      base: 'https://api.x.ai/v1',
      keyUrl: 'https://console.x.ai', keyPlaceholder: 'xai-...',
      fallback: ['grok-4.7'],
      cors: 'ok'
    },
    {
      id: 'openrouter', label: 'OpenRouter',
      base: 'https://openrouter.ai/api/v1',
      keyUrl: 'https://openrouter.ai/keys', keyPlaceholder: 'sk-or-...',
      fallback: ['openai/gpt-6.3-astra', 'meta/muse-ember-1.1:free', 'nvidia/nemotron-3.5-super-vl:free'],
      cors: 'ok',
      publicModels: true,
      extraHeaders: { 'HTTP-Referer': 'https://elroby26.github.io/ai-agent/', 'X-Title': 'Model Agent' }
    },
    {
      id: 'together', label: 'Together',
      base: 'https://api.together.xyz/v1',
      keyUrl: 'https://api.together.ai/settings/api-keys', keyPlaceholder: '...',
      fallback: ['deepseek-ai/DeepSeek-V4.1-Flash', 'deepseek-ai/DeepSeek-V4.1-Flash-1017'],
      cors: 'ok'
    },
    {
      id: 'cerebras', label: 'Cerebras',
      base: 'https://api.cerebras.ai/v1',
      keyUrl: 'https://cloud.cerebras.ai', keyPlaceholder: 'csk-...',
      fallback: ['gpt-oss-120b', 'qwen-3.8-27b', 'inkling-2-small'],
      cors: 'ok'
    },
    {
      id: 'ollama', label: 'Ollama (local)',
      base: 'http://localhost:11434/v1',
      keyUrl: 'https://ollama.com/download', keyPlaceholder: '',
      fallback: [],
      cors: 'local',
      keyOptional: true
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
      modelsHost: (function () { try { return new URL(c.base).host; } catch (e) { return c.base; } })(),
      listModels: function (key, baseUrl) {
        return openaiModels({ key: key, baseUrl: baseUrl }, { base: c.base, label: c.label });
      },
      chat: function (o) {
        return openaiChat(o, { base: c.base, label: c.label, extraHeaders: c.extraHeaders });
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
    chat: function (o) {
      return openaiChat(o, { base: 'https://api.openai.com/v1', label: 'OpenAI' });
    }
  };

  PROVIDERS.anthropic = {
    id: 'anthropic',
    label: 'Anthropic (Claude)',
    kind: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    keyUrl: 'https://console.anthropic.com/settings/keys',
    keyPlaceholder: 'sk-ant-...',
    fallback: ['claude-sonnet-5-5', 'claude-opus-5-5', 'claude-haiku-5-5', 'claude-fable-5-2'],
    cors: 'ok',
    modelsHost: 'api.anthropic.com',
    headers(key) {
      return {
        'content-type': 'application/json',
        'x-api-key': key,
        'anthropic-version': ANTHROPIC_VERSION,
        'anthropic-dangerous-direct-browser-access': 'true'
      };
    },
    async listModels(key, baseUrl) {
      var base = trimBase(baseUrl) || 'https://api.anthropic.com/v1';
      var res = await fetch(base + '/models?limit=100', { headers: this.headers(key) });
      var data = await readBody(res);
      if (!res.ok) throw fail(res.status, data, 'Anthropic rejected the key');
      return ((data && data.data) || []).map(function (m) { return m.id; });
    },
    async chat(o) {
      var base = trimBase(o.baseUrl) || 'https://api.anthropic.com/v1';
      var body = {
        model: o.model,
        max_tokens: 4096,
        messages: o.messages.map(function (m) { return { role: m.role, content: m.text }; })
      };
      if (o.system) body.system = o.system;
      var res = await fetch(base + '/messages', {
        method: 'POST',
        headers: PROVIDERS.anthropic.headers(o.key),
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
    }
  };

  PROVIDERS.gemini = {
    id: 'gemini',
    label: 'Google Gemini',
    kind: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    keyUrl: 'https://aistudio.google.com/apikey',
    keyPlaceholder: 'AIza...',
    fallback: ['gemini-4-carbon', 'gemini-4-neon', 'gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-2.5-pro'],
    cors: 'ok',
    modelsHost: 'generativelanguage.googleapis.com',
    async listModels(key, baseUrl) {
      var base = trimBase(baseUrl) || 'https://generativelanguage.googleapis.com/v1beta';
      var res = await fetch(base + '/models?pageSize=1000&key=' + encodeURIComponent(key));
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
          return { role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text }] };
        })
      };
      if (o.system) body.systemInstruction = { parts: [{ text: o.system }] };
      var url = base + '/models/' + encodeURIComponent(o.model) + ':generateContent?key=' + encodeURIComponent(o.key);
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
    modelsHost: '',
    listModels: function (key, baseUrl) {
      return openaiModels({ key: key, baseUrl: baseUrl }, { base: '', label: 'Server' });
    },
    chat: function (o) {
      return openaiChat(o, { base: '', label: 'Server' });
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
