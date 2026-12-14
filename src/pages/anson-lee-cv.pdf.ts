import { getCvPdf } from '../lib/cv';

// Built to dist/anson-lee-cv.pdf; nginx serves it as application/pdf.
export async function GET() {
  return new Response(await getCvPdf());
}
