import { Component, CustomElement } from '@readymade/core';

import style from './photodetails.css?raw';
import template from './photodetails.html?raw';

import { Photo } from '../../types/photo';
import { requestPath } from '../../../../server/config';
import {
  PhotoComponent,
  render as photoRender,
} from '../../component/photo/photo';

@Component({
  selector: 'details-view',
  style: style,
  template: template,
})
class PhotoDetailsComponent extends CustomElement {
  _photo: Photo;
  _photos: Array<Photo> = [];
  _index: number = 0;
  _navigation: { prev: string; next: string; index: number; total: number };
  private boundKeyListener: (e: KeyboardEvent) => void;

  constructor() {
    super();
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('photoId');

    fetch(requestPath(`api/photo/${id}`))
      .then((data) => data.json())
      .then((json) => {
        this._photo = json.photo;
        this._navigation = {
          prev: json.prevPhotoId,
          next: json.nextPhotoId,
          index: json.index,
          total: json.total,
        };
        this.render(json.photo);
      })
      .catch((error) => console.error(error));

    this.boundKeyListener = this.keyListener.bind(this);
    window.addEventListener('keydown', this.boundKeyListener);
  }
  connectedCallback() {
    const view = this.shadowRoot.querySelector('.view-button');

    view.addEventListener('click', () => {
      const url = new URL(window.location.origin);
      url.pathname = '/photographer-in-portland-or';
      url.searchParams.set('photoId', this._photo.originalId);
      window.location.href = url.toString();
    });

    view.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'Space') {
        const url = new URL(window.location.origin);
        url.pathname = '/photographer-in-portland-or';
        url.searchParams.set('photoId', this._photo.originalId);
        window.location.href = url.toString();
      }
    });
  }

  render(photo: Photo) {
    const photoElement = this.shadowRoot.querySelector('rd-photo');
    (photoElement as PhotoComponent).render(photo, this._navigation);
    photoElement.addEventListener('update', (ev: CustomEvent) => {
      if (ev.detail.id === this._navigation.prev) {
        this.previous();
      }
      if (ev.detail.id === this._navigation.next) {
        this.next();
      }
    });
  }

  previous() {
    if (this._navigation.prev) {
      const url = new URL(window.location.href);
      url.searchParams.set('photoId', this._navigation.prev);
      window.location.href = url.toString();
    }
  }

  next() {
    if (this._navigation.next) {
      const url = new URL(window.location.href);
      url.searchParams.set('photoId', this._navigation.next);
      window.location.href = url.toString();
    }
  }

  keyListener(e) {
    if (e.key === 'ArrowLeft') {
      this.previous();
    }

    if (e.key === 'ArrowRight') {
      this.next();
    }
  }
}

const render = (photoResult: {
  photo: Photo;
  index: number;
  prev: string;
  next: string;
  total: number;
}) => `
  <details-view>
    <template shadowrootmode="open">
      <style>
        ${style}
      </style>
      <header>
      <h1></h1>
      <div class="view-button tag" role="button" tabindex="0">View In Gallery</div>
      </header>
      <section>
        ${photoRender(photoResult)}
      </section>
      <footer>
        <p></p>
      </footer>
    </template>
  </details-view>
`;

export { PhotoDetailsComponent, render };
