import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { assetUrl, selectEmployee, contactLinks, footerDetails, reviewUrl } from '../app.js';
const data = JSON.parse(readFileSync(new URL('../empleados.json', import.meta.url)));
test('Default, explicit employee and safe unknown IDs', () => {
  assert.equal(selectEmployee(data, '').employee.name, 'Fernando Diaz');
  assert.equal(selectEmployee(data, '?id=fernando-diaz').employee.role, 'Gerente de Ventas');
  for (const id of ['missing', '', '__proto__', 'constructor']) assert.throws(() => selectEmployee(data, '?id=' + id));
});
test('Additional employees use the same template and shared agency', () => {
  const fixture = structuredClone(data);
  fixture.employees['test-only'] = { ...fixture.employees['fernando-diaz'], name: 'TEST ONLY' };
  assert.equal(selectEmployee(fixture, '?id=test-only').employee.name, 'TEST ONLY');
  assert.equal(selectEmployee(fixture, '?id=test-only').agency, fixture.agencies['toyota-satelite']);
});
test('Imported employee IDs resolve to complete, usable cards', () => {
  const ids = ['Fernanda-Barrientos','Alejandro-Morales','Francisco-González','Viviana-Zúñiga','Gerardo-Flores'];
  assert.equal(Object.keys(data.employees).length, 11);
  for (const id of ids) {
    const { employee, agency } = selectEmployee(data, '?id=' + encodeURIComponent(id));
    assert.ok(employee.name && employee.role && employee.email);
    assert.equal(employee.agencyId, 'toyota-satelite');
    assert.ok(existsSync(new URL('../' + employee.photo, import.meta.url)), employee.photo);
    assert.match(contactLinks(employee, agency).whatsapp, /^https:\/\/wa\.me\/52\d{10}\?text=Hola%20/);
  }
});
test('Eduardo Muñoz card uses the supplied Satelite contact data', () => {
  const { employee, agency } = selectEmployee(data, '?id=eduardo-munoz');
  assert.equal(employee.name, 'Eduardo Muñoz');
  assert.equal(employee.role, 'Asesor de ventas');
  assert.equal(employee.agencyId, 'toyota-satelite');
  assert.equal(employee.portraitPosition, 'center 25%');
  assert.ok(existsSync(new URL('../' + employee.photo, import.meta.url)), employee.photo);
  assert.deepEqual(contactLinks(employee, agency), {
    phone:'tel:+525553210550',
    whatsapp:'https://wa.me/525610739504?text=Hola%20Eduardo%20Mu%C3%B1oz%2C%20te%20estoy%20escribiendo%20desde%20tu%20tarjeta%20digital%2C%20deseo%20m%C3%A1s%20informaci%C3%B3n',
    email:'mailto:fbarrientos@toyotasatelite.mx'
  });
});
test('Maria Saavedra card uses the Satelite identity and supplied contact data', () => {
  const { employee, agency } = selectEmployee(data, '?id=maria-saavedra');
  assert.equal(employee.name, 'Maria de Lourdes Saavedra Rodriguez');
  assert.equal(employee.role, 'Asesor de ventas nuevos');
  assert.equal(employee.agencyId, 'toyota-satelite');
  assert.ok(existsSync(new URL('../' + employee.photo, import.meta.url)), employee.photo);
  assert.deepEqual(contactLinks(employee, agency), {
    phone:'tel:+525543321868',
    whatsapp:'https://wa.me/525543321868?text=Hola%20Maria%20de%20Lourdes%20Saavedra%20Rodriguez%2C%20te%20estoy%20escribiendo%20desde%20tu%20tarjeta%20digital%2C%20deseo%20m%C3%A1s%20informaci%C3%B3n',
    email:'mailto:mlsaavedra@toyotasatelite.mx'
  });
});
test('Esmeralda employees use the branch identity and support a missing email', () => {
  const ids = ['allan-sanchez','jovany-pucheta','mayra-sanchez'];
  const agency = data.agencies['toyota-esmeralda'];
  assert.ok(existsSync(new URL('../' + agency.logo, import.meta.url)), agency.logo);
  assert.ok(existsSync(new URL('../' + agency.hero, import.meta.url)), agency.hero);
  assert.ok(existsSync(new URL('../' + agency.bankImage, import.meta.url)), agency.bankImage);
  assert.notEqual(agency.bankImage, data.agencies['toyota-satelite'].bankImage);
  assert.equal(agency.logoPlacement, 'below');
  for (const id of ids) {
    const { employee, agency: selectedAgency } = selectEmployee(data, '?id=' + id);
    assert.equal(selectedAgency, agency);
    assert.ok(employee.name && employee.role);
    assert.ok(existsSync(new URL('../' + employee.photo, import.meta.url)), employee.photo);
    assert.match(contactLinks(employee, agency).whatsapp, /^https:\/\/wa\.me\/52\d{10}\?text=Hola%20/);
  }
  assert.equal(contactLinks(data.employees['mayra-sanchez'], agency).email, null);
  assert.equal(data.employees['jovany-pucheta'].portraitPosition, 'center 25%');
  assert.deepEqual(footerDetails(agency), {
    agencyPhone:'tel:+525552329800',
    customerServicePhone:'tel:+525552329800',
    servicePhone:'tel:+525574598207',
    salesHours:['Lunes a Viernes: 09:00 a 20:00 hrs','Sábados: 09:00 a 18:00 hrs','Domingos: 10:00 a 17:00 hrs']
  });
  assert.equal(reviewUrl(agency.reviewsUrl), null);
});
test('All seven image paths exist and preserve Pages project subpath', () => {
  const a = data.agencies['toyota-satelite'];
  const paths = [a.logo,a.hero,a.bankImage,a.billingImage,a.reviewsImage,a.footerLogo,data.employees['fernando-diaz'].photo];
  assert.equal(new Set(paths).size, 7);
  for (const path of paths) {
    assert.ok(existsSync(new URL('../' + path, import.meta.url)), path);
    assert.equal(assetUrl(path, 'https://example.github.io/tdg_Toyo/?id=fernando-diaz'), 'https://example.github.io/tdg_Toyo/' + path);
  }
  for (const path of ['/assets/a.png','assets/../a.png','https://evil.example/a.png']) assert.throws(() => assetUrl(path));
});
test('Contact destinations and configured review link', () => {
  const { employee, agency } = selectEmployee(data, '');
  assert.deepEqual(contactLinks(employee, agency), {
    phone:'tel:+525579030264',
    whatsapp:'https://wa.me/525579030264?text=Hola%20Fernando%20Diaz%2C%20te%20estoy%20escribiendo%20desde%20tu%20tarjeta%20digital%2C%20deseo%20m%C3%A1s%20informaci%C3%B3n',
    email:'mailto:nombre@toyotasatelite.mx'
  });
  assert.deepEqual(footerDetails(agency), {
    agencyPhone:'tel:+525553210550',
    customerServicePhone:'tel:+525579000949',
    servicePhone:'tel:+525546041865',
    salesHours:['Lunes a Viernes: 09:00 a 20:00 hrs','Sábados: 09:00 a 18:00 hrs','Domingos: 10:00 a 18:00 hrs']
  });
  assert.equal(reviewUrl(agency.reviewsUrl), 'https://search.google.com/local/writereview?placeid=ChIJfyasQNQC0oURVqSF9-1A3hM&source=g.page.m._&laa=merchant-review-solicitation');
  assert.equal(reviewUrl('https://example.com/review'), 'https://example.com/review');
  assert.throws(() => reviewUrl('javascript:alert(1)'));
});
