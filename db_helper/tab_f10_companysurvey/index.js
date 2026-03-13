
function toYYYYMMDD(dateStr){
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = date.getMonth() + 1; 
  const day = date.getDate(); 
  return (10000*year + 100*month + day);
}

// 公司概述
class TabF10Companysurvey {
  constructor(db, mLogger) {
    this.db = db;
    // 创建子logger
    this.logger = mLogger.child({ module: 'companysurvey'});
    this.tab = 'companysurvey';
    this.create();
  }

  create(){
    // 创建表,同步函数
    this.db.exec(`CREATE TABLE IF NOT EXISTS "companysurvey" (
        "code" TEXT,
        "end_date"	INTEGER,
        "agjc" TEXT,
        "zqlb" TEXT,
        "sszjhhy" TEXT,
        "jyfw" TEXT,
        "ssrq"	INTEGER,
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
      (code, end_date, agjc, zqlb, sszjhhy, jyfw, ssrq) 
      VALUES (?, ?, ?, ?, ?, ?, ?);
    `);
    
    const updateStmt = this.db.prepare(`
      UPDATE ${this.tab} 
      SET agjc = ?, zqlb = ?, sszjhhy = ?, jyfw = ?, ssrq = ?
      WHERE code = ? AND end_date = ?;
    `);
    const end_date = toYYYYMMDD(Date.now());
    const readAllStmt = this.db.prepare(`SELECT * FROM ${this.tab} WHERE (code = ? AND end_date < ?) ORDER BY end_date DESC`);

    // 使用批量事务处理
    try {
      this.db.transaction(() => {
        for (const record of records) {   
          if(record.jbzl === null) continue;
          if(record.fxxg === null) continue;
          if(record.jbzl.agjc === '--') continue;
          if(record.jbzl.zqlb === '--') continue;
          if(record.jbzl.sszjhhy === '--') continue;
          if(record.jbzl.jyfw === '--') continue;
          if(record.fxxg.ssrq === '--') continue;

          const agjc = record.jbzl.agjc;
          const zqlb = record.jbzl.zqlb;
          const sszjhhy = record.jbzl.sszjhhy;
          const jyfw = record.jbzl.jyfw;
          const ssrq = toYYYYMMDD(record.fxxg.ssrq);

          const arry = readAllStmt.all(code, end_date);
          if(arry.length > 0 && arry[0].zqlb === record.jbzl.zqlb && arry[0].agjc === record.jbzl.agjc){
            continue;
          }

          // 尝试插入新记录，如果已存在则忽略
          let info = insertStmt.run(code, end_date, agjc, zqlb, sszjhhy, jyfw, ssrq);
          // 如果插入失败(记录已存在)，则更新记录
          if (info.changes === 0) {
            updateStmt.run(code, end_date, agjc, zqlb, sszjhhy, jyfw, ssrq);
          }
          
        }
      })();
    } catch (err) {
      this.logger.error(`更新数据失败[${code}]:`, err);
      throw err; // 可以选择重新抛出或处理
    }
  }

  read(code){
    const stmt = this.db.prepare(`SELECT * FROM ${this.tab} WHERE code = ?`);
    return stmt.all(code);
  }

  codes(){
    const stmt = this.db.prepare(`SELECT DISTINCT code FROM ${this.tab}`);
    return stmt.all().map(x=>x.code);
  }

  isRisk(code, date = toYYYYMMDD(Date.now())){
    const stmt = this.db.prepare(`SELECT end_date, zqlb FROM ${this.tab} WHERE zqlb LIKE '%风险%' AND code = ? AND end_date <= ? ORDER BY end_date DESC;`);
    const rows = stmt.all(code, date);
    if(rows.length === 0){  return false; }
    return true;
  }


}

export default TabF10Companysurvey;
