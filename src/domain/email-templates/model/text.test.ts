import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { builtinEnvironments } from 'vitest/runtime'

import { cleanStyle, isKeptHref, sanitiseHtml } from './text'

let teardown: () => unknown = () => undefined

beforeAll(async () => {
  const environment = await builtinEnvironments.jsdom.setup(globalThis, {})
  teardown = () => environment.teardown(globalThis)
})

afterAll(() => teardown())

describe('isKeptHref', () => {
  it.each([
    'http://a.b',
    'https://a.b/c',
    'mailto:a@b.c',
    'tel:+33123456789',
    '/path',
    'relative/path',
    '#top',
    '{{reset_link}}',
    'HTTPS://A.B',
  ])('keeps %s', (href) => {
    expect(isKeptHref(href)).toBe(true)
  })

  it.each(['javascript:alert(1)', 'java\tscript:alert(1)', 'data:text/html,x', 'ftp://a.b', ''])(
    'refuses %j',
    (href) => {
      expect(isKeptHref(href)).toBe(false)
    }
  )
})

describe('cleanStyle', () => {
  it('keeps the whitelisted properties only', () => {
    expect(cleanStyle('margin:0;color:#fff;font-size:24px;text-align:center')).toBe(
      'color: #fff; font-size: 24px; text-align: center'
    )
  })

  it.each(['position:fixed', 'color:url(x)', 'color:red}', 'color:exp\\72ession(1)'])(
    'drops %s',
    (style) => {
      expect(cleanStyle(style)).toBe('')
    }
  )
})

describe('sanitiseHtml', () => {
  it('keeps a FerrisKey heading and its whitelisted style', () => {
    const html = '<h1 style="color: #fff; font-size: 24px; text-align: center">Hi</h1>'
    expect(sanitiseHtml(html)).toBe(html)
  })

  it('drops the properties the server drops', () => {
    expect(sanitiseHtml('<h1 style="margin:0;color:#fff">Hi</h1>')).toBe(
      '<h1 style="color: #fff">Hi</h1>'
    )
  })

  it('keeps lists, tables, blockquotes and cell attributes', () => {
    const html =
      '<ul><li>a</li></ul><blockquote>q</blockquote><table width="100%"><tbody><tr><td colspan="2" valign="top">c</td></tr></tbody></table>'
    expect(sanitiseHtml(html)).toBe(html)
  })

  it('removes scripts with their content', () => {
    expect(sanitiseHtml('a<script>alert(1)</script>b')).toBe('ab')
  })

  it('removes event handlers', () => {
    expect(sanitiseHtml('<p onclick="x()">a</p>')).toBe('<p>a</p>')
  })

  it('removes a javascript href', () => {
    expect(sanitiseHtml('<a href="javascript:alert(1)">a</a>')).toBe('<a>a</a>')
  })

  it('keeps a tel, relative and placeholder href', () => {
    const html = '<a href="tel:+33123">a</a><a href="/p">b</a><a href="{{link}}">c</a>'
    expect(sanitiseHtml(html)).toBe(html)
  })

  it.each(['position:fixed', 'background:url(x)', 'color:red;position:fixed'])(
    'removes the unsafe style %s',
    (style) => {
      const out = sanitiseHtml(`<span style="${style}">a</span>`)
      expect(out).not.toContain('position')
      expect(out).not.toContain('url(')
    }
  )

  it('turns a div into a paragraph', () => {
    expect(sanitiseHtml('a<div>b</div>')).toBe('a<p>b</p>')
  })

  it('does not nest a div inside a paragraph', () => {
    expect(sanitiseHtml('<div><div>b</div></div>')).toBe('<p>b</p>')
  })

  it('unwraps tags the server does not keep', () => {
    expect(sanitiseHtml('<font color="red">a</font><img src="x">')).toBe('a')
  })
})
