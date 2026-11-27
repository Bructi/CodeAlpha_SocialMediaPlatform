/**
 * Markdown & Code Syntax Highlighting Engine
 * Securely transforms markdown, code blocks, and inline code into high-tech formatted HTML.
 */

export function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function formatContent(text) {
  if (!text) return '';

  // 1. Extract and preserve code blocks
  const codeBlocks = [];
  let processed = text.replace(/```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g, (match, lang, code) => {
    const placeholder = `__CODE_BLOCK_${codeBlocks.length}__`;
    codeBlocks.push({ lang: lang.trim() || 'code', code: code.trim() });
    return placeholder;
  });

  // 2. Escape HTML on text outside code blocks
  processed = escapeHtml(processed);

  // 3. Format inline code: `code`
  processed = processed.replace(/`([^`\n]+)`/g, '<code class="inline-code">$1</code>');

  // 4. Format bold: **text**
  processed = processed.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');

  // 5. Format italic: *text* or _text_
  processed = processed.replace(/(?:^|[^\w])\*([^*\n]+)\*(?:[^\w]|$)/g, ' <em>$1</em> ');

  // 6. Format links: https://...
  processed = processed.replace(
    /(https?:\/\/[^\s<]+)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer" class="post-link">$1</a>'
  );

  // 7. Format blockquotes: > quote
  processed = processed.replace(
    /(?:^|\n)&gt;\s*([^\n]+)/g,
    '<blockquote class="post-quote">$1</blockquote>'
  );

  // 8. Re-insert formatted code blocks with language badge and copy action
  codeBlocks.forEach((block, idx) => {
    const escapedCode = escapeHtml(block.code);
    const blockHtml = `
      <div class="code-block-wrap">
        <div class="code-header">
          <span class="code-lang-badge">${escapeHtml(block.lang.toUpperCase())}</span>
          <button type="button" class="btn-copy-code" data-code="${encodeURIComponent(block.code)}">
            <span class="copy-icon">📋</span> Copy
          </button>
        </div>
        <pre class="code-pre"><code class="language-${escapeHtml(block.lang)}">${highlightSyntax(escapedCode, block.lang)}</code></pre>
      </div>
    `;
    processed = processed.replace(`__CODE_BLOCK_${idx}__`, blockHtml);
  });

  return processed;
}

/**
 * Lightweight native regex syntax highlighter for JS, TS, HTML, Python, Rust, SQL
 */
function highlightSyntax(code, lang) {
  let highlighted = code;

  // Comments
  highlighted = highlighted.replace(/(\/\/[^\n]*|#[^\n]*)/g, '<span class="token-comment">$1</span>');
  
  // Strings ("..." or '...' or `...`)
  highlighted = highlighted.replace(/(&quot;[\s\S]*?&quot;|&#039;[\s\S]*?&#039;)/g, '<span class="token-string">$1</span>');

  // Keywords
  const keywords = /\b(const|let|var|function|return|if|else|for|while|import|export|from|async|await|class|try|catch|new|this|typeof|fn|pub|impl|struct|enum|def|SELECT|FROM|WHERE|INSERT|UPDATE|DELETE|JOIN|ORDER|BY|LIMIT|GROUP|CREATE|TABLE)\b/g;
  highlighted = highlighted.replace(keywords, '<span class="token-keyword">$1</span>');

  // Numbers & Booleans
  highlighted = highlighted.replace(/\b(\d+|true|false|null|undefined|None)\b/g, '<span class="token-literal">$1</span>');

  // Function calls: word(
  highlighted = highlighted.replace(/\b([a-zA-Z_$][a-zA-Z0-9_$]*)(?=\()/g, '<span class="token-function">$1</span>');

  return highlighted;
}

// Global copy button delegator
if (typeof document !== 'undefined') {
  document.addEventListener('click', async (e) => {
    const copyBtn = e.target.closest('.btn-copy-code');
    if (!copyBtn) return;
    const rawCode = decodeURIComponent(copyBtn.dataset.code || '');
    try {
      await navigator.clipboard.writeText(rawCode);
      const originalText = copyBtn.innerHTML;
      copyBtn.innerHTML = '<span class="copy-icon">✓</span> Copied!';
      copyBtn.classList.add('copied');
      setTimeout(() => {
        copyBtn.innerHTML = originalText;
        copyBtn.classList.remove('copied');
      }, 2000);
    } catch (err) {
      console.error('Clipboard copy failed:', err);
    }
  });
}
