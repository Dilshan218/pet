const db = require('../db');

async function getAll(req, res) {
  try {
    const category = req.query.category;
    let query = 'SELECT id, name, price, stock, category, manufacturing_date AS manufacturingDate, expiry_date AS expiryDate FROM products';
    const params = [];
    
    if (category) {
      query += ' WHERE category = ?';
      params.push(category);
    }
    
    query += ' ORDER BY name';

    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
}

async function create(req, res) {
  try {
    const { name, price, stock, category, manufacturing_date, expiry_date } = req.body;
    if (!name || price == null) {
      return res.status(400).json({ error: 'Name and price required' });
    }
    
    const finalMfgDate = category === 'Accessories' ? null : (manufacturing_date || null);
    const finalExpDate = category === 'Accessories' ? null : (expiry_date || null);

    // BATCH INVENTORY INTERCEPT
    // Strictly isolate duplicate exact-match rows utilizing NULL-safe equality (<=>) to support Accessory configurations safely
    const [existing] = await db.query(
      'SELECT id, stock FROM products WHERE name = ? AND manufacturing_date <=> ? AND expiry_date <=> ?',
      [name, finalMfgDate, finalExpDate]
    );

    if (existing.length > 0) {
      // BATCH UPDATE ROUTE
      const targetId = existing[0].id;
      const addedStock = Number(stock) || 0;
      await db.query(
        'UPDATE products SET stock = stock + ?, price = ?, category = ? WHERE id = ?',
        [addedStock, Number(price), category || 'Pet Foods', targetId]
      );
      return res.status(200).json({ id: targetId, name, price: Number(price), stock: existing[0].stock + addedStock, category: category || 'Pet Foods', manufacturingDate: finalMfgDate, expiryDate: finalExpDate });
    } else {
      // NEW BATCH CREATION ROUTE
      const [result] = await db.query(
        'INSERT INTO products (name, price, stock, category, manufacturing_date, expiry_date) VALUES (?, ?, ?, ?, ?, ?)',
        [name, Number(price) || 0, Number(stock) || 0, category || 'Pet Foods', finalMfgDate, finalExpDate]
      );
      return res.status(201).json({ id: result.insertId, name, price: Number(price), stock: Number(stock) || 0, category: category || 'Pet Foods', manufacturingDate: finalMfgDate, expiryDate: finalExpDate });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create product batch' });
  }
}

async function update(req, res) {
  try {
    const id = Number(req.params.id);
    const { name, price, stock, category, manufacturing_date, expiry_date } = req.body;
    if (!name || price == null) {
      return res.status(400).json({ error: 'Name and price required' });
    }
    
    const finalMfgDate = category === 'Accessories' ? null : (manufacturing_date || null);
    const finalExpDate = category === 'Accessories' ? null : (expiry_date || null);

    const [result] = await db.query(
      'UPDATE products SET name = ?, price = ?, stock = ?, category = ?, manufacturing_date = ?, expiry_date = ? WHERE id = ?',
      [name, Number(price), Number(stock) ?? 0, category || 'Pet Foods', finalMfgDate, finalExpDate, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ id, name, price: Number(price), stock: Number(stock) ?? 0, category: category || 'Pet Foods', manufacturingDate: finalMfgDate, expiryDate: finalExpDate });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update product' });
  }
}

async function remove(req, res) {
  try {
    const id = Number(req.params.id);
    const [result] = await db.query('DELETE FROM products WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ message: 'Product deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete product' });
  }
}

module.exports = { getAll, create, update, remove };
