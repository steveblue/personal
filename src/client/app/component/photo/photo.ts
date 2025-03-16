import { Component, CustomElement } from '@readymade/core';

import style from './photo.css?raw';
import template from './photo.html?raw';

import { Photo } from '../../types/photo';
import { ModalComponent } from '../modal';

@Component({
  selector: 'rd-photo',
  style: style,
  template: template,
})
class PhotoComponent extends CustomElement {
  _photo: Photo;
  _navigation: { prev: string; next: string; index: number; total: number };
  _expanded = false;
  private boundKeyListener: (e: KeyboardEvent) => void;

  constructor() {
    super();
    this.boundKeyListener = this.keyListener.bind(this);
    window.addEventListener('keydown', this.boundKeyListener);
    window.addEventListener('resize', this.resize.bind(this));
  }
  connectedCallback() {
    const previous = this.shadowRoot.querySelector('.previous');
    const next = this.shadowRoot.querySelector('.next');
    const expand = this.shadowRoot.querySelector('.expand');

    previous.addEventListener('click', () => {
      if (this._navigation.prev) {
        this.dispatchEvent(
          new CustomEvent('update', {
            detail: {
              id: this._navigation.prev,
            },
          }),
        );
      }
    });

    next.addEventListener('click', () => {
      if (this._navigation.next) {
        this.dispatchEvent(
          new CustomEvent('update', {
            detail: {
              id: this._navigation.next,
            },
          }),
        );
      }
    });

    expand.addEventListener('click', () => {
      const meta = this.shadowRoot.querySelector('.meta') as HTMLElement;
      const image = this.shadowRoot.querySelector('.image') as HTMLElement;
      if (this._expanded) {
        image.classList.remove('expanded');
        meta.classList.remove('hidden');
        this._expanded = false;
        const url = new URL(window.location.href);
        url.searchParams.delete('expanded');
        window.history.pushState({}, '', url);
      } else {
        image.classList.add('expanded');
        meta.classList.add('hidden');
        this._expanded = true;
        const url = new URL(window.location.href);
        url.searchParams.set('expanded', 'true');
        window.history.pushState({}, '', url);
      }
    });

    const url = new URL(window.location.href);
    if (url.searchParams.get('expanded') === 'true') {
      const meta = this.shadowRoot.querySelector('.meta') as HTMLElement;
      const image = this.shadowRoot.querySelector('.image') as HTMLElement;
      image.classList.add('expanded');
      meta.classList.add('hidden');
      this._expanded = true;
    }

    this.resize();
  }

  disconnectedCallback() {
    document.body.style.overflowY = 'scroll';
    document.querySelector('gallery-view').dispatchEvent(
      new CustomEvent('select', {
        detail: {
          type: 'select',
          id: this._photo.originalId,
        },
      }),
    );
  }

  resize() {
    const frame = this.shadowRoot.querySelector('.photo-frame') as HTMLElement;
    if (window.innerWidth < 769) {
      frame.style.height = `${420}px`;
    } else {
      frame.style.height = `${this.offsetHeight - 100}px`;
    }
  }

  render(
    photo: Photo,
    navigation: { prev: string; next: string; index: number; total: number },
  ) {
    this._navigation = navigation;
    const h1 = this.shadowRoot.querySelector('h1');
    // const h2 = this.shadowRoot.querySelector('h2');
    const img = this.shadowRoot.querySelector('.photo-image');
    const meta = this.shadowRoot.querySelector('.meta');

    const url = new URL(window.location.href);
    let galleryPage = false;
    if (url.pathname.includes('photographer-in-portland-or')) {
      galleryPage = true;
    }
    this._photo = photo;
    h1.innerHTML = photo.title?.length ? photo.title : 'Untitled';

    const formatDate = (dateString: string) => {
      const date = new Date(dateString);
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      const year = date.getFullYear();
      return `${month}/${day}/${year}`;
    };

    meta.innerHTML = `
    <p class="description">${photo.description}</p>
    <div class="tags">${photo.tags?.length ? photo.tags.map((tag) => `<span class="tag">${tag}</span>`).join('') : ''}</div>
    <div class="exif">
      <p>${photo.exif?.camera ? photo.exif.camera : ''}</p>
      <p>${photo.exif?.lens ? photo.exif.lens : ''}</p>
      <p>
        ${photo.exif?.focalLength && !photo.exif?.focalLengthIn35mmFilm ? '<span>' + photo.exif.focalLength + '</span>' : ''}
        ${photo.exif?.focalLength && photo.exif?.focalLengthIn35mmFilm ? '<span>' + photo.exif.focalLength + ' (<span class="no-style" title="35mm full-frame equivalent focal length">' + photo.exif.focalLengthIn35mmFilm + 'mm</span>)' + '</span>' : ''}
        ${photo.exif?.shutterSpeed ? '<span>' + photo.exif.shutterSpeed + 's' + '</span>' : ''}
        ${photo.exif?.aperture ? '<span>' + '<span class="italic no-style">f</span>/' + photo.exif.aperture + '</span>' : ''} 
        ${photo.exif?.iso ? '<span>' + photo.exif.iso + '</span>' : ''}
      </p>
    </div>
    <p class="created-at">${photo.exif?.takenAt ? 'Created on ' + formatDate(photo.exif.takenAt) : 'Created on ' + formatDate(photo.createdAt)}</p>
    <p class="copyright">${photo.exif?.copyright ? '&copy; ' + photo.exif?.copyright : `&copy; Stephen Belovarich`}</p>
    ${galleryPage ? `<a class="view-button" tabindex="0" target="_blank" rel="noreferrer" href="/photography?photoId=${photo.originalId}">View Page</a>` : ''}
    <div class="cta">
      <p>
      Like this photograph and need a Photographer in the Pacific Northwest?
      </p>
      <p>
       Stephen is available for portraits, special events, marketing campaigns, live performances, contributing to publications and more.
      </p>
      <p>
      <a href="#" class="contact-button">Inquire about availability and rates</a>
      </p>
    </div>
    `;
    if (img) {
      const filenameWithoutExtension = photo.filename
        .replace(/\.[^/.]+$/, '')
        .replace('-2', '');
      img.setAttribute('src', photo.images.webp.path);
      img.setAttribute('alt', photo.description);
      img.setAttribute('data-id', filenameWithoutExtension);
    }
    document.body.style.overflowY = 'hidden';

    this.onSelect();
  }

  openContactModal() {
    const modalElement = document.createElement('rd-modal');
    const contactElement = document.createElement('rd-contact');
    (modalElement as ModalComponent).appendChild(contactElement);
    document.body.appendChild(modalElement);
  }

  keyListener(e) {
    if (e.key === 'ArrowLeft') {
      this.dispatchEvent(
        new CustomEvent('update', {
          detail: { id: this._navigation.prev },
        }),
      );
    }

    if (e.key === 'ArrowRight') {
      this.dispatchEvent(
        new CustomEvent('update', {
          detail: { id: this._navigation.next },
        }),
      );
    }
  }

  onSelect() {
    const currentPhoto = this._photo;
    const url = new URL(window.location.href);
    url.searchParams.set('photoId', currentPhoto.originalId);
    window.history.pushState({}, '', url);

    document.querySelector('gallery-view')?.dispatchEvent(
      new CustomEvent('select', {
        detail: {
          type: 'select',
          index: this._navigation.index,
        },
      }),
    );

    const contactButton = this.shadowRoot.querySelector(
      '.contact-button',
    ) as HTMLElement;

    setTimeout(() => {
      contactButton.addEventListener('click', () => {
        this.openContactModal();
      });
    });
  }
}

const render = (result: {
  photo: Photo;
  index: number;
  prev: string;
  next: string;
  total: number;
}) => {
  const escapeHtml = (unsafe: string) => {
    return unsafe
      ?.replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;')
      .replace(/\?/g, '&#063;')
      .replace(/\//g, '&#047;');
  };
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${month}/${day}/${year}`;
  };
  const filenameWithoutExtension = result.photo.filename
    .replace(/\.[^/.]+$/, '')
    .replace('-2', '');
  return `
<rd-photo>
  <template shadowrootmode="open">
    <style>
      ${style}
    </style>
    <header>
<h1 class="photo-title">${result.photo.title ? result.photo.title : 'Untitled'}</h1>
</header>
  <div class="photo">
    <section class="image">
      <div class="icon previous" tabindex="0">
        <svg
          width="44"
          height="44"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <polyline
            points="15 6 9 12 15 18"
            stroke="white"
            stroke-width="1"
            stroke-linecap="square"
            stroke-linejoin="miter"
          />
        </svg>
      </div>
      <div class="photo-container">
        <div class="photo-frame">
          <img class="photo-image" src="${result.photo.images.webp.path}" alt="${escapeHtml(result.photo.description)}" data-id="${filenameWithoutExtension}"/>
          <div class="expand">
            <svg width="24px" height="24px" viewBox="0 0 24 24" fill="none">
              <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8.5V4M4 4H8.5M4 4L9.5 9.5M20 8.5V4M20 4H15.5M20 4L14.5 9.5M4 15.5V20M4 20H8.5M4 20L9.5 14.5M20 15.5V20M20 20H15.5M20 20L14.5 14.5"/>
            </svg>
          </div>
        </div>
      </div>
      <div class="icon next" tabindex="0">
        <svg
          width="44"
          height="44"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <polyline
            points="9 6 15 12 9 18"
            stroke="white"
            stroke-width="1"
            stroke-linecap="square"
            stroke-linejoin="miter"
          />
        </svg>
      </div>
    </section>
    <section class="meta">

        <p class="description">${escapeHtml(result.photo.description)}</p>
        <div class="tags">${result.photo.tags?.length ? result.photo.tags.map((tag) => `<span class="tag">${tag}</span>`).join('') : ''}</div>
        <div class="exif">
          <p>${result.photo.exif?.camera ? '<span>' + result.photo.exif.camera + '</span>' : ''} </p>
          <p>${result.photo.exif?.lens ? '<span>' + result.photo.exif.lens + '</span>' : ''} </p>
          <p>
            ${result.photo.exif?.focalLength && !result.photo.exif?.focalLengthIn35mmFilm ? '<span>' + result.photo.exif.focalLength + '</span>' : ''}

            ${result.photo.exif?.focalLength && result.photo.exif?.focalLengthIn35mmFilm ? '<span>' + result.photo.exif.focalLength + ' (<span class="no-style" title="35mm full-frame equivalent focal length">' + result.photo.exif.focalLengthIn35mmFilm + 'mm</span>)' + '</span>' : ''}
            
            ${result.photo.exif?.shutterSpeed ? '<span>' + result.photo.exif.shutterSpeed + 's' + '</span>' : ''}
            
            ${result.photo.exif?.aperture ? '<span>' + '<span class="italic no-style">f</span>/' + result.photo.exif.aperture + '</span>' : ''} 
            
            ${result.photo.exif?.iso ? '<span>' + result.photo.exif.iso + '</span>' : ''}
            
          </p>
        </div>
        <p class="created-at">${result.photo.exif?.takenAt ? 'Created on ' + formatDate(result.photo.exif.takenAt) : 'Created on ' + formatDate(result.photo.createdAt)}</p>
        <p class="copyright">${result.photo.exif?.copyright ? '&copy; ' + result.photo.exif?.copyright : `&copy; Stephen Belovarich`}</p>
        <div class="cta">
          <p>
            Like this photograph and need a Photographer in the Pacific Northwest? 
          </p>
          <p>
            Stephen is available for portraits, special events, marketing campaigns, live performances, contributing to publications and more.
          </p>
          <p>
          <a href="#" class="contact-button">Inquire about availability and rates</a>
          </p>
        </div>
    </section>
  </div>
  </template>
</rd-photo>
`;
};

export { PhotoComponent, render };
