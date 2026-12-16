import { OpenAPIRegistry, OpenApiGeneratorV3, extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import { APP_NAME, API_PREFIX } from '@config';

extendZodWithOpenApi(z);

export const registry = new OpenAPIRegistry();

registry.registerComponent('securitySchemes', 'cookieAuth', {
  type: 'apiKey',
  in: 'cookie',
  name: 'accessToken',
});

export const generateOpenApiDocument = () => {
  const generator = new OpenApiGeneratorV3(registry.definitions);

  return generator.generateDocument({
    openapi: '3.0.0',
    info: {
      title: `${APP_NAME} API`,
      version: '2.0.0',
      description: 'ApplyHire job application management API',
    },
    servers: [
      {
        url: API_PREFIX,
        description: 'ApplyHire API',
      },
    ],
  });
};