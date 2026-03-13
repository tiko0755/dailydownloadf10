
function toYYYYMMDD(dateStr){
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = date.getMonth() + 1; 
  const day = date.getDate(); 
  return (10000*year + 100*month + day);
}

function getNumberValue(value) {
  return (value === null || value === undefined || typeof value !== 'number') 
    ? 0 
    : value;
}

// 历年股本变动
class TabF10Lngbbd {
  constructor(db, mLogger) {
    this.db = db;
    // 创建子logger
    this.logger = mLogger.child({ module: 'lngbbd'});
    this.tab = 'lngbbd';
    this.create();
  }

  create(){
    // 创建表,同步函数
    this.db.exec(`CREATE TABLE IF NOT EXISTS "${this.tab}" (
        "code" TEXT,
        "end_date"	INTEGER,
        "total_shares_w"	REAL,
        "limited_shares_w"	REAL,
        "unlimited_shares_w"	REAL,
        "listed_a_shares_w"	REAL,
        "limited_a_shares_w"	REAL,
        "change_reason" TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY("code", "end_date"));`
      );
  }

  drop(){
    this.db.exec(`DROP TABLE IF EXISTS "${this.tab}";`);
  }

  async update(code, records) {
    const insertStmt = this.db.prepare(`
      INSERT OR IGNORE INTO ${this.tab} 
      (code, end_date, total_shares_w, limited_shares_w, unlimited_shares_w, listed_a_shares_w, limited_a_shares_w, change_reason) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?);
    `);
    
    const updateStmt = this.db.prepare(`
      UPDATE ${this.tab} 
      SET total_shares_w = ?, limited_shares_w = ?, unlimited_shares_w = ?, listed_a_shares_w = ?, limited_a_shares_w = ?, change_reason = ?
      WHERE code = ? AND end_date = ?;
    `);

    // 使用批量事务处理
    try {
      this.db.transaction(() => {
        for (const record of records) {
          const end_date = toYYYYMMDD(record.END_DATE);
          const total_shares_w = getNumberValue(record.TOTAL_SHARES)/10000;
          const limited_shares_w = getNumberValue(record.LIMITED_SHARES)/10000;
          const unlimited_shares_w = getNumberValue(record.UNLIMITED_SHARES)/10000;
          const listed_a_shares_w = getNumberValue(record.LISTED_A_SHARES)/10000;
          const limited_a_shares_w = getNumberValue(record.LIMITED_A_SHARES)/10000;
          // 尝试插入新记录，如果已存在则忽略
          let info = insertStmt.run(
            code,
            end_date,
            total_shares_w,
            limited_shares_w,
            unlimited_shares_w,
            listed_a_shares_w,
            limited_a_shares_w,
            record.CHANGE_REASON
          );
          
          // 如果插入失败(记录已存在)，则更新记录
          if (info.changes === 0) {
            updateStmt.run(
              total_shares_w,
              limited_shares_w,
              unlimited_shares_w,
              listed_a_shares_w,
              limited_a_shares_w,
              record.CHANGE_REASON,
              code,
              end_date
            );
          }
        }
      })();
    } catch (err) {
      this.logger.error(`更新lngbbd数据失败[${code}]:`, err);
      throw err; // 可以选择重新抛出或处理
    }
  }

  read(code, date=39991231){
    const stmt = this.db.prepare(`SELECT * FROM ${this.tab} 
      WHERE (code = ? AND end_date <= ?)
      ORDER BY end_date ASC;
    `);
    return stmt.all(code,date);
  }

  codes(){
    const stmt = this.db.prepare(`SELECT DISTINCT code FROM ${this.tab}`);
    return stmt.all().map(x=>x.code);
  }
  
}

export default TabF10Lngbbd;