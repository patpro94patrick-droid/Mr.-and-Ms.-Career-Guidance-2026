const fs = require("fs");
const vm = require("vm");
const assert = require("assert");

const cfg = {
  judges: [
    {uid:"mr1",name:"Mr J1",division:"mr",divisionJudgeIndex:0},
    {uid:"mr2",name:"Mr J2",division:"mr",divisionJudgeIndex:1},
    {uid:"mr3",name:"Mr J3",division:"mr",divisionJudgeIndex:2},
    {uid:"ms1",name:"Ms J1",division:"ms",divisionJudgeIndex:0},
    {uid:"ms2",name:"Ms J2",division:"ms",divisionJudgeIndex:1},
    {uid:"ms3",name:"Ms J3",division:"ms",divisionJudgeIndex:2}
  ],
  mr:{c1:{id:"c1",no:1,name:"Mr Candidate 1"},c2:{id:"c2",no:2,name:"Mr Candidate 2"}},
  ms:{m1:{id:"m1",no:1,name:"Ms Candidate 1"}},
  criteria:{
    production:[
      {max:30,judgeIndex:0},{max:25,judgeIndex:0},{max:20,judgeIndex:1},{max:15,judgeIndex:1},{max:10,judgeIndex:2}
    ],
    professional:[
      {max:25,judgeIndex:0},{max:25,judgeIndex:0},{max:15,judgeIndex:1},{max:20,judgeIndex:1},{max:15,judgeIndex:2}
    ]
  }
};
function sheet(judge, firstCandidate, secondCandidate) {
  return {submittedAt:1,scores:{c1:firstCandidate,c2:secondCandidate}};
}
const mrSub={
 mr1:sheet("mr1",{production:{0:30,1:25},professional:{0:25,1:25}},{production:{0:10,1:10},professional:{0:10,1:10}}),
 mr2:sheet("mr2",{production:{2:20,3:15},professional:{2:15,3:20}},{production:{2:10,3:10},professional:{2:10,3:10}}),
 mr3:sheet("mr3",{production:{4:10},professional:{4:15}},{production:{4:5},professional:{4:5}})
};
const privateData={mr:mrSub,ms:{ms1:{submittedAt:1,scores:{m1:{production:{0:20,1:20},professional:{0:10,1:10}}}}}};
const results={};
let show=true;
const fakeDb={
 ref(path){
  return {
   async once(){return {val(){if(path==="cfg")return cfg;if(path==="show")return show;if(path.startsWith("privateSubmissions/"))return privateData[path.split("/")[1]];return null;}}},
   async set(v){results[path]=v;},
   async remove(){results[path]=null;}
  };
 }
};
const handlers={};
const context={
 exports:{},
 require(name){
  if(name==="firebase-functions/v2/database")return {onValueWritten:(path,handler)=>({path,handler})};
  if(name==="firebase-admin/app")return {initializeApp(){}};
  if(name==="firebase-admin/database")return {getDatabase:()=>fakeDb};
  throw new Error("Unexpected module "+name);
 },
 Date,Number,Object,Array,Math,Promise
};
vm.createContext(context);
vm.runInContext(fs.readFileSync(require.resolve("../functions/index.js"),"utf8"),context);
(async()=>{
 await context.exports.refreshPublicResultsOnSubmission.handler({params:{division:"mr"}});
 const mr=results["publicResults/mr"];
 assert.strictEqual(mr.awards.production.rows[0].name,"Mr Candidate 1");
 assert.strictEqual(mr.awards.production.rows[0].avg,100);
 assert.strictEqual(mr.awards.professional.rows[0].avg,100);
 assert.strictEqual(mr.top5[0].avg,100);
 assert.strictEqual(mr.final,true);
 assert.strictEqual(results["publicResults/ms"],undefined);
 await context.exports.refreshPublicResultsOnSubmission.handler({params:{division:"ms"}});
 const ms=results["publicResults/ms"];
 assert.strictEqual(ms.awards.production.rows[0].name,"Ms Candidate 1");
 assert.strictEqual(ms.final,false);
 show=false;
 await context.exports.refreshPublicResultsOnVisibility.handler({data:{after:{val:()=>false}}});
 assert.strictEqual(results["publicResults/mr"],null);
 assert.strictEqual(results["publicResults/ms"],null);
 console.log("PASS: private-sheet consolidation, separate divisions, final/provisional status, Top 5 totals, and public-results clearing when hidden.");
})().catch(e=>{console.error(e);process.exitCode=1;});
