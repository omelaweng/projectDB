import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const blankProduct = {
  name: '',
  model: '',
  serialNumber: '',
  quantity: '1',
  price: '0',
  location: '',
};

async function request(path, options) {
  const response = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || 'ไม่สามารถทำรายการได้');
  }
  return response.status === 204 ? null : response.json();
}

function App() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(blankProduct);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadProducts() {
    try {
      setProducts(await request('/api/products'));
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return products;
    return products.filter((product) =>
      [product.name, product.model, product.serialNumber, product.location]
        .some((value) => value.toLocaleLowerCase().includes(term)),
    );
  }, [products, search]);

  const totalUnits = products.reduce((sum, product) => sum + product.quantity, 0);

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submitProduct(event) {
    event.preventDefault();
    setError('');
    const payload = {
      ...form,
      quantity: Number(form.quantity),
      price: Number(form.price),
    };
    try {
      const saved = await request(
        editingId ? `/api/products/${editingId}` : '/api/products',
        { method: editingId ? 'PUT' : 'POST', body: JSON.stringify(payload) },
      );
      setProducts((current) => editingId
        ? current.map((product) => product.id === editingId ? saved : product)
        : [saved, ...current]);
      setForm(blankProduct);
      setEditingId(null);
    } catch (saveError) {
      setError(saveError.message);
    }
  }

  function editProduct(product) {
    setForm({
      name: product.name,
      model: product.model,
      serialNumber: product.serialNumber,
      quantity: String(product.quantity),
      price: String(product.price),
      location: product.location,
    });
    setEditingId(product.id);
    setError('');
    document.getElementById('product-form').scrollIntoView({ behavior: 'smooth' });
  }

  async function deleteProduct(product) {
    if (!window.confirm(`ต้องการลบ "${product.name}" ใช่หรือไม่?`)) return;
    setError('');
    try {
      await request(`/api/products/${product.id}`, { method: 'DELETE' });
      setProducts((current) => current.filter((item) => item.id !== product.id));
      if (editingId === product.id) {
        setEditingId(null);
        setForm(blankProduct);
      }
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  function cancelEdit() {
    setForm(blankProduct);
    setEditingId(null);
    setError('');
  }

  return (
    <main className="page">
      <header className="topbar">
        <a className="brand" href="/" aria-label="คลังสินค้า Computer">
          <span className="brand-icon">C</span>
          <span>COMPUTER<span className="brand-muted"> STOCK</span></span>
        </a>
        <span className="topbar-label">ระบบจัดการคลังสินค้า</span>
      </header>

      <section className="intro">
        <p className="eyebrow">INVENTORY MANAGEMENT</p>
        <h1>คลังสินค้า Computer</h1>
        <p className="subtitle">จัดการรายการอุปกรณ์คอมพิวเตอร์ของคุณในที่เดียว</p>
      </section>

      <section className="stats" aria-label="สรุปสินค้า">
        <div className="stat-card">
          <span className="stat-icon">▤</span>
          <div><p>รายการสินค้า</p><strong>{products.length}</strong><span>ชนิด</span></div>
        </div>
        <div className="stat-card">
          <span className="stat-icon stat-icon-blue">▦</span>
          <div><p>สินค้าคงเหลือ</p><strong>{totalUnits}</strong><span>ชิ้น</span></div>
        </div>
      </section>

      <section className="content-grid">
        <form id="product-form" className="panel product-form" onSubmit={submitProduct}>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">{editingId ? 'UPDATE ITEM' : 'ADD NEW ITEM'}</p>
              <h2>{editingId ? 'แก้ไขสินค้า' : 'เพิ่มสินค้า'}</h2>
            </div>
            <span className="heading-icon">＋</span>
          </div>

          <label>
            ชื่อสินค้า <span className="required">*</span>
            <input name="name" value={form.name} onChange={updateField} placeholder="เช่น Desktop PC" required />
          </label>
          <div className="field-row">
            <label>
              รุ่น / Model
              <input name="model" value={form.model} onChange={updateField} placeholder="เช่น ThinkCentre M70" />
            </label>
            <label>
              Serial Number
              <input name="serialNumber" value={form.serialNumber} onChange={updateField} placeholder="ระบุ Serial" />
            </label>
          </div>
          <div className="field-row">
            <label>
              จำนวน <span className="required">*</span>
              <input name="quantity" type="number" min="0" step="1" value={form.quantity} onChange={updateField} required />
            </label>
            <label>
              ราคาต่อชิ้น (บาท)
              <input name="price" type="number" min="0" step="0.01" value={form.price} onChange={updateField} required />
            </label>
          </div>
          <label>
            สถานที่จัดเก็บ
            <input name="location" value={form.location} onChange={updateField} placeholder="เช่น ห้อง IT / ชั้น 2" />
          </label>

          {error && <p className="error-message" role="alert">{error}</p>}
          <div className="form-actions">
            {editingId && <button className="button button-secondary" type="button" onClick={cancelEdit}>ยกเลิก</button>}
            <button className="button button-primary" type="submit">{editingId ? 'บันทึกการแก้ไข' : 'เพิ่มสินค้า'}</button>
          </div>
        </form>

        <section className="panel inventory-panel">
          <div className="inventory-heading">
            <div>
              <p className="eyebrow">YOUR INVENTORY</p>
              <h2>รายการสินค้า <span className="item-count">{products.length}</span></h2>
            </div>
            <label className="search-box">
              <span aria-hidden="true">⌕</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ค้นหาสินค้า..." aria-label="ค้นหาสินค้า" />
            </label>
          </div>

          {loading ? (
            <div className="empty-state">กำลังโหลดข้อมูล...</div>
          ) : filteredProducts.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">▤</span>
              <strong>{search ? 'ไม่พบสินค้าที่ค้นหา' : 'ยังไม่มีสินค้าในคลัง'}</strong>
              <span>{search ? 'ลองค้นหาด้วยชื่อ รุ่น หรือ Serial Number' : 'เพิ่มรายการสินค้าแรกของคุณจากแบบฟอร์ม'}</span>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>สินค้า</th><th>Serial Number</th><th>จำนวน</th><th>ราคา / ชิ้น</th><th>สถานที่</th><th>จัดการ</th></tr>
                </thead>
                <tbody>
                  {filteredProducts.map((product) => (
                    <tr key={product.id}>
                      <td><strong>{product.name}</strong><span className="cell-subtitle">{product.model || 'ไม่ระบุรุ่น'}</span></td>
                      <td>{product.serialNumber || '—'}</td>
                      <td><span className="quantity-badge">{product.quantity} ชิ้น</span></td>
                      <td>{new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' }).format(product.price)}</td>
                      <td>{product.location || '—'}</td>
                      <td>
                        <div className="row-actions">
                          <button type="button" className="text-button" onClick={() => editProduct(product)} aria-label={`แก้ไข ${product.name}`}>แก้ไข</button>
                          <button type="button" className="text-button delete-button" onClick={() => deleteProduct(product)} aria-label={`ลบ ${product.name}`}>ลบ</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </section>
      <footer>COMPUTER STOCK <span>•</span> ระบบจัดการสินค้าอย่างเรียบง่าย</footer>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
