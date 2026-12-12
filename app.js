/* app.js: وكيل الموديلات
   One chat, several models. Keys stay in this browser. */
(function () {
  'use strict';

  var MA = window.MA;
  var PROVIDERS = MA.PROVIDERS;
  var STORAGE_KEY = 'model-agent.v1';
  var KEYS_KEY = 'model-agent.keys.v1';
  var MAX_COMPARE = 3;
  var PROVIDER_IDS = MA.PROVIDER_ORDER;

  /* ------------------------------------------------------------------ i18n */
  var STR = {
    ar: {
      appName: 'وكيل الموديلات',
      tagline: 'موديلات كتير، شات واحد',
      newChat: '+ محادثة جديدة',
      newChatTitle: 'محادثة جديدة',
      conversations: 'المحادثات',
      emptyConvs: 'لسه مفيش محادثات.',
      clearAll: 'مسح الكل',
      clearAllConfirm: 'هتمسح كل المحادثات من المتصفح. متأكد؟',
      settings: 'الإعدادات',
      compare: 'مقارنة',
      instructions: 'توجيهات',
      send: 'إرسال',
      stop: 'إيقاف',
      placeholder: 'اكتب سؤالك…',
      model: 'الموديل',
      refreshModels: 'تحديث قائمة الموديلات',
      providerCustom: 'مخصص (متوافق مع OpenAI)',
      welcomeTitle: 'شات واحد… كل الموديلات',
      welcomeLead: 'تختار الموديل قبل ما تبعت، وتغيّره في نص المحادثة من غير ما السياق يضيع، أو تشغّل أكتر من موديل على نفس السؤال وتشوف الإجابات جنب بعض.',
      step1: 'هات مفتاح API من مزوّد (تحت فيه اختيارات مجانية).',
      step2: 'حطه في الإعدادات، وبيتخزن في المتصفح ده بس.',
      step3: 'اختار الموديل وابعت. كل إجابة جنبها الموديل والوقت وعدد التوكِنز.',
      freeTag: 'مجاني',
      paidTag: 'مدفوع',
      linkGemini: 'مفتاح Gemini من Google AI Studio',
      linkOpenRouter: 'OpenRouter (موديلات مجانية)',
      linkOpenAI: 'OpenAI',
      linkAnthropic: 'Anthropic',
      noFakeNote: 'مفيش ردود جاهزة: لو مفيش مفتاح، التطبيق بيقولك الناقص ومش بيختلق إجابة.',
      keysNote: 'المفتاح بيفضل في المتصفح ده، وبيتبعت للمزوّد بتاعه بس، مفيش سيرفر في النص. بس خد بالك: كل تطبيقاتك على elroby26.github.io بتشترك في نفس التخزين، فأي صفحة على العنوان ده تقدر تقرا المفتاح لو حصلتلها مشكلة. متحطش مفتاح بتعتمد عليه في حاجة تانية، ولو شاكك ألغيه من عند المزوّد.',
      persistLabel: 'احفظ المفتاح على الجهاز',
      persistHelp: 'من غير ما تعلّم هنا: المفتاح في الذاكرة بس، وبيضيع أول ما تقفل الصفحة أو تعمل تحديث.',
      persistOn: 'محفوظ على الجهاز دلوقتي: هيفضل بعد ما تقفل الصفحة، وأي صفحة على نفس العنوان تقدر تقراه.',
      persistOff: 'في الذاكرة بس دلوقتي: مفيش حاجة مكتوبة على الجهاز.',
      keyClearedOnBaseChange: 'العنوان اتغيّر، فالمفتاح اتمسح. حط مفتاح السيرفر الجديد لو محتاجه.',
      dataNote: 'الرسالة وكل المحادثة بيتبعتوا للمزوّد اللي تختاره. في وضع المقارنة، نفس الرسالة بتتبعت لكل الموديلات المختارة مرة واحدة، وكل مزوّد بيحسب استهلاكه لوحده.',
      hintCost: 'المقارنة بتبعت لكل المزوّدين وكل واحد بيحسب استهلاكه',
      attach: 'أضف صورة',
      attachNone: 'المزوّد ده مش بياخد صور، فمفيش زرار صور هنا.',
      attachMaybe: 'الصور بتتبعت للموديل، ولو الموديل مش بيدعم الصور المزوّد هيرفض الطلب.',
      imageOnly: 'صور بس (JPG أو PNG). الصورة بتتصغّر قبل الإرسال.',
      tooManyImages: 'الحد أربع صور في الرسالة الواحدة.',
      imageFailed: 'الصورة دي مش اتقريت.',
      imageTooBig: 'الصورة كبيرة أوي حتى بعد التصغير.',
      imagesNotSaved: 'الصور مش بتتحفظ على الجهاز: بتروح مع الرسالة في الجلسة دي بس.',
      imageDropped: 'صورة (مش محفوظة)',
      cmpTitle: 'المقارنات المحفوظة',
      cmpHead: 'المقارنات',
      cmpBtn: 'المقارنات المحفوظة',
      cmpNote: 'كل مقارنة بتتحفظ على الجهاز ده لوحدها: السؤال، الموديلات، إجاباتها، الوقت والتوكنز. مفيش مفاتيح بتتحفظ معاها.',
      cmpEmpty: 'لسه مفيش مقارنات محفوظة. شغّل مقارنة وهتتحفظ لوحدها.',
      cmpClear: 'امسح كل المقارنات',
      cmpClearConfirm: 'هتمسح كل المقارنات المحفوظة. متأكد؟',
      cmpModels: '{n} موديل',
      cmpTokens: '{n} توكن',
      cmpNoTokens: 'المزوّد مرجّعش عدد التوكنز',
      cmpError: 'خطأ',
      cmpDelete: 'امسح',
      cmpImages: '{n} صورة',
      cmpOpen: 'افتح',
      keyStatusOn: 'متسجل',
      keyStatusOff: 'فاضي',
      getKey: 'هات مفتاح',
      clearKey: 'امسح',
      baseLabel: 'عنوان السيرفر',
      corsOk: 'المتصفح: شغال',
      corsBlocked: 'المتصفح: ممنوع',
      corsLocal: 'محلي',
      corsUnknown: 'المتصفح: مش متأكد',
      optionalKey: 'المفتاح اختياري',
      openaiNote: 'OpenAI مش بيسمح للمتصفح يقرا ردّه (CORS). لنماذج OpenAI استخدم OpenRouter من خانته، أو سيرفر خاص بيك.',
      ollamaNote: 'لازم Ollama يكون شغال على جهازك، ومسموح للعنوان ده (OLLAMA_ORIGINS). لو المتصفح رفض، شغّل التطبيق من جهازك بدل ما تفتحه من النت.',
      baseHintShort: 'سيبها فاضية لاستخدام العنوان الافتراضي.',
      customBaseLabel: 'عنوان السيرفر المخصص',
      customBaseHint: 'لأي سيرفر متوافق مع OpenAI. مثال: https://openrouter.ai/api/v1، والتطبيق بيبعت لـ /chat/completions تحته.',
      customModelsLabel: 'موديلات السيرفر المخصص',
      customModelsHint: 'اكتب أسماء الموديلات مفصولة بفاصلة. لو السيرفر بيرد على /models، التطبيق هيجيبها لوحده كمان.',
      defaultSystemLabel: 'التوجيهات الافتراضية',
      defaultSystemHint: 'بتتطبق على المحادثات الجديدة. تقدر تغيّرها لكل محادثة من زرار «توجيهات».',
      clearKeys: 'امسح كل المفاتيح',
      clearKeysConfirm: 'هتمسح المفاتيح كلها من المتصفح. متأكد؟',
      clearData: 'امسح كل البيانات',
      clearDataConfirm: 'هتمسح المفاتيح والمحادثات والإعدادات كلها. متأكد؟',
      theme: 'المظهر',
      themeAuto: 'تلقائي',
      themeDark: 'غامق',
      themeLight: 'فاتح',
      close: 'إغلاق',
      save: 'حفظ',
      resetDefault: 'رجّع الافتراضي',
      sysTitle: 'توجيهات الوكيل',
      sysNote: 'التوجيهات دي بتتبعت مع كل رسالة في المحادثة الحالية، وبتتطبق على كل الموديلات اللي هترد فيها.',
      bannerMissing: 'محتاج مفتاح لـ {provider}.',
      bannerMissingBase: 'محتاج تحدد عنوان السيرفر المخصص.',
      openSettings: 'افتح الإعدادات',
      needKey: 'مفيش مفتاح {provider} في المتصفح، فمفيش إجابة تتولد. هات مفتاح من هنا وحطه في الإعدادات:',
      needBase: 'حدّد عنوان السيرفر المخصص الأول في الإعدادات، وبعدها ابعت.',
      modelRequired: 'اختار الموديل الأول.',
      chooseModelHint: 'اكتب اسم الموديل أو اضغط ↻ تجيب الموديلات المتاحة على مفتاحك.',
      providerError: 'المزوّد رد بخطأ {status}: {message}',
      hint401: 'المفتاح مرفوض من {provider}. راجع إنه صح وإن الحساب مفعّل عليه الرصيد.',
      hint429: 'وصلت لحد الاستخدام أو الرصيد (rate limit). استنى شوية أو استخدم مفتاح تاني.',
      hint404: 'الموديل مش متاح على الحساب ده. اضغط ↻ واختار موديل من اللي ظهر.',
      networkError: 'الطلب اتقطع قبل ما يوصل لـ {host}. الأسباب الشائعة: النت، أو إن السيرفر مش بيسمح للطلب من المتصفح (CORS).',
      stopped: 'اتوقف بطلب منك.',
      emptyAnswer: 'الموديل رجّع رد فاضي.',
      retry: 'حاول تاني',
      copy: 'نسخ',
      copied: 'اتنسخ',
      chooseThis: 'كمّل بالموديل ده',
      chosen: 'ده اللي في السياق',
      pendingLabel: 'بيبعت لـ {model}…',
      compareSlot: 'موديل {n}',
      addSlot: '+ موديل',
      removeSlot: 'شيل',
      hintIdle: 'Enter يبعت · Shift+Enter سطر جديد',
      hintCompare: 'المقارنة: الرسالة الواحدة بتتبعت لكل الموديلات المختارة مرة واحدة.',
      hintNoFake: 'كل إجابة بتيجي من الموديل نفسه.',
      modelChanged: 'الموديل اتغيّر لـ {model}',
      tokenIn: 'دخل',
      tokenOut: 'خرج',
      noUsage: 'التوكِنز مش راجعة من الموديل ده',
      loadingModels: 'بجيب الموديلات…',
      modelsLoaded: '{n} موديل متاح على المفتاح ده',
      modelsLoadedOpen: '{n} موديل متاح',
      modelsFailed: 'مش قادر أجيب الموديلات: {message}',
      storageError: 'المتصفح رفض يحفظ البيانات (المساحة مليانة؟).',
      deleteConv: 'امسح',
      exportMd: 'نزّل المحادثة',
      menu: 'القائمة',
      themeLabel: 'المظهر'
    },
    en: {
      appName: 'Model Agent',
      tagline: 'Many models, one chat',
      newChat: '+ New chat',
      newChatTitle: 'New chat',
      conversations: 'Chats',
      emptyConvs: 'No chats yet.',
      clearAll: 'Clear all',
      clearAllConfirm: 'This deletes every chat from this browser. Sure?',
      settings: 'Settings',
      compare: 'Compare',
      instructions: 'Instructions',
      send: 'Send',
      stop: 'Stop',
      placeholder: 'Type your message…',
      model: 'Model',
      refreshModels: 'Reload model list',
      providerCustom: 'Custom (OpenAI-compatible)',
      welcomeTitle: 'One chat, every model',
      welcomeLead: 'Pick a model before you send, switch mid-thread without losing context, or run several models on the same question and read the answers side by side.',
      step1: 'Get an API key from a provider (free options below).',
      step2: 'Paste it in Settings. It is stored in this browser only.',
      step3: 'Pick a model and send. Every answer shows its model, time and token counts.',
      freeTag: 'free',
      paidTag: 'paid',
      linkGemini: 'Gemini key from Google AI Studio',
      linkOpenRouter: 'OpenRouter (free models)',
      linkOpenAI: 'OpenAI',
      linkAnthropic: 'Anthropic',
      noFakeNote: 'No canned answers: without a key the app tells you what is missing instead of inventing a reply.',
      keysNote: 'The key stays in this browser and is sent only to its own provider, with no server in between. But be aware: every app of yours on elroby26.github.io shares the same storage, so any page on that address could read the key if it were ever compromised. Do not paste a key you rely on elsewhere, and revoke it if you are unsure.',
      persistLabel: 'Save the key on this device',
      persistHelp: 'Leave this off and the key lives in memory only: it disappears when you reload or close the page.',
      persistOn: 'Saved on this device: it survives a reload, and any page on this same address could read it.',
      persistOff: 'Memory only: nothing is written to the device.',
      keyClearedOnBaseChange: 'The address changed, so the key was cleared. Add the new server key if you need it.',
      dataNote: 'Your message and the whole conversation go to the provider you pick. In compare mode the same message goes to every selected model at once, and each provider bills its own usage.',
      hintCost: 'compare sends to every provider, each one bills its own usage',
      attach: 'Add an image',
      attachNone: 'This provider does not take images, so there is no attach button.',
      attachMaybe: 'Images go to the model; if the model does not support them the provider will refuse the request.',
      imageOnly: 'Images only (JPG or PNG). Each image is resized before sending.',
      tooManyImages: 'Four images per message at most.',
      imageFailed: 'That image could not be read.',
      imageTooBig: 'That image is too large even after resizing.',
      imagesNotSaved: 'Images are not saved on the device: they go with the message in this session only.',
      imageDropped: 'image (not saved)',
      cmpTitle: 'Saved comparisons',
      cmpHead: 'Comparisons',
      cmpBtn: 'Saved comparisons',
      cmpNote: 'Each comparison is saved on this device only: the prompt, the models, their answers, time and tokens. No keys are saved with it.',
      cmpEmpty: 'No saved comparisons yet. Run one and it saves itself.',
      cmpClear: 'Clear all comparisons',
      cmpClearConfirm: 'This clears every saved comparison. Sure?',
      cmpModels: '{n} models',
      cmpTokens: '{n} tokens',
      cmpNoTokens: 'provider returned no token count',
      cmpError: 'error',
      cmpDelete: 'Delete',
      cmpImages: '{n} images',
      cmpOpen: 'Open',
      keyStatusOn: 'saved',
      keyStatusOff: 'empty',
      getKey: 'Get a key',
      clearKey: 'Clear',
      baseLabel: 'Base URL',
      corsOk: 'browser: works',
      corsBlocked: 'browser: blocked',
      corsLocal: 'local',
      corsUnknown: 'browser: unknown',
      optionalKey: 'key optional',
      openaiNote: 'OpenAI does not let a browser read its response (CORS). For OpenAI models use OpenRouter in its own slot, or a server of your own.',
      ollamaNote: 'Ollama has to be running on your machine and allow this origin (OLLAMA_ORIGINS). If the browser refuses, run the app locally instead of from the web.',
      baseHintShort: 'Leave empty to use the default address.',
      customBaseLabel: 'Custom server base URL',
      customBaseHint: 'Any OpenAI-compatible server. Example: https://openrouter.ai/api/v1. The app posts to /chat/completions under it.',
      customModelsLabel: 'Custom server models',
      customModelsHint: 'Comma-separated model ids. If the server answers /models, the app also loads them itself.',
      defaultSystemLabel: 'Default instructions',
      defaultSystemHint: 'Applied to new chats. You can change them per chat from the Instructions button.',
      clearKeys: 'Clear all keys',
      clearKeysConfirm: 'This removes every key from this browser. Sure?',
      clearData: 'Clear all data',
      clearDataConfirm: 'This removes keys, chats and settings. Sure?',
      theme: 'Theme',
      themeAuto: 'Auto',
      themeDark: 'Dark',
      themeLight: 'Light',
      close: 'Close',
      save: 'Save',
      resetDefault: 'Reset to default',
      sysTitle: 'Agent instructions',
      sysNote: 'These instructions go with every message in this chat and apply to whichever model answers.',
      bannerMissing: '{provider} needs a key.',
      bannerMissingBase: 'The custom server needs a base URL.',
      openSettings: 'Open settings',
      needKey: 'No {provider} key in this browser, so no answer can be generated. Get a key here and paste it in Settings:',
      needBase: 'Set the custom server base URL in Settings first, then send.',
      modelRequired: 'Pick a model first.',
      chooseModelHint: 'Type a model id or press ↻ to load the models your key can use.',
      providerError: 'The provider returned {status}: {message}',
      hint401: 'The key was rejected by {provider}. Check it and that the account has credit.',
      hint429: 'You hit the usage or credit limit (rate limit). Wait a bit or use another key.',
      hint404: 'That model is not available on this account. Press ↻ and pick one from the list.',
      networkError: 'The request never reached {host}. Usual causes: no connection, or the server does not allow browser requests (CORS).',
      stopped: 'Stopped by you.',
      emptyAnswer: 'The model returned an empty reply.',
      retry: 'Retry',
      copy: 'Copy',
      copied: 'Copied',
      chooseThis: 'Continue with this model',
      chosen: 'In context',
      pendingLabel: 'Sending to {model}…',
      compareSlot: 'Model {n}',
      addSlot: '+ Model',
      removeSlot: 'Remove',
      hintIdle: 'Enter to send · Shift+Enter for a new line',
      hintCompare: 'Compare: one message goes to every selected model at once.',
      hintNoFake: 'Every answer comes from the model itself.',
      modelChanged: 'Switched to {model}',
      tokenIn: 'in',
      tokenOut: 'out',
      noUsage: 'This model returned no token counts',
      loadingModels: 'Loading models…',
      modelsLoaded: '{n} models available on this key',
      modelsLoadedOpen: '{n} models available',
      modelsFailed: 'Could not load models: {message}',
      storageError: 'The browser refused to save (storage full?).',
      deleteConv: 'Delete',
      exportMd: 'Download chat',
      menu: 'Menu',
      themeLabel: 'Theme'
    }
  };

  var lang = 'ar';
  function t(key, vars) {
    var s = (STR[lang] && STR[lang][key]) || (STR.ar[key]) || key;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        s = s.split('{' + k + '}').join(String(vars[k]));
      });
    }
    return s;
  }

  /* ----------------------------------------------------------------- utils */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function uid() {
    return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }
  function el(tag, attrs, kids) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined) return;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k === 'dataset') Object.keys(v).forEach(function (d) { node.dataset[d] = v[d]; });
        else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v);
      });
    }
    (kids || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return node;
  }
  function fmtMs(ms) {
    if (ms == null) return '';
    return (ms / 1000).toFixed(1) + 's';
  }
  function fmtNum(n) {
    if (n == null) return '?';
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function providerLabel(id) {
    if (id === 'custom') return t('providerCustom');
    return (PROVIDERS[id] && PROVIDERS[id].label) || id;
  }
  function isCoarse() {
    return window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  }

  /* ----------------------------------------------------------------- state */
  function defaultState() {
    return {
      v: 1,
      lang: 'ar',
      theme: 'auto',
      provider: 'openai',
      keys: {},
      persistKeys: false,
      bases: {},
      modelCache: {},
      model: {},
      compareOn: false,
      compareTargets: [
        { provider: 'openai', model: '' },
        { provider: 'anthropic', model: '' }
      ],
      defaultSystem: '',
      comparisons: [],
      conversations: [],
      activeId: null
    };
  }

  function loadState() {
    var d = defaultState();
    var raw = null;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) { raw = null; }
    if (!raw) return d;
    var parsed;
    try { parsed = JSON.parse(raw); } catch (e) { return d; }
    if (!parsed || typeof parsed !== 'object') return d;
    Object.keys(d).forEach(function (k) {
      if (parsed[k] === undefined) parsed[k] = d[k];
    });
    delete parsed.keys;
    ['bases', 'modelCache', 'model'].forEach(function (k) {
      if (!parsed[k] || typeof parsed[k] !== 'object') parsed[k] = d[k];
    });
    if (parsed.customBase && !parsed.bases.custom) parsed.bases.custom = parsed.customBase;
    delete parsed.customBase;
    delete parsed.customModels;
    if (!Array.isArray(parsed.conversations)) parsed.conversations = [];
    if (!Array.isArray(parsed.comparisons)) parsed.comparisons = [];
    if (!Array.isArray(parsed.compareTargets) || !parsed.compareTargets.length) parsed.compareTargets = d.compareTargets;
    if (parsed.lang !== 'en') parsed.lang = 'ar';
    return parsed;
  }

  var state = loadState();
  state.keys = state.keys || {};
  var persistKeys = state.persistKeys === true;
  if (persistKeys) {
    try {
      var storedKeys = JSON.parse(localStorage.getItem(KEYS_KEY) || 'null');
      if (storedKeys && typeof storedKeys === 'object') {
        Object.keys(storedKeys).forEach(function (id) {
          if (typeof storedKeys[id] === 'string') state.keys[id] = storedKeys[id];
        });
      }
    } catch (e) { /* a broken key blob is treated as no keys */ }
  }
  var pending = [];
  var controllers = [];
  var busy = false;
  var timerHandle = null;
  var modelNote = '';
  var noticeNote = '';
  var pendingImages = [];
  var cmpGroups = {};
  var MAX_COMPARISONS = 40;
  var MAX_CMP_CHARS = 1600000;
  var MAX_IMAGES = 4;
  var MAX_IMAGE_BYTES = 1400000;
  var modelNoteTimer = null;

  function save() {
    try {
      var copy = {};
      Object.keys(state).forEach(function (k) { if (k !== 'keys') copy[k] = state[k]; });
      copy.conversations = (state.conversations || []).map(function (c) {
        return Object.assign({}, c, {
          messages: (c.messages || []).map(function (m) {
            if (!m.images || !m.images.length) return m;
            var light = Object.assign({}, m, {
              images: m.images.map(function (im) {
                return { name: im && im.name ? im.name : '', bytes: im && im.bytes ? im.bytes : 0, dropped: true };
              })
            });
            return light;
          })
        });
      });
      copy.persistKeys = persistKeys;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(copy));
      if (persistKeys) localStorage.setItem(KEYS_KEY, JSON.stringify(state.keys));
      else localStorage.removeItem(KEYS_KEY);
    } catch (e) {
      modelNote = t('storageError');
      renderHint();
    }
  }

  function activeConv() {
    for (var i = 0; i < state.conversations.length; i++) {
      if (state.conversations[i].id === state.activeId) return state.conversations[i];
    }
    return null;
  }
  function ensureConv() {
    var c = activeConv();
    if (c) return c;
    c = {
      id: uid(),
      title: t('newChatTitle'),
      createdAt: Date.now(),
      system: state.defaultSystem || '',
      messages: []
    };
    state.conversations.unshift(c);
    state.activeId = c.id;
    save();
    return c;
  }
  function newConv() {
    var c = {
      id: uid(),
      title: t('newChatTitle'),
      createdAt: Date.now(),
      system: state.defaultSystem || '',
      messages: []
    };
    state.conversations.unshift(c);
    state.activeId = c.id;
    save();
    renderAll();
    $('#input').focus();
  }

  function baseFor(provider) {
    var P = PROVIDERS[provider] || {};
    return MA.trimBase(state.bases && state.bases[provider]) || MA.trimBase(P.baseUrl) || '';
  }

  function targetReady(provider) {
    var P = PROVIDERS[provider] || {};
    if (!baseFor(provider)) return { ok: false, reason: 'base' };
    if (P.keyOptional) return { ok: true };
    return state.keys[provider] ? { ok: true } : { ok: false, reason: 'key' };
  }
  function currentModel() {
    var p = state.provider;
    var m = state.model[p];
    if (m) return m;
    var list = modelsFor(p);
    return list.length ? list[0] : '';
  }
  function modelsFor(provider) {
    var cached = state.modelCache[provider] || [];
    if (cached.length) return cached;
    var P = PROVIDERS[provider] || {};
    return (P.fallback || []).slice();
  }

  /* ---------------------------------------------------------------- render */
  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function applyTheme() {
    var light = state.theme === 'light' ||
      (state.theme === 'auto' && window.matchMedia &&
       window.matchMedia('(prefers-color-scheme: light)').matches);
    document.documentElement.setAttribute('data-theme', light ? 'light' : 'dark');
  }

  function applyStatic() {
    lang = state.lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    applyTheme();

    $('#brandName').textContent = t('appName');
    $('#brandTag').textContent = t('tagline');
    $('#newChatBtn').textContent = t('newChat');
    $('#convHeadLabel').textContent = t('conversations');
    $('#clearAllBtn').textContent = t('clearAll');
    $('#settingsBtn').textContent = t('settings');
    $('#langBtn').textContent = lang === 'ar' ? 'EN' : 'عربي';
    $('#compareLabel').textContent = t('compare');
    $('#sysBtn').textContent = t('instructions');
    $('#sendBtn').textContent = t('send');
    $('#stopBtn').textContent = t('stop');
    $('#input').placeholder = t('placeholder');
    $('#modelInput').placeholder = t('model');
    $('#menuBtn').setAttribute('aria-label', t('menu'));
    $('#refreshModelsBtn').title = t('refreshModels');
    $('#refreshModelsBtn').setAttribute('aria-label', t('refreshModels'));
    document.title = t('appName');

    $('#cmpHeadLabel').textContent = t('cmpHead');
    $('#cmpBtn').textContent = t('cmpBtn');
    $('#cmpTitle').textContent = t('cmpTitle');
    $('#cmpNote').textContent = t('cmpNote');
    $('#cmpClearBtn').textContent = t('cmpClear');
    $('#settingsTitle').textContent = t('settings');
    $('#keysNote').textContent = t('keysNote');
    $('#defaultSystemLabel').textContent = t('defaultSystemLabel');
    $('#defaultSystemHint').textContent = t('defaultSystemHint');
    $('#clearKeysBtn').textContent = t('clearKeys');
    $('#clearDataBtn').textContent = t('clearData');
    $('#sysTitle').textContent = t('sysTitle');
    $('#sysNote').textContent = t('sysNote');
    $('#sysSave').textContent = t('save');
    $('#sysReset').textContent = t('resetDefault');

    var th = $('#themeSelect');
    if (th) {
      $('#themeLabel').textContent = t('theme');
      th.options[0].text = t('themeAuto');
      th.options[1].text = t('themeDark');
      th.options[2].text = t('themeLight');
      th.value = state.theme;
    }
  }

  function renderAll() {
    applyStatic();
    renderConversations();
    renderPickers();
    renderCompareBar();
    renderBanner();
    renderChat();
    renderHint();
    updateBusy();
    renderKeys();
    renderAttachState();
    renderComparisons();
  }

  function renderConversations() {
    var list = $('#convList');
    list.textContent = '';
    if (!state.conversations.length) {
      list.appendChild(el('div', { class: 'conv-empty', text: t('emptyConvs') }));
      return;
    }
    state.conversations.forEach(function (c) {
      var active = c.id === state.activeId;
      var item = el('div', {
        class: 'conv-item' + (active ? ' active' : ''),
        role: 'button',
        tabindex: '0',
        onclick: function () { state.activeId = c.id; save(); renderAll(); closeSidebar(); },
        onkeydown: function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); state.activeId = c.id; save(); renderAll(); }
        }
      }, [
        el('span', { class: 'title', text: c.title || t('newChatTitle') }),
        el('span', { class: 'count', text: String(c.messages.filter(function (m) { return m.role === 'user'; }).length) })
      ]);
      list.appendChild(item);
    });
  }

  function renderPickers() {
    var ps = $('#providerSelect');
    ps.textContent = '';
    PROVIDER_IDS.forEach(function (id) {
      ps.appendChild(el('option', { value: id, text: providerLabel(id) }));
    });
    ps.value = state.provider;

    var dl = $('#modelOptions');
    dl.textContent = '';
    modelsFor(state.provider).forEach(function (m) {
      dl.appendChild(el('option', { value: m }));
    });
    var mi = $('#modelInput');
    if (document.activeElement !== mi) mi.value = currentModel();
  }

  function renderCompareBar() {
    var bar = $('#compareBar');
    bar.hidden = !state.compareOn;
    bar.textContent = '';
    if (!state.compareOn) return;

    state.compareTargets.forEach(function (tg, i) {
      var slot = el('div', { class: 'compare-slot' });
      slot.appendChild(el('label', { text: t('compareSlot', { n: i + 1 }) }));
      var sel = el('select', {}, PROVIDER_IDS.map(function (id) {
        return el('option', { value: id, text: providerLabel(id) });
      }));
      sel.value = tg.provider;
      sel.addEventListener('change', function () {
        tg.provider = sel.value;
        tg.model = '';
        save();
        renderCompareBar();
        renderBanner();
        ensureModels(tg.provider);
      });
      slot.appendChild(sel);

      var listId = 'cmpList' + i;
      var dl = el('datalist', { id: listId });
      modelsFor(tg.provider).forEach(function (m) { dl.appendChild(el('option', { value: m })); });
      slot.appendChild(dl);
      var input = el('input', {
        list: listId, dir: 'ltr', autocomplete: 'off', spellcheck: 'false',
        value: tg.model || modelsFor(tg.provider)[0] || '',
        placeholder: t('model')
      });
      input.addEventListener('change', function () {
        tg.model = input.value.trim();
        save();
        renderBanner();
      });
      slot.appendChild(input);
      if (state.compareTargets.length > 2) {
        slot.appendChild(el('button', {
          class: 'link-btn', type: 'button', text: t('removeSlot'),
          onclick: function () {
            state.compareTargets.splice(i, 1);
            save(); renderCompareBar(); renderBanner();
          }
        }));
      }
      bar.appendChild(slot);
    });

    if (state.compareTargets.length < MAX_COMPARE) {
      bar.appendChild(el('button', {
        class: 'btn ghost small', type: 'button', text: t('addSlot'),
        onclick: function () {
          state.compareTargets.push({ provider: 'gemini', model: '' });
          save(); renderCompareBar(); renderBanner();
        }
      }));
    }
  }

  function missingTargets() {
    var out = [];
    var list = state.compareOn ? state.compareTargets : [{ provider: state.provider }];
    list.forEach(function (tg) {
      var r = targetReady(tg.provider);
      if (!r.ok) out.push({ provider: tg.provider, reason: r.reason });
    });
    return out;
  }

  function renderBanner() {
    var b = $('#keyBanner');
    var missing = missingTargets();
    if (!missing.length) { b.hidden = true; b.textContent = ''; return; }
    b.hidden = false;
    b.textContent = '';
    var seen = {};
    missing.forEach(function (m) {
      var k = m.provider + ':' + m.reason;
      if (seen[k]) return;
      seen[k] = true;
      var text = m.reason === 'base'
        ? t('bannerMissingBase')
        : t('bannerMissing', { provider: providerLabel(m.provider) });
      b.appendChild(el('strong', { text: text }));
      if (m.reason === 'key' && PROVIDERS[m.provider]) {
        b.appendChild(el('a', {
          class: 'link-btn', href: PROVIDERS[m.provider].keyUrl, target: '_blank', rel: 'noopener',
          text: t('getKey')
        }));
      }
    });
    b.appendChild(el('button', {
      class: 'btn ghost small', type: 'button', text: t('openSettings'),
      onclick: function () { openSettings(); }
    }));
  }

  function setModelNote(text, ms) {
    modelNote = text || '';
    if (modelNoteTimer) { clearTimeout(modelNoteTimer); modelNoteTimer = null; }
    if (modelNote) {
      modelNoteTimer = setTimeout(function () { modelNote = ''; renderHint(); }, ms || 8000);
    }
    renderHint();
  }

  function renderHint() {
    var h = $('#composerHint');
    var base = state.compareOn
      ? t('hintCompare') + ' · ' + t('hintCost')
      : t('hintIdle') + ' · ' + t('hintNoFake');
    var text = base;
    if (modelNote) text = modelNote + ' · ' + text;
    if (noticeNote) text = text + ' · ' + noticeNote;
    h.textContent = text;
  }

  function updateBusy() {
    $('#sendBtn').disabled = busy;
    $('#stopBtn').hidden = !busy;
    if (busy) startTimer(); else stopTimer();
  }

  function startTimer() {
    if (timerHandle) return;
    timerHandle = setInterval(function () {
      $$('.pending .elapsed, .answer.streaming .elapsed').forEach(function (n) {
        var s = n.getAttribute('data-start');
        if (s) n.textContent = fmtMs(Date.now() - Number(s));
      });
    }, 500);
  }
  function stopTimer() {
    if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
  }

  /* --------------------------------------------------------- rich text */
  function appendInline(node, text) {
    var re = /(`[^`]+`|\*\*[^*]+\*\*)/g;
    var last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) node.appendChild(document.createTextNode(text.slice(last, m.index)));
      var tok = m[0];
      if (tok.charAt(0) === '`') node.appendChild(el('code', { text: tok.slice(1, -1) }));
      else node.appendChild(el('strong', { text: tok.slice(2, -2) }));
      last = m.index + tok.length;
    }
    if (last < text.length) node.appendChild(document.createTextNode(text.slice(last)));
  }

  function renderRich(text) {
    var frag = document.createDocumentFragment();
    var parts = String(text).split('```');
    parts.forEach(function (part, i) {
      if (i % 2 === 1) {
        var lines = part.replace(/^\n/, '').split('\n');
        if (lines.length && /^[a-zA-Z0-9+#._-]{1,15}$/.test(lines[0].trim())) lines.shift();
        frag.appendChild(el('pre', {}, [el('code', { text: lines.join('\n') })]));
        return;
      }
      part.split(/\n{2,}/).forEach(function (par) {
        if (!par.trim()) return;
        var p = el('p');
        appendInline(p, par.replace(/^\n+/, ''));
        frag.appendChild(p);
      });
    });
    return frag;
  }

  /* ------------------------------------------------------------ blocks */
  function userBlock(m) {
    var bubble = el('div', { class: 'bubble' });
    if (m.images && m.images.length) {
      var shots = el('div', { class: 'shots' });
      m.images.forEach(function (img) {
        if (img && img.dataUrl) shots.appendChild(el('img', { src: img.dataUrl, alt: img.name || '' }));
        else shots.appendChild(el('span', { class: 'hint', text: '🖼 ' + t('imageDropped') }));
      });
      bubble.appendChild(shots);
    }
    if (m.text) bubble.appendChild(document.createTextNode(m.text));
    return el('div', { class: 'msg user' }, [bubble]);
  }

  function answerBlock(m) {
    var box = el('div', { class: 'answer' + (m.kind === 'error' ? ' error' : '') + (m.streaming ? ' streaming' : '') });
    var head = el('div', { class: 'head' });
    head.appendChild(el('span', { class: 'who' }, [
      el('span', { class: 'dot ' + (m.provider || 'custom') }),
      providerLabel(m.provider) + (m.model ? ' · ' + m.model : '')
    ]));
    var metrics = [];
    if (m.ms != null) metrics.push(fmtMs(m.ms));
    if (m.usage && m.usage.total != null) {
      metrics.push(fmtNum(m.usage.input) + ' ' + t('tokenIn') + ' / ' + fmtNum(m.usage.output) + ' ' + t('tokenOut'));
    } else if (m.kind === 'text') {
      metrics.push(t('noUsage'));
    }
    if (m.streaming) {
      head.appendChild(el('span', {
        class: 'metrics elapsed', 'data-start': String(m.startedAt || Date.now()),
        text: fmtMs(Date.now() - (m.startedAt || Date.now()))
      }));
    } else if (metrics.length) {
      head.appendChild(el('span', { class: 'metrics', text: metrics.join(' · ') }));
    }
    box.appendChild(head);

    var body = el('div', { class: 'body' });
    if (m.kind === 'error') body.textContent = m.text;
    else body.appendChild(renderRich(m.text));
    box.appendChild(body);

    var foot = el('div', { class: 'foot' });
    if (m.kind === 'text') {
      foot.appendChild(el('button', {
        class: 'link-btn', type: 'button', text: t('copy'),
        onclick: function (ev) { copyText(m.text, ev.currentTarget); }
      }));
    }
    if (m.kind === 'error') {
      foot.appendChild(el('button', {
        class: 'link-btn', type: 'button', text: t('retry'),
        onclick: function () { retryMessage(m); }
      }));
    }
    if (m.compareGroup) {
      if (m.chosen) foot.appendChild(el('span', { text: '✓ ' + t('chosen') }));
      else if (m.kind === 'text') foot.appendChild(el('button', {
        class: 'link-btn', type: 'button', text: t('chooseThis'),
        onclick: function () { chooseAnswer(m); }
      }));
    }
    if (m.note) foot.appendChild(el('span', { class: 'note-line', text: m.note }));
    if (foot.childNodes.length) box.appendChild(foot);
    return box;
  }

  function pendingCard(p) {
    var box = el('div', { class: 'answer pending' });
    var head = el('div', { class: 'head' });
    head.appendChild(el('span', { class: 'who' }, [
      el('span', { class: 'dot ' + p.provider }),
      providerLabel(p.provider) + (p.model ? ' · ' + p.model : '')
    ]));
    head.appendChild(el('span', {
      class: 'metrics elapsed', 'data-start': String(p.startedAt), text: '0.0s'
    }));
    box.appendChild(head);
    box.appendChild(el('div', { class: 'body' }, [
      el('span', { class: 'spinner' }),
      el('span', { text: t('pendingLabel', { model: p.model || providerLabel(p.provider) }) })
    ]));
    return box;
  }

  function noticeBlock(m) {
    var n = el('div', { class: 'notice' });
    n.appendChild(document.createTextNode(m.text));
    if (m.link && m.linkText) {
      n.appendChild(document.createTextNode(' '));
      n.appendChild(el('a', { href: m.link, target: '_blank', rel: 'noopener', text: m.linkText }));
    }
    return n;
  }

  function welcomeCard() {
    var card = el('div', { class: 'welcome' });
    card.appendChild(el('h1', { text: t('welcomeTitle') }));
    card.appendChild(el('p', { text: t('welcomeLead') }));
    card.appendChild(el('ol', {}, [
      el('li', { text: t('step1') }),
      el('li', { text: t('step2') }),
      el('li', { text: t('step3') })
    ]));
    var links = el('div', { class: 'links' });
    [
      { label: t('linkGemini'), href: 'https://aistudio.google.com/apikey', free: true },
      { label: t('linkOpenRouter'), href: 'https://openrouter.ai/keys', free: true },
      { label: t('linkOpenAI'), href: 'https://platform.openai.com/api-keys', free: false },
      { label: t('linkAnthropic'), href: 'https://console.anthropic.com/settings/keys', free: false }
    ].forEach(function (l) {
      links.appendChild(el('a', { class: 'chip', href: l.href, target: '_blank', rel: 'noopener' }, [
        l.label,
        el('span', { class: 'tag' + (l.free ? '' : ' paid'), text: l.free ? t('freeTag') : t('paidTag') })
      ]));
    });
    card.appendChild(links);
    card.appendChild(el('p', { class: 'hint', text: t('noFakeNote') }));
    card.appendChild(el('p', { class: 'hint', text: t('dataNote') }));
    return card;
  }

  function renderChat() {
    var chat = $('#chat');
    chat.textContent = '';
    var conv = activeConv();

    if (!conv || !conv.messages.length) {
      chat.appendChild(welcomeCard());
      pending.filter(function (p) { return conv && p.convId === conv.id && !p.hidden; })
        .forEach(function (p) { chat.appendChild(pendingCard(p)); });
      return;
    }

    var byGroup = {};
    conv.messages.forEach(function (m) {
      if (m.compareGroup) {
        if (!byGroup[m.compareGroup]) byGroup[m.compareGroup] = [];
        byGroup[m.compareGroup].push(m);
      }
    });
    var liveGroups = {};
    pending.forEach(function (p) {
      if (p.convId === conv.id && p.groupId && !p.hidden) liveGroups[p.groupId] = true;
    });

    var done = {};
    conv.messages.forEach(function (m) {
      if (m.role === 'user') { chat.appendChild(userBlock(m)); return; }
      if (m.role === 'meta') { chat.appendChild(el('div', { class: 'meta-line', text: m.text })); return; }
      if (m.kind === 'notice') { chat.appendChild(noticeBlock(m)); return; }
      if (m.compareGroup) {
        if (done[m.compareGroup]) return;
        done[m.compareGroup] = true;
        var pend = pending.filter(function (p) {
          return p.convId === conv.id && p.groupId === m.compareGroup && !p.hidden;
        });
        var grid = el('div', { class: 'compare-grid' });
        byGroup[m.compareGroup].forEach(function (x) { grid.appendChild(answerBlock(x)); });
        pend.forEach(function (p) { grid.appendChild(pendingCard(p)); });
        chat.appendChild(grid);
        return;
      }
      chat.appendChild(answerBlock(m));
    });

    Object.keys(liveGroups).forEach(function (g) {
      if (done[g]) return;
      done[g] = true;
      var grid = el('div', { class: 'compare-grid' });
      pending.filter(function (p) { return p.convId === conv.id && p.groupId === g && !p.hidden; })
        .forEach(function (p) { grid.appendChild(pendingCard(p)); });
      chat.appendChild(grid);
    });

    pending.filter(function (p) { return p.convId === conv.id && !p.groupId && !p.hidden; })
      .forEach(function (p) { chat.appendChild(pendingCard(p)); });
  }

  function scrollBottom(force) {
    var chat = $('#chat');
    if (!chat) return;
    var near = chat.scrollHeight - chat.scrollTop - chat.clientHeight < 220;
    if (force || near) chat.scrollTop = chat.scrollHeight;
  }

  /* ------------------------------------------------------------- images */
  function bytesOf(dataUrl) {
    var i = String(dataUrl || '').indexOf(',');
    return i === -1 ? 0 : Math.round((dataUrl.length - i - 1) * 0.75);
  }

  function downscaleImage(file, maxDim, quality) {
    return new Promise(function (resolve) {
      var reader = new FileReader();
      reader.onerror = function () { resolve(null); };
      reader.onload = function () {
        var raw = String(reader.result || '');
        var img = new Image();
        img.onerror = function () {
          /* no decoder (or a broken file): keep the bytes if they are small enough */
          var b = bytesOf(raw);
          resolve(b && b <= MAX_IMAGE_BYTES ? { dataUrl: raw, mime: file.type || 'image/jpeg', w: 0, h: 0, bytes: b, resized: false } : null);
        };
        img.onload = function () {
          try {
            var scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            var cw = Math.max(1, Math.round(img.width * scale));
            var ch = Math.max(1, Math.round(img.height * scale));
            var canvas = document.createElement('canvas');
            canvas.width = cw;
            canvas.height = ch;
            canvas.getContext('2d').drawImage(img, 0, 0, cw, ch);
            var out = canvas.toDataURL('image/jpeg', quality);
            resolve({ dataUrl: out, mime: 'image/jpeg', w: cw, h: ch, bytes: bytesOf(out), resized: true });
          } catch (e) {
            var b2 = bytesOf(raw);
            resolve(b2 && b2 <= MAX_IMAGE_BYTES ? { dataUrl: raw, mime: file.type || 'image/jpeg', w: img.width, h: img.height, bytes: b2, resized: false } : null);
          }
        };
        img.src = raw;
      };
      reader.readAsDataURL(file);
    });
  }

  async function addFiles(files) {
    var list = Array.prototype.slice.call(files || []);
    for (var i = 0; i < list.length; i++) {
      if (pendingImages.length >= MAX_IMAGES) { setModelNote(t('tooManyImages'), 6000); break; }
      var f = list[i];
      if (!f || !/^image\//.test(f.type || '')) { setModelNote(t('imageOnly'), 6000); continue; }
      var shot = await downscaleImage(f, 1280, 0.82);
      if (shot && shot.bytes > MAX_IMAGE_BYTES) shot = await downscaleImage(f, 1024, 0.65);
      if (!shot) { setModelNote(t('imageTooBig'), 8000); continue; }
      shot.name = f.name || 'image';
      pendingImages.push(shot);
    }
    renderAttachments();
    renderAttachState();
  }

  function renderAttachments() {
    var box = $('#attachments');
    if (!box) return;
    box.textContent = '';
    if (!pendingImages.length) { box.hidden = true; return; }
    box.hidden = false;
    pendingImages.forEach(function (img, i) {
      var t2 = el('div', { class: 'thumb' });
      t2.appendChild(el('img', { src: img.dataUrl, alt: img.name || '' }));
      t2.appendChild(el('span', { class: 'size', text: Math.round(img.bytes / 1024) + 'KB' }));
      t2.appendChild(el('button', {
        type: 'button', text: '×', title: t('clearKey'),
        onclick: function () { pendingImages.splice(i, 1); renderAttachments(); renderAttachState(); }
      }));
      box.appendChild(t2);
    });
  }

  function renderAttachState() {
    var btn = $('#attachBtn');
    var note = $('#attachNote');
    if (!btn) return;
    var P = PROVIDERS[state.provider] || {};
    var vision = P.vision || 'unknown';
    btn.disabled = vision === 'no';
    btn.title = vision === 'no' ? t('attachNone') : t('attach');
    if (note) {
      note.textContent = vision === 'no' ? t('attachNone') : (vision === 'model' || vision === 'unknown') ? t('attachMaybe') : '';
      note.hidden = !note.textContent;
    }
  }

  /* --------------------------------------------------------- comparisons */
  function cmpLabel(rec) {
    var d = new Date(rec.ts || Date.now());
    try {
      return d.toLocaleString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {
        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
      });
    } catch (e) {
      return d.toISOString().slice(0, 16).replace('T', ' ');
    }
  }

  function saveComparison(g, conv) {
    var entries = conv.messages.filter(function (m) {
      return m.role === 'assistant' && m.compareGroup === g.id;
    }).map(function (m) {
      return {
        provider: m.provider || '', model: m.model || '',
        text: m.text || '', ms: typeof m.ms === 'number' ? m.ms : null,
        usage: m.usage || null,
        bad: m.kind === 'error', status: m.status || 0,
        note: m.note || ''
      };
    });
    if (!entries.length) return;
    state.comparisons.unshift({
      id: g.id, ts: g.ts || Date.now(), prompt: g.prompt || '',
      images: g.images || 0, entries: entries
    });
    trimComparisons();
    save();
    renderComparisons();
  }

  function trimComparisons() {
    var list = state.comparisons;
    while (list.length > MAX_COMPARISONS) list.pop();
    var size = 0;
    try { size = JSON.stringify(list).length; } catch (e) { size = 0; }
    while (list.length > 1 && size > MAX_CMP_CHARS) {
      list.pop();
      try { size = JSON.stringify(list).length; } catch (e) { size = 0; }
    }
  }

  function renderComparisons() {
    var box = $('#cmpList');
    if (!box) return;
    var n = (state.comparisons || []).length;
    var badge = $('#cmpCount');
    if (badge) badge.textContent = String(n);
    box.textContent = '';
    if (!n) {
      box.appendChild(el('div', { class: 'cmp-empty', text: t('cmpEmpty') }));
      return;
    }
    state.comparisons.forEach(function (rec) {
      var head = el('div', { class: 'cmp-run-head' }, [
        el('div', { class: 'meta' }, [
          el('div', { class: 'when', text: cmpLabel(rec) + ' · ' + t('cmpModels', { n: rec.entries.length }) + (rec.images ? ' · ' + t('cmpImages', { n: rec.images }) : '') }),
          el('div', { class: 'prompt', text: rec.prompt || '—' })
        ]),
        el('button', {
          type: 'button', class: 'del', text: t('cmpDelete'), title: t('cmpDelete'),
          onclick: function () {
            state.comparisons = state.comparisons.filter(function (x) { return x.id !== rec.id; });
            save();
            renderComparisons();
          }
        })
      ]);
      var run = el('div', { class: 'cmp-run' }, [head]);
      rec.entries.forEach(function (e2) {
        var tokens = e2.usage && typeof e2.usage.total === 'number'
          ? t('cmpTokens', { n: e2.usage.total })
          : (e2.usage && typeof e2.usage.input === 'number'
            ? t('cmpTokens', { n: (e2.usage.input || 0) + (e2.usage.output || 0) })
            : t('cmpNoTokens'));
        var who = el('div', { class: 'who' }, [
          el('strong', { text: providerLabel(e2.provider) + ' · ' + (e2.model || '—') }),
          el('span', { text: e2.ms === null ? '—' : (e2.ms / 1000).toFixed(1) + 's' }),
          el('span', { text: tokens })
        ]);
        if (e2.bad) who.appendChild(el('span', { text: '· ' + t('cmpError') + (e2.status ? ' ' + e2.status : '') }));
        var body = el('div', { class: 'cmp-entry' + (e2.bad ? ' bad' : '') }, [
          who, el('div', { class: 'answer', text: e2.text || (e2.note || '') })
        ]);
        run.appendChild(body);
      });
      box.appendChild(run);
    });
  }

  function openComparisons() {
    renderComparisons();
    var d = $('#cmpDialog');
    if (d && !d.open) d.showModal();
  }

  /* ------------------------------------------------------------- context */
  function buildContext(conv, stopIndex) {
    var msgs = conv.messages;
    var end = (stopIndex === undefined || stopIndex === null) ? msgs.length : stopIndex;
    var out = [];
    var seen = {};
    for (var i = 0; i < end; i++) {
      var m = msgs[i];
      if (m.role === 'user' && m.kind === 'text') {
        /* earlier turns carry the words only; the images ride with the turn being sent */
        var entry = { role: 'user', text: m.text || '' };
        if (!entry.text) entry.text = m.images && m.images.length ? '[' + t('imageDropped') + ']' : '';
        if (entry.text) out.push(entry);
        continue;
      }
      if (m.role !== 'assistant') continue;
      if (m.compareGroup) {
        if (seen[m.compareGroup]) continue;
        seen[m.compareGroup] = true;
        var group = [];
        for (var j = 0; j < end; j++) {
          var x = msgs[j];
          if (x.role === 'assistant' && x.compareGroup === m.compareGroup) group.push(x);
        }
        var rep = group.filter(function (g) { return g.chosen && g.kind === 'text'; })[0] ||
                  group.filter(function (g) { return g.kind === 'text' && g.text; })[0];
        if (rep) out.push({ role: 'assistant', text: rep.text });
        continue;
      }
      if (m.kind === 'text' && m.text) out.push({ role: 'assistant', text: m.text });
    }
    return out;
  }

  /* -------------------------------------------------------------- errors */
  function describeError(err, provider) {
    if (err && err.name === 'AbortError') return t('stopped');
    if (err && err.fromProvider) {
      var head = t('providerError', {
        status: err.status || '?',
        message: err.message || ''
      });
      var hint = '';
      if (err.status === 401 || err.status === 403) hint = t('hint401', { provider: providerLabel(provider) });
      else if (err.status === 429) hint = t('hint429');
      else if (err.status === 404) hint = t('hint404');
      return hint ? head + '\n\n' + hint : head;
    }
    var host = (PROVIDERS[provider] && PROVIDERS[provider].modelsHost) || '';
    if (!host) {
      try { host = new URL(baseFor(provider)).host; } catch (e) { host = ''; }
    }
    if (!host) host = providerLabel(provider);
    return t('networkError', { host: host }) + '\n\n' + (err && err.message ? err.message : '');
  }

  /* ---------------------------------------------------------- the request */
  async function runTarget(o) {
    var ctrl = new AbortController();
    controllers.push(ctrl);
    var p = {
      id: uid(), convId: o.conv.id, provider: o.tg.provider, model: o.tg.model,
      groupId: o.groupId || null, startedAt: Date.now()
    };
    pending.push(p);
    busy = true;
    updateBusy();
    renderChat();
    scrollBottom(true);

    var turn = { role: 'user', text: o.text };
    if (o.images && o.images.length) turn.images = o.images;
    var messages = MA.normalizeMessages(o.context.concat([turn]));
    var args = {
      key: state.keys[o.tg.provider],
      model: o.tg.model,
      system: o.conv.system || state.defaultSystem || '',
      messages: messages,
      signal: ctrl.signal,
      baseUrl: state.bases[o.tg.provider] || ''
    };
    var live = null;
    try {
      var P = PROVIDERS[o.tg.provider];
      var res;
      if (P.chatStream) {
        live = {
          id: uid(), role: 'assistant', kind: 'text', text: '',
          provider: o.tg.provider, model: o.tg.model, ms: null, usage: null,
          compareGroup: o.groupId || null, ts: Date.now(),
          streaming: true, startedAt: p.startedAt
        };
        o.conv.messages.push(live);
        p.hidden = true;
        var lastPaint = 0;
        var onDelta = function (piece, full) {
          live.text = full;
          var now = Date.now();
          if (now - lastPaint > 80) { lastPaint = now; renderChat(); scrollBottom(false); }
        };
        res = await P.chatStream(args, onDelta);
        live.streaming = false;
        live.ms = Date.now() - p.startedAt;
        if (res && res.text) live.text = res.text;
        if (res && res.model) live.model = res.model;
        if (res && res.usage) live.usage = res.usage;
        if (!live.text) { live.kind = 'error'; live.text = t('emptyAnswer'); }
      } else {
        res = await P.chat(args);
        var ms = Date.now() - p.startedAt;
        var msg = {
          id: uid(), role: 'assistant', kind: 'text',
          text: res.text || '', provider: o.tg.provider,
          model: res.model || o.tg.model, ms: ms, usage: res.usage || null,
          compareGroup: o.groupId || null, ts: Date.now()
        };
        if (!res.text) { msg.kind = 'error'; msg.text = t('emptyAnswer'); }
        o.conv.messages.push(msg);
      }
    } catch (err) {
      var aborted = err && err.name === 'AbortError';
      if (live) {
        live.streaming = false;
        live.ms = Date.now() - p.startedAt;
        if (aborted) {
          live.note = t('stopped');
        } else if (!live.text) {
          live.kind = 'error';
          live.text = describeError(err, o.tg.provider);
          live.status = err && err.status ? err.status : 0;
        } else {
          live.note = describeError(err, o.tg.provider).split('\n')[0];
        }
      } else {
        o.conv.messages.push({
          id: uid(), role: 'assistant', kind: 'error',
          text: describeError(err, o.tg.provider),
          provider: o.tg.provider, model: o.tg.model,
          ms: Date.now() - p.startedAt, compareGroup: o.groupId || null,
          ts: Date.now(), status: err && err.status ? err.status : 0
        });
      }
    } finally {
      pending = pending.filter(function (x) { return x.id !== p.id; });
      controllers = controllers.filter(function (c) { return c !== ctrl; });
      if (!pending.length) busy = false;
      var grp = o.groupId ? cmpGroups[o.groupId] : null;
      if (grp && !grp.saved) {
        grp.done++;
        if (grp.done >= grp.total) {
          grp.saved = true;
          delete cmpGroups[o.groupId];
          saveComparison(grp, o.conv);
        }
      }
      save();
      updateBusy();
      renderChat();
      renderConversations();
      scrollBottom(false);
    }
  }

  function send() {
    if (busy) return;
    var input = $('#input');
    var text = input.value.trim();
    if (!text && !pendingImages.length) return;

    var conv = ensureConv();
    var context = buildContext(conv);
    var groupId = state.compareOn ? uid() : null;
    var targets = state.compareOn
      ? state.compareTargets.map(function (tg) {
          return { provider: tg.provider, model: (tg.model || '').trim() || modelsFor(tg.provider)[0] || '' };
        })
      : [{ provider: state.provider, model: currentModel() }];

    input.value = '';
    input.style.height = '';
    autoGrow(input);
    modelNote = '';

    var shots = pendingImages.slice();
    pendingImages = [];
    renderAttachments();
    conv.messages.push({ id: uid(), role: 'user', kind: 'text', text: text, images: shots, ts: Date.now() });
    if (conv.messages.filter(function (m) { return m.role === 'user'; }).length === 1) {
      conv.title = text.length > 48 ? text.slice(0, 48) + '…' : text;
    }
    save();

    var started = 0;
    targets.forEach(function (tg) {
      var ready = targetReady(tg.provider);
      if (ready.ok && !tg.model) ensureModels(tg.provider);
      if (!ready.ok) {
        if (groupId) {
          conv.messages.push({
            id: uid(), role: 'assistant', kind: 'error',
            text: ready.reason === 'base'
              ? t('needBase')
              : t('needKey', { provider: providerLabel(tg.provider) }) + '\n' + PROVIDERS[tg.provider].keyUrl,
            provider: tg.provider, model: tg.model, compareGroup: groupId, ts: Date.now()
          });
        } else {
          conv.messages.push({
            id: uid(), role: 'assistant', kind: 'notice',
            text: ready.reason === 'base'
              ? t('needBase')
              : t('needKey', { provider: providerLabel(tg.provider) }),
            provider: tg.provider, model: tg.model, ts: Date.now(),
            link: ready.reason === 'key' ? PROVIDERS[tg.provider].keyUrl : null,
            linkText: ready.reason === 'key' ? t('getKey') : null
          });
        }
        return;
      }
      if (!tg.model) {
        conv.messages.push({
          id: uid(), role: 'assistant', kind: groupId ? 'error' : 'notice',
          text: t('modelRequired') + (groupId ? '' : ' ' + t('chooseModelHint')),
          provider: tg.provider, model: '', compareGroup: groupId, ts: Date.now()
        });
        return;
      }
      started++;
      runTarget({ tg: tg, context: context, text: text, images: shots, conv: conv, groupId: groupId });
    });
    if (groupId && started) {
      cmpGroups[groupId] = { id: groupId, ts: Date.now(), prompt: text, images: shots.length, total: started, done: 0, saved: false };
    }

    renderAll();
    scrollBottom(true);
  }

  function retryMessage(m) {
    var conv = activeConv();
    if (!conv) return;
    var i = conv.messages.indexOf(m);
    if (i < 0) return;
    var u = null, ui = -1;
    for (var j = i - 1; j >= 0; j--) {
      if (conv.messages[j].role === 'user' && conv.messages[j].kind === 'text') {
        u = conv.messages[j]; ui = j; break;
      }
    }
    if (!u) return;
    var tg = { provider: m.provider, model: m.model || currentModel() };
    if (!targetReady(tg.provider).ok) { openSettings(); return; }
    var context = buildContext(conv, ui);
    conv.messages.splice(i, 1);
    save();
    renderChat();
    runTarget({ tg: tg, context: context, text: u.text, images: u.images || [], conv: conv, groupId: m.compareGroup || null });
  }

  function chooseAnswer(m) {
    var conv = activeConv();
    if (!conv) return;
    conv.messages.forEach(function (x) {
      if (x.compareGroup && x.compareGroup === m.compareGroup) x.chosen = false;
    });
    m.chosen = true;
    state.provider = m.provider;
    state.model[m.provider] = m.model;
    conv.messages.push({
      id: uid(), role: 'meta', kind: 'meta',
      text: t('modelChanged', { model: m.model }), ts: Date.now()
    });
    save();
    renderAll();
  }

  function copyText(text, btn) {
    var done = function () {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = t('copied');
      setTimeout(function () { btn.textContent = old; }, 1400);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else {
      fallbackCopy(text);
      done();
    }
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* nothing else to try */ }
    document.body.removeChild(ta);
  }

  /* -------------------------------------------------------------- models */
  async function ensureModels(provider, force) {
    var ready = targetReady(provider);
    var P0 = PROVIDERS[provider] || {};
    if (!ready.ok && !P0.publicModels) return;
    var cache = state.modelCache[provider] || [];
    if (cache.length && !force) return;
    var P = PROVIDERS[provider];
    if (!P || !P.listModels) return;
    setModelNote(t('loadingModels'), 20000);
    try {
      var ids = await P.listModels(state.keys[provider], state.bases[provider] || '');
      ids = (ids || []).filter(Boolean);
      state.modelCache[provider] = ids;
      if (!state.model[provider] && ids.length) state.model[provider] = pickDefaultModel(ids);
      var openList = !!P0.publicModels && !state.keys[provider];
      setModelNote(ids.length ? t(openList ? 'modelsLoadedOpen' : 'modelsLoaded', { n: ids.length }) : '');
      save();
    } catch (err) {
      setModelNote(t('modelsFailed', { message: describeError(err, provider).split('\n')[0] }), 15000);
    }
    renderPickers();
    renderCompareBar();
    renderHint();
  }

  /* A sensible first model: cheap/fast variants first, otherwise the provider's own order. */
  var NON_CHAT = /(image|imagen|dall|tts|whisper|transcri|audio|speech|embed|rerank|moderation|computer-use|realtime|live-|video|sora)/i;

  function pickDefaultModel(ids) {
    var chat = ids.filter(function (id) { return !NON_CHAT.test(String(id)); });
    var list = chat.length ? chat : ids;
    /* Cheap chat variants first. Word-bounded, because "gemini" contains "mini". */
    var preferred = [/(^|[-_/])mini($|[-_/])/, /flash/, /haiku/, /(^|[-_/])small($|[-_/])/, /lite/, /instant/];
    for (var i = 0; i < preferred.length; i++) {
      for (var j = 0; j < list.length; j++) {
        if (preferred[i].test(String(list[j]).toLowerCase())) return list[j];
      }
    }
    /* Aggregators list hundreds of ids: prefer a known chat vendor over whatever comes first. */
    var FIRST_CHOICE = /^(openai\/|anthropic\/)/;
    var CHAT_FAMILY = /^(google\/gemini-(?!nano-banana)|meta-llama\/|deepseek|qwen\/|mistralai\/|x-ai\/|groq\/)/;
    var k;
    for (k = 0; k < list.length; k++) {
      if (FIRST_CHOICE.test(String(list[k])) && !/:batch/.test(String(list[k]))) return list[k];
    }
    for (k = 0; k < list.length; k++) {
      if (CHAT_FAMILY.test(String(list[k])) && !/:batch/.test(String(list[k]))) return list[k];
    }
    return list[0];
  }

  /* ------------------------------------------------------------ settings */
  function corsBadge(id) {
    var P = PROVIDERS[id] || {};
    var kind = P.cors || 'unknown';
    var label = kind === 'ok' ? t('corsOk')
      : kind === 'blocked' ? t('corsBlocked')
      : kind === 'local' ? t('corsLocal')
      : t('corsUnknown');
    return el('span', { class: 'cors cors-' + kind, text: label });
  }

  function renderKeys() {
    var wrap = $('#keysList');
    if (!wrap) return;
    wrap.textContent = '';

    var persistBox = el('div', { class: 'key-persist' });
    var cb = el('input', { type: 'checkbox', id: 'persistKeys' });
    cb.checked = persistKeys;
    cb.addEventListener('change', function () {
      persistKeys = cb.checked;
      save();
      renderKeys();
      renderBanner();
    });
    persistBox.appendChild(cb);
    persistBox.appendChild(el('label', { for: 'persistKeys', text: t('persistLabel') }));
    wrap.appendChild(persistBox);
    wrap.appendChild(el('p', { class: 'key-help', text: t('persistHelp') }));
    wrap.appendChild(el('p', { class: 'key-help' + (persistKeys ? ' note-warn' : ''), text: persistKeys ? t('persistOn') : t('persistOff') }));

    PROVIDER_IDS.forEach(function (id) {
      var P = PROVIDERS[id] || {};
      var has = !!state.keys[id];
      var row = el('div', { class: 'key-row', 'data-provider': id });
      var top = el('div', { class: 'key-top' });
      top.appendChild(el('span', { class: 'dot ' + id }));
      top.appendChild(el('strong', { text: providerLabel(id) }));
      top.appendChild(corsBadge(id));
      var status = el('span', {
        class: 'status' + (has ? ' on' : ''),
        text: has ? t('keyStatusOn') : (P.keyOptional ? t('optionalKey') : t('keyStatusOff'))
      });
      top.appendChild(status);
      row.appendChild(top);

      var box = el('div', { class: 'key-input' });
      var inp = el('input', {
        type: 'password', value: state.keys[id] || '',
        placeholder: P.keyPlaceholder || '', autocomplete: 'off', spellcheck: 'false'
      });
      var loadTimer = null;
      inp.addEventListener('input', function () {
        state.keys[id] = inp.value.trim();
        if (state.keys[id]) noticeNote = '';
        save();
        status.textContent = state.keys[id] ? t('keyStatusOn') : (P.keyOptional ? t('optionalKey') : t('keyStatusOff'));
        status.className = 'status' + (state.keys[id] ? ' on' : '');
        renderBanner();
        if (loadTimer) clearTimeout(loadTimer);
        if (state.keys[id] && state.keys[id].length >= 8) {
          loadTimer = setTimeout(function () { ensureModels(id, true); }, 700);
        }
      });
      inp.addEventListener('change', function () {
        if (state.keys[id]) ensureModels(id, true);
      });
      box.appendChild(inp);
      box.appendChild(el('button', {
        class: 'btn ghost small', type: 'button', text: t('clearKey'),
        onclick: function () {
          state.keys[id] = '';
          inp.value = '';
          save(); renderKeys(); renderBanner();
        }
      }));
      row.appendChild(box);

      row.appendChild(el('p', { class: 'key-help', text: t('baseLabel') }));
      if (P.baseEditable) {
        var baseBox = el('div', { class: 'key-input base' });
        var baseInp = el('input', {
          type: 'url', dir: 'ltr', value: state.bases[id] || '',
          placeholder: P.baseUrl || 'https://...', autocomplete: 'off', spellcheck: 'false'
        });
        baseInp.addEventListener('input', function () {
          var v = baseInp.value.trim();
          if (v) state.bases[id] = v; else delete state.bases[id];
          save();
          renderBanner();
        });
        baseInp.addEventListener('change', function () {
          if (state.keys[id]) {
            state.keys[id] = '';
            noticeNote = t('keyClearedOnBaseChange');
          }
          save();
          renderKeys();
          renderBanner();
          renderHint();
          if (state.keys[id] || P.keyOptional) ensureModels(id, true);
        });
        baseBox.appendChild(baseInp);
        baseBox.appendChild(el('button', {
          class: 'btn ghost small', type: 'button', text: t('clearKey'),
          onclick: function () {
            delete state.bases[id];
            state.keys[id] = '';
            baseInp.value = '';
            save(); renderKeys(); renderBanner();
          }
        }));
        row.appendChild(baseBox);
      } else {
        row.appendChild(el('p', { class: 'key-help base-fixed', dir: 'ltr', text: P.baseUrl }));
      }

      if (id === 'openai') row.appendChild(el('p', { class: 'key-help note-warn', text: t('openaiNote') }));
      if (id === 'ollama') row.appendChild(el('p', { class: 'key-help note-warn', text: t('ollamaNote') }));

      var help = el('p', { class: 'key-help' });
      help.appendChild(el('a', {
        href: P.keyUrl, target: '_blank', rel: 'noopener',
        text: t('getKey') + ': ' + (id === 'custom' ? 'OpenRouter / OpenAI-compatible' : P.label)
      }));
      row.appendChild(help);
      wrap.appendChild(row);
    });
  }

  function openSettings() {
    $('#defaultSystem').value = state.defaultSystem || '';
    renderKeys();
    var d = $('#settingsDialog');
    if (!d.open) d.showModal();
  }

  function openSys() {
    var conv = ensureConv();
    $('#sysText').value = conv.system || '';
    var d = $('#sysDialog');
    if (!d.open) d.showModal();
  }

  function autoGrow(ta) {
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 180) + 'px';
  }

  function closeSidebar() {
    $('#app').removeAttribute('data-sidebar');
  }

  /* ---------------------------------------------------------------- wire */
  function wire() {
    $('#sendBtn').addEventListener('click', send);
    $('#attachBtn').addEventListener('click', function () { $('#fileInput').click(); });
    $('#fileInput').addEventListener('change', function (ev) {
      addFiles(ev.target.files);
      ev.target.value = '';
    });
    $('#stopBtn').addEventListener('click', function () {
      controllers.slice().forEach(function (c) { try { c.abort(); } catch (e) { /* ignore */ } });
    });
    $('#input').addEventListener('input', function (ev) { autoGrow(ev.target); });
    $('#input').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && !ev.shiftKey && !isCoarse() && !ev.isComposing) {
        ev.preventDefault();
        send();
      }
    });
    $('#providerSelect').addEventListener('change', function (ev) {
      state.provider = ev.target.value;
      save();
      renderPickers();
      renderBanner();
      renderAttachState();
      ensureModels(state.provider);
    });
    $('#modelInput').addEventListener('input', function (ev) {
      state.model[state.provider] = ev.target.value.trim();
      save();
    });
    $('#refreshModelsBtn').addEventListener('click', function () {
      ensureModels(state.provider, true);
    });
    $('#compareToggle').addEventListener('change', function (ev) {
      state.compareOn = ev.target.checked;
      save();
      renderCompareBar();
      renderBanner();
      renderHint();
    });
    $('#newChatBtn').addEventListener('click', function () { newConv(); closeSidebar(); });
    $('#cmpBtn').addEventListener('click', function () { openComparisons(); closeSidebar(); });
    $('#cmpClearBtn').addEventListener('click', function () {
      if (!state.comparisons || !state.comparisons.length) return;
      if (!window.confirm(t('cmpClearConfirm'))) return;
      state.comparisons = [];
      save();
      renderComparisons();
    });
    $('#settingsBtn').addEventListener('click', openSettings);
    $('#sysBtn').addEventListener('click', openSys);
    $('#langBtn').addEventListener('click', function () {
      state.lang = state.lang === 'ar' ? 'en' : 'ar';
      save();
      renderAll();
    });
    $('#menuBtn').addEventListener('click', function () {
      $('#app').setAttribute('data-sidebar', 'open');
    });
    $('#scrim').addEventListener('click', closeSidebar);
    $('#clearAllBtn').addEventListener('click', function () {
      if (!state.conversations.length) return;
      if (!window.confirm(t('clearAllConfirm'))) return;
      state.conversations = [];
      state.activeId = null;
      ensureConv();
      save();
      renderAll();
    });

    $('#defaultSystem').addEventListener('input', function (ev) {
      state.defaultSystem = ev.target.value;
      save();
    });
    $('#clearKeysBtn').addEventListener('click', function () {
      if (!window.confirm(t('clearKeysConfirm'))) return;
      PROVIDER_IDS.forEach(function (id) { state.keys[id] = ''; });
      save();
      renderKeys();
      renderBanner();
    });
    $('#clearDataBtn').addEventListener('click', function () {
      if (!window.confirm(t('clearDataConfirm'))) return;
      try {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(KEYS_KEY);
      } catch (e) { /* ignore */ }
      window.location.reload();
    });
    $('#sysSave').addEventListener('click', function () {
      var conv = ensureConv();
      conv.system = $('#sysText').value;
      save();
      renderAll();
      $('#sysDialog').close();
    });
    $('#sysReset').addEventListener('click', function () {
      $('#sysText').value = state.defaultSystem || '';
    });

    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: light)');
      var onChange = function () { if (state.theme === 'auto') applyTheme(); };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }
  }

  /* ---------------------------------------------------------------- boot */
  function init() {
    var body = $('#settingsDialog .sheet-body');
    var themeSelect = el('select', { id: 'themeSelect' }, [
      el('option', { value: 'auto' }),
      el('option', { value: 'dark' }),
      el('option', { value: 'light' })
    ]);
    themeSelect.addEventListener('change', function () {
      state.theme = themeSelect.value;
      save();
      applyTheme();
    });
    var themeField = el('div', { class: 'field' }, [
      el('label', { id: 'themeLabel', for: 'themeSelect' }),
      themeSelect
    ]);
    var rowEl = $('.row', body);
    body.insertBefore(themeField, rowEl);

    wire();
    if (!activeConv()) ensureConv();
    renderAll();
    $('#compareToggle').checked = !!state.compareOn;
    if (targetReady(state.provider).ok) ensureModels(state.provider);
    scrollBottom(true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
