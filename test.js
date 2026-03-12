// test.js
import {     
    todayStr,
    download,               // 下载股票的资本结构、公司概况和股东研究
} from './index.js'
import fs from 'node:fs'
import {simpleGit} from 'simple-git'
import winston from 'winston'
import cron from 'node-cron'

const branch = "main";
const baseDir = "../bigaf10";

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
  console.log('收到关闭信号，停止定时任务...');
  task.stop();
  process.exit(0);
});

// (async () => {
//     fs.promises.readFile('./codes.json','utf8')
//     .then((str) => {
//         const codes = JSON.parse(str);
//         return download("../bigaf10", codes);
//     })
//     .then(() => {
//         console.log('添加文件');
//         return git.add('./*');
//     })
//     .then(()=>{
//         return git.status();
//     })
//     .then((status)=>{
//         console.log('当前分支:', status.current);
//         console.log('已暂存文件:', status.staged);
//         console.log(`提交变更: ${todayStr}`, );
//         return git.commit(todayStr);
//     })
//     .then(()=>{
//         console.log('推送到远程');
//         return git.push('origin', branch);
//     })
//     .then(()=>{
//         console.log("success");
//     })
//     .catch((err)=>{
//         console.log(err);
//     })
// })();

