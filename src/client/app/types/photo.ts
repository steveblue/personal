export interface ImageVariant {
  path: string;
  width: number;
  height: number;
}

export interface Photo {
  id: string;
  title: string;
  description: string;
  originalId: string;
  filename: string;
  exif: {
    longitude: number;
    latitude: number;
    takenAt: string;
    aperture: string;
    iso: string;
    shutterSpeed: string;
    focalLength: string;
    focalLengthIn35mmFilm: string;
    lens: string;
    camera: string;
    creator: string;
    copyright: string;
  };
  print: {
    ['4x6']: boolean;
    ['12x18']: boolean;
    ['24x36']: boolean;
  };
  images: {
    webp: ImageVariant;
    jpeg: ImageVariant;
    thumbnail: ImageVariant;
  };
  vendor: {
    [key: string]: {
      id: string | null;
      url: string | null;
    };
  };
  isNew: boolean;
  createdAt: string;
  storeAvilability: Array<{ store: string; price: string; url: string }>;
  tags: Array<string>;
}
