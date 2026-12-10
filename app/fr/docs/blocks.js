import { Fragment } from 'react';
import Link from 'next/link';

/* Rendu du sous-ensemble de Markdown utilisé par les pages : **gras**,
   `code`, [lien](href). Pas de dépendance externe. */
const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;

export function renderInline(text, prefix = 'i') {
  const parts = String(text || '').split(INLINE).filter((part) => part !== '');
  return parts.map((part, i) => {
    const key = `${prefix}-${i}`;
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code className="d-icode" key={key}>
          {part.slice(1, -1)}
        </code>
      );
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      return (
        <Link href={link[2]} key={key}>
          {link[1]}
        </Link>
      );
    }
    return <Fragment key={key}>{part}</Fragment>;
  });
}

export function slugId(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/* Table des matières : les h2, et les h3 qui suivent un h2. */
export function tocOf(blocks = []) {
  const out = [];
  let seenH2 = false;
  for (const block of blocks) {
    if (block.t === 'h2') {
      seenH2 = true;
      out.push({ id: slugId(block.text), text: block.text, sub: false });
    } else if (block.t === 'h3' && seenH2) {
      out.push({ id: slugId(block.text), text: block.text, sub: true });
    }
  }
  return out;
}

const NOTE_ICON = { info: 'i', warn: '!', tip: '✦' };

function Block({ block, index }) {
  const key = `b${index}`;
  switch (block.t) {
    case 'h2':
      return <h2 id={slugId(block.text)}>{renderInline(block.text, key)}</h2>;
    case 'h3':
      return <h3 id={slugId(block.text)}>{renderInline(block.text, key)}</h3>;
    case 'p':
      return <p>{renderInline(block.text, key)}</p>;
    case 'ul':
      return (
        <ul>
          {block.items.map((item, i) => (
            <li key={i}>{renderInline(item, `${key}-${i}`)}</li>
          ))}
        </ul>
      );
    case 'code':
      return (
        <div className="d-code">
          {(block.title || block.lang) && (
            <div className="d-code-top">
              <span>{block.title || ''}</span>
              <span>{block.lang || ''}</span>
            </div>
          )}
          <pre>
            <code>{block.code}</code>
          </pre>
        </div>
      );
    case 'note':
      return (
        <div className={`d-note ${block.kind || 'info'}`}>
          <span className="d-note-ico" aria-hidden="true">
            {NOTE_ICON[block.kind] || NOTE_ICON.info}
          </span>
          <div>
            {block.title && <b>{block.title}</b>}
            <p>{renderInline(block.text, key)}</p>
          </div>
        </div>
      );
    case 'table':
      return (
        <div className="d-tablewrap">
          <table className="d-table">
            <thead>
              <tr>
                {block.head.map((cell, i) => (
                  <th key={i}>{cell}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td key={c}>{renderInline(cell, `${key}-${r}-${c}`)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'kv':
      return (
        <div className="d-tablewrap">
          <table className="d-table">
            <tbody>
              {block.items.map(([label, value], i) => (
                <tr key={i}>
                  <td>
                    <b>{label}</b>
                  </td>
                  <td>{renderInline(value, `${key}-${i}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'steps':
      return (
        <div className="d-steps">
          {block.items.map((step, i) => (
            <div className="d-step" key={i}>
              <b>{step.title}</b>
              <p>{renderInline(step.text, `${key}-${i}`)}</p>
            </div>
          ))}
        </div>
      );
    case 'cards':
      return (
        <div className="d-cards">
          {block.items.map((card, i) => (
            <Link className="d-card" href={card.href} key={i}>
              <b>{card.title}</b>
              <span>{card.desc}</span>
            </Link>
          ))}
        </div>
      );
    default:
      return null;
  }
}

export function Blocks({ blocks }) {
  return blocks.map((block, i) => <Block block={block} index={i} key={i} />);
}
