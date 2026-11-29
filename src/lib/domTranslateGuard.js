/**
 * Safeguard React DOM reconciliation against third-party DOM mutators such as
 * Chrome/Edge Google Translate (which wraps bare Text nodes inside <font><font>...</font></font>),
 * Safari Translate, Grammarly, and other browser extensions.
 *
 * Without this guard, swapping a conditional sibling element (e.g. <Play /> -> <Pause />)
 * next to a translated text node throws:
 *   - NotFoundError: Failed to execute 'insertBefore' on 'Node'
 *   - NotFoundError: Failed to execute 'removeChild' on 'Node'
 *
 * Reference: https://github.com/facebook/react/issues/11538
 */
export function installDomTranslateGuard() {
  if (typeof Node === 'undefined' || !Node.prototype || Node.prototype.__domTranslateGuarded) {
    return;
  }

  const originalRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function removeChildGuarded(child) {
    if (child && child.parentNode !== this) {
      return child;
    }
    return originalRemoveChild.apply(this, arguments);
  };

  const originalInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function insertBeforeGuarded(newNode, referenceNode) {
    if (referenceNode && referenceNode.parentNode !== this) {
      // If a translator wrapped referenceNode inside <font>...</font> under `this`,
      // find the direct child wrapper of `this` so `newNode` still mounts in exact visual order.
      let anchor = referenceNode.parentNode;
      while (anchor && anchor.parentNode !== this) {
        anchor = anchor.parentNode;
      }
      if (anchor && anchor.parentNode === this) {
        return originalInsertBefore.call(this, newNode, anchor);
      }
      return this.appendChild(newNode);
    }
    return originalInsertBefore.apply(this, arguments);
  };

  Object.defineProperty(Node.prototype, '__domTranslateGuarded', {
    value: true,
    configurable: true,
  });
}
