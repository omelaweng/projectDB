import express from 'express';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = Number(process.env.PORT) || 3001;
const root = path.dirname(fileURLToPath(import.meta.url));
const dataFile = process.env.INVENTORY_DATA_FILE || path.join(root, 'data', 'products.json');

app.use(express.json());

async function readProducts() {
  try {
    return JSON.parse(await readFile(dataFile, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await mkdir(path.dirname(dataFile), { recursive: true });
    await writeFile(dataFile, '[]\n');
    return [];
  }
}

async function saveProducts(products) {
  await mkdir(path.dirname(dataFile), { recursive: true });
  await writeFile(dataFile, `${JSON.stringify(products, null, 2)}\n`);
}

function validateProduct(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const model = typeof body.model === 'string' ? body.model.trim() : '';
  const serialNumber = typeof body.serialNumber === 'string' ? body.serialNumber.trim() : '';
  const location = typeof body.location === 'string' ? body.location.trim() : '';
  const quantity = Number(body.quantity);
  const price = Number(body.price);

  if (!name) return { error: 'กรุณาระบุชื่อสินค้า' };
  if (!Number.isInteger(quantity) || quantity < 0) return { error: 'จำนวนต้องเป็นเลขจำนวนเต็มตั้งแต่ 0 ขึ้นไป' };
  if (!Number.isFinite(price) || price < 0) return { error: 'ราคาต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป' };

  return { product: { name, model, serialNumber, quantity, price, location } };
}

app.get('/api/products', async (_request, response, next) => {
  try {
    response.json(await readProducts());
  } catch (error) {
    next(error);
  }
});

app.post('/api/products', async (request, response, next) => {
  try {
    const result = validateProduct(request.body);
    if (result.error) return response.status(400).json({ error: result.error });

    const products = await readProducts();
    const product = { id: randomUUID(), ...result.product };
    products.push(product);
    await saveProducts(products);
    response.status(201).json(product);
  } catch (error) {
    next(error);
  }
});

app.put('/api/products/:id', async (request, response, next) => {
  try {
    const result = validateProduct(request.body);
    if (result.error) return response.status(400).json({ error: result.error });

    const products = await readProducts();
    const index = products.findIndex((product) => product.id === request.params.id);
    if (index === -1) return response.status(404).json({ error: 'ไม่พบสินค้า' });

    products[index] = { id: products[index].id, ...result.product };
    await saveProducts(products);
    response.json(products[index]);
  } catch (error) {
    next(error);
  }
});

app.delete('/api/products/:id', async (request, response, next) => {
  try {
    const products = await readProducts();
    const remaining = products.filter((product) => product.id !== request.params.id);
    if (remaining.length === products.length) return response.status(404).json({ error: 'ไม่พบสินค้า' });

    await saveProducts(remaining);
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

const clientDist = path.resolve(root, '../client/dist');
app.use(express.static(clientDist));
app.get('*path', (_request, response) => response.sendFile(path.join(clientDist, 'index.html')));

app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ' });
});

app.listen(port, '127.0.0.1', () => {
  console.log(`Inventory server listening on http://127.0.0.1:${port}`);
});
