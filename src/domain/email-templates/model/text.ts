import { BLOCK_NAMES, SAMPLE_VARIABLES } from '../data/builder-constants'
import type { MailNode } from '../types'

const VARIABLE = /\{\{\s*([\w.]+)\s*\}\}/g

export const substitute = (value: string) =>
  value.replace(VARIABLE, (match, key: string) => SAMPLE_VARIABLES[key] ?? match)

const ALLOWED_TAGS = new Set(['B', 'I', 'U', 'A', 'BR', 'STRONG', 'EM', 'DIV', 'P', 'SPAN'])
const SAFE_HREF = /^(https?:|mailto:|#|\{\{)/i

function sanitiseChildren(parent: Node) {
  for (const child of Array.from(parent.childNodes)) {
    if (child.nodeType === Node.ELEMENT_NODE && child instanceof Element) {
      sanitiseChildren(child)
      if (!ALLOWED_TAGS.has(child.tagName)) {
        child.replaceWith(...Array.from(child.childNodes))
        continue
      }
      for (const attribute of Array.from(child.attributes)) {
        const keep =
          child.tagName === 'A' && attribute.name === 'href' && SAFE_HREF.test(attribute.value)
        if (!keep) child.removeAttribute(attribute.name)
      }
    } else if (child.nodeType !== Node.TEXT_NODE) {
      child.remove()
    }
  }
}

export function sanitiseHtml(html: string) {
  const template = document.createElement('template')
  template.innerHTML = html
  sanitiseChildren(template.content)
  return template.innerHTML
}

export function nodeLabel(node: MailNode) {
  if (node.type === 'text') {
    const plain = (node.html ?? '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    return plain ? plain.slice(0, 30) : 'Text'
  }
  if (node.type === 'button') return `Button · ${node.p.label ?? ''}`
  return BLOCK_NAMES[node.type]
}
