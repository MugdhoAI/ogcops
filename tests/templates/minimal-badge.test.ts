import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import minimalBadge from '@/templates/product/minimal-badge';
import type { SatoriElement } from '@/templates/types';

function textContent(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (Array.isArray(node)) return node.flatMap(textContent);
  if (node && typeof node === 'object' && 'props' in node) {
    return textContent((node as SatoriElement).props.children);
  }
  return [];
}

function toReactNode(node: unknown): React.ReactNode {
  if (node == null || typeof node === 'string' || typeof node === 'number' || typeof node === 'boolean') {
    return node;
  }
  if (Array.isArray(node)) return node.map(toReactNode);
  if (typeof node !== 'object' || !('type' in node) || !('props' in node)) return null;

  const element = node as { type: string; props: Record<string, unknown> & { children?: unknown } };
  const { children, ...props } = element.props;
  return React.createElement(
    element.type,
    props as React.HTMLAttributes<HTMLElement>,
    toReactNode(children)
  );
}

function render(overrides: Record<string, string> = {}) {
  return minimalBadge.render({ ...minimalBadge.defaults, ...overrides }) as SatoriElement;
}

function renderHtml(overrides: Record<string, string> = {}) {
  return renderToString(toReactNode(render(overrides)));
}

function badgesRow(root: SatoriElement): SatoriElement {
  return (root.props.children as SatoriElement[])[0];
}

describe('product-minimal-badge', () => {
  it('hides the version chip when Version is cleared or whitespace-only and keeps the status pill', () => {
    for (const blank of ['', '   ']) {
      const root = render({ version: blank });
      const html = renderHtml({ version: blank });
      const rowChildren = badgesRow(root).props.children as SatoriElement[];

      expect(rowChildren).toHaveLength(1);
      expect(textContent(rowChildren[0])).toContain('stable');
      expect(html).not.toContain('v2.0');
      expect(html).not.toContain('JetBrains Mono');
      expect(html).toContain('stable');
    }
  });

  it('keeps defaults unchanged', () => {
    const root = render();
    const html = renderHtml();
    const rowChildren = badgesRow(root).props.children as SatoriElement[];

    expect(rowChildren).toHaveLength(2);
    expect(textContent(root)).toEqual(
      expect.arrayContaining(['v2.0', 'stable', 'Your Product', 'The fastest way to build modern apps.'])
    );
    expect(html).toContain('v2.0');
    expect(html).toContain('stable');
    expect(html).not.toContain('…');
  });

  it('caps a really long Version at 40 characters so it stays next to the Status pill', () => {
    const root = render({ version: 'V'.repeat(100) });
    const row = badgesRow(root);
    const rowChildren = row.props.children as SatoriElement[];

    expect(row.props.style).toMatchObject({
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
    });
    expect(row.props.style.flexWrap).not.toBe('wrap');
    expect(rowChildren).toHaveLength(2);
    expect(textContent(rowChildren[0])).toEqual([`${'V'.repeat(39)}…`]);
    expect(textContent(rowChildren[0])[0]).toHaveLength(40);
    expect(textContent(rowChildren[0])[0]).not.toContain('\n');
    expect(textContent(rowChildren[1])).toContain('stable');
  });

  it('caps a really long Site Name at 60 characters on one line', () => {
    const root = render({ siteName: 'S'.repeat(100) });
    const children = root.props.children as SatoriElement[];
    const siteName = children[children.length - 1];

    expect(siteName.type).toBe('span');
    expect(textContent(siteName)).toEqual([`${'S'.repeat(59)}…`]);
    expect(textContent(siteName)[0]).toHaveLength(60);
    expect(textContent(siteName)[0]).not.toContain('\n');
  });

  it('keeps a 40-character Version and a 60-character Site Name in full', () => {
    const version = 'V'.repeat(40);
    const siteName = 'S'.repeat(60);
    const root = render({ version, siteName });

    expect(textContent(root)).toContain(version);
    expect(textContent(root)).toContain(siteName);
    expect(renderHtml({ version, siteName })).not.toContain('…');
  });
});
