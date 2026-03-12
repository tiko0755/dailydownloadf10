// test.js
import {     
    todayStr,
    download,               // 下载股票的资本结构、公司概况和股东研究
} from './index.js';
import fs from 'node:fs'
import {simpleGit} from 'simple-git'
import winston from 'winston';

const branch = "main";
const repoBase = "../bigaf10";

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

logger.info("start");


// 指定工作目录
const git = simpleGit({
    baseDir: repoBase,          // 工作目录
    binary: 'git',              // Git 命令
    maxConcurrentProcesses: 4,  // 最大并发进程数
});

// 获取所有分支列表 (包括本地和远程)
const branches = await git.branch();
console.log('本地分支:', branches.all);

// 获取最近的提交日志
const log = await git.log({ maxCount: 5 });
log.all.forEach(commit => {
    console.log(commit.hash, commit.message);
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

