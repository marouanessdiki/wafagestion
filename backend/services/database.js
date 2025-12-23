/**
 * PostgreSQL Database Service
 * Replaces in-memory dataService with PostgreSQL persistence
 */

const { Pool } = require('pg');

class DatabaseService {
  constructor() {
    this.pool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      database: process.env.DB_NAME || 'wafagestion',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    // Handle pool errors
    this.pool.on('error', (err) => {
      console.error('Unexpected error on idle client', err);
    });
  }

  /**
   * Initialize database schema
   */
  async initialize() {
    try {
      await this.pool.query(`
        CREATE TABLE IF NOT EXISTS funds (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          isin VARCHAR(50) UNIQUE,
          currency VARCHAR(10) DEFAULT 'EUR',
          category VARCHAR(100),
          description TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await this.pool.query(`
        CREATE TABLE IF NOT EXISTS price_data (
          id SERIAL PRIMARY KEY,
          fund_id INTEGER NOT NULL REFERENCES funds(id) ON DELETE CASCADE,
          date DATE NOT NULL,
          price DECIMAL(15, 4) NOT NULL,
          currency VARCHAR(10) DEFAULT 'EUR',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(fund_id, date)
        );
      `);

      await this.pool.query(`
        CREATE INDEX IF NOT EXISTS idx_price_data_fund_date ON price_data(fund_id, date);
      `);

      await this.pool.query(`
        CREATE TABLE IF NOT EXISTS portfolios (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          description TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await this.pool.query(`
        CREATE TABLE IF NOT EXISTS portfolio_holdings (
          id SERIAL PRIMARY KEY,
          portfolio_id INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
          fund_id INTEGER NOT NULL REFERENCES funds(id) ON DELETE CASCADE,
          weight DECIMAL(5, 4) NOT NULL CHECK(weight >= 0 AND weight <= 1),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(portfolio_id, fund_id)
        );
      `);

      await this.pool.query(`
        CREATE INDEX IF NOT EXISTS idx_portfolio_holdings_portfolio ON portfolio_holdings(portfolio_id);
      `);

      console.log('✅ Database schema initialized');
    } catch (error) {
      console.error('❌ Error initializing database:', error);
      throw error;
    }
  }

  /**
   * Fund operations
   */
  async getAllFunds() {
    const result = await this.pool.query(`
      SELECT 
        f.*,
        COUNT(pd.id) as price_count
      FROM funds f
      LEFT JOIN price_data pd ON f.id = pd.fund_id
      GROUP BY f.id
      ORDER BY f.created_at DESC
    `);
    return result.rows.map(row => ({
      id: row.id,
      name: row.name,
      isin: row.isin,
      currency: row.currency,
      category: row.category,
      description: row.description,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      priceCount: parseInt(row.price_count) || 0
    }));
  }

  async getFundById(id) {
    const result = await this.pool.query(
      'SELECT * FROM funds WHERE id = $1',
      [id]
    );
    if (result.rows.length === 0) return null;
    const row = result.rows[0];
    return {
      id: row.id,
      name: row.name,
      isin: row.isin,
      currency: row.currency,
      category: row.category,
      description: row.description,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  async createFund(fundData) {
    const result = await this.pool.query(
      `INSERT INTO funds (name, isin, currency, category, description)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        fundData.name,
        fundData.isin || null,
        fundData.currency || 'EUR',
        fundData.category || null,
        fundData.description || null
      ]
    );
    const row = result.rows[0];
    return {
      id: row.id,
      name: row.name,
      isin: row.isin,
      currency: row.currency,
      category: row.category,
      description: row.description,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  async updateFund(id, fundData) {
    const updates = [];
    const values = [];
    let paramCount = 1;

    if (fundData.name !== undefined) {
      updates.push(`name = $${paramCount++}`);
      values.push(fundData.name);
    }
    if (fundData.isin !== undefined) {
      updates.push(`isin = $${paramCount++}`);
      values.push(fundData.isin);
    }
    if (fundData.currency !== undefined) {
      updates.push(`currency = $${paramCount++}`);
      values.push(fundData.currency);
    }
    if (fundData.category !== undefined) {
      updates.push(`category = $${paramCount++}`);
      values.push(fundData.category);
    }
    if (fundData.description !== undefined) {
      updates.push(`description = $${paramCount++}`);
      values.push(fundData.description);
    }

    if (updates.length === 0) {
      return this.getFundById(id);
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const result = await this.pool.query(
      `UPDATE funds SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );

    if (result.rows.length === 0) return null;
    const row = result.rows[0];
    return {
      id: row.id,
      name: row.name,
      isin: row.isin,
      currency: row.currency,
      category: row.category,
      description: row.description,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  async deleteFund(id) {
    const result = await this.pool.query(
      'DELETE FROM funds WHERE id = $1 RETURNING id',
      [id]
    );
    return result.rows.length > 0;
  }

  /**
   * Price data operations
   */
  async addPriceData(fundId, priceEntries) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      for (const entry of priceEntries) {
        await client.query(
          `INSERT INTO price_data (fund_id, date, price, currency)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (fund_id, date) 
           DO UPDATE SET price = EXCLUDED.price, currency = EXCLUDED.currency`,
          [
            fundId,
            entry.date,
            parseFloat(entry.price),
            entry.currency || 'EUR'
          ]
        );
      }

      await client.query('COMMIT');

      // Return all price data sorted by date
      return this.getPriceData(fundId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async getPriceData(fundId) {
    const result = await this.pool.query(
      'SELECT date, price FROM price_data WHERE fund_id = $1 ORDER BY date ASC',
      [fundId]
    );
    return result.rows.map(row => ({
      date: row.date.toISOString().split('T')[0],
      price: parseFloat(row.price)
    }));
  }

  async getMultipleFundsPriceData(fundIds) {
    if (fundIds.length === 0) return {};
    
    const placeholders = fundIds.map((_, i) => `$${i + 1}`).join(',');
    const result = await this.pool.query(
      `SELECT fund_id, date, price 
       FROM price_data 
       WHERE fund_id IN (${placeholders})
       ORDER BY fund_id, date ASC`,
      fundIds
    );

    const data = {};
    result.rows.forEach(row => {
      const fundId = row.fund_id;
      if (!data[fundId]) {
        data[fundId] = [];
      }
      data[fundId].push({
        date: row.date.toISOString().split('T')[0],
        price: parseFloat(row.price)
      });
    });

    return data;
  }

  /**
   * Portfolio operations
   */
  async getAllPortfolios() {
    const result = await this.pool.query(`
      SELECT 
        p.*,
        COALESCE(
          json_agg(
            json_build_object(
              'fundId', ph.fund_id,
              'weight', ph.weight
            )
          ) FILTER (WHERE ph.id IS NOT NULL),
          '[]'
        ) as holdings
      FROM portfolios p
      LEFT JOIN portfolio_holdings ph ON p.id = ph.portfolio_id
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `);

    return result.rows.map(row => ({
      id: row.id,
      name: row.name,
      description: row.description,
      holdings: row.holdings || [],
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
  }

  async getPortfolioById(id) {
    const portfolioResult = await this.pool.query(
      'SELECT * FROM portfolios WHERE id = $1',
      [id]
    );

    if (portfolioResult.rows.length === 0) return null;

    const holdingsResult = await this.pool.query(
      `SELECT fund_id, weight 
       FROM portfolio_holdings 
       WHERE portfolio_id = $1`,
      [id]
    );

    const portfolio = portfolioResult.rows[0];
    return {
      id: portfolio.id,
      name: portfolio.name,
      description: portfolio.description,
      holdings: holdingsResult.rows.map(h => ({
        fundId: h.fund_id,
        weight: parseFloat(h.weight)
      })),
      createdAt: portfolio.created_at,
      updatedAt: portfolio.updated_at
    };
  }

  async createPortfolio(portfolioData) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      const portfolioResult = await client.query(
        `INSERT INTO portfolios (name, description)
         VALUES ($1, $2)
         RETURNING *`,
        [portfolioData.name, portfolioData.description || null]
      );

      const portfolio = portfolioResult.rows[0];
      const portfolioId = portfolio.id;

      // Insert holdings
      if (portfolioData.holdings && portfolioData.holdings.length > 0) {
        for (const holding of portfolioData.holdings) {
          await client.query(
            `INSERT INTO portfolio_holdings (portfolio_id, fund_id, weight)
             VALUES ($1, $2, $3)`,
            [portfolioId, holding.fundId, parseFloat(holding.weight)]
          );
        }
      }

      await client.query('COMMIT');

      return this.getPortfolioById(portfolioId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async updatePortfolio(id, portfolioData) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // Update portfolio
      if (portfolioData.name || portfolioData.description !== undefined) {
        const updates = [];
        const values = [];
        let paramCount = 1;

        if (portfolioData.name) {
          updates.push(`name = $${paramCount++}`);
          values.push(portfolioData.name);
        }
        if (portfolioData.description !== undefined) {
          updates.push(`description = $${paramCount++}`);
          values.push(portfolioData.description);
        }
        updates.push(`updated_at = CURRENT_TIMESTAMP`);
        values.push(id);

        await client.query(
          `UPDATE portfolios SET ${updates.join(', ')} WHERE id = $${paramCount}`,
          values
        );
      }

      // Update holdings if provided
      if (portfolioData.holdings) {
        // Delete existing holdings
        await client.query(
          'DELETE FROM portfolio_holdings WHERE portfolio_id = $1',
          [id]
        );

        // Insert new holdings
        for (const holding of portfolioData.holdings) {
          await client.query(
            `INSERT INTO portfolio_holdings (portfolio_id, fund_id, weight)
             VALUES ($1, $2, $3)`,
            [id, holding.fundId, parseFloat(holding.weight)]
          );
        }
      }

      await client.query('COMMIT');
      return this.getPortfolioById(id);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async deletePortfolio(id) {
    const result = await this.pool.query(
      'DELETE FROM portfolios WHERE id = $1 RETURNING id',
      [id]
    );
    return result.rows.length > 0;
  }

  /**
   * Close database connection
   */
  async close() {
    await this.pool.end();
  }
}

// Create singleton instance
const databaseService = new DatabaseService();

module.exports = databaseService;

