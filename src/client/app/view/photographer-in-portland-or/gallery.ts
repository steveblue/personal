import { CustomElement, Component, State, Listen } from '@readymade/core';
import { requestPath } from '../../../config';

import style from './gallery.css?raw';
import template from './gallery.html?raw';
import { ModalComponent, PhotoComponent } from '../../shared';
import { Photo } from '../../types/photo';

@Component({
  selector: 'gallery-view',
  style: style,
  template: template,
})
class PhotoGalleryComponent extends CustomElement {
  _photos: Array<Photo> = [];
  _index: number = 0;
  _key = null;
  constructor() {
    super();
  }
  connectedCallback() {
    this.getModel();
    window.addEventListener('keydown', this.keyListener.bind(this));
    const contactButton = this.shadowRoot.querySelector(
      '.contact-button',
    ) as HTMLElement;
    contactButton.addEventListener('click', () => {
      this.openContactModal();
    });
  }

  @State()
  getState() {
    return {
      scale: 1.0,
    };
  }

  @Listen('load', 'lazy')
  onLazyload(ev: any) {
    if (!this.shadowRoot.querySelectorAll) return;
    const photos = this.shadowRoot.querySelectorAll(
      `[lazy-index="${ev.detail.index}"]`,
    );
    if (photos.length) {
      Array.from(photos).forEach((photo) => {
        photo.setAttribute('src', photo.getAttribute('data-src'));
      });
    }
  }

  @Listen('select')
  onSelect(ev: { detail: { id: string } }) {
    this._index = this._photos.findIndex(
      (photo) => photo.originalId === ev.detail.id,
    );
    this.shadowRoot.querySelector('.selected')?.classList.remove('selected');
    const selectedPhoto = this.shadowRoot.querySelector(
      `[photo-index="${this._index}"]`,
    );
    selectedPhoto?.classList.add('selected');
    const currentPhoto = this._photos.find(
      (photo) => photo.originalId === ev.detail.id,
    );
    if (currentPhoto) {
      const url = new URL(window.location.href);
      url.searchParams.set('photoId', currentPhoto.originalId);
      window.history.pushState({}, '', url);
      this.onScroll();
    }
  }

  @Listen('scroll')
  onScroll() {
    const selectedPhoto = this.shadowRoot.querySelector('.selected');
    if (selectedPhoto) {
      setTimeout(() => {
        selectedPhoto.scrollIntoView({ behavior: 'smooth' });
      });
    }
  }

  keyListener(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
    }

    if (e.key === 'Enter') {
      const modal = document.querySelector('rd-modal');
      if (modal) {
        modal.remove();
      }
      this.openModal(this._photos[this._index]);
      return;
    }

    let index = this._index;

    if (!this.shadowRoot.querySelector('.selected')) {
      index = 0;
      this.onSelect({ detail: { id: this._photos[index].originalId } });
      return;
    }
    const photosPerRow = window.innerWidth <= 768 ? 2 : 4;

    if (e.key === 'ArrowUp') {
      index -= photosPerRow;
    }

    if (e.key === 'ArrowDown') {
      index += photosPerRow;
    }

    if (e.key === 'ArrowLeft') {
      if (index > 0) {
        index -= 1;
      }
    }

    if (e.key === 'ArrowRight') {
      if (index < this._photos.length - 1) {
        index += 1;
      }
    }

    this.onSelect({ detail: { id: this._photos[index].originalId } });
  }

  getModel() {
    return new Promise((res, rej) => {
      const cacheBuster = `cb=${Date.now()}`;
      const url =
        requestPath('api/photo') +
        (requestPath('api/photo').includes('?') ? '&' : '?') +
        cacheBuster;
      fetch(url)
        .then((data) => data.json())
        .then((json) => {
          if (json.photos.length) {
            this._photos = json.photos
              .filter((i) => i !== null)
              .sort((a, b) => {
                return (
                  new Date(
                    b.exif?.takenAt ? b.exif.takenAt : b.createdAt,
                  ).getTime() -
                  new Date(
                    a.exif?.takenAt ? a.exif.takenAt : a.createdAt,
                  ).getTime()
                );
              });
            this.renderImages(this._photos);

            const urlParams = new URLSearchParams(window.location.search);
            const photoId = urlParams.get('photoId');
            if (photoId) {
              const index = this._photos.findIndex(
                (photo) => photo.originalId === photoId,
              );
              if (index !== -1) {
                this._photos.forEach((photo) => {
                  const img = this.shadowRoot.querySelector(
                    `[data-src="${photo.images.thumbnail.path}"]`,
                  ) as HTMLImageElement;
                  if (img) {
                    img.setAttribute('src', img.getAttribute('data-src'));
                  }
                });
                setTimeout(() => {
                  this.dispatchEvent(
                    new CustomEvent('select', {
                      detail: { id: this._photos[index].originalId },
                    }),
                  );
                }, 1000);
              }
            }
          }
        })
        .catch((error) => rej(error));
    });
  }

  openContactModal() {
    const modalElement = document.createElement('rd-modal');
    const contactElement = document.createElement('rd-contact');
    (modalElement as ModalComponent).appendChild(contactElement);
    document.body.appendChild(modalElement);
  }

  openModal(photo) {
    this.onSelect({
      detail: { id: photo.originalId },
    });
    const modalElement = document.createElement('rd-modal');
    const photoElement = document.createElement('rd-photo');
    const index = this._photos.findIndex(
      (p) => p.originalId === photo.originalId,
    );
    const navigation = {
      prev: this._photos[index - 1] ? this._photos[index - 1].originalId : null,
      next: this._photos[index + 1] ? this._photos[index + 1].originalId : null,
      index,
      total: this._photos.length,
    };
    (photoElement as PhotoComponent).render(photo, navigation);
    (modalElement as ModalComponent).appendChild(photoElement);
    document.body.appendChild(modalElement);
    photoElement.addEventListener('update', (ev: CustomEvent) => {
      const photo = this._photos.find((p) => p.originalId === ev.detail.id);
      const index = this._photos.findIndex(
        (p) => p.originalId === ev.detail.id,
      );
      const navigation = {
        prev: this._photos[index - 1]
          ? this._photos[index - 1].originalId
          : null,
        next: this._photos[index + 1]
          ? this._photos[index + 1].originalId
          : null,
        index,
        total: this._photos.length,
      };
      (photoElement as PhotoComponent).render(photo, navigation);

      if (photo) {
        const url = new URL(window.location.href);
        url.searchParams.set('photoId', photo.originalId);
        window.history.pushState({}, '', url);
        this.onScroll();
      }
    });
    window.removeEventListener('keydown', this.keyListener.bind(this));
  }

  renderImages(photos) {
    const wrapper = this.shadowRoot.children[2];

    for (let i = 0; i < photos.length; i += 4) {
      const section = document.createElement('v-section');
      section.setAttribute('data-index', String(i));
      section.classList.add('v-section');

      const sectionWrapper = document.createElement('div');
      sectionWrapper.classList.add('section__wrapper');

      window.onkeydown = (e) => {
        if (e.key === 'Meta') {
          this._key = e.key;
        }
      };

      window.onkeyup = (e) => {
        this._key = null;
      };

      for (let j = 0; j < 4; j++) {
        if (i + j < photos.length) {
          const photo = photos[i + j];
          const figure = document.createElement('figure');
          figure.classList.add('photo__wrapper');
          const img = document.createElement('img');
          img.setAttribute('data-src', photo.images.thumbnail.path);
          img.setAttribute('alt', photo.description);
          img.setAttribute('lazy-index', String(i));
          img.style.display = 'none';
          img.setAttribute('width', photo.images.thumbnail.width);
          img.setAttribute('height', photo.images.thumbnail.height);
          img.onload = () => {
            img.style.display = 'block';
          };
          figure.setAttribute(
            'photo-index',
            photos.findIndex((p) => p === photo),
          );
          figure.appendChild(img);

          figure.onclick = () => {
            // if (this._key === 'Meta') {
            //   navigator.clipboard
            //     .writeText(photo.originalId)
            //     .then(() => {
            //       console.log(
            //         `Photo ID ${photo.originalId} copied to clipboard`,
            //       );
            //     })
            //     .catch((err) => {
            //       console.error('Could not copy text: ', err);
            //     });
            // }
            this.onSelect({
              detail: { id: photo.originalId },
            });

            const modal = document.querySelector('rd-modal');
            if (modal) {
              modal.remove();
            }
            this.openModal(photo);
          };
          sectionWrapper.appendChild(figure);
        }
      }

      section.appendChild(sectionWrapper);

      wrapper.appendChild(section);
    }
  }
}

const render = () => `
  <gallery-view>
    <template shadowrootmode="open">
      <style>
        ${style}
      </style>
      ${template}
    </template>
  </gallery-view>
`;

export { PhotoGalleryComponent, render };
