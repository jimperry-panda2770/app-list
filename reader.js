'use strict';
/* Reads the tester checklist of an app that is still in testing, from its own checks.js: APP.tests = { '1.0.0': [['id', 'what to do', 'what should happen'], …] }.
   The file is read as text and never run. Only plain words in lists are understood. Anything else makes it stop, and the page says that the steps couldn't be loaded.
   Gives back [[version, [[id, what, want], …]], …], in the order of the file. */
self.readChecks = text => {
  const start = /\bAPP\.tests\s*=\s*/.exec(text); if (!start) throw new Error('no list');
  let i = start.index + start[0].length;
  const stop = () => { throw new Error(`something unexpected at ${i}`); };
  const skip = () => { const gap = /(?:\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*/y; gap.lastIndex = i; gap.exec(text); i = gap.lastIndex; };
  function word() {
    const quote = text[i++]; let out = '';
    for (; i < text.length; i++) {
      const c = text[i];
      if (c === quote) { i++; return out; }
      if (c === '\n' && quote !== '`') stop();
      if (c === '$' && quote === '`' && text[i + 1] === '{') stop();
      if (c !== '\\') { out += c; continue; }
      const next = text[++i];
      if (next === 'u') { const code = /^[0-9a-f]{4}/i.exec(text.slice(i + 1, i + 5)); if (!code) stop(); out += String.fromCharCode(parseInt(code[0], 16)); i += 4; } else if (next === 'n') out += '\n'; else if (/[\\'"`]/.test(next)) out += next; else stop();
    }
    return stop();
  }
  // Goes through what is between two brackets, with a comma after each part
  function parts(close, one) { const out = []; i++; for (;;) { skip(); if (text[i] === close) { i++; return out; } out.push(one()); skip(); if (text[i] === ',') i++; else if (text[i] !== close) stop(); } }
  const isWord = () => text[i] === "'" || text[i] === '"' || text[i] === '`', needWord = () => (isWord() ? word() : stop()), row = () => (text[i] === '[' ? parts(']', needWord) : stop());
  skip(); if (text[i] !== '{') stop();
  return parts('}', () => { const version = needWord(); skip(); if (text[i++] !== ':') stop(); skip(); return [version, text[i] === '[' ? parts(']', row) : stop()]; });
};
