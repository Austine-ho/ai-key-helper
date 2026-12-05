import { defineConfig } from 'vite';

const csp =
  "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; " +
  'connect-src https://openrouter.ai https://api.groq.com https://generativelanguage.googleapis.com ' +
  "https://api.openai.com https://api.anthropic.com https://api.mistral.ai https://api.elevenlabs.io; media-src blob:; base-uri 'self'; form-action 'self'";

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'csp-on-build',
      apply: 'build',
      transformIndexHtml: (html) =>
        html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`),
    },
  ],
});
