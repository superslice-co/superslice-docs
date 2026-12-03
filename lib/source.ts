import { docs } from 'collections/server';
import { loader } from 'fumadocs-core/source';
import { openapi } from './openapi';

export const source = loader({
  baseUrl: '/',
  source: docs.toFumadocsSource(),
  plugins: [openapi.loaderPlugin()],
});
