import { Component, CustomElement } from '@readymade/core';

import style from './modal.css?raw';
import template from './modal.html?raw';

@Component({
  selector: 'rd-modal',
  style: style,
  template: template,
})
class ModalComponent extends CustomElement {
  private boundKeyListener: (e: KeyboardEvent) => void;
  private boundCloseListener: (e: KeyboardEvent) => void;
  constructor() {
    super();
    this.boundKeyListener = this.keyListener.bind(this);
    window.addEventListener('keydown', this.boundKeyListener);
  }
  connectedCallback() {
    const close = this.shadowRoot.querySelector('.close');
    close.addEventListener('click', () => {
      this.remove();
    });
    this.boundCloseListener = this.closeListener.bind(this);
    close.addEventListener('keydown', this.boundCloseListener);
  }

  keyListener(e) {
    if (e.key === 'Escape') {
      this.remove();
    }
  }

  closeListener(e) {
    e.preventDefault();
    if (e.key === 'Enter' || e.key === 'Space') {
      this.remove();
    }
  }

  remove() {
    window.removeEventListener('keydown', this.boundKeyListener);
    if (this.parentNode) {
      this.parentNode.removeChild(this);
    }
  }
}

export { ModalComponent };
