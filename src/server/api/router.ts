import express from 'express';

import { BlogController } from './blog.js';
import { TrackerController } from './tracker.js';
import { PhotoController } from './photo.js';

const apiRouter: express.Router = express.Router();
const blog: BlogController = new BlogController();
const trackr: TrackerController = new TrackerController();
const photo: PhotoController = new PhotoController();

apiRouter.get('/blog', blog.getPosts);
apiRouter.get('/track/token', trackr.getToken);
apiRouter.get('/track/analytic', trackr.get);
apiRouter.post('/track', trackr.save);
apiRouter.get('/photo', photo.getPosts);
apiRouter.get('/photo/:id', photo.getPhoto);
apiRouter.post('/photo-request', photo.sendPhotographyRequest);

export { apiRouter };
