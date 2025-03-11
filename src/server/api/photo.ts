import { IRoute } from 'express';
import { join } from 'path';
import { config } from '../config.js';

// import { Low } from 'lowdb';
// import { JSONFileSync } from 'lowdb/node';
import { readFileSync } from 'fs';
import nodemailer from 'nodemailer';

// const adapter = new JSONFileSync(join(process.cwd(), 'dist', 'db.json'));
// const db = new Low(adapter);

const env: string = process.env.NODE_ENV || 'development';

let manifestPath;

if (env === 'development') {
  manifestPath = join(
    process.cwd(),
    'src',
    'client',
    'public',
    'media',
    'photo',
    'portfolio',
    'manifest.json',
  );
}
if (env === 'production') {
  manifestPath = join(
    process.cwd(),
    'dist',
    'client',
    'media',
    'photo',
    'portfolio',
    'manifest.json',
  );
}

const db = readFileSync(manifestPath, 'utf-8');

class PhotoController implements Partial<IRoute> {
  constructor() {
    // db.data ||= { posts: [] };
    // db.write();
  }
  getPosts(req, res) {
    const manifest = JSON.parse(db);
    res.status(200).send(JSON.stringify(manifest));
  }
  getPhoto(req, res) {
    const manifest = JSON.parse(db);
    const photos = manifest.photos
      .filter((i) => i !== null)
      .sort((a, b) => {
        return (
          new Date(b.exif?.takenAt ? b.exif.takenAt : b.createdAt).getTime() -
          new Date(a.exif?.takenAt ? a.exif.takenAt : a.createdAt).getTime()
        );
      });
    const photo = photos.filter(
      (photo) => photo.originalId === req.params.id,
    )[0];
    const currentIndex = photos.findIndex(
      (p) => p.originalId === req.params.id,
    );
    const nextPhoto =
      currentIndex < photos.length - 1 ? photos[currentIndex + 1] : null;
    const prevPhoto = currentIndex > 0 ? photos[currentIndex - 1] : null;

    const result = {
      photo,
      index: currentIndex,
      nextPhotoId: nextPhoto ? nextPhoto.originalId : null,
      prevPhotoId: prevPhoto ? prevPhoto.originalId : null,
      total: photos.length,
    };
    res.status(200).send(result);
  }
  getStaticPhoto(id) {
    const manifest = JSON.parse(db);
    const photos = manifest.photos
      .filter((i) => i !== null)
      .sort((a, b) => {
        return (
          new Date(b.exif?.takenAt ? b.exif.takenAt : b.createdAt).getTime() -
          new Date(a.exif?.takenAt ? a.exif.takenAt : a.createdAt).getTime()
        );
      });
    const photo = photos.filter((photo) => photo.originalId === id)[0];

    const currentIndex = photos.findIndex((p) => p.originalId === id);
    const nextPhoto =
      currentIndex < photos.length - 1 ? photos[currentIndex + 1] : null;
    const prevPhoto = currentIndex > 0 ? photos[currentIndex - 1] : null;

    const result = {
      photo,
      index: currentIndex,
      nextPhotoId: nextPhoto ? nextPhoto.originalId : null,
      prevPhotoId: prevPhoto ? prevPhoto.originalId : null,
      total: photos.length,
    };
    return result;
  }
  sendPhotographyRequest(req, res) {
    const { name, email, phone, message } = req.body;
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: config.mail.email,
        pass: config.mail.password,
      },
    });

    const mailOptions = {
      from: config.mail.email,
      to: config.mail.forwardTo,
      subject: 'Photography Request',
      text: `
      <p>You have received a new photography request from:</p>
      <ul>
       <li>Name: ${name}</li>
       <li>Email: ${email}</li>
       <li>Phone: ${phone}</li>
       <li>Message: ${message}</li>
      </ul>`,
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        console.log('Error sending email:', error);
        res.error(500).send({ error: 'Error sending email' });
      } else {
        console.log('Email sent:', info.response);
        res.status(200).send();
      }
    });
  }
}

export { PhotoController };
