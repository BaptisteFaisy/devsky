import CopyButton from './copy-button.js';

export function Code({ file = 'terminal', children }) {
  const text = String(children ?? '').replace(/\n$/, '');
  return (
    <div className="d-code">
      <div className="d-code-top">
        <span className="d-code-file">{file}</span>
        <CopyButton text={text} />
      </div>
      <pre>
        <code>{text}</code>
      </pre>
    </div>
  );
}

export function Callout({ tone = 'info', title, children }) {
  return (
    <aside className={`d-call ${tone}`}>
      <span className="d-call-ic" aria-hidden="true">
        {tone === 'warn' ? '!' : tone === 'tip' ? '✓' : 'i'}
      </span>
      <div>
        {title ? <b>{title}</b> : null}
        {children}
      </div>
    </aside>
  );
}

export function Chips({ items }) {
  return (
    <div className="d-chips">
      {items.map((item) => (
        <span className="d-chip" key={item}>{item}</span>
      ))}
    </div>
  );
}
