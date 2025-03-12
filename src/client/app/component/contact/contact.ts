import { Component, CustomElement } from '@readymade/core';

import style from './contact.css?raw';
import template from './contact.html?raw';
import { requestPath } from '../../../../server/config';
import { RdTextArea } from '@readymade/ui';

@Component({
  selector: 'rd-contact',
  style: style,
  template: template,
})
class ContactComponent extends CustomElement {
  constructor() {
    super();
  }
  connectedCallback() {
    const form = this.shadowRoot.querySelector('form');
    const button = this.shadowRoot.querySelector('rd-button');
    const name = this.shadowRoot.querySelector(
      '[name="name"]',
    ) as HTMLInputElement;
    const email = this.shadowRoot.querySelector(
      '[name="email"]',
    ) as HTMLInputElement;
    const message = this.shadowRoot.querySelector(
      '[name="message"]',
    ) as RdTextArea;
    const checkboxes = Array.from(
      this.shadowRoot.querySelectorAll('rd-checkbox'),
    ) as Array<HTMLInputElement>;
    const telephone = this.shadowRoot.querySelector(
      '[name="phone"]',
    ) as HTMLInputElement;

    setTimeout(() => {
      message.style.width = '260px';
      message.$elem.style.width = '260px';
    });

    const validateName = (value) => {
      if (!value) {
        return false;
      }
      if (!value.length) {
        return false;
      }
      return true;
    };

    const validateEmail = (value) => {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!value) {
        return false;
      }
      if (!emailPattern.test(value)) {
        return false;
      }
      return true;
    };

    const validateTelephone = (value) => {
      const telephonePattern = /^\d{10}$/;
      if (!value || !value.length) {
        return true;
      }
      if (!telephonePattern.test(value)) {
        return false;
      }
      return true;
    };

    const validateMessage = (value) => {
      if (!value) {
        return false;
      }
      if (value.length < 10) {
        return false;
      }
      return true;
    };

    const validateForm = () => {
      return (
        validateName(name.value) &&
        validateEmail(email.value) &&
        validateTelephone(telephone.value) &&
        validateMessage(message.value)
      );
    };

    const handleNameBlur = () => {
      const input = name as HTMLInputElement;
      const label = this.shadowRoot.querySelector(
        '.name-validation',
      ) as HTMLElement;
      if (!validateName(input.value)) {
        input.classList.add('error');
        label.classList.add('error');
        label.innerText = 'Please enter a name';
      } else {
        input.classList.remove('error');
        label.classList.remove('error');
        label.innerText = '';
      }
    };

    const handleEmailBlur = () => {
      const input = email as HTMLInputElement;
      const label = this.shadowRoot.querySelector(
        '.email-validation',
      ) as HTMLElement;
      if (!validateEmail(input.value)) {
        input.classList.add('error');
        label.classList.add('error');
        label.innerText = 'Please enter a valid email address';
      } else {
        input.classList.remove('error');
        label.classList.remove('error');
        label.innerText = '';
      }
    };

    const handleTelephoneBlur = () => {
      const input = telephone as HTMLInputElement;
      const label = this.shadowRoot.querySelector(
        '.phone-validation',
      ) as HTMLElement;
      if (!validateTelephone(input.value)) {
        input.classList.add('error');
        label.classList.add('error');
        label.innerText = 'Please enter a valid telephone number';
      } else {
        input.classList.remove('error');
        label.classList.remove('error');
        label.innerText = '';
      }
    };

    const handleMessageBlur = () => {
      const input = message as HTMLInputElement;
      const label = this.shadowRoot.querySelector(
        '.message-validation',
      ) as HTMLElement;
      if (!validateMessage(input.value)) {
        input.classList.add('error');
        label.classList.add('error');
        label.innerText = 'Please enter a message';
      } else {
        input.classList.remove('error');
        label.classList.remove('error');
        label.innerText = '';
      }
    };

    name.addEventListener('blur', handleNameBlur);
    email.addEventListener('blur', handleEmailBlur);
    telephone.addEventListener('blur', handleTelephoneBlur);
    message.addEventListener('blur', handleMessageBlur);

    const handleSubmit = async () => {
      if (!validateForm()) {
        handleNameBlur();
        handleEmailBlur();
        handleTelephoneBlur();
        handleMessageBlur();
        return;
      }

      const data = {
        name: name.value,
        email: email.value,
        message: message.value,
        interests: checkboxes.map((checkbox) => ({
          name: checkbox.getAttribute('name').replace('interest-', ''),
          checked: checkbox.checked,
        })),
        telephone: telephone.value,
      };

      try {
        const response = await fetch(requestPath('api/photo-request'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        });

        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
      } catch (error) {
        console.error('There was a problem with the fetch operation:', error);

        const label = this.shadowRoot.querySelector(
          '.message-validation',
        ) as HTMLElement;
        label.classList.add('error');
        label.innerText = 'There was an error submitting your request.';
      }
    };

    const handleKeydown = (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleSubmit();
      }
    };

    button.addEventListener('click', handleSubmit);
    button.addEventListener('keydown', handleKeydown);
  }
}

export { ContactComponent };
