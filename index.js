import fs from 'node:fs'
import path from 'node:path'
import {simpleGit} from 'simple-git'
import winston from 'winston'
import cron from 'node-cron'
import {
    todayStr,               // 当日的 YYYYMMDD 字符串
    delayRandom,            // 延时随机时间

    net_get_capitalHistory,         // 仅获取指定单个股票的资本结构
    net_get_companySummery,         // 仅获取指定单个股票的公司概况
    net_get_shareholderResearch,    // 仅获取指定单个股票的股东研究

    download,                       // 下载指定集合股票的资本结构、公司概况和股东研究
    download_capitalStockHistory,   // 获取指定集合股票的股本结构
    download_companySummery,        // 获取指定集合股票的公司简介   
    
    takeAllLngbbd,                  // 从capitalStockHistory目录中获取单个股票的所有流通股本变动
    takeAllCompanysurvey,           // 从companySummery目录中获取单个股票的所有公司概况
    
    codesInCompanysurvey,           // 从companySummery目录中获取所有股票代码
    codesInCapitalStockHistory,     // 从capitalStockHistory目录中获取所有股票代码
} from './f10_files_helper.js'
import DBF10_t  from './db_helper/index.js'

const branch = "main";        // 上传远程时的分支
const baseDir = "../bigaf10"; // 本地仓库地址
const dbDir = "../f10_db"

const logger = winston.createLogger({
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: './log/scheduled.log' }),
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

const merge_companysurvey = (dbHelper) => {
    const companysurvey = dbHelper.tabF10Companysurvey;
    const codes = codesInCompanysurvey(baseDir);
    for(let i=0;i<codes.length;i++){
        const code = codes[i];
        const arry = takeAllCompanysurvey(baseDir, code);
        if(arry?.length > 0){
            console.log(arry);
            //companysurvey.update(code, arry);
        }
        console.log(`${i}/${codes.length}\t${code}`);
    }
}
const merge_capital = (dbHelper) => {
    const captial = dbHelper.tabF10Lngbbd;
    const codes = codesInCapitalStockHistory(baseDir);
    console.log("codes:", codes);
    for(let i=0;i<codes.length;i++){
        const code = codes[i];
        const arry = takeAllLngbbd(baseDir, code);
        if(arry?.length > 0){
          console.log(arry);  
          // captial.update(code, arry);
        }
        console.log(`${i}/${codes.length}\t${code}`);
    }
}
const dbHelper = new DBF10_t(path.join(dbDir, "f10.db"), logger);
merge_capital(dbHelper);

const task = cron.schedule('10 16 * * 1-5', () => {
  logger.info(`start ${new Date().toString()}`);

  // 指定工作目录
  const git = simpleGit({
      baseDir: baseDir,          // 工作目录
      binary: 'git',              // Git 命令
      maxConcurrentProcesses: 4,  // 最大并发进程数
  });

  fs.promises.readFile('./codes.json','utf8')
  .then((str) => {
      const codes = JSON.parse(str);
      return download(baseDir, codes);
  })
  .then(() => {
      logger.info('添加文件');
      return git.add('./*');
  })
  .then(()=>{
      return git.status();
  })
  .then((status)=>{
      logger.info('当前分支:', status.current);
      logger.info('已暂存文件:', status.staged);
      logger.info(`提交变更: ${todayStr}`, );
      return git.commit(todayStr);
  })
  .then(()=>{
      logger.info('推送到远程');
      return git.push('origin', branch);
  })
  .then(()=>{
      logger.info("success");
  })
  .catch((err)=>{
      logger.error(err);
  })
});

process.on('SIGTERM', () => {
  logger.info('收到关闭信号，停止定时任务...');
  task.stop();
  process.exit(0);
});
