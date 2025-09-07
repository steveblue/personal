import fs from 'fs';
import path from 'path';
import he from 'he';
import { html } from 'lit';
import { unsafeHTML } from 'lit-html/directives/unsafe-html.js';
import { render } from '@lit-labs/ssr';
import { Readable } from 'stream';
import { minify } from 'html-minifier-terser';
import { ViteDevServer } from 'vite';

import { config } from '../config';

import { PhotoController } from '../api/photo';

import * as cheerio from 'cheerio';

interface JSONLDSchema {
  '@context'?: string | Record<string, unknown>;
  '@type'?: string;
  [key: string]: unknown;
}

interface View {
  SELECTOR: string;
  routing: Array<{
    component: string;
    description?: string;
    schema?: JSONLDSchema;
    title?: string;
  }>;
  render: (args?: any) => string;
}

const SSR_OUTLET_MARKER = '<!--ssr-outlet-->';
const GLOBAL_STYLE_MARKER = '<!--style-outlet-->';
const TITLE_EXPRESSION = /<!--title-outlet-->/g;
const DESCRIPTION_EXPRESSION = /<!--description-outlet-->/g;
const SCHEMA_EXPRESSION = /<!--schema-outlet-->/g;
const IMAGE_EXPRESSION = /<!--image-outlet-->/g;

const photoController = new PhotoController();

const escapeHtml = (unsafe: string) => {
  return unsafe
    ?.replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&#039;') //&quot;
    .replace(/'/g, '&#039;')
    .replace(/\?/g, '&#063;')
    .replace(/\//g, '&#047;');
};

async function* concatStreams(...readables) {
  for (const readable of readables) {
    for await (const chunk of readable) {
      yield chunk;
    }
  }
}

export const sanitizeTemplate = async (template) => {
  return html` ${unsafeHTML(template)} `;
};

async function streamToString(stream) {
  const chunks = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf-8');
}

async function renderStream(stream) {
  return await streamToString(Readable.from(stream));
}

async function* renderView(template) {
  yield* render(template);
}

function isRoute(req): boolean {
  const baseUrl = req.baseUrl.split('/')[1]; // Get the first segment of the baseUrl
  const isRouteSegment = !/\.[^/.]+$/.test(baseUrl); // Check if it does not contain a file extension
  return isRouteSegment;
}

function readFilesSync(filePaths) {
  const results = filePaths.map((path) => {
    const content = fs.readFileSync(path, 'utf-8');
    return content;
  });
  return results;
}

const ssrMiddleware = (options?: { vite?: ViteDevServer }) => {
  return async (req, res, next) => {
    let routeDirectoryName: string;

    if (req.baseUrl === '/home') {
      return res.redirect('/');
    }

    if (!isRoute(req)) {
      next();
    }

    if (!req.baseUrl.length) {
      routeDirectoryName = 'home';
    } else {
      routeDirectoryName = req.baseUrl.split('/')[1];
    }

    const url = req.originalUrl;
    const vite = options.vite;
    const env: string = process.env.NODE_ENV || 'development';
    const root = process.cwd();
    const resolve = (p) => path.resolve(root, p);

    try {
      let view: View = {
        render: () => '',
      };
      let template: string, filePath: string, routeTemplateFilePath: string;
      let stylesheets: Array<string>;

      if (env === 'development') {
        template = fs.readFileSync(resolve('src/client/index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        filePath = `app/view/${routeDirectoryName}/index.ts`;
        routeTemplateFilePath = resolve(`src/client/${filePath}`);
        view = (await vite.ssrLoadModule(routeTemplateFilePath)) as View;
      } else {
        template = fs.readFileSync(resolve('dist/client/index.html'), 'utf-8');
        const manifest = JSON.parse(
          fs.readFileSync(resolve('dist/client/manifest.json'), 'utf-8'),
        );
        const indexManifest = JSON.parse(
          fs.readFileSync(resolve('dist/client/manifest-index.json'), 'utf-8'),
        );
        if (manifest && manifest[`app/view/${routeDirectoryName}/index.ts`]) {
          filePath = manifest[`app/view/${routeDirectoryName}/index.ts`].file;
          routeTemplateFilePath = resolve(`dist/client/${filePath}`);
          view = (await import(routeTemplateFilePath)) as View;
        }
        if (indexManifest && indexManifest[`index.html`].css) {
          stylesheets = readFilesSync(
            indexManifest[`index.html`].css.map((path) =>
              resolve(`dist/client/${path}`),
            ),
          )
            .map((stylesheet: string) => `<style>${stylesheet}</style>`)
            .join('\n')
            .trim()
            .concat('\n');
        }
      }

      // if you need to modify the index template here
      // simple find and replace
      // if you need to replace entire templates,
      // that should be handled with cheerio
      if (env === 'production') {
        if (!view.routing) {
          res.redirect('/404');
          return;
        }
        const routeConfig = view.routing.find(
          (route) => route.component === view.SELECTOR,
        );
        if (routeConfig) {
          let { title, description, schema } = routeConfig;
          let photoId, photoResult, contentUrl;
          if (req.baseUrl === '/photography') {
            photoId = req.query.photoId;
            if (photoId) {
              photoResult = await photoController.getStaticPhoto(photoId);
            }
            if (!photoResult || !photoResult.photo) {
              res.redirect('/404');
            } else if (photoResult && photoResult.photo) {
              title = photoResult.photo.title
                ? `${photoResult.photo.title} : Photograph by Pacific Northwest based Photographer Stephen Belovarich`
                : `Untitled : Photograph by Pacific Northwest based Photographer Stephen Belovarich`;
              description = photoResult.photo.description
                ? escapeHtml(photoResult.photo.description)
                : '';
              contentUrl = `https://stephenbelovarich.com${photoResult.photo.images.jpeg.path}`;
              const currentYear = new Date().getFullYear();
              schema = {
                ...schema,
                name: title,
                description,
                keywords: photoResult.photo.tags,
                contentUrl,
                datePublished:
                  photoResult.photo.exif?.takenAt ||
                  photoResult.photo.createdAt,
                copyrightYear: currentYear.toString(),
                exifData: photoResult.photo.exif,
              };
            }
          }

          // TODO get title, description from photo manifest for single photos.
          if (title) {
            template = template.replace(TITLE_EXPRESSION, title);
          }
          if (description) {
            template = template.replace(DESCRIPTION_EXPRESSION, description);
          }
          if (schema) {
            template = template.replace(
              SCHEMA_EXPRESSION,
              JSON.stringify(schema),
            );
          }
          if (photoResult && contentUrl) {
            template = template.replace(IMAGE_EXPRESSION, contentUrl);
          } else {
            template = template.replace(
              IMAGE_EXPRESSION,
              typeof schema.thumbnailUrl === 'string'
                ? schema.thumbnailUrl
                : '',
            ); // use thumbnailUrl as fallback
          }
        }
      }

      const $ = cheerio.load(template);
      template = $.html();

      if (env === 'production') {
        $('[rel="stylesheet"]').remove();
        template = $.html();

        const styleIndex = template.indexOf(GLOBAL_STYLE_MARKER);
        const preStyle = Readable.from(template.substring(0, styleIndex));
        const postStyle = Readable.from(
          template.substring(styleIndex + GLOBAL_STYLE_MARKER.length + 1),
        );
        const styleResult = Readable.from(stylesheets);
        template = await renderStream(
          Readable.from(concatStreams(preStyle, styleResult, postStyle)),
        );
      }

      const ssrIndex = template.indexOf(SSR_OUTLET_MARKER);
      const preSSR = Readable.from(template.substring(0, ssrIndex));
      const postSSR = Readable.from(
        template.substring(ssrIndex + SSR_OUTLET_MARKER.length + 1),
      );
      let viewTemplate;
      if (req.baseUrl === '/photography') {
        let photoId, photoResult;
        if (req.baseUrl === '/photography') {
          photoId = req.query.photoId;
        }
        if (photoId) {
          photoResult = await photoController.getStaticPhoto(photoId);
        }
        if (photoResult) {
          viewTemplate = view.render(photoResult);
        } else {
          viewTemplate = view.render();
        }
      } else {
        viewTemplate = view.render();
      }
      const ssrResult = await renderView(viewTemplate);
      const viewResult = await renderStream(ssrResult);

      const output = await renderStream(
        Readable.from(concatStreams(preSSR, viewResult, postSSR)),
      );

      if (env === 'production') {
        if (config.ignoreHTMLMinify?.has(routeDirectoryName)) {
          res.status(200).send(he.decode(output));
        } else {
          minify(he.decode(output), {
            minifyCSS: false,
            removeComments: true,
            collapseWhitespace: true,
            conservativeCollapse: true,
          }).then((html) => {
            res.status(200).send(html);
          });
        }
      } else {
        res
          .status(200)
          .set({ 'Content-Type': 'text/html' })
          .send(he.decode(output));
      }
    } catch (e) {
      console.log(e.stack);
      res.status(500).end(e.stack);
    }
  };
};

export { ssrMiddleware };
