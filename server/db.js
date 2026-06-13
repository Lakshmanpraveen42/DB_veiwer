const { Pool } = require('pg');
const { QdrantClient } = require('@qdrant/js-client-rest');
const format = require('pg-format');

const connections = {
  postgres: new Map(),
  qdrant: new Map(),
};

async function getPostgresMetadata(config) {
  const poolConfig = { ...config, ssl: { rejectUnauthorized: false } };
  const pool = new Pool(poolConfig);
  try {
    const res = await pool.query(`
      SELECT 
        table_schema, 
        table_name, 
        column_name, 
        data_type 
      FROM 
        information_schema.columns 
      WHERE 
        table_schema NOT IN ('information_schema', 'pg_catalog')
      ORDER BY 
        table_schema, table_name, ordinal_position;
    `);
    
    const tree = {};
    res.rows.forEach(row => {
      if (!tree[row.table_schema]) tree[row.table_schema] = {};
      if (!tree[row.table_schema][row.table_name]) tree[row.table_schema][row.table_name] = [];
      tree[row.table_schema][row.table_name].push({
        name: row.column_name,
        type: row.data_type
      });
    });
    return tree;
  } finally {
    await pool.end();
  }
}

async function getPostgresData(config, schema, table, limit = 100) {
  const poolConfig = { ...config, ssl: { rejectUnauthorized: false } };
  const pool = new Pool(poolConfig);
  try {
    const sql = format('SELECT * FROM %I.%I LIMIT %L', schema, table, limit);
    const res = await pool.query(sql);
    return res.rows;
  } finally {
    await pool.end();
  }
}

async function getQdrantMetadata(config) {
  const client = new QdrantClient(config);
  const collections = await client.getCollections();
  const detailedCollections = await Promise.all(
    collections.collections.map(async (c) => {
      const info = await client.getCollection(c.name);
      return {
        name: c.name,
        ...info
      };
    })
  );
  return detailedCollections;
}

async function getQdrantData(config, collectionName, limit = 100) {
  const client = new QdrantClient(config);
  const res = await client.scroll(collectionName, {
    limit,
    with_payload: true,
    with_vector: false,
  });
  return res.points;
}

async function updatePostgresData(config, schema, table, oldRow, newRow) {
  const poolConfig = { ...config, ssl: { rejectUnauthorized: false } };
  const pool = new Pool(poolConfig);
  try {
    const setKeys = Object.keys(newRow);
    const setClause = setKeys.map((k, i) => format('%I = $%s', k, i + 1)).join(', ');
    const setValues = setKeys.map(k => newRow[k]);

    const whereKeys = Object.keys(oldRow);
    const whereValues = [];
    const whereClause = whereKeys.map((k) => {
      if (oldRow[k] === null) {
        return format('%I IS NULL', k);
      }
      whereValues.push(oldRow[k]);
      return format('%I = $%s', k, setKeys.length + whereValues.length);
    }).join(' AND ');

    // Use string literal formatting for SET and WHERE, parameterizing values to prevent injection
    const sql = format('UPDATE %I.%I SET %s WHERE %s', schema, table, setClause, whereClause);
    const values = [...setValues, ...whereValues];

    const res = await pool.query(sql, values);
    return res.rowCount;
  } finally {
    await pool.end();
  }
}

async function updateQdrantData(config, collectionName, id, newPayload) {
  const client = new QdrantClient(config);
  const res = await client.setPayload(collectionName, {
    payload: newPayload,
    points: [id],
  });
  return res;
}

module.exports = {
  getPostgresMetadata,
  getPostgresData,
  updatePostgresData,
  getQdrantMetadata,
  getQdrantData,
  updateQdrantData,
};
