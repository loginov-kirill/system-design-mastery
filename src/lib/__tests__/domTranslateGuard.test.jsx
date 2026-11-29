import React, { useState } from 'react';
import { describe, it, expect, beforeAll } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { installDomTranslateGuard } from '../domTranslateGuard';

describe('installDomTranslateGuard', () => {
  beforeAll(() => {
    installDomTranslateGuard();
  });

  it('inserts before ancestor <font> wrapper when reference text node was wrapped by browser translate', () => {
    const parent = document.createElement('button');
    const oldIcon = document.createElement('svg');
    oldIcon.setAttribute('data-icon', 'old');
    const textNode = document.createTextNode('Break Network Cable');
    parent.appendChild(oldIcon);
    parent.appendChild(textNode);

    // Simulate Chrome Google Translate wrapping `textNode` inside `<font><font>...</font></font>`
    const outerFont = document.createElement('font');
    const innerFont = document.createElement('font');
    parent.replaceChild(outerFont, textNode);
    outerFont.appendChild(innerFont);
    innerFont.appendChild(textNode);

    // Simulate React swapping `oldIcon` -> `newIcon` before `textNode`
    parent.removeChild(oldIcon);
    const newIcon = document.createElement('svg');
    newIcon.setAttribute('data-icon', 'new');

    expect(() => parent.insertBefore(newIcon, textNode)).not.toThrow();
    expect(parent.firstChild).toBe(newIcon);
    expect(parent.lastChild).toBe(outerFont);
  });

  it('does not throw NotFoundError on removeChild when child was reparented externally', () => {
    const parent = document.createElement('div');
    const child = document.createTextNode('hello');
    const externalWrapper = document.createElement('font');
    externalWrapper.appendChild(child);

    expect(() => parent.removeChild(child)).not.toThrow();
  });

  it('keeps React component tree alive when a bare text sibling is wrapped in <font> before state toggle', () => {
    function LegacyBareTextButton() {
      const [active, setActive] = useState(false);
      return (
        <button type="button" onClick={() => setActive((v) => !v)}>
          {active ? <i data-testid="icon-a" /> : <b data-testid="icon-b" />}
          Toggle Action
        </button>
      );
    }

    const { getByRole, queryByTestId } = render(<LegacyBareTextButton />);
    const btn = getByRole('button');
    const bareText = Array.from(btn.childNodes).find((n) => n.nodeType === Node.TEXT_NODE);
    expect(bareText).toBeTruthy();

    // Wrap the bare Text node in <font><font>...</font></font> just like Chrome Translate
    const outerFont = document.createElement('font');
    const innerFont = document.createElement('font');
    btn.replaceChild(outerFont, bareText);
    outerFont.appendChild(innerFont);
    innerFont.appendChild(bareText);

    expect(() => fireEvent.click(btn)).not.toThrow();
    expect(queryByTestId('icon-a')).toBeTruthy();
    expect(btn.firstChild).toBe(queryByTestId('icon-a'));
  });
});
