/* providers.js — how the app talks to each model provider.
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
    return {
      input: i,
      output: o,
      total: (i === null && o === null) ? null : (i || 0) + (o || 0)
    };
  }

  var PROVIDERS = {
    openai: {
      id: 'openai',
      label: 'OpenAI',
      keyUrl: 'https://platform.openai.com/api-keys',
      keyPlaceholder: 'sk-...',
      modelsHost: 'api.openai.com',
      async listModels(key) {
        var res = await fetch('https://api.openai.com/v1/models', {
          headers: { Authorization: 'Bearer ' + key }
        });
        var data = await readBody(res);
        if (!res.ok) throw fail(res.status, data, 'OpenAI rejected the key');
        var ids = ((data && data.data) || []).map(function (m) { return m.id; })
          .filter(function (id) { return /^(gpt-|o[1-9]|chatgpt-)/.test(id); });
        return ids;
      },
      async chat(o) {
        var body = { model: o.model, messages: [] };
        if (o.system) body.messages.push({ role: 'system', content: o.system });
        o.messages.forEach(function (m) {
          body.messages.push({ role: m.role, content: m.text });
        });
        var res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + o.key
          },
          body: JSON.stringify(body),
          signal: o.signal
        });
        var data = await readBody(res);
        if (!res.ok) throw fail(res.status, data, 'OpenAI request failed');
        var choice = data && data.choices && data.choices[0];
        var text = choice && choice.message && choice.message.content;
        if (Array.isArray(text)) {
          text = text.map(function (p) { return p && p.text ? p.text : ''; }).join('');
        }
        var u = (data && data.usage) || {};
        return {
          text: text || '',
          model: (data && data.model) || o.model,
          usage: usageNumbers(u.prompt_tokens, u.completion_tokens),
          finish: choice && choice.finish_reason
        };
      }
    },

    anthropic: {
      id: 'anthropic',
      label: 'Anthropic (Claude)',
      keyUrl: 'https://console.anthropic.com/settings/keys',
      keyPlaceholder: 'sk-ant-...',
      modelsHost: 'api.anthropic.com',
      headers(key) {
        return {
          'content-type': 'application/json',
          'x-api-key': key,
          'anthropic-version': ANTHROPIC_VERSION,
          'anthropic-dangerous-direct-browser-access': 'true'
        };
      },
      async listModels(key) {
        var res = await fetch('https://api.anthropic.com/v1/models?limit=100', {
          headers: this.headers(key)
        });
        var data = await readBody(res);
        if (!res.ok) throw fail(res.status, data, 'Anthropic rejected the key');
        return ((data && data.data) || []).map(function (m) { return m.id; });
      },
      async chat(o) {
        var body = {
          model: o.model,
          max_tokens: 4096,
          messages: o.messages.map(function (m) { return { role: m.role, content: m.text }; })
        };
        if (o.system) body.system = o.system;
        var res = await fetch('https://api.anthropic.com/v1/messages', {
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
        return {
          text: text,
          model: (data && data.model) || o.model,
          usage: usageNumbers(u.input_tokens, u.output_tokens),
          finish: data && data.stop_reason
        };
      }
    },

    gemini: {
      id: 'gemini',
      label: 'Google Gemini',
      keyUrl: 'https://aistudio.google.com/apikey',
      keyPlaceholder: 'AIza...',
      modelsHost: 'generativelanguage.googleapis.com',
      async listModels(key) {
        var res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000&key=' + encodeURIComponent(key));
        var data = await readBody(res);
        if (!res.ok) throw fail(res.status, data, 'Gemini rejected the key');
        return ((data && data.models) || [])
          .filter(function (m) {
            return (m.supportedGenerationMethods || []).indexOf('generateContent') !== -1;
          })
          .map(function (m) { return String(m.name || '').replace(/^models\//, ''); });
      },
      async chat(o) {
        var body = {
          contents: o.messages.map(function (m) {
            return { role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text }] };
          })
        };
        if (o.system) body.systemInstruction = { parts: [{ text: o.system }] };
        var url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
          encodeURIComponent(o.model) + ':generateContent?key=' + encodeURIComponent(o.key);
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
        return {
          text: text,
          model: o.model,
          usage: usageNumbers(u.promptTokenCount, u.candidatesTokenCount),
          finish: cand && cand.finishReason
        };
      }
    },

    custom: {
      id: 'custom',
      label: 'Custom (OpenAI-compatible)',
      keyUrl: 'https://openrouter.ai/keys',
      keyPlaceholder: 'optional',
      modelsHost: 'your own server',
      needsBase: true,
      async listModels(key, baseUrl) {
        var base = trimBase(baseUrl);
        if (!base) return [];
        var headers = {};
        if (key) headers.Authorization = 'Bearer ' + key;
        var res = await fetch(base + '/models', { headers: headers });
        var data = await readBody(res);
        if (!res.ok) throw fail(res.status, data, 'The server rejected the key');
        var list = (data && (data.data || data.models)) || [];
        return list.map(function (m) { return m.id || m.name; }).filter(Boolean);
      },
      async chat(o) {
        var base = trimBase(o.baseUrl);
        if (!base) throw new Error('No base URL set');
        var headers = { 'Content-Type': 'application/json' };
        if (o.key) headers.Authorization = 'Bearer ' + o.key;
        var body = { model: o.model, messages: [] };
        if (o.system) body.messages.push({ role: 'system', content: o.system });
        o.messages.forEach(function (m) {
          body.messages.push({ role: m.role, content: m.text });
        });
        var res = await fetch(base + '/chat/completions', {
          method: 'POST',
          headers: headers,
          body: JSON.stringify(body),
          signal: o.signal
        });
        var data = await readBody(res);
        if (!res.ok) throw fail(res.status, data, 'Request failed');
        var choice = data && data.choices && data.choices[0];
        var text = choice && choice.message && choice.message.content;
        if (Array.isArray(text)) {
          text = text.map(function (p) { return p && p.text ? p.text : ''; }).join('');
        }
        var u = (data && data.usage) || {};
        return {
          text: text || '',
          model: (data && data.model) || o.model,
          usage: usageNumbers(u.prompt_tokens, u.completion_tokens),
          finish: choice && choice.finish_reason
        };
      }
    }
  };

  global.MA = {
    PROVIDERS: PROVIDERS,
    normalizeMessages: normalizeMessages,
    trimBase: trimBase,
    providerMessage: providerMessage
  };
})(window);
