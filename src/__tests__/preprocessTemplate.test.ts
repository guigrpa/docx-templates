import JSZip from 'jszip';
import { createReport } from '../index';

async function render(body: string, cmdDelimiter?: [string, string]) {
  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    '<Types><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'
  );
  zip.file(
    'word/document.xml',
    `<w:document><w:body>${body}</w:body></w:document>`
  );
  const template = await zip.generateAsync({ type: 'uint8array' });
  return createReport({ template, cmdDelimiter }, 'XML');
}

describe('Partial command delimiters', () => {
  it('preserves literal plus signs at the end of a document', async () => {
    const xml = await render('<w:p><w:r><w:t>C++</w:t></w:r></w:p>');
    expect(xml).toContain('>C++</w:t>');
  });

  it('preserves an incomplete custom opening delimiter', async () => {
    const xml = await render('<w:p><w:r><w:t>Price {</w:t></w:r></w:p>', [
      '{#',
      '#}',
    ]);
    expect(xml).toContain('>Price {</w:t>');
  });

  it('keeps a literal prefix separate from a command in the next paragraph', async () => {
    const xml = await render(
      '<w:p><w:r><w:t>A+</w:t></w:r></w:p>' +
        '<w:p><w:r><w:t>++</w:t></w:r><w:r><w:t>+INS 42+++</w:t></w:r></w:p>'
    );
    expect(xml).toContain('>A+</w:t>');
    expect(xml).toContain('>42</w:t>');
  });
});
