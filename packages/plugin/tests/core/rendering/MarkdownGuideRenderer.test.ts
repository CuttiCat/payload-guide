import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { toHtml } from "hast-util-to-html"
import type { EntityType } from "payload"
import type { GuideSection } from "#/core/GuideSection/index.ts"
import { MarkdownGuideRenderer } from "#/core/rendering/MarkdownGuideRenderer.ts"

describe("MarkdownGuideRenderer", () => {
  test("render turns GitHub alerts into guide-alert elements", () => {
    assert.equal(
      html("> [!WARNING]\n> Do not delete it."),
      '<guide-alert kind="warning">\n<p>Do not delete it.</p>\n</guide-alert>'
    )
  })

  test("render reads an alert marker in any case, as GitHub does", () => {
    assert.equal(html("> [!tip]\n> Hi."), '<guide-alert kind="tip">\n<p>Hi.</p>\n</guide-alert>')
  })

  test("render keeps a marker with text on its line a blockquote", () => {
    assert.equal(html("> [!NOTE] Hi."), "<blockquote>\n<p>[!NOTE] Hi.</p>\n</blockquote>")
  })

  test("render drops the hard break after a marker followed by two spaces or a backslash", () => {
    for (const marker of ["[!NOTE]  ", "[!NOTE]\\"]) {
      assert.equal(
        html(`> ${marker}\n> Text`),
        '<guide-alert kind="note">\n<p>Text</p>\n</guide-alert>'
      )
    }
  })

  test("render keeps a plain blockquote and an unknown marker as they are", () => {
    assert.equal(html("> Quote"), "<blockquote>\n<p>Quote</p>\n</blockquote>")
    assert.equal(html("> [!HINT] x"), "<blockquote>\n<p>[!HINT] x</p>\n</blockquote>")
  })

  test("render drops an alert marker that stands alone in its paragraph", () => {
    assert.equal(
      html("> [!NOTE]\n>\n> Second paragraph."),
      '<guide-alert kind="note">\n<p>Second paragraph.</p>\n</guide-alert>'
    )
  })

  test("render turns a paragraph of links into a row of actions", () => {
    assert.equal(
      html("[A](collections/a) [B](https://example.com)"),
      "<guide-actions>" +
        '<guide-action href="/cms/collections/a">A</guide-action>' +
        '<guide-action href="https://example.com" external>B</guide-action>' +
        "</guide-actions>"
    )
  })

  test("render gives every action an external flag", () => {
    const tree = render("[A](./) [B](https://example.com)")
    const row = tree.children[0]
    const actions = row?.type === "element" ? row.children : []

    assert.deepEqual(
      actions.map(node => (node.type === "element" ? node.properties : undefined)),
      [
        { href: "/cms", external: false },
        { href: "https://example.com", external: true },
      ]
    )
  })

  test("render opens links to other sites in a new tab and leaves anchors alone", () => {
    assert.equal(
      html("See [docs](https://example.com), [prices](#prices) and [x](//cdn.example.com)."),
      '<p>See <a href="https://example.com" target="_blank" rel="noreferrer">docs</a>, ' +
        '<a href="#prices">prices</a> and ' +
        '<a href="//cdn.example.com" target="_blank" rel="noreferrer">x</a>.</p>'
    )
  })

  test("render keeps mailto and tel links in the same tab", () => {
    assert.equal(
      html("Write to [us](mailto:a@example.com) or [call](tel:+100)."),
      '<p>Write to <a href="mailto:a@example.com">us</a> or <a href="tel:+100">call</a>.</p>'
    )
  })

  test("render does not follow a link with a scheme outside http, https, mailto and tel", () => {
    assert.equal(html("Run [this](javascript:alert(1))."), "<p>Run this.</p>")
    assert.equal(
      html("[A](javascript:alert(1)) [B](collections/b)"),
      '<guide-actions><guide-action href="/cms/collections/b">B</guide-action></guide-actions>'
    )
  })

  test("render does not follow a link that does not parse", () => {
    for (const url of ["https://", "http://example.com:99999", "http://[oops"]) {
      assert.equal(html(`See [this](${url}).`), "<p>See this.</p>", url)
    }
  })

  test("render does not follow an empty link", () => {
    assert.equal(html("See [this]()."), "<p>See this.</p>")
  })

  test("render checks an encoded slug as the router decodes it", () => {
    assert.equal(html("Open [it](globals/se%63ret)."), "<p>Open it.</p>")
    assert.equal(html("Open [it](%63ollections/secret)."), "<p>Open it.</p>")
    assert.equal(html("Open [it](globals/%E0)."), "<p>Open it.</p>")
  })

  test("render reads a scheme in any case", () => {
    assert.equal(
      html("[A](HTTPS://example.com)"),
      '<guide-actions><guide-action href="HTTPS://example.com" external>A</guide-action>' +
        "</guide-actions>"
    )
  })

  test("render handles reference links like inline ones", () => {
    assert.equal(
      html("[Open][s] [Secret][x]\n\n[s]: collections/s\n[x]: globals/secret"),
      '<guide-actions><guide-action href="/cms/collections/s">Open</guide-action></guide-actions>'
    )
  })

  test("render drops an alert left empty", () => {
    assert.equal(html("> [!NOTE]\n\nText"), "<p>Text</p>")
    assert.equal(html("> [!TIP]\n> [Secret](globals/secret)\n\nText"), "<p>Text</p>")
  })

  test("render resolves ./, ../ and a query against the admin root", () => {
    assert.equal(
      html("[A](./globals/site) [B](../../account) [C](?tab=1#top)"),
      "<guide-actions>" +
        '<guide-action href="/cms/globals/site">A</guide-action>' +
        '<guide-action href="/cms/account">B</guide-action>' +
        '<guide-action href="/cms?tab=1#top">C</guide-action>' +
        "</guide-actions>"
    )
  })

  test("render asks canRead about collections and globals only", () => {
    const asked: [EntityType, string][] = []

    new MarkdownGuideRenderer().render(
      section("[A](collections/posts/1) [B](globals/site) [C](account) [D](/collections/x)"),
      {
        adminRoute: "/cms",
        canRead: (type, slug) => {
          asked.push([type, slug])
          return true
        },
      }
    )

    assert.deepEqual(asked, [
      ["collections", "posts"],
      ["globals", "site"],
    ])
  })

  test("render keeps links inside text inline", () => {
    assert.equal(
      html("Open [users](collections/users) first."),
      '<p>Open <a href="/cms/collections/users">users</a> first.</p>'
    )
  })

  test("render drops links the viewer cannot read from a row and the row when empty", () => {
    assert.equal(
      html("[Secret](globals/secret) [A](collections/a)"),
      '<guide-actions><guide-action href="/cms/collections/a">A</guide-action></guide-actions>'
    )
    assert.equal(html("[Secret](globals/secret)\n\nText"), "<p>Text</p>")
  })

  test("render turns inline links the viewer cannot read into text", () => {
    assert.equal(
      html("See [the **secret**](globals/secret) page."),
      "<p>See the <strong>secret</strong> page.</p>"
    )
  })

  test("render maps the admin root and an admin route of /", () => {
    assert.equal(html("Go [home](./)."), '<p>Go <a href="/cms">home</a>.</p>')
    assert.equal(html("Go [there](account).", "/"), '<p>Go <a href="/account">there</a>.</p>')
  })

  test("render keeps site paths as they are", () => {
    assert.equal(html("See [the blog](/blog)."), '<p>See <a href="/blog">the blog</a>.</p>')
  })

  test("render drops raw HTML", () => {
    assert.equal(html("Text <script>alert(1)</script>"), "<p>Text alert(1)</p>")
  })

  test("render prefixes footnote ids with the section id and drops footnote labels", () => {
    assert.equal(
      html("A[^1] and B[^1].\n\n[^1]: One"),
      '<p>A<sup><a href="#cutticat-guide-media--fn-1" id="cutticat-guide-media--fnref-1" ' +
        "data-footnote-ref>1</a></sup> and B" +
        '<sup><a href="#cutticat-guide-media--fn-1" id="cutticat-guide-media--fnref-1-2" ' +
        "data-footnote-ref>1</a></sup>.</p>\n" +
        '<section data-footnotes class="footnotes"><ol>\n' +
        '<li id="cutticat-guide-media--fn-1">\n<p>One ' +
        '<a href="#cutticat-guide-media--fnref-1" data-footnote-backref="" ' +
        'class="data-footnote-backref">↩</a> ' +
        '<a href="#cutticat-guide-media--fnref-1-2" data-footnote-backref="" ' +
        'class="data-footnote-backref">↩<sup>2</sup></a></p>\n</li>\n</ol>\n</section>'
    )
  })

  test("render keeps a footnote of a link only out of action rows", () => {
    const output = html("A[^1]\n\n[^1]: [Docs](collections/docs)")

    assert.ok(output.includes('<p><a href="/cms/collections/docs">Docs</a> <a href="#'), output)
    assert.ok(!output.includes("guide-actions"), output)
  })

  test("render keeps links in a loose list item links, as in a tight one", () => {
    assert.equal(
      html("- [Secret](globals/secret)\n\n- [Media](collections/media)"),
      "<ul>\n<li>\n<p>Secret</p>\n</li>\n<li>\n" +
        '<p><a href="/cms/collections/media">Media</a></p>\n' +
        "</li>\n</ul>"
    )
  })

  test("render turns a paragraph of links in an alert into a row", () => {
    assert.equal(
      html("> [!TIP]\n> [Media](collections/media)"),
      '<guide-alert kind="tip">\n<guide-actions>' +
        '<guide-action href="/cms/collections/media">Media</guide-action>' +
        "</guide-actions>\n</guide-alert>"
    )
  })

  test("render drops an empty blockquote with an empty one inside", () => {
    assert.equal(html("> >\n\nText"), "<p>Text</p>")
  })

  test("render keeps a marker in a list or a quote text, as GitHub does", () => {
    assert.equal(
      html("- > [!NOTE]\n  > Hi."),
      "<ul>\n<li>\n<blockquote>\n<p>[!NOTE]\nHi.</p>\n</blockquote>\n</li>\n</ul>"
    )
    assert.equal(
      html("> > [!NOTE]\n> > Hi."),
      "<blockquote>\n<blockquote>\n<p>[!NOTE]\nHi.</p>\n</blockquote>\n</blockquote>"
    )
  })

  test("render keeps a link alone in a tight list item a link", () => {
    assert.equal(
      html("- [A](collections/a)"),
      '<ul>\n<li><a href="/cms/collections/a">A</a></li>\n</ul>'
    )
  })

  test("render supports GFM tables, strikethrough, task lists and autolinks", () => {
    const output = html("| a |\n| --- |\n| b |\n\n~~x~~\n\n- [ ] task\n\nwww.example.com")

    for (const tag of ["<table>", "<del>", 'type="checkbox"', 'href="http://www.example.com"']) {
      assert.ok(output.includes(tag), tag)
    }
  })

  test("render returns a new tree for every call", () => {
    const renderer = new MarkdownGuideRenderer()
    const body = section("Text")

    assert.notEqual(renderer.render(body, context()), renderer.render(body, context()))
  })
})

// Helpers

/**
 * @param body - Section body.
 * @returns A section with that body.
 */
function section(body: string): GuideSection {
  return { id: "media", language: "en", title: "Media", order: 1, body }
}

/**
 * @param adminRoute - `routes.admin` to map links to.
 * @returns Context of a viewer who cannot read the `secret` global.
 */
function context(adminRoute: string = "/cms") {
  return {
    adminRoute,
    canRead: (_type: EntityType, slug: string) => slug !== "secret",
  }
}

/**
 * @param body - Section body.
 * @param adminRoute - `routes.admin` to map links to.
 * @returns The rendered tree.
 */
function render(body: string, adminRoute?: string) {
  return new MarkdownGuideRenderer().render(section(body), context(adminRoute))
}

/**
 * @param body - Section body.
 * @param adminRoute - `routes.admin` to map links to.
 * @returns HTML of the rendered tree.
 */
function html(body: string, adminRoute?: string): string {
  return toHtml(render(body, adminRoute))
}
