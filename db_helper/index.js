import Database from 'better-sqlite3';
import TabF10Lngbbd from './tab_f10_lngbbd/index.js';
import TabF10Companysurvey from './tab_f10_companysurvey/index.js';

class DBF10_t {
  constructor(db_path, mainLogger) {
    // 创建子logger
    this.logger = mainLogger.child({  module: 'dbF10' });
    // 创建数据库
    //this.db = new Database(db_path, { verbose: console.log });    // 数据库不要打印log
    // console.log(`db_path:${db_path}`);
    this.db = new Database(db_path);
    // 创建历年股本变动表格管理器
    this.tabF10Lngbbd = new TabF10Lngbbd(this.db, mainLogger);
    // 创建历年股本变动表格管理器
    this.tabF10Companysurvey = new TabF10Companysurvey(this.db, mainLogger);
  }
}

export default DBF10_t;