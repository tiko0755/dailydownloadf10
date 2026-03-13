import DBF10_t  from './index.js'
import { takeAllCompanysurvey,codesInCompanysurvey }  from '../f10/index.js'
import { takeAllLngbbd,codesInCapitalStockHistory }  from '../f10/index.js'
import logger from '../logger.js';   // logger已是实例

function merge_companysurvey() {
    const dbManager = new DBF10_t("D:/istock/data/f10.db", logger);
    const companysurvey = dbManager.tabF10Companysurvey;

    // merge companysurvey
    const codes = codesInCompanysurvey("D:/istock/data/f10");
    for(let i=0;i<codes.length;i++){
        const code = codes[i];
        const arry = takeAllCompanysurvey("D:/istock/data/f10", code);
        if(arry?.length > 0){
            companysurvey.update(code, arry);
        }
        console.log(`${i}/${codes.length}\t${code}`);
    }
}
//merge_companysurvey();

function merge_capital() {
    const dbManager = new DBF10_t("D:/istock/data/f10.db", logger);
    const captial = dbManager.tabF10Lngbbd;

    // merge captial
    const codes = codesInCapitalStockHistory("D:/istock/data/f10");
    for(let i=0;i<codes.length;i++){
        const code = codes[i];
        const arry = takeAllLngbbd("D:/istock/data/f10", code);
        if(arry?.length > 0){
            captial.update(code, arry);
        }
        console.log(`${i}/${codes.length}\t${code}`);
    }
}
merge_capital();
